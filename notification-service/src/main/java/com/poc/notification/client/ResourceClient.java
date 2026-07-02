package com.poc.notification.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "resource-service", url = "${RESOURCE_SERVICE_URL:http://localhost:8081}", configuration = FeignConfig.class)
public interface ResourceClient {

    @GetMapping("/api/resources")
    String getAllResources(@RequestParam(value = "page", defaultValue = "0") int page,
                           @RequestParam(value = "size", defaultValue = "100") int size,
                           @RequestParam(value = "status", required = false) String status);
}
