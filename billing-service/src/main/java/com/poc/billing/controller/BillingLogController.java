package com.poc.billing.controller;

import com.poc.billing.entity.BillingLog;
import com.poc.billing.service.BillingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/billing-logs")
@Tag(name = "Billing Logs", description = "View billing transaction logs")
public class BillingLogController {

    private final BillingService billingService;

    public BillingLogController(BillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "List all billing logs (paginated)")
    public ResponseEntity<Page<BillingLog>> getAllBillingLogs(
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(billingService.getAllBillingLogs(pageable));
    }

    @GetMapping("/team/{teamId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "List billing logs for a specific team (paginated)")
    public ResponseEntity<Page<BillingLog>> getBillingLogsByTeam(
            @PathVariable Long teamId,
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(billingService.getBillingLogsByTeam(teamId, pageable));
    }
}

