package com.poc.resource.provider;

/**
 * Data returned by {@link CloudProvider#provision}.
 *
 * @param resourceId   the provider-specific id (bucket name, instance id, queue url, ...)
 * @param providerName the provider name, e.g. "AWS" or "GCP"
 */
public record ProvisionResult(String resourceId, String providerName) {
}
