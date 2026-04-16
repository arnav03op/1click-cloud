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
    @Operation(summary = "Create a cloud resource",
               description = "Provisions a new resource and deducts cost from the team's budget. " +
                             "Rolls back if the budget is insufficient.")
    public ResponseEntity<CloudResource> createResource(@Valid @RequestBody ResourceRequest request) {
        CloudResource created = resourceService.createResource(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @Operation(summary = "List all resources (paginated)")
    public ResponseEntity<Page<CloudResource>> getAllResources(
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(resourceService.getAllResources(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a resource by ID")
    public ResponseEntity<CloudResource> getResourceById(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.getResourceById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a resource")
    public ResponseEntity<CloudResource> updateResource(@PathVariable Long id,
                                                        @Valid @RequestBody ResourceRequest request) {
        return ResponseEntity.ok(resourceService.updateResource(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Terminate a resource (soft delete)")
    public ResponseEntity<CloudResource> terminateResource(@PathVariable Long id) {
        return ResponseEntity.ok(resourceService.terminateResource(id));
    }
}
