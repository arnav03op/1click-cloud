package com.poc.resource.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cloud_resources")
public class CloudResource {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 50)
    private String type; // VM, STORAGE_BUCKET, DATABASE

    @Column(name = "cloud_provider", nullable = false, length = 10)
    private String cloudProvider = "AWS";   // "AWS" or "GCP"

    // Renamed from aws_resource_id → cloud_resource_id to be cloud-agnostic
    @Column(name = "cloud_resource_id")
    private String cloudResourceId;

    @Column(name = "team_id", nullable = false)
    private Long teamId;

    @Column(name = "cost_per_hour", nullable = false, precision = 10, scale = 2)
    private BigDecimal costPerHour;

    @Column(nullable = false, length = 20)
    private String status; // ACTIVE, TERMINATED

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = "ACTIVE";
        }
    }

    // ---- Getters & Setters ----

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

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

    // ---- Cloud-agnostic accessors ----

    public String getCloudProvider() {
        return cloudProvider;
    }

    public void setCloudProvider(String cloudProvider) {
        this.cloudProvider = cloudProvider;
    }

    public String getCloudResourceId() {
        return cloudResourceId;
    }

    public void setCloudResourceId(String cloudResourceId) {
        this.cloudResourceId = cloudResourceId;
    }

    // ---- Deprecated backward-compat wrappers (delegate to cloudResourceId) ----

    @Deprecated
    public String getAwsResourceId() {
        return cloudResourceId;
    }

    @Deprecated
    public void setAwsResourceId(String awsResourceId) {
        this.cloudResourceId = awsResourceId;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

}
