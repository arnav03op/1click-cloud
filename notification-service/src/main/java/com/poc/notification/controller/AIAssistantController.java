package com.poc.notification.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.notification.client.BillingClient;
import com.poc.notification.client.ResourceClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.StringJoiner;

@RestController
@RequestMapping("/api/notifications/ai")
public class AIAssistantController {

    private static final Logger LOG = LoggerFactory.getLogger(AIAssistantController.class);

    private final ChatClient chatClient;
    private final ResourceClient resourceClient;
    private final BillingClient billingClient;
    private final ObjectMapper objectMapper;

    public AIAssistantController(ChatClient.Builder chatClientBuilder,
                                  ResourceClient resourceClient,
                                  BillingClient billingClient,
                                  ObjectMapper objectMapper) {
        this.chatClient = chatClientBuilder.build();
        this.resourceClient = resourceClient;
        this.billingClient = billingClient;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/chat")
    public Map<String, String> chat(@RequestBody Map<String, String> request) {
        String userMessage = request.getOrDefault("message", "Hello");
        LOG.info("AI Chat request: {}", userMessage);

        try {
            // Fetch ALL resources (active + terminated) and ALL budgets/teams
            String rawResources = fetchSafely(() -> resourceClient.getAllResources(0, 500, null), "resources");
            String rawBudgets   = fetchSafely(() -> billingClient.getAllBudgets(0, 100), "budgets");

            // Parse and format into compact human-readable strings
            String resourceSummary = formatResources(rawResources);
            String teamSummary     = formatBudgets(rawBudgets);

            LOG.info("Resource summary ({} chars): {}", resourceSummary.length(), resourceSummary.substring(0, Math.min(200, resourceSummary.length())));
            LOG.info("Team summary ({} chars): {}", teamSummary.length(), teamSummary.substring(0, Math.min(200, teamSummary.length())));

            String systemPrompt =
                "You are 1Click Cloud Ops Assistant. Answer concisely and accurately based ONLY on the data below.\n" +
                "Resources (name, type, status):\n" + resourceSummary + "\n\n" +
                "Teams & Budgets (teamName: usedBudget/totalBudget):\n" + teamSummary;

            String response = chatClient.prompt()
                    .system(systemPrompt)
                    .user(userMessage)
                    .call()
                    .content();

            return Map.of("reply", response != null ? response : "No response from AI.");
        } catch (Exception e) {
            LOG.error("AI chat error", e);
            return Map.of("reply", "I'm sorry, I encountered an error: " + e.getMessage());
        }
    }

    /**
     * Parses paginated JSON and returns compact resource lines.
     * Output: "sid-vm (AWS_EC2_INSTANCE, ACTIVE)\nbucket-1 (AWS_S3_BUCKET, TERMINATED)\n..."
     */
    private String formatResources(String rawJson) {
        if (rawJson == null || rawJson.equals("unavailable")) return "No data available.";
        try {
            JsonNode root = objectMapper.readTree(rawJson);
            JsonNode content = root.path("content");
            if (!content.isArray() || content.isEmpty()) return "No resources found.";

            java.util.List<String> activeList = new java.util.ArrayList<>();
            java.util.List<String> terminatedList = new java.util.ArrayList<>();

            for (JsonNode item : content) {
                String name   = item.path("name").asText("?");
                String type   = item.path("type").asText("?");
                String status = item.path("status").asText("?");
                String line = name + " (" + type + ", " + status + ")";
                
                if ("ACTIVE".equalsIgnoreCase(status)) {
                    activeList.add(line);
                } else {
                    terminatedList.add(line);
                }
            }

            StringJoiner joiner = new StringJoiner("\n");
            joiner.add("SUMMARY - Total Resources: " + content.size() + " (ACTIVE: " + activeList.size() + ", TERMINATED: " + terminatedList.size() + ")");
            joiner.add("--- ACTIVE RESOURCES ---");
            if (activeList.isEmpty()) joiner.add("None");
            else activeList.forEach(joiner::add);
            joiner.add("--- TERMINATED RESOURCES ---");
            if (terminatedList.isEmpty()) joiner.add("None");
            else terminatedList.forEach(joiner::add);
            
            return joiner.toString();
        } catch (Exception e) {
            LOG.warn("Failed to parse resource JSON: {}", e.getMessage());
            return rawJson;
        }
    }

    /**
     * Parses paginated JSON and returns compact team/budget lines.
     * Output: "Team 1: $0.50/$1000.00\nTeam 2: $0.00/$500.00\n..."
     */
    private String formatBudgets(String rawJson) {
        if (rawJson == null || rawJson.equals("unavailable")) return "No data available.";
        try {
            JsonNode root = objectMapper.readTree(rawJson);
            JsonNode content = root.path("content");
            if (!content.isArray() || content.isEmpty()) return "No teams found.";

            StringJoiner joiner = new StringJoiner("\n");
            for (JsonNode item : content) {
                String teamName    = item.path("teamName").asText("?");
                String used        = item.path("usedBudget").asText("0");
                String total       = item.path("totalBudget").asText("0");
                String remaining   = item.path("remainingBudget").asText("?");
                joiner.add(teamName + ": $" + used + "/$" + total + " (remaining: $" + remaining + ")");
            }
            return joiner.toString();
        } catch (Exception e) {
            LOG.warn("Failed to parse budget JSON: {}", e.getMessage());
            return rawJson;
        }
    }

    private String fetchSafely(java.util.function.Supplier<String> supplier, String label) {
        try {
            return supplier.get();
        } catch (Exception e) {
            LOG.warn("Failed to fetch {}: {}", label, e.getMessage());
            return "unavailable";
        }
    }
}
