package com.poc.billing.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI billingServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Billing & Quota Service API")
                        .description("Service B — Manages team budgets, processes cost deductions, " +
                                     "and maintains billing transaction logs.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("POC Team")
                                .email("poc@example.com")));
    }
}
