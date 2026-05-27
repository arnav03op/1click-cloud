package com.poc.billing.controller;

import com.poc.billing.dto.BudgetDeductionRequest;
import com.poc.billing.dto.BudgetDeductionResponse;
import com.poc.billing.dto.TeamBudgetRequest;
import com.poc.billing.entity.TeamBudget;
import com.poc.billing.service.BillingService;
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
@RequestMapping("/api/budgets")
@Tag(name = "Team Budgets", description = "Manage team budgets and process cost deductions")
public class TeamBudgetController {

    private final BillingService billingService;

    public TeamBudgetController(BillingService billingService) {
        this.billingService = billingService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create a team budget")
    public ResponseEntity<TeamBudget> createBudget(@Valid @RequestBody TeamBudgetRequest request) {
        TeamBudget created = billingService.createBudget(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "List all team budgets (paginated)")
    public ResponseEntity<Page<TeamBudget>> getAllBudgets(
            @PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(billingService.getAllBudgets(pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'USER')")
    @Operation(summary = "Get a team budget by ID")
    public ResponseEntity<TeamBudget> getBudgetById(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.getBudgetById(id));
    }

    @PostMapping("/{teamId}/deduct")
    @Operation(summary = "Deduct cost from a team's budget",
               description = "Called by Resource Service during provisioning (internal). Returns 400 if insufficient funds.")
    public ResponseEntity<BudgetDeductionResponse> deductBudget(
            @PathVariable Long teamId,
            @RequestBody BudgetDeductionRequest request) {
        BudgetDeductionResponse response = billingService.deductBudget(teamId, request);
        return ResponseEntity.ok(response);
    }
}

