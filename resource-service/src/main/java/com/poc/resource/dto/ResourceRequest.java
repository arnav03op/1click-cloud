package com.poc.resource.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class ResourceRequest {

    @NotBlank(message = "Resource name is required")
    private String name;

    @NotBlank(message = "Resource type is required (VM, STORAGE_BUCKET, DATABASE)")
    private String type;

    @NotNull(message = "Team ID is required")
    private Long teamId;

    @NotNull(message = "Cost per hour is required")
    @DecimalMin(value = "0.01", message = "Cost must be greater than zero")
    private BigDecimal costPerHour;

    // ---- Getters & Setters ----

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getTeamId() {
        return teamId;
    }

    public void setTeamId(Long teamId) {
        this.teamId = teamId;
    }

    public BigDecimal getCostPerHour() {
        return costPerHour;
    }

    public void setCostPerHour(BigDecimal costPerHour) {
        this.costPerHour = costPerHour;
    }

    // Optional: trigger mock data seeding on S3 bucket creation
    private Boolean autoSeed;

    public Boolean getAutoSeed() {
        return autoSeed;
    }

    public void setAutoSeed(Boolean autoSeed) {
        this.autoSeed = autoSeed;
    }

    // Optional: advanced configuration overrides (e.g., instanceType for EC2)
    private java.util.Map<String, String> configurations;

    public java.util.Map<String, String> getConfigurations() {
        return configurations;
    }

    public void setConfigurations(java.util.Map<String, String> configurations) {
        this.configurations = configurations;
    }
}
