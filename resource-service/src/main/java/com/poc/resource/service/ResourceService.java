package com.poc.resource.service;

import com.poc.resource.dto.BudgetDeductionRequest;
import com.poc.resource.dto.ResourceRequest;
import com.poc.resource.entity.CloudResource;
import com.poc.resource.exception.InsufficientFundsException;
import com.poc.resource.feign.BillingServiceClient;
import com.poc.resource.provider.CloudProvider;
import com.poc.resource.provider.CloudProviderFactory;
import com.poc.resource.provider.ProvisionResult;
import com.poc.resource.repository.CloudResourceRepository;
import feign.FeignException;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.resource.config.RabbitMQConfig;
import com.poc.resource.model.ActivityEvent;

@Service
public class ResourceService {

    private static final Logger LOG = LoggerFactory.getLogger(ResourceService.class);

    private final CloudResourceRepository resourceRepository;
    private final BillingServiceClient billingServiceClient;
    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;
    private final CloudProviderFactory cloudProviderFactory;

    public ResourceService(CloudResourceRepository resourceRepository,
                           BillingServiceClient billingServiceClient,
                           RabbitTemplate rabbitTemplate,
                           ObjectMapper objectMapper,
                           CloudProviderFactory cloudProviderFactory) {
        this.resourceRepository = resourceRepository;
        this.billingServiceClient = billingServiceClient;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
        this.cloudProviderFactory = cloudProviderFactory;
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

        // 3. Provision real resource via the correct cloud provider
        try {
            CloudProvider provider = cloudProviderFactory.getProvider(saved.getType());
            ProvisionResult result = provider.provision(
                    saved.getType(), saved.getName(), request.getConfigurations());
            saved.setCloudResourceId(result.resourceId());
            saved.setCloudProvider(result.providerName());

            // Auto-seed mock data if requested
            if (Boolean.TRUE.equals(request.getAutoSeed())) {
                provider.seedWithMockData(saved.getType(), result.resourceId());
            }

            saved = resourceRepository.save(saved);
        } catch (Exception ex) {
            LOG.error("ROLLBACK: Failed to provision resource '{}' (type={}): {}",
                    saved.getName(), saved.getType(), ex.getMessage(), ex);
            throw new RuntimeException("Provisioning failed for resource '" + saved.getName() + "': " + ex.getMessage(), ex);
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
    public Page<CloudResource> getResourcesByStatus(String status, Pageable pageable) {
        return resourceRepository.findByStatus(status, pageable);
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

        // Terminate real resource via the correct cloud provider
        try {
            if (saved.getCloudResourceId() != null) {
                CloudProvider provider = cloudProviderFactory.getProvider(saved.getType());
                provider.terminate(saved.getType(), saved.getCloudResourceId());
            } else {
                LOG.warn("Cannot terminate cloud resource. No cloudResourceId saved for resource '{}'", saved.getName());
            }
        } catch (Exception ex) {
            LOG.error("Failed to terminate cloud resource '{}' (type={}): {}",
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

    /**
     * Chaos Engineering: Simulate an outage by stopping the underlying compute instance.
     * This is a safe, recoverable operation — the instance is stopped, not terminated.
     */
    @Transactional
    public CloudResource simulateOutage(Long id) {
        CloudResource resource = getResourceById(id);
        CloudProvider provider = cloudProviderFactory.getProvider(resource.getType());
        if (!provider.supportsChaos(resource.getType())) {
            throw new IllegalArgumentException("Chaos Engineering is not supported for " + resource.getType());
        }
        if (!"ACTIVE".equals(resource.getStatus())) {
            throw new IllegalStateException("Resource must be ACTIVE to simulate an outage. Current status: " + resource.getStatus());
        }

        // Stop the instance via the provider (safe — preserves data)
        try {
            provider.simulateOutage(resource.getType(), resource.getCloudResourceId());
        } catch (Exception ex) {
            LOG.error("Chaos Monkey: Failed to stop instance '{}': {}", resource.getName(), ex.getMessage());
            throw new RuntimeException("Failed to stop instance: " + ex.getMessage(), ex);
        }

        resource.setStatus("OUTAGE_SIMULATED");
        CloudResource saved = resourceRepository.save(resource);

        try {
            ActivityEvent event = new ActivityEvent("OUTAGE_SIMULATED", saved.getName(), saved.getTeamId());
            String jsonMessage = objectMapper.writeValueAsString(event);
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, jsonMessage);
            LOG.info("Published OUTAGE_SIMULATED event to RabbitMQ for '{}'", saved.getName());
        } catch (Exception e) {
            LOG.error("Failed to publish RabbitMQ event", e);
        }

        return saved;
    }

    /**
     * Chaos Engineering: Recover an instance from a simulated outage.
     * Starts the stopped instance and restores ACTIVE status.
     */
    @Transactional
    public CloudResource recoverResource(Long id) {
        CloudResource resource = getResourceById(id);
        if (!"OUTAGE_SIMULATED".equals(resource.getStatus())) {
            throw new IllegalStateException("Resource must be in OUTAGE_SIMULATED state to recover. Current status: " + resource.getStatus());
        }

        // Start the instance via the provider
        try {
            CloudProvider provider = cloudProviderFactory.getProvider(resource.getType());
            provider.recover(resource.getType(), resource.getCloudResourceId());
        } catch (Exception ex) {
            LOG.error("Recovery: Failed to start instance '{}': {}", resource.getName(), ex.getMessage());
            throw new RuntimeException("Failed to start instance: " + ex.getMessage(), ex);
        }

        resource.setStatus("ACTIVE");
        CloudResource saved = resourceRepository.save(resource);

        try {
            ActivityEvent event = new ActivityEvent("RECOVERED", saved.getName(), saved.getTeamId());
            String jsonMessage = objectMapper.writeValueAsString(event);
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, jsonMessage);
            LOG.info("Published RECOVERED event to RabbitMQ for '{}'", saved.getName());
        } catch (Exception e) {
            LOG.error("Failed to publish RabbitMQ event", e);
        }

        return saved;
    }

    /**
     * Generates production-ready HashiCorp Terraform HCL code for a given resource.
     * This is a read-only operation — no cloud calls are made. Delegates to the
     * provider so AWS emits {@code hashicorp/aws} blocks and GCP emits {@code hashicorp/google}.
     */
    public java.util.Map<String, String> generateTerraform(Long id) {
        CloudResource resource = getResourceById(id);
        CloudProvider provider = cloudProviderFactory.getProvider(resource.getType());
        String code = provider.generateTerraform(resource);

        java.util.Map<String, String> result = new java.util.LinkedHashMap<>();
        result.put("code", code);
        result.put("filename", resource.getName().toLowerCase().replaceAll("[^a-z0-9]", "_") + "_main.tf");
        result.put("resourceName", resource.getName());
        result.put("resourceType", resource.getType());
        LOG.info("Terraform code generated for resource id={}, type={}", id, resource.getType());
        return result;
    }

    /**
     * Performs a live infrastructure health check on the underlying cloud resource.
     * The provider runs the type-specific probes; this method wraps the outcome with
     * metadata (status, timing, message).
     */
    public java.util.Map<String, Object> checkResourceHealth(Long id) {
        CloudResource resource = getResourceById(id);
        java.util.Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("resourceId", resource.getId());
        result.put("resourceName", resource.getName());
        result.put("resourceType", resource.getType());
        result.put("dbStatus", resource.getStatus());

        if (!"ACTIVE".equals(resource.getStatus())) {
            result.put("healthy", false);
            result.put("message", "Resource is not ACTIVE (status: " + resource.getStatus() + ")");
            return result;
        }

        String cloudId = resource.getCloudResourceId();
        if (cloudId == null || cloudId.isBlank()) {
            result.put("healthy", false);
            result.put("message", "No cloud resource ID stored. Cannot verify infrastructure.");
            return result;
        }

        long startTime = System.currentTimeMillis();
        boolean allPassed = false;
        Object checks = java.util.Collections.emptyList();
        try {
            CloudProvider provider = cloudProviderFactory.getProvider(resource.getType());
            java.util.Map<String, Object> probe = provider.healthCheck(resource.getType(), cloudId);
            allPassed = Boolean.TRUE.equals(probe.get("healthy"));
            checks = probe.getOrDefault("checks", java.util.Collections.emptyList());
        } catch (Exception e) {
            LOG.error("Health check failed for resource {}: {}", id, e.getMessage());
        }

        long duration = System.currentTimeMillis() - startTime;
        result.put("healthy", allPassed);
        result.put("checks", checks);
        result.put("durationMs", duration);
        result.put("message", allPassed ? "All checks passed" : "One or more checks failed");
        LOG.info("Health check for resource {} ({}): healthy={}, duration={}ms", id, resource.getType(), allPassed, duration);
        return result;
    }
}
