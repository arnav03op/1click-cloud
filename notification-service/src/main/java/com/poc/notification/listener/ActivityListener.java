package com.poc.notification.listener;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.notification.config.RabbitMQConfig;
import com.poc.notification.controller.SseController;
import com.poc.notification.model.ActivityEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

@Service
public class ActivityListener {

    private static final Logger log = LoggerFactory.getLogger(ActivityListener.class);
    private final SseController sseController;
    private final ObjectMapper objectMapper;

    public ActivityListener(SseController sseController, ObjectMapper objectMapper) {
        this.sseController = sseController;
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE_NAME)
    public void receiveMessage(String message) {
        log.info("Received activity event from RabbitMQ: {}", message);
        try {
            // Validate the JSON format
            ActivityEvent event = objectMapper.readValue(message, ActivityEvent.class);
            log.debug("Broadcasting event action: {}", event.getAction());
            
            // Broadcast raw JSON string to all connected SSE clients
            sseController.broadcast(message);
        } catch (Exception e) {
            log.error("Failed to parse or broadcast message", e);
        }
    }
}
