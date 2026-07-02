package com.poc.resource.provider;

import com.poc.resource.entity.CloudResource;

import java.util.Map;

/**
 * Contract that every cloud provider (AWS, GCP, ...) must implement.
 * The {@link CloudProviderFactory} routes each resource type to the correct implementation
 * based on its type prefix ("AWS_" or "GCP_").
 */
public interface CloudProvider {

    /** @return the provider name, e.g. "AWS" or "GCP". */
    String getProviderName();

    /** Provisions a real resource and returns its provider-specific id. */
    ProvisionResult provision(String type, String name, Map<String, String> configs);

    /** Terminates / deletes the underlying resource. */
    void terminate(String type, String cloudResourceId);

    /** Runs a live infrastructure health check. Returns {healthy: Boolean, checks: List}. */
    Map<String, Object> healthCheck(String type, String cloudResourceId);

    /** Chaos Engineering: simulate an outage (EC2/GCE stop). */
    void simulateOutage(String type, String cloudResourceId);

    /** Chaos Engineering: recover from a simulated outage (EC2/GCE start). */
    void recover(String type, String cloudResourceId);

    /** Generates provider-specific Terraform (HCL) for the resource. */
    String generateTerraform(CloudResource resource);

    /** Auto-seeds mock data (no-op for types that don't support it). */
    void seedWithMockData(String type, String cloudResourceId);

    /** @return true if the given resource type supports chaos engineering. */
    boolean supportsChaos(String type);
}
