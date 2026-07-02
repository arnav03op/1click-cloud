package com.poc.resource.provider;

import com.poc.resource.entity.CloudResource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.AttributeDefinition;
import software.amazon.awssdk.services.dynamodb.model.BillingMode;
import software.amazon.awssdk.services.dynamodb.model.CreateTableRequest;
import software.amazon.awssdk.services.dynamodb.model.DeleteTableRequest;
import software.amazon.awssdk.services.dynamodb.model.KeySchemaElement;
import software.amazon.awssdk.services.dynamodb.model.KeyType;
import software.amazon.awssdk.services.dynamodb.model.ScalarAttributeType;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.ec2.model.InstanceType;
import software.amazon.awssdk.services.ec2.model.RunInstancesRequest;
import software.amazon.awssdk.services.ec2.model.RunInstancesResponse;
import software.amazon.awssdk.services.ec2.model.StartInstancesRequest;
import software.amazon.awssdk.services.ec2.model.StopInstancesRequest;
import software.amazon.awssdk.services.ec2.model.TerminateInstancesRequest;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.BucketVersioningStatus;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.DeleteBucketRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.PublicAccessBlockConfiguration;
import software.amazon.awssdk.services.s3.model.PutBucketVersioningRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutPublicAccessBlockRequest;
import software.amazon.awssdk.services.s3.model.VersioningConfiguration;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.CreateTopicRequest;
import software.amazon.awssdk.services.sns.model.DeleteTopicRequest;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.CreateQueueRequest;
import software.amazon.awssdk.services.sqs.model.DeleteQueueRequest;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * AWS implementation of {@link CloudProvider}. All logic here was extracted verbatim
 * from the former inline AWS SDK code in {@code ResourceService}.
 */
@Component
public class AwsCloudProvider implements CloudProvider {

    private static final Logger LOG = LoggerFactory.getLogger(AwsCloudProvider.class);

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

    public AwsCloudProvider(S3Client s3Client,
                            Ec2Client ec2Client,
                            SqsClient sqsClient,
                            SnsClient snsClient,
                            DynamoDbClient dynamoDbClient) {
        this.s3Client = s3Client;
        this.ec2Client = ec2Client;
        this.sqsClient = sqsClient;
        this.snsClient = snsClient;
        this.dynamoDbClient = dynamoDbClient;
    }

    @Override
    public String getProviderName() {
        return "AWS";
    }

    @Override
    public boolean supportsChaos(String type) {
        return "AWS_EC2_INSTANCE".equals(type);
    }

