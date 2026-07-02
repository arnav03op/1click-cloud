package com.poc.resource.config;

import com.google.api.gax.core.FixedCredentialsProvider;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.pubsub.v1.TopicAdminClient;
import com.google.cloud.pubsub.v1.TopicAdminSettings;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageOptions;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.FileInputStream;
import java.io.IOException;

/**
 * Mirror of {@link AwsConfig} for Google Cloud.
 *
 * <p>When {@code gcp.enabled=true}, this creates real {@link Storage} and {@link TopicAdminClient}
 * beans for Cloud Storage and Pub/Sub. Credentials are resolved from {@code gcp.credentials-path}
 * if set, otherwise from Application Default Credentials (the {@code GOOGLE_APPLICATION_CREDENTIALS}
 * environment variable).</p>
 *
 * <p><b>Defensive by design:</b> if GCP is enabled but no usable credentials are found (e.g. the key
 * file hasn't been mounted yet), the bean methods return {@code null} instead of throwing. The app
 * still starts, and {@code GcpCloudProvider} transparently falls back to its simulation behaviour.
 * Compute Engine, Firestore, and GKE remain simulated regardless.</p>
 */
@Configuration
public class GcpConfig {

    private static final Logger LOG = LoggerFactory.getLogger(GcpConfig.class);

    @Value("${gcp.enabled:false}")
    private boolean gcpEnabled;

    @Value("${gcp.project-id:my-poc-project}")
    private String projectId;

    @Value("${gcp.use-emulator:true}")
    private boolean useEmulator;

    @Value("${gcp.region:us-central1}")
    private String region;

    @Value("${gcp.credentials-path:}")
    private String credentialsPath;

    @PostConstruct
    public void logConfig() {
        if (gcpEnabled) {
            LOG.info("GCP integration ENABLED — project='{}', region='{}', emulator={}. "
                    + "Cloud Storage & Pub/Sub use real clients (if credentials resolve); "
                    + "Compute/Firestore/GKE remain simulated.", projectId, region, useEmulator);
        } else {
            LOG.info("GCP integration DISABLED — GCP_* resource types route to GcpCloudProvider (fully simulated).");
        }
    }

    /**
     * Resolves credentials from the configured key path, or falls back to Application Default
     * Credentials (GOOGLE_APPLICATION_CREDENTIALS). Returns {@code null} (with a warning) if none
     * are available, so callers can degrade to simulation rather than crash at startup.
     */
    private GoogleCredentials resolveCredentials() {
        try {
            if (credentialsPath != null && !credentialsPath.isBlank()) {
                try (FileInputStream fis = new FileInputStream(credentialsPath)) {
                    return GoogleCredentials.fromStream(fis);
                }
            }
            return GoogleCredentials.getApplicationDefault();
        } catch (IOException e) {
            LOG.warn("GCP enabled but no usable credentials found ({}). Real GCP clients will NOT be created; "
                    + "Cloud Storage & Pub/Sub provisioning stays simulated until a key is provided.", e.getMessage());
            return null;
        }
    }

    @Bean
    @ConditionalOnProperty(name = "gcp.enabled", havingValue = "true")
    public Storage gcpStorage() {
        GoogleCredentials creds = resolveCredentials();
        if (creds == null) {
            return null;
        }
        LOG.info("Creating real Cloud Storage client for project '{}'.", projectId);
        return StorageOptions.newBuilder()
                .setProjectId(projectId)
                .setCredentials(creds)
                .build()
                .getService();
    }

    @Bean(destroyMethod = "close")
    @ConditionalOnProperty(name = "gcp.enabled", havingValue = "true")
    public TopicAdminClient gcpTopicAdminClient() {
        GoogleCredentials creds = resolveCredentials();
        if (creds == null) {
            return null;
        }
        try {
            LOG.info("Creating real Pub/Sub TopicAdminClient for project '{}'.", projectId);
            return TopicAdminClient.create(TopicAdminSettings.newBuilder()
                    .setCredentialsProvider(FixedCredentialsProvider.create(creds))
                    .build());
        } catch (IOException e) {
            LOG.warn("Failed to create Pub/Sub TopicAdminClient ({}). Pub/Sub provisioning stays simulated.", e.getMessage());
            return null;
        }
    }
}
