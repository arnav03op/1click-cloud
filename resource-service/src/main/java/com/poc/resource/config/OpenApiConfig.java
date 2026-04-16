package com.poc.resource.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI resourceServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Resource Management Service API")
                        .description("Service A — CRUD operations for mock cloud assets (VM, Storage Bucket, Database). " +
                                     "Includes cross-service budget deduction with transactional rollback.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("POC Team")
                                .email("poc@example.com")));
    }
}
