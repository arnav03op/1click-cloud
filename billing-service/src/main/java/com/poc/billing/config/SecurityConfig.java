package com.poc.billing.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Spring Security configuration for Billing Service.
 * Trusts X-Auth-User / X-Auth-Roles headers from API Gateway,
 * and X-Internal-Service header for inter-service calls.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final GatewayHeaderAuthFilter gatewayHeaderAuthFilter;
    private final InternalApiFilter internalApiFilter;

    public SecurityConfig(GatewayHeaderAuthFilter gatewayHeaderAuthFilter,
                          InternalApiFilter internalApiFilter) {
        this.gatewayHeaderAuthFilter = gatewayHeaderAuthFilter;
        this.internalApiFilter = internalApiFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Swagger UI & OpenAPI docs are open
                .requestMatchers(
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/v3/api-docs/**",
                    "/v3/api-docs"
                ).permitAll()
                // Internal deduction endpoint — handled by InternalApiFilter
                .requestMatchers("/api/budgets/*/deduct").permitAll()
                // All other API endpoints require authentication
                .anyRequest().authenticated()
            )
            // Internal API filter runs first to handle inter-service calls
            .addFilterBefore(internalApiFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(gatewayHeaderAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
