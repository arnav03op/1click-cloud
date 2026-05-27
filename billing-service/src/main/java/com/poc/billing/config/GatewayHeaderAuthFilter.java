package com.poc.billing.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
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
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Reads X-Auth-User and X-Auth-Roles headers (set by the API Gateway)
 * and populates the Spring SecurityContext.
 *
 * Fallback: If gateway headers are absent but a Bearer JWT token is present
 * (e.g., when calling directly via Swagger UI), the filter decodes the JWT
 * and extracts user/roles from it.
 */
@Component
public class GatewayHeaderAuthFilter extends OncePerRequestFilter {

    private static final Logger LOG = LoggerFactory.getLogger(GatewayHeaderAuthFilter.class);

    @Value("${jwt.secret:mySecretKeyForPocThatIsLongEnoughForHS256AlgorithmRequirements!}")
    private String jwtSecret;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        // If SecurityContext is already set (e.g., by InternalApiFilter), skip
        if (SecurityContextHolder.getContext().getAuthentication() != null) {
            filterChain.doFilter(request, response);
            return;
        }

        String username = request.getHeader("X-Auth-User");
        String rolesHeader = request.getHeader("X-Auth-Roles");

        if (StringUtils.hasText(username) && StringUtils.hasText(rolesHeader)) {
            // Primary path: Gateway headers present
            List<SimpleGrantedAuthority> authorities = Arrays.stream(rolesHeader.split(","))
                    .map(String::trim)
                    .filter(StringUtils::hasText)
                    .map(SimpleGrantedAuthority::new)
                    .collect(Collectors.toList());

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(username, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);

            LOG.debug("Set SecurityContext for user='{}', roles={}", username, authorities);
        } else {
            // Fallback path: Direct access via Swagger — decode Bearer JWT token
            String authHeader = request.getHeader("Authorization");
            if (StringUtils.hasText(authHeader) && authHeader.startsWith("Bearer ")) {
                try {
                    String token = authHeader.substring(7);
                    Claims claims = Jwts.parser()
                            .verifyWith(getSigningKey())
                            .build()
                            .parseSignedClaims(token)
                            .getPayload();

                    String jwtUsername = claims.getSubject();
                    @SuppressWarnings("unchecked")
                    List<String> roles = claims.get("roles", List.class);

                    List<SimpleGrantedAuthority> authorities = roles.stream()
                            .map(SimpleGrantedAuthority::new)
                            .collect(Collectors.toList());

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(jwtUsername, null, authorities);
                    SecurityContextHolder.getContext().setAuthentication(authentication);

                    LOG.debug("JWT fallback: Set SecurityContext for user='{}', roles={}", jwtUsername, roles);
                } catch (Exception e) {
                    LOG.warn("JWT fallback: Failed to parse Bearer token — {}", e.getMessage());
                }
            }
        }

        filterChain.doFilter(request, response);
    }
}
