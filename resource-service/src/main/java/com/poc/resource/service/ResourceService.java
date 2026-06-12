package com.poc.resource.service;

import com.poc.resource.dto.BudgetDeductionRequest;
import com.poc.resource.dto.ResourceRequest;
import com.poc.resource.entity.CloudResource;
import com.poc.resource.exception.InsufficientFundsException;
import com.poc.resource.feign.BillingServiceClient;
import com.poc.resource.repository.CloudResourceRepository;
import feign.FeignException;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.resource.config.RabbitMQConfig;
import com.poc.resource.model.ActivityEvent;

import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.RunInstancesRequest;
import software.amazon.awssdk.services.ec2.model.RunInstancesResponse;
import software.amazon.awssdk.services.ec2.model.InstanceType;
import software.amazon.awssdk.services.ec2.model.TerminateInstancesRequest;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.DeleteBucketRequest;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.CreateQueueRequest;
import software.amazon.awssdk.services.sqs.model.DeleteQueueRequest;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.CreateTopicRequest;
import software.amazon.awssdk.services.sns.model.DeleteTopicRequest;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.CreateTableRequest;
import software.amazon.awssdk.services.dynamodb.model.DeleteTableRequest;
import software.amazon.awssdk.services.dynamodb.model.KeySchemaElement;
import software.amazon.awssdk.services.dynamodb.model.KeyType;
import software.amazon.awssdk.services.dynamodb.model.AttributeDefinition;
import software.amazon.awssdk.services.dynamodb.model.ScalarAttributeType;
import software.amazon.awssdk.services.dynamodb.model.BillingMode;

@Service
public class ResourceService {

    private static final Logger LOG = LoggerFactory.getLogger(ResourceService.class);

    private final CloudResourceRepository resourceRepository;
    private final BillingServiceClient billingServiceClient;
    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;
    private final S3Client s3Client;
    private final Ec2Client ec2Client;
    private final SqsClient sqsClient;
    private final SnsClient snsClient;
    private final DynamoDbClient dynamoDbClient;

    @Value("${aws.ec2.ami-id:ami-1234567890abcdef0}")
    private String amiId;

    @Value("${aws.ec2.instance-type:t2.micro}")
    private String instanceTypeStr;

    @Value("${aws.ec2.subnet-id:}")
    private String subnetId;

    @Value("${aws.ec2.security-group-ids:}")
    private String securityGroupIds;

    public ResourceService(CloudResourceRepository resourceRepository,
                           BillingServiceClient billingServiceClient,
                           RabbitTemplate rabbitTemplate,
                           ObjectMapper objectMapper,
                           S3Client s3Client,
                           Ec2Client ec2Client,
                           SqsClient sqsClient,
                           SnsClient snsClient,
                           DynamoDbClient dynamoDbClient) {
        this.resourceRepository = resourceRepository;
        this.billingServiceClient = billingServiceClient;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
        this.s3Client = s3Client;
        this.ec2Client = ec2Client;
        this.sqsClient = sqsClient;
        this.snsClient = snsClient;
        this.dynamoDbClient = dynamoDbClient;
    }

