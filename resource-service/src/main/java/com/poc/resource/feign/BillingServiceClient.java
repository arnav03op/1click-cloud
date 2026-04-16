package com.poc.resource.feign;

import com.poc.resource.dto.BudgetDeductionRequest;
import com.poc.resource.dto.BudgetDeductionResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "billing-service", url = "${billing-service.url}")
public interface BillingServiceClient {

    @PostMapping("/api/budgets/{teamId}/deduct")
    BudgetDeductionResponse deductBudget(
            @PathVariable("teamId") Long teamId,
            @RequestBody BudgetDeductionRequest request);
}
