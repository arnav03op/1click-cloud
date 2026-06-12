package com.poc.notification.dto;

public class ChatRequestDTO {
    private String entityType;
    private Long entityId;
    private String text;

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }
    public Long getEntityId() { return entityId; }
    public void setEntityId(Long entityId) { this.entityId = entityId; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
}
