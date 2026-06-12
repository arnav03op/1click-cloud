package com.poc.gateway.config;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.util.*;

/**
 * Gateway-level JWT authentication filter.
 * Validates the Bearer token on incoming requests and forwards
 * X-Auth-User / X-Auth-Roles headers to downstream microservices.
 *
 * Runs BEFORE the LoggingFilter (@Order(1)).
 */
@Component
@Order(0)
public class JwtAuthenticationFilter implements Filter {

    private static final Logger LOG = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    /**
     * Paths that do NOT require a JWT token.
     */
    private static final List<String> PUBLIC_PATHS = List.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/notifications/stream"
    );

    @Value("${jwt.secret:mySecretKeyForPocThatIsLongEnoughForHS256AlgorithmRequirements!}")
    private String jwtSecret;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes());
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        String path = httpRequest.getRequestURI();

        // Skip JWT validation for public paths and OPTIONS requests (CORS preflight)
        if (httpRequest.getMethod().equalsIgnoreCase("OPTIONS") || isPublicPath(path)) {
            chain.doFilter(request, response);
            return;
        }

        String authHeader = httpRequest.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            LOG.warn("GATEWAY AUTH >> Missing or invalid Authorization header for {} {}", 
                    httpRequest.getMethod(), path);
            httpResponse.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            httpResponse.setContentType("application/json");
            httpResponse.getWriter().write(
                    "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Missing or invalid Authorization header\"}");
            return;
        }

        String token = authHeader.substring(7);

        try {
            Claims claims = Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String username = claims.getSubject();
            @SuppressWarnings("unchecked")
            List<String> roles = claims.get("roles", List.class);
            String rolesStr = String.join(",", roles);

            LOG.info("GATEWAY AUTH >> Authenticated user='{}', roles={} for {} {}",
                    username, roles, httpRequest.getMethod(), path);

            // Wrap the request to add X-Auth-User and X-Auth-Roles headers
            HttpServletRequest wrappedRequest = new AuthHeaderRequestWrapper(httpRequest, username, rolesStr);
            chain.doFilter(wrappedRequest, response);

        } catch (ExpiredJwtException e) {
            LOG.warn("GATEWAY AUTH >> Expired JWT for {} {}: {}", httpRequest.getMethod(), path, e.getMessage());
            httpResponse.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            httpResponse.setContentType("application/json");
            httpResponse.getWriter().write(
                    "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"JWT token has expired\"}");

        } catch (JwtException e) {
            LOG.warn("GATEWAY AUTH >> Invalid JWT for {} {}: {}", httpRequest.getMethod(), path, e.getMessage());
            httpResponse.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            httpResponse.setContentType("application/json");
            httpResponse.getWriter().write(
                    "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Invalid JWT token\"}");
        }
    }

    private boolean isPublicPath(String path) {
        return PUBLIC_PATHS.stream().anyMatch(path::startsWith);
    }

    /**
     * Wrapper that injects X-Auth-User and X-Auth-Roles headers into the
     * request before it is forwarded to downstream services.
     */
    private static class AuthHeaderRequestWrapper extends HttpServletRequestWrapper {

        private final Map<String, String> customHeaders = new HashMap<>();

        public AuthHeaderRequestWrapper(HttpServletRequest request, String username, String roles) {
            super(request);
            customHeaders.put("X-Auth-User", username);
            customHeaders.put("X-Auth-Roles", roles);
        }

        @Override
        public String getHeader(String name) {
            String customValue = customHeaders.get(name);
            if (customValue != null) {
                return customValue;
            }
            return super.getHeader(name);
        }

        @Override
        public Enumeration<String> getHeaders(String name) {
            String customValue = customHeaders.get(name);
            if (customValue != null) {
                return Collections.enumeration(List.of(customValue));
            }
            return super.getHeaders(name);
        }

        @Override
        public Enumeration<String> getHeaderNames() {
            Set<String> names = new LinkedHashSet<>();
            Enumeration<String> original = super.getHeaderNames();
            while (original.hasMoreElements()) {
                names.add(original.nextElement());
            }
            names.addAll(customHeaders.keySet());
            return Collections.enumeration(names);
        }
    }
}
