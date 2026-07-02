package com.poc.notification.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "auth-service", url = "${AUTH_SERVICE_URL:http://localhost:8083}", configuration = FeignConfig.class)
public interface AuthClient {

    @GetMapping("/api/auth/teams")
    String getAllTeams();
}
