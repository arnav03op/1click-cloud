package com.poc.gateway.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.cert.X509Certificate;
import java.util.Base64;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/logs")
public class SplunkLogController {

    @GetMapping
    public ResponseEntity<String> getSplunkLogs(HttpServletRequest httpRequest) {
        String roles = httpRequest.getHeader("X-Auth-Roles");
        if (roles == null || !roles.contains("ROLE_ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("{\"error\": \"Access Denied\", \"message\": \"Admin role required\"}");
        }
        try {
            TrustManager[] trustAllCerts = new TrustManager[]{
                    new X509TrustManager() {
                        public X509Certificate[] getAcceptedIssuers() { return null; }
                        public void checkClientTrusted(X509Certificate[] certs, String authType) {}
                        public void checkServerTrusted(X509Certificate[] certs, String authType) {}
                    }
            };
            SSLContext sslContext = SSLContext.getInstance("TLS");
            sslContext.init(null, trustAllCerts, new java.security.SecureRandom());

            HttpClient client = HttpClient.newBuilder()
                    .sslContext(sslContext)
                    .connectTimeout(java.time.Duration.ofSeconds(5))
                    .build();

            String auth = "admin:SplunkPoc123!";
            String encodedAuth = Base64.getEncoder().encodeToString(auth.getBytes());

            String body = "search=search index=_internal | head 25&output_mode=json";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://splunk:8089/services/search/jobs/export"))
                    .header("Authorization", "Basic " + encodedAuth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .timeout(java.time.Duration.ofSeconds(10))
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                // Splunk export returns NDJSON (newline delimited JSON).
                // Let's parse it into a JSON array string.
                String responseBody = response.body();
                List<String> jsonLines = responseBody.lines()
                        .filter(line -> !line.trim().isEmpty())
                        .collect(Collectors.toList());
                String jsonArray = "[" + String.join(",", jsonLines) + "]";
                return ResponseEntity.ok()
                        .header("Content-Type", "application/json")
                        .body(jsonArray);
            } else {
                return ResponseEntity.status(response.statusCode()).body("Failed to fetch logs: " + response.body());
            }

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body("Error fetching logs: " + e.getMessage());
        }
    }
}
