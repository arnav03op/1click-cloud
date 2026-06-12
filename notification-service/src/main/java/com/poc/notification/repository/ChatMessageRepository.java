package com.poc.notification.repository;

import com.poc.notification.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByEntityTypeAndEntityIdOrderByTimestampAsc(String entityType, Long entityId);
}