    @Override
    public ProvisionResult provision(String type, String name, Map<String, String> configs) {
        String resourceId;
        if ("AWS_S3_BUCKET".equals(type)) {
            String bucketName = name.toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
            LOG.info("Provisioning S3 Bucket: {}", bucketName);
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());

            // Apply advanced S3 configurations if provided
            if (configs != null) {
                if ("true".equals(configs.get("enableVersioning"))) {
                    LOG.info("Enabling versioning on S3 bucket: {}", bucketName);
                    s3Client.putBucketVersioning(PutBucketVersioningRequest.builder()
                            .bucket(bucketName)
                            .versioningConfiguration(VersioningConfiguration.builder()
                                    .status(BucketVersioningStatus.ENABLED)
                                    .build())
                            .build());
                }
                if ("true".equals(configs.get("blockPublicAccess"))) {
                    LOG.info("Blocking public access on S3 bucket: {}", bucketName);
                    s3Client.putPublicAccessBlock(PutPublicAccessBlockRequest.builder()
                            .bucket(bucketName)
                            .publicAccessBlockConfiguration(PublicAccessBlockConfiguration.builder()
                                    .blockPublicAcls(true)
                                    .ignorePublicAcls(true)
                                    .blockPublicPolicy(true)
                                    .restrictPublicBuckets(true)
                                    .build())
                            .build());
                }
            }
            resourceId = bucketName;
        } else if ("AWS_EC2_INSTANCE".equals(type)) {
            // Use advanced configuration if provided, otherwise fall back to application.yml default
            String finalInstanceType = instanceTypeStr;
            if (configs != null && configs.containsKey("instanceType")) {
                finalInstanceType = configs.get("instanceType");
                LOG.info("Using advanced configuration: instanceType={}", finalInstanceType);
            }

            LOG.info("Provisioning EC2 Instance for VM: {} (instanceType={})", name, finalInstanceType);
            RunInstancesRequest.Builder requestBuilder = RunInstancesRequest.builder()
                    .imageId(amiId)
                    .instanceType(InstanceType.fromValue(finalInstanceType))
                    .minCount(1)
                    .maxCount(1);

            if (subnetId != null && !subnetId.trim().isEmpty()) {
                requestBuilder.subnetId(subnetId.trim());
            }
            if (securityGroupIds != null && !securityGroupIds.trim().isEmpty()) {
                requestBuilder.securityGroupIds(Arrays.asList(securityGroupIds.split(",")));
            }

            RunInstancesResponse response = ec2Client.runInstances(requestBuilder.build());
            resourceId = response.instances().get(0).instanceId();
        } else if ("AWS_SQS_QUEUE".equals(type)) {
            String queueName = name.toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
            LOG.info("Provisioning SQS Queue: {}", queueName);
            resourceId = sqsClient.createQueue(CreateQueueRequest.builder().queueName(queueName).build()).queueUrl();
        } else if ("AWS_SNS_TOPIC".equals(type)) {
            String topicName = name.toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
            LOG.info("Provisioning SNS Topic: {}", topicName);
            resourceId = snsClient.createTopic(CreateTopicRequest.builder().name(topicName).build()).topicArn();
        } else if ("AWS_DYNAMODB_TABLE".equals(type)) {
            String tableName = name.toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
            LOG.info("Provisioning DynamoDB Table: {}", tableName);
            dynamoDbClient.createTable(CreateTableRequest.builder()
                    .tableName(tableName)
                    .keySchema(KeySchemaElement.builder().attributeName("id").keyType(KeyType.HASH).build())
                    .attributeDefinitions(AttributeDefinition.builder().attributeName("id").attributeType(ScalarAttributeType.S).build())
                    .billingMode(BillingMode.PAY_PER_REQUEST)
                    .build());
            resourceId = tableName;
        } else if ("AWS_EKS_CLUSTER".equals(type)) {
            String clusterName = name.toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
            String k8sVersion = (configs != null) ? configs.getOrDefault("kubernetesVersion", "1.30") : "1.30";
            String nodeCount = (configs != null) ? configs.getOrDefault("nodeCount", "2") : "2";
            String nodeType = (configs != null) ? configs.getOrDefault("nodeMachineType", "t3.medium") : "t3.medium";
            // EKS requires VPC/subnet/IAM wiring and is not available on LocalStack's free tier,
            // so the managed control plane + default node group are simulated in the DB.
            LOG.warn("Simulating EKS cluster '{}' (k8sVersion={}, nodeCount={}, nodeType={}). "
                    + "No real EKS control plane created (requires LocalStack Pro / real AWS).",
                    clusterName, k8sVersion, nodeCount, nodeType);
            resourceId = clusterName;
        } else {
            throw new IllegalArgumentException("Unsupported AWS resource type: " + type);
        }
        return new ProvisionResult(resourceId, getProviderName());
    }

    @Override
    public void terminate(String type, String cloudResourceId) {
        if (cloudResourceId == null) {
            LOG.warn("Cannot terminate AWS resource. No cloudResourceId provided for type '{}'", type);
            return;
        }
        if ("AWS_S3_BUCKET".equals(type)) {
            LOG.info("AWS SDK: Emptying and Deleting S3 Bucket: {}", cloudResourceId);
            try {
                // Step 1: Delete all regular objects
                software.amazon.awssdk.services.s3.model.ListObjectsV2Response listRes =
                        s3Client.listObjectsV2(software.amazon.awssdk.services.s3.model.ListObjectsV2Request.builder()
                                .bucket(cloudResourceId).build());
                if (listRes.contents() != null) {
                    for (software.amazon.awssdk.services.s3.model.S3Object object : listRes.contents()) {
                        s3Client.deleteObject(DeleteObjectRequest.builder()
                                .bucket(cloudResourceId)
                                .key(object.key())
                                .build());
                    }
                }

                // Step 2: Delete all versioned objects and delete markers (required for versioned buckets)
                try {
                    software.amazon.awssdk.services.s3.model.ListObjectVersionsResponse versionsRes =
                            s3Client.listObjectVersions(software.amazon.awssdk.services.s3.model.ListObjectVersionsRequest.builder()
                                    .bucket(cloudResourceId).build());
                    if (versionsRes.versions() != null) {
                        for (software.amazon.awssdk.services.s3.model.ObjectVersion version : versionsRes.versions()) {
                            s3Client.deleteObject(DeleteObjectRequest.builder()
                                    .bucket(cloudResourceId)
                                    .key(version.key())
                                    .versionId(version.versionId())
                                    .build());
                        }
                    }
                    if (versionsRes.deleteMarkers() != null) {
                        for (software.amazon.awssdk.services.s3.model.DeleteMarkerEntry marker : versionsRes.deleteMarkers()) {
                            s3Client.deleteObject(DeleteObjectRequest.builder()
                                    .bucket(cloudResourceId)
                                    .key(marker.key())
                                    .versionId(marker.versionId())
                                    .build());
                        }
                    }
                } catch (Exception versionEx) {
                    LOG.warn("Could not list/delete object versions (bucket may not have versioning): {}", versionEx.getMessage());
                }

                // Step 3: Now delete the empty bucket
                s3Client.deleteBucket(DeleteBucketRequest.builder().bucket(cloudResourceId).build());
                LOG.info("Successfully deleted S3 bucket: {}", cloudResourceId);
            } catch (Exception s3Ex) {
                LOG.warn("Failed to delete S3 bucket contents/bucket: {}", s3Ex.getMessage());
            }
        } else if ("AWS_EC2_INSTANCE".equals(type)) {
            LOG.info("AWS SDK: Terminating EC2 Instance: {}", cloudResourceId);
            ec2Client.terminateInstances(TerminateInstancesRequest.builder()
                    .instanceIds(cloudResourceId).build());
        } else if ("AWS_SQS_QUEUE".equals(type)) {
            LOG.info("AWS SDK: Deleting SQS Queue: {}", cloudResourceId);
            sqsClient.deleteQueue(DeleteQueueRequest.builder().queueUrl(cloudResourceId).build());
        } else if ("AWS_SNS_TOPIC".equals(type)) {
            LOG.info("AWS SDK: Deleting SNS Topic: {}", cloudResourceId);
            snsClient.deleteTopic(DeleteTopicRequest.builder().topicArn(cloudResourceId).build());
        } else if ("AWS_DYNAMODB_TABLE".equals(type)) {
            LOG.info("AWS SDK: Deleting DynamoDB Table: {}", cloudResourceId);
            dynamoDbClient.deleteTable(DeleteTableRequest.builder().tableName(cloudResourceId).build());
        } else if ("AWS_EKS_CLUSTER".equals(type)) {
            LOG.warn("Simulating deletion of EKS cluster '{}'. No real EKS call made.", cloudResourceId);
        }
    }

    @Override
    public void simulateOutage(String type, String cloudResourceId) {
        if (cloudResourceId != null) {
            ec2Client.stopInstances(StopInstancesRequest.builder()
                    .instanceIds(cloudResourceId).build());
            LOG.info("Chaos Monkey: Stopped EC2 instance ({})", cloudResourceId);
        } else {
            LOG.warn("Chaos Monkey: No AWS resource ID, simulating outage in DB only.");
        }
    }

    @Override
    public void recover(String type, String cloudResourceId) {
        if (cloudResourceId != null) {
            ec2Client.startInstances(StartInstancesRequest.builder()
                    .instanceIds(cloudResourceId).build());
            LOG.info("Recovery: Started EC2 instance ({})", cloudResourceId);
        } else {
            LOG.warn("Recovery: No AWS resource ID, recovering in DB only.");
        }
    }

    @Override
    public Map<String, Object> healthCheck(String type, String cloudResourceId) {
        Map<String, Object> result = new LinkedHashMap<>();
        List<Map<String, String>> checks = new ArrayList<>();
        boolean allPassed = true;

        switch (type) {
            case "AWS_S3_BUCKET" -> {
                // Check 1: Bucket exists
                try {
                    s3Client.headBucket(HeadBucketRequest.builder().bucket(cloudResourceId).build());
                    checks.add(Map.of("test", "Bucket Exists", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Bucket Exists", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                    break;
                }

                // Check 2: Write test
                String probeKey = ".health-check/probe-" + System.currentTimeMillis() + ".txt";
                try {
                    s3Client.putObject(
                            PutObjectRequest.builder().bucket(cloudResourceId).key(probeKey).contentType("text/plain").build(),
                            RequestBody.fromString("health-check-ping")
                    );
                    checks.add(Map.of("test", "Write Test (PutObject)", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Write Test (PutObject)", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                    break;
                }

                // Check 3: Read test
                try {
                    s3Client.getObject(GetObjectRequest.builder().bucket(cloudResourceId).key(probeKey).build()).close();
                    checks.add(Map.of("test", "Read Test (GetObject)", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Read Test (GetObject)", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                }

                // Check 4: Cleanup
                try {
                    s3Client.deleteObject(DeleteObjectRequest.builder().bucket(cloudResourceId).key(probeKey).build());
                    checks.add(Map.of("test", "Delete Test (Cleanup)", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Delete Test (Cleanup)", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                }
            }
            case "AWS_EC2_INSTANCE" -> {
                try {
                    var describeRes = ec2Client.describeInstances(
                            software.amazon.awssdk.services.ec2.model.DescribeInstancesRequest.builder()
                                    .instanceIds(cloudResourceId).build()
                    );
                    var instances = describeRes.reservations().stream()
                            .flatMap(r -> r.instances().stream())
                            .filter(i -> i.instanceId().equals(cloudResourceId))
                            .toList();
                    if (!instances.isEmpty()) {
                        String state = instances.get(0).state().nameAsString();
                        checks.add(Map.of("test", "Instance State", "status", "PASS", "detail", state));
                    } else {
                        checks.add(Map.of("test", "Instance State", "status", "FAIL", "error", "Instance not found"));
                        allPassed = false;
                    }
                } catch (Exception e) {
                    checks.add(Map.of("test", "Instance State", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                }
            }
            case "AWS_SQS_QUEUE" -> {
                try {
                    sqsClient.getQueueAttributes(
                            software.amazon.awssdk.services.sqs.model.GetQueueAttributesRequest.builder()
                                    .queueUrl(cloudResourceId)
                                    .attributeNamesWithStrings("QueueArn")
                                    .build()
                    );
                    checks.add(Map.of("test", "Queue Reachable", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Queue Reachable", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                }
            }
            case "AWS_SNS_TOPIC" -> {
                try {
                    snsClient.getTopicAttributes(
                            software.amazon.awssdk.services.sns.model.GetTopicAttributesRequest.builder()
                                    .topicArn(cloudResourceId).build()
                    );
                    checks.add(Map.of("test", "Topic Reachable", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Topic Reachable", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                }
            }
            case "AWS_DYNAMODB_TABLE" -> {
                try {
                    dynamoDbClient.describeTable(
                            software.amazon.awssdk.services.dynamodb.model.DescribeTableRequest.builder()
                                    .tableName(cloudResourceId).build()
                    );
                    checks.add(Map.of("test", "Table Reachable", "status", "PASS"));
                } catch (Exception e) {
                    checks.add(Map.of("test", "Table Reachable", "status", "FAIL", "error", String.valueOf(e.getMessage())));
                    allPassed = false;
                }
            }
            case "AWS_EKS_CLUSTER" -> {
                // EKS control plane is simulated locally; report the expected ACTIVE state.
                checks.add(Map.of("test", "Cluster State", "status", "PASS", "detail", "ACTIVE (simulated)"));
            }
            default -> checks.add(Map.of("test", "Unsupported Type", "status", "SKIP"));
        }

        result.put("healthy", allPassed);
        result.put("checks", checks);
        return result;
    }

    @Override
    public String generateTerraform(CloudResource resource) {
        String awsId = resource.getCloudResourceId();
        String name = resource.getName();
        long teamId = resource.getTeamId();
        String type = resource.getType();

        StringBuilder tf = new StringBuilder();
        tf.append("# ============================================================\n");
        tf.append("# Generated by 1Click Cloud Portal\n");
        tf.append("# Resource: ").append(name).append(" (ID: ").append(resource.getId()).append(")\n");
        tf.append("# Type: ").append(type).append(" | Team: ").append(teamId).append("\n");
        tf.append("# ============================================================\n\n");
        tf.append("terraform {\n");
        tf.append("  required_providers {\n");
        tf.append("    aws = {\n");
        tf.append("      source  = \"hashicorp/aws\"\n");
        tf.append("      version = \"~> 5.0\"\n");
        tf.append("    }\n");
        tf.append("  }\n");
        tf.append("}\n\n");
        tf.append("provider \"aws\" {\n");
        tf.append("  region = \"us-east-1\"\n");
        tf.append("}\n\n");

        switch (type) {
            case "AWS_S3_BUCKET" -> {
                String bucketId = (awsId != null) ? awsId : name.toLowerCase().replaceAll("[^a-z0-9\\-]", "-");
                tf.append("resource \"aws_s3_bucket\" \"this\" {\n");
                tf.append("  bucket = \"").append(bucketId).append("\"\n\n");
                tf.append("  tags = {\n");
                tf.append("    Name        = \"").append(name).append("\"\n");
                tf.append("    Environment = \"POC\"\n");
                tf.append("    ManagedBy   = \"1ClickCloud\"\n");
                tf.append("    TeamId      = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("resource \"aws_s3_bucket_versioning\" \"this\" {\n");
                tf.append("  bucket = aws_s3_bucket.this.id\n");
                tf.append("  versioning_configuration {\n");
                tf.append("    status = \"Enabled\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("resource \"aws_s3_bucket_server_side_encryption_configuration\" \"this\" {\n");
                tf.append("  bucket = aws_s3_bucket.this.id\n");
                tf.append("  rule {\n");
                tf.append("    apply_server_side_encryption_by_default {\n");
                tf.append("      sse_algorithm = \"AES256\"\n");
                tf.append("    }\n");
                tf.append("  }\n");
                tf.append("}\n");
            }
            case "AWS_EC2_INSTANCE" -> {
                tf.append("resource \"aws_instance\" \"this\" {\n");
                tf.append("  ami           = \"ami-0c55b159cbfafe1f0\" # Amazon Linux 2 (us-east-1)\n");
                tf.append("  instance_type = \"t3.micro\"\n\n");
                if (awsId != null) {
                    tf.append("  # Existing AWS Instance ID: ").append(awsId).append("\n\n");
                }
                tf.append("  tags = {\n");
                tf.append("    Name        = \"").append(name).append("\"\n");
                tf.append("    Environment = \"POC\"\n");
                tf.append("    ManagedBy   = \"1ClickCloud\"\n");
                tf.append("    TeamId      = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("output \"instance_id\" {\n");
                tf.append("  value = aws_instance.this.id\n");
                tf.append("}\n\n");
                tf.append("output \"public_ip\" {\n");
                tf.append("  value = aws_instance.this.public_ip\n");
                tf.append("}\n");
            }
            case "AWS_SQS_QUEUE" -> {
                String queueName = (awsId != null) ? awsId.substring(awsId.lastIndexOf('/') + 1) : name;
                tf.append("resource \"aws_sqs_queue\" \"this\" {\n");
                tf.append("  name                      = \"").append(queueName).append("\"\n");
                tf.append("  message_retention_seconds = 86400\n");
                tf.append("  visibility_timeout_seconds = 30\n\n");
                tf.append("  tags = {\n");
                tf.append("    Name      = \"").append(name).append("\"\n");
                tf.append("    ManagedBy = \"1ClickCloud\"\n");
                tf.append("    TeamId    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("output \"queue_url\" {\n");
                tf.append("  value = aws_sqs_queue.this.url\n");
                tf.append("}\n");
            }
            case "AWS_SNS_TOPIC" -> {
                tf.append("resource \"aws_sns_topic\" \"this\" {\n");
                tf.append("  name = \"").append(name).append("\"\n\n");
                tf.append("  tags = {\n");
                tf.append("    Name      = \"").append(name).append("\"\n");
                tf.append("    ManagedBy = \"1ClickCloud\"\n");
                tf.append("    TeamId    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("output \"topic_arn\" {\n");
                tf.append("  value = aws_sns_topic.this.arn\n");
                tf.append("}\n");
            }
            case "AWS_DYNAMODB_TABLE" -> {
                String tableName = (awsId != null) ? awsId : name;
                tf.append("resource \"aws_dynamodb_table\" \"this\" {\n");
                tf.append("  name           = \"").append(tableName).append("\"\n");
                tf.append("  billing_mode   = \"PAY_PER_REQUEST\"\n");
                tf.append("  hash_key       = \"id\"\n\n");
                tf.append("  attribute {\n");
                tf.append("    name = \"id\"\n");
                tf.append("    type = \"S\"\n");
                tf.append("  }\n\n");
                tf.append("  tags = {\n");
                tf.append("    Name      = \"").append(name).append("\"\n");
                tf.append("    ManagedBy = \"1ClickCloud\"\n");
                tf.append("    TeamId    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("output \"table_name\" {\n");
                tf.append("  value = aws_dynamodb_table.this.name\n");
                tf.append("}\n");
            }
            case "AWS_EKS_CLUSTER" -> {
                String clusterName = (awsId != null) ? awsId : name.toLowerCase().replaceAll("[^a-z0-9\\-]", "-");
                tf.append("resource \"aws_iam_role\" \"eks_cluster\" {\n");
                tf.append("  name = \"").append(clusterName).append("-cluster-role\"\n");
                tf.append("  assume_role_policy = jsonencode({\n");
                tf.append("    Version = \"2012-10-17\"\n");
                tf.append("    Statement = [{\n");
                tf.append("      Action    = \"sts:AssumeRole\"\n");
                tf.append("      Effect    = \"Allow\"\n");
                tf.append("      Principal = { Service = \"eks.amazonaws.com\" }\n");
                tf.append("    }]\n");
                tf.append("  })\n");
                tf.append("}\n\n");
                tf.append("resource \"aws_eks_cluster\" \"this\" {\n");
                tf.append("  name     = \"").append(clusterName).append("\"\n");
                tf.append("  version  = \"1.30\"\n");
                tf.append("  role_arn = aws_iam_role.eks_cluster.arn\n\n");
                tf.append("  vpc_config {\n");
                tf.append("    subnet_ids = var.subnet_ids\n");
                tf.append("  }\n\n");
                tf.append("  tags = {\n");
                tf.append("    Name      = \"").append(name).append("\"\n");
                tf.append("    ManagedBy = \"1ClickCloud\"\n");
                tf.append("    TeamId    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("resource \"aws_eks_node_group\" \"this\" {\n");
                tf.append("  cluster_name    = aws_eks_cluster.this.name\n");
                tf.append("  node_group_name = \"").append(clusterName).append("-nodes\"\n");
                tf.append("  node_role_arn   = aws_iam_role.eks_cluster.arn\n");
                tf.append("  subnet_ids      = var.subnet_ids\n");
                tf.append("  instance_types  = [\"t3.medium\"]\n\n");
                tf.append("  scaling_config {\n");
                tf.append("    desired_size = 2\n");
                tf.append("    max_size     = 3\n");
                tf.append("    min_size     = 1\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("variable \"subnet_ids\" {\n");
                tf.append("  type    = list(string)\n");
                tf.append("  default = []\n");
                tf.append("}\n\n");
                tf.append("output \"cluster_endpoint\" {\n");
                tf.append("  value = aws_eks_cluster.this.endpoint\n");
                tf.append("}\n");
            }
            default -> tf.append("# Terraform generation not yet supported for type: ").append(type).append("\n");
        }

        return tf.toString();
    }

    @Override
    public void seedWithMockData(String type, String cloudResourceId) {
        if (!"AWS_S3_BUCKET".equals(type)) {
            return; // Only S3 buckets support auto-seed
        }
        String bucketName = cloudResourceId;
        LOG.info("Auto-seeding mock data into S3 bucket: {}", bucketName);
        try {
            // 1. Sample users JSON
            String usersJson = "[" +
                    "{\"id\":1,\"name\":\"Alice Johnson\",\"email\":\"alice@example.com\",\"role\":\"admin\"}," +
                    "{\"id\":2,\"name\":\"Bob Smith\",\"email\":\"bob@example.com\",\"role\":\"developer\"}," +
                    "{\"id\":3,\"name\":\"Carol Davis\",\"email\":\"carol@example.com\",\"role\":\"tester\"}," +
                    "{\"id\":4,\"name\":\"Dave Wilson\",\"email\":\"dave@example.com\",\"role\":\"devops\"}," +
                    "{\"id\":5,\"name\":\"Eva Martinez\",\"email\":\"eva@example.com\",\"role\":\"manager\"}" +
                    "]";
            s3Client.putObject(
                    PutObjectRequest.builder().bucket(bucketName).key("mock-data/sample-users.json").contentType("application/json").build(),
                    RequestBody.fromString(usersJson)
            );
            LOG.info("Seeded: mock-data/sample-users.json");

            // 2. Test configuration JSON
            String configJson = "{" +
                    "\"appName\":\"1Click-TestApp\"," +
                    "\"version\":\"2.1.0\"," +
                    "\"environment\":\"staging\"," +
                    "\"features\":{\"darkMode\":true,\"notifications\":true,\"analytics\":false}," +
                    "\"database\":{\"host\":\"db.example.com\",\"port\":5432,\"name\":\"testdb\"}" +
                    "}";
            s3Client.putObject(
                    PutObjectRequest.builder().bucket(bucketName).key("mock-data/test-config.json").contentType("application/json").build(),
                    RequestBody.fromString(configJson)
            );
            LOG.info("Seeded: mock-data/test-config.json");

            // 3. Mock invoice CSV
            String invoiceCsv = "invoice_id,customer,amount,currency,date,status\n" +
                    "INV-001,Acme Corp,1500.00,USD,2025-01-15,PAID\n" +
                    "INV-002,Global Tech,3200.50,USD,2025-02-20,PENDING\n" +
                    "INV-003,StartupXYZ,750.00,USD,2025-03-10,PAID\n" +
                    "INV-004,CloudNine Inc,4800.75,USD,2025-04-05,OVERDUE\n" +
                    "INV-005,DataFlow Ltd,2100.00,USD,2025-05-18,PAID";
            s3Client.putObject(
                    PutObjectRequest.builder().bucket(bucketName).key("mock-data/dummy-invoice.csv").contentType("text/csv").build(),
                    RequestBody.fromString(invoiceCsv)
            );
            LOG.info("Seeded: mock-data/dummy-invoice.csv");

            LOG.info("Successfully seeded 3 mock data files into bucket: {}", bucketName);
        } catch (Exception e) {
            LOG.warn("Auto-seed failed for bucket '{}' (non-fatal): {}", bucketName, e.getMessage());
        }
    }
}
