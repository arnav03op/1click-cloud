package com.poc.billing.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Validates inter-service calls to the budget deduction endpoint.
 * Checks for the X-Internal-Service header with the correct shared secret.
 * If valid, sets a "system" authentication in the SecurityContext.
 */
@Component
public class InternalApiFilter extends OncePerRequestFilter {

    private static final Logger LOG = LoggerFactory.getLogger(InternalApiFilter.class);
    private static final AntPathMatcher PATH_MATCHER = new AntPathMatcher();

    @Value("${internal-service.secret:poc-internal-secret-key}")
    private String expectedSecret;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();

        // Only intercept the deduction endpoint
        if (PATH_MATCHER.match("/api/budgets/*/deduct", path)) {
            String internalHeader = request.getHeader("X-Internal-Service");

            if (StringUtils.hasText(internalHeader) && internalHeader.equals(expectedSecret)) {
                // Trusted inter-service call — set system authentication
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                "internal-service", null,
                                List.of(new SimpleGrantedAuthority("ROLE_INTERNAL")));
                SecurityContextHolder.getContext().setAuthentication(authentication);
                LOG.info("Internal service call authenticated for {}", path);
            } else {
                LOG.warn("Unauthorized internal call attempt to {}", path);
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write(
                        "{\"status\":403,\"error\":\"Forbidden\"," +
                        "\"message\":\"Invalid or missing internal service credentials\"}");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
