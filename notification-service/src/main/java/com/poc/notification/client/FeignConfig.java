package com.poc.notification.client;

import feign.RequestInterceptor;
import feign.RequestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignConfig {

    @Bean
    public RequestInterceptor requestInterceptor() {
        return new RequestInterceptor() {
            @Override
            public void apply(RequestTemplate template) {
                // Mock as an admin user to fetch all resources and budgets
                template.header("X-Auth-User", "AIAssistant");
                template.header("X-Auth-Roles", "ROLE_ADMIN");
            }
        };
    }
}
