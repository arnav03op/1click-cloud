package com.poc.resource.config;

import feign.RequestInterceptor;
import feign.RequestTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Adds X-Internal-Service header to all outgoing Feign requests
 * so the Billing Service can identify and trust inter-service calls.
 */
@Configuration
public class FeignAuthInterceptor {

    private static final Logger LOG = LoggerFactory.getLogger(FeignAuthInterceptor.class);

    @Value("${internal-service.secret:poc-internal-secret-key}")
    private String internalServiceSecret;

    @Bean
    public RequestInterceptor internalServiceHeaderInterceptor() {
        return (RequestTemplate template) -> {
            template.header("X-Internal-Service", internalServiceSecret);
            LOG.debug("Added X-Internal-Service header to Feign request: {} {}",
                    template.method(), template.url());
        };
    }
}
