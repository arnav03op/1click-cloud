package com.poc.notification.service;

import com.poc.notification.client.AuthClient;
import com.poc.notification.client.BillingClient;
import com.poc.notification.client.ResourceClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Description;

import java.util.function.Function;

@Configuration
public class AIToolService {

    private static final Logger LOG = LoggerFactory.getLogger(AIToolService.class);

    private final ResourceClient resourceClient;
    private final BillingClient billingClient;
    private final AuthClient authClient;

    public AIToolService(ResourceClient resourceClient, BillingClient billingClient, AuthClient authClient) {
        this.resourceClient = resourceClient;
        this.billingClient = billingClient;
        this.authClient = authClient;
    }

    public record DummyRequest(String trigger) {}

    @Bean
    @Description("Get all live cloud resources currently provisioned by all teams")
    public Function<DummyRequest, String> getLiveResources() {
        return request -> {
            LOG.info("AI invoked getLiveResources tool");
            try {
                return resourceClient.getAllResources(0, 1000, null);
            } catch (Exception e) {
                return "Failed to fetch resources: " + e.getMessage();
            }
        };
    }

    @Bean
    @Description("Get the remaining and used budgets for all teams")
    public Function<DummyRequest, String> getBudgetLimits() {
        return request -> {
            LOG.info("AI invoked getBudgetLimits tool");
            try {
                return billingClient.getAllBudgets(0, 1000);
            } catch (Exception e) {
                return "Failed to fetch budgets: " + e.getMessage();
            }
        };
    }

    @Bean
    @Description("Get the list of all teams in the organization")
    public Function<DummyRequest, String> getTeams() {
        return request -> {
            LOG.info("AI invoked getTeams tool");
            try {
                return authClient.getAllTeams();
            } catch (Exception e) {
                return "Failed to fetch teams: " + e.getMessage();
            }
        };
    }
}
