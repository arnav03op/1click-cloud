package com.poc.notification.model;

public class ActivityEvent {
    private String action;
    private String resourceName;
    private Long teamId;

    public ActivityEvent() {}

    public ActivityEvent(String action, String resourceName, Long teamId) {
        this.action = action;
        this.resourceName = resourceName;
        this.teamId = teamId;
    }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getResourceName() { return resourceName; }
    public void setResourceName(String resourceName) { this.resourceName = resourceName; }

    public Long getTeamId() { return teamId; }
    public void setTeamId(Long teamId) { this.teamId = teamId; }
}
