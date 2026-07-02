package com.poc.notification.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "billing-service", url = "${BILLING_SERVICE_URL:http://localhost:8082}", configuration = FeignConfig.class)
public interface BillingClient {

    @GetMapping("/api/budgets")
    String getAllBudgets(@RequestParam(value = "page", defaultValue = "0") int page,
                         @RequestParam(value = "size", defaultValue = "100") int size);
}