    /**
     * Creates a cloud resource and deducts cost from the team's budget via Billing Service.
     * If the Feign call fails (e.g., insufficient funds), the @Transactional annotation
     * ensures the resource INSERT is rolled back.
     */
    @Transactional
    public CloudResource createResource(ResourceRequest request) {
        LOG.info("Creating resource '{}' of type '{}' for teamId={} with cost={}",
                request.getName(), request.getType(), request.getTeamId(), request.getCostPerHour());

        // 1. Build and persist the resource
        CloudResource resource = new CloudResource();
        resource.setName(request.getName());
        resource.setType(request.getType().toUpperCase());
        resource.setTeamId(request.getTeamId());
        resource.setCostPerHour(request.getCostPerHour());
        resource.setStatus("ACTIVE");

        CloudResource saved = resourceRepository.save(resource);
        LOG.info("Resource '{}' persisted with id={} — awaiting budget deduction", saved.getName(), saved.getId());

        // 2. Call Billing Service to deduct cost
        try {
            BudgetDeductionRequest deductionRequest =
                    new BudgetDeductionRequest(saved.getName(), saved.getCostPerHour());

            billingServiceClient.deductBudget(saved.getTeamId(), deductionRequest);
            LOG.info("Budget deduction successful for resource '{}', teamId={}", saved.getName(), saved.getTeamId());

        } catch (FeignException.BadRequest ex) {
            // Billing Service returned 400 (insufficient funds) — trigger rollback
            LOG.error("ROLLBACK: Insufficient funds for resource '{}' (teamId={}). " +
                      "Rolling back resource creation. Billing response: {}",
                    saved.getName(), saved.getTeamId(), ex.contentUTF8());
            throw new InsufficientFundsException(
                    "Insufficient budget for team " + saved.getTeamId() +
                    " to provision resource '" + saved.getName() + "'", ex);

        } catch (FeignException ex) {
            // Any other Feign error — also rollback
            LOG.error("ROLLBACK: Billing service call failed for resource '{}' (teamId={}). " +
                      "HTTP status={}, message={}. Rolling back resource creation.",
                    saved.getName(), saved.getTeamId(), ex.status(), ex.getMessage());
            throw new InsufficientFundsException(
                    "Billing service error while provisioning resource '" + saved.getName() + "'", ex);

        } catch (Exception ex) {
            LOG.error("ROLLBACK: Unexpected error during budget deduction for resource '{}' (teamId={}): {}",
                    saved.getName(), saved.getTeamId(), ex.getMessage(), ex);
            throw new InsufficientFundsException(
                    "Unexpected error while contacting billing service for resource '" + saved.getName() + "'", ex);
        }

        // 3. Provision real resource via AWS SDK
        try {
            if ("AWS_S3_BUCKET".equals(saved.getType())) {
                String bucketName = saved.getName().toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
                LOG.info("Provisioning S3 Bucket: {}", bucketName);
                s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
                saved.setAwsResourceId(bucketName);
            } else if ("AWS_EC2_INSTANCE".equals(saved.getType())) {
                LOG.info("Provisioning EC2 Instance for VM: {}", saved.getName());
                software.amazon.awssdk.services.ec2.model.RunInstancesRequest.Builder requestBuilder = RunInstancesRequest.builder()
                        .imageId(amiId)
                        .instanceType(InstanceType.fromValue(instanceTypeStr))
                        .minCount(1)
                        .maxCount(1);
                        
                if (subnetId != null && !subnetId.trim().isEmpty()) {
                    requestBuilder.subnetId(subnetId.trim());
                }
                if (securityGroupIds != null && !securityGroupIds.trim().isEmpty()) {
                    requestBuilder.securityGroupIds(java.util.Arrays.asList(securityGroupIds.split(",")));
                }

                RunInstancesResponse response = ec2Client.runInstances(requestBuilder.build());
                software.amazon.awssdk.services.ec2.model.Instance instance = response.instances().get(0);
                String instanceId = instance.instanceId();
                saved.setAwsResourceId(instanceId);
            } else if ("AWS_SQS_QUEUE".equals(saved.getType())) {
                String queueName = saved.getName().toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
                LOG.info("Provisioning SQS Queue: {}", queueName);
                String queueUrl = sqsClient.createQueue(CreateQueueRequest.builder().queueName(queueName).build()).queueUrl();
                saved.setAwsResourceId(queueUrl);
            } else if ("AWS_SNS_TOPIC".equals(saved.getType())) {
                String topicName = saved.getName().toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
                LOG.info("Provisioning SNS Topic: {}", topicName);
                String topicArn = snsClient.createTopic(CreateTopicRequest.builder().name(topicName).build()).topicArn();
                saved.setAwsResourceId(topicArn);
            } else if ("AWS_DYNAMODB_TABLE".equals(saved.getType())) {
                String tableName = saved.getName().toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
                LOG.info("Provisioning DynamoDB Table: {}", tableName);
                dynamoDbClient.createTable(CreateTableRequest.builder()
                        .tableName(tableName)
                        .keySchema(KeySchemaElement.builder().attributeName("id").keyType(KeyType.HASH).build())
                        .attributeDefinitions(AttributeDefinition.builder().attributeName("id").attributeType(ScalarAttributeType.S).build())
                        .billingMode(BillingMode.PAY_PER_REQUEST)
                        .build());
                saved.setAwsResourceId(tableName);
            }
            
            saved = resourceRepository.save(saved);
        } catch (Exception ex) {
            LOG.error("ROLLBACK: Failed to provision AWS resource '{}' (type={}): {}",
                    saved.getName(), saved.getType(), ex.getMessage(), ex);
            throw new RuntimeException("AWS Provisioning failed for resource '" + saved.getName() + "': " + ex.getMessage(), ex);
        }

        try {
            ActivityEvent event = new ActivityEvent("PROVISIONED", saved.getName(), saved.getTeamId());
            String jsonMessage = objectMapper.writeValueAsString(event);
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, jsonMessage);
            LOG.info("Published PROVISIONED event to RabbitMQ for '{}'", saved.getName());
        } catch (Exception e) {
            LOG.error("Failed to publish RabbitMQ event", e);
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public Page<CloudResource> getAllResources(Pageable pageable) {
        return resourceRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public CloudResource getResourceById(Long id) {
        return resourceRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Resource not found with id: " + id));
    }

    @Transactional
    public CloudResource updateResource(Long id, ResourceRequest request) {
        CloudResource resource = getResourceById(id);
        resource.setName(request.getName());
        resource.setType(request.getType().toUpperCase());
        resource.setTeamId(request.getTeamId());
        resource.setCostPerHour(request.getCostPerHour());
        LOG.info("Updated resource id={}", id);
        return resourceRepository.save(resource);
    }

    @Transactional
    public CloudResource terminateResource(Long id) {
        CloudResource resource = getResourceById(id);
        resource.setStatus("TERMINATED");
        LOG.info("Terminated resource id={}, name='{}'", id, resource.getName());
        CloudResource saved = resourceRepository.save(resource);

        // Terminate real resource via AWS SDK
        try {
            if (saved.getAwsResourceId() != null) {
                if ("AWS_S3_BUCKET".equals(saved.getType())) {
                    LOG.info("AWS SDK: Emptying and Deleting S3 Bucket: {}", saved.getAwsResourceId());
                    try {
                        software.amazon.awssdk.services.s3.model.ListObjectsV2Response listRes = 
                                s3Client.listObjectsV2(software.amazon.awssdk.services.s3.model.ListObjectsV2Request.builder()
                                        .bucket(saved.getAwsResourceId()).build());
                        for (software.amazon.awssdk.services.s3.model.S3Object object : listRes.contents()) {
                            s3Client.deleteObject(software.amazon.awssdk.services.s3.model.DeleteObjectRequest.builder()
                                    .bucket(saved.getAwsResourceId())
                                    .key(object.key())
                                    .build());
                        }
                        s3Client.deleteBucket(DeleteBucketRequest.builder().bucket(saved.getAwsResourceId()).build());
                    } catch (Exception s3Ex) {
                        LOG.warn("Failed to delete S3 bucket contents/bucket: {}", s3Ex.getMessage());
                    }
                } else if ("AWS_EC2_INSTANCE".equals(saved.getType())) {
                    LOG.info("AWS SDK: Terminating EC2 Instance: {}", saved.getAwsResourceId());
                    ec2Client.terminateInstances(TerminateInstancesRequest.builder()
                            .instanceIds(saved.getAwsResourceId()).build());
                } else if ("AWS_SQS_QUEUE".equals(saved.getType())) {
                    LOG.info("AWS SDK: Deleting SQS Queue: {}", saved.getAwsResourceId());
                    sqsClient.deleteQueue(DeleteQueueRequest.builder().queueUrl(saved.getAwsResourceId()).build());
                } else if ("AWS_SNS_TOPIC".equals(saved.getType())) {
                    LOG.info("AWS SDK: Deleting SNS Topic: {}", saved.getAwsResourceId());
                    snsClient.deleteTopic(DeleteTopicRequest.builder().topicArn(saved.getAwsResourceId()).build());
                } else if ("AWS_DYNAMODB_TABLE".equals(saved.getType())) {
                    LOG.info("AWS SDK: Deleting DynamoDB Table: {}", saved.getAwsResourceId());
                    dynamoDbClient.deleteTable(DeleteTableRequest.builder().tableName(saved.getAwsResourceId()).build());
                }
            } else {
                LOG.warn("Cannot terminate AWS resource. No awsResourceId saved for resource '{}'", saved.getName());
            }
        } catch (Exception ex) {
            LOG.error("Failed to terminate AWS resource '{}' (type={}): {}",
                    saved.getName(), saved.getType(), ex.getMessage(), ex);
            // We won't rollback DB on termination failure for this POC.
        }

        try {
            ActivityEvent event = new ActivityEvent("TERMINATED", saved.getName(), saved.getTeamId());
            String jsonMessage = objectMapper.writeValueAsString(event);
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, jsonMessage);
            LOG.info("Published TERMINATED event to RabbitMQ for '{}'", saved.getName());
        } catch (Exception e) {
            LOG.error("Failed to publish RabbitMQ event", e);
        }

        return saved;
    }
}
