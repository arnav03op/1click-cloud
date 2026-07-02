package com.poc.resource.controller;

import com.poc.resource.dto.ResourceRequest;
import com.poc.resource.entity.CloudResource;
import com.poc.resource.service.ResourceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/resources")
@Tag(name = "Cloud Resources", description = "CRUD operations for cloud resource provisioning")
public class ResourceController {

    private final ResourceService resourceService;

    public ResourceController(ResourceService resourceService) {
        this.resourceService = resourceService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "Create a cloud resource",
               description = "Provisions a new resource and deducts cost from the team's budget. " +
                             "Rolls back if the budget is insufficient.")
    public ResponseEntity<CloudResource> createResource(@Valid @RequestBody ResourceRequest request) {
        CloudResource created = resourceService.createResource(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "List all resources (paginated), optionally filtered by status")
    public ResponseEntity<Page<CloudResource>> getAllResources(
            @RequestParam(value = "status", required = false) String status,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        if (status != null && !status.isBlank()) {
            return ResponseEntity.ok(resourceService.getResourcesByStatus(status.toUpperCase(), pageable));
        }
        return ResponseEntity.ok(resourceService.getAllResources(pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "Get a resource by ID")
    public ResponseEntity<CloudResource> getResourceById(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.getResourceById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update a resource")
    public ResponseEntity<CloudResource> updateResource(@PathVariable Long id,
                                                        @Valid @RequestBody ResourceRequest request) {
        return ResponseEntity.ok(resourceService.updateResource(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Terminate a resource (soft delete)")
    public ResponseEntity<CloudResource> terminateResource(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.terminateResource(id));
    }

    @GetMapping("/{id}/health")
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "Run infrastructure health check",
               description = "Performs a live connectivity and read/write validation against the actual AWS resource.")
    public ResponseEntity<java.util.Map<String, Object>> checkResourceHealth(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.checkResourceHealth(id));
    }

    @GetMapping("/{id}/terraform")
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "Export resource as Terraform HCL",
               description = "Generates production-ready HashiCorp Terraform code for the resource. Read-only, no AWS calls made.")
    public ResponseEntity<java.util.Map<String, String>> generateTerraform(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.generateTerraform(id));
    }

    @PostMapping("/{id}/chaos")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Simulate outage (Chaos Engineering)",
               description = "Safely stops an EC2 instance to simulate a server crash. The instance can be recovered.")
    public ResponseEntity<CloudResource> simulateOutage(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.simulateOutage(id));
    }

    @PostMapping("/{id}/recover")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Recover from simulated outage",
               description = "Restarts an EC2 instance that was stopped by Chaos Engineering and restores ACTIVE status.")
    public ResponseEntity<CloudResource> recoverResource(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.recoverResource(id));
    }
}

