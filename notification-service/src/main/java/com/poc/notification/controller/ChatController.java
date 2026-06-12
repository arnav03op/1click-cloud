package com.poc.notification.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.poc.notification.config.RabbitMQConfig;
import com.poc.notification.dto.ChatRequestDTO;
import com.poc.notification.entity.ChatMessage;
import com.poc.notification.repository.ChatMessageRepository;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/notifications/chat")
public class ChatController {

    private final ChatMessageRepository chatMessageRepository;
    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public ChatController(ChatMessageRepository chatMessageRepository, RabbitTemplate rabbitTemplate, ObjectMapper objectMapper) {
        this.chatMessageRepository = chatMessageRepository;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/{entityType}/{entityId}")
    public ResponseEntity<List<ChatMessage>> getChatHistory(
            @PathVariable String entityType,
            @PathVariable Long entityId) {
        List<ChatMessage> history = chatMessageRepository.findByEntityTypeAndEntityIdOrderByTimestampAsc(entityType, entityId);
        return ResponseEntity.ok(history);
    }

    @PostMapping
    public ResponseEntity<ChatMessage> sendMessage(
            @RequestBody ChatRequestDTO request,
            @RequestHeader(value = "X-Auth-User", defaultValue = "unknown") String username) {
        
        ChatMessage message = new ChatMessage(
                request.getEntityType(),
                request.getEntityId(),
                username,
                request.getText(),
                LocalDateTime.now()
        );

        ChatMessage savedMessage = chatMessageRepository.save(message);

        // Publish to RabbitMQ so SSE can broadcast it
        try {
            ObjectNode jsonNode = objectMapper.valueToTree(savedMessage);
            jsonNode.put("type", "CHAT");
            
            String jsonEvent = objectMapper.writeValueAsString(jsonNode);
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, "activity.chat", jsonEvent);
        } catch (Exception e) {
            e.printStackTrace();
        }

        return ResponseEntity.ok(savedMessage);
    }
}
