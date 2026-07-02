package com.poc.resource.provider;

import org.springframework.stereotype.Component;

/**
 * Routes a resource type to the correct {@link CloudProvider} implementation
 * based on its prefix: {@code GCP_} → GCP, everything else (e.g. {@code AWS_}) → AWS.
 */
@Component
public class CloudProviderFactory {

    private final AwsCloudProvider awsCloudProvider;
    private final GcpCloudProvider gcpCloudProvider;

    public CloudProviderFactory(AwsCloudProvider awsCloudProvider, GcpCloudProvider gcpCloudProvider) {
        this.awsCloudProvider = awsCloudProvider;
        this.gcpCloudProvider = gcpCloudProvider;
    }

    public CloudProvider getProvider(String resourceType) {
        if (resourceType != null && resourceType.startsWith("GCP_")) {
            return gcpCloudProvider;
        }
        return awsCloudProvider; // default for AWS_ prefix
    }
}
