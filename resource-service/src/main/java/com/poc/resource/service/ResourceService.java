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

@Service
public class ResourceService {

    private static final Logger LOG = LoggerFactory.getLogger(ResourceService.class);

    private final CloudResourceRepository resourceRepository;
    private final BillingServiceClient billingServiceClient;

    public ResourceService(CloudResourceRepository resourceRepository,
                           BillingServiceClient billingServiceClient) {
        this.resourceRepository = resourceRepository;
        this.billingServiceClient = billingServiceClient;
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
        return resourceRepository.save(resource);
    }
}
