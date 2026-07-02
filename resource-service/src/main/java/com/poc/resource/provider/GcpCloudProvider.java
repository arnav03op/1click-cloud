package com.poc.resource.provider;

import com.google.cloud.pubsub.v1.TopicAdminClient;
import com.google.cloud.storage.Blob;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.BlobInfo;
import com.google.cloud.storage.BucketInfo;
import com.google.cloud.storage.Storage;
import com.google.pubsub.v1.TopicName;
import com.poc.resource.entity.CloudResource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * GCP implementation of {@link CloudProvider}.
 *
 * <p><b>Cloud Storage</b> and <b>Pub/Sub</b> use the real Google Cloud client libraries when the
 * corresponding beans are available (see {@link com.poc.resource.config.GcpConfig}); if the clients
 * aren't configured (GCP disabled, or no credentials mounted yet) these types transparently fall
 * back to in-DB simulation.</p>
 *
 * <p><b>Compute Engine, Firestore, and GKE</b> remain simulated: Google ships no Compute Engine
 * emulator, Firestore database creation isn't a client-library data operation, and GKE cluster
 * creation is a heavy long-running operation out of scope for this POC. Terraform generation is
 * real for every type.</p>
 */
@Component
public class GcpCloudProvider implements CloudProvider {

    private static final Logger LOG = LoggerFactory.getLogger(GcpCloudProvider.class);

    @Value("${gcp.project-id:my-poc-project}")
    private String projectId;

    @Value("${gcp.region:us-central1}")
    private String region;

    @Value("${gcp.use-emulator:true}")
    private boolean useEmulator;

    @Value("${gcp.compute.machine-type:e2-micro}")
    private String machineType;

    @Value("${gcp.compute.image-family:debian-12}")
    private String imageFamily;

    private final ObjectProvider<Storage> storageProvider;
    private final ObjectProvider<TopicAdminClient> topicAdminProvider;

    public GcpCloudProvider(ObjectProvider<Storage> storageProvider,
                            ObjectProvider<TopicAdminClient> topicAdminProvider) {
        this.storageProvider = storageProvider;
        this.topicAdminProvider = topicAdminProvider;
    }

    /** @return the real Storage client, or null when GCP is not wired (→ simulate). */
    private Storage storage() {
        return storageProvider.getIfAvailable();
    }

    /** @return the real Pub/Sub admin client, or null when GCP is not wired (→ simulate). */
    private TopicAdminClient topicAdmin() {
        return topicAdminProvider.getIfAvailable();
    }

    @Override
    public String getProviderName() {
        return "GCP";
    }

    @Override
    public boolean supportsChaos(String type) {
        return "GCP_COMPUTE_INSTANCE".equals(type);
    }

    @Override
    public ProvisionResult provision(String type, String name, Map<String, String> configs) {
        String sanitized = name.toLowerCase().replaceAll("[^a-z0-9-]", "-");
        String resourceId;
        switch (type) {
            case "GCP_CLOUD_STORAGE" -> {
                String bucketName = sanitized + "-" + System.currentTimeMillis();
                Storage storage = storage();
                if (storage != null) {
                    storage.create(BucketInfo.newBuilder(bucketName).setLocation(region).build());
                    LOG.info("Created real GCS bucket '{}' in project '{}' (location={}).", bucketName, projectId, region);
                } else {
                    LOG.warn("Simulating GCS bucket '{}' in project '{}' (GCP client not configured).", bucketName, projectId);
                }
                resourceId = bucketName;
            }
            case "GCP_PUBSUB_TOPIC" -> {
                String topicId = sanitized + "-" + System.currentTimeMillis();
                TopicName topicName = TopicName.of(projectId, topicId);
                TopicAdminClient client = topicAdmin();
                if (client != null) {
                    client.createTopic(topicName);
                    LOG.info("Created real Pub/Sub topic '{}'.", topicName);
                } else {
                    LOG.warn("Simulating Pub/Sub topic '{}' (GCP client not configured).", topicName);
                }
                resourceId = topicName.toString();
            }
            case "GCP_COMPUTE_INSTANCE" -> {
                resourceId = sanitized + "-" + System.currentTimeMillis();
                LOG.warn("GCP has no Compute Engine emulator — simulating VM '{}' in project '{}' zone '{}-a' (machineType={}). "
                        + "No real GCE instance created.", resourceId, projectId, region, machineType);
            }
            case "GCP_FIRESTORE_DB" -> {
                resourceId = "projects/" + projectId + "/databases/" + sanitized + "-" + System.currentTimeMillis();
                LOG.warn("Simulating Firestore database '{}' (database creation is not a client-library operation).", resourceId);
            }
            case "GCP_GKE_CLUSTER" -> {
                resourceId = sanitized + "-" + System.currentTimeMillis();
                String k8sVersion = (configs != null) ? configs.getOrDefault("kubernetesVersion", "1.30") : "1.30";
                String nodeCount = (configs != null) ? configs.getOrDefault("nodeCount", "2") : "2";
                String nodeType = (configs != null) ? configs.getOrDefault("nodeMachineType", "e2-medium") : "e2-medium";
                LOG.warn("Simulating GKE cluster '{}' in project '{}' region '{}' (k8sVersion={}, nodeCount={}, nodeType={}). "
                        + "No real GKE control plane created.", resourceId, projectId, region, k8sVersion, nodeCount, nodeType);
            }
            default -> throw new IllegalArgumentException("Unsupported GCP resource type: " + type);
        }
        return new ProvisionResult(resourceId, getProviderName());
    }

    @Override
    public void terminate(String type, String cloudResourceId) {
        if (cloudResourceId == null) {
            LOG.warn("Cannot terminate GCP resource. No cloudResourceId provided for type '{}'", type);
            return;
        }
        switch (type) {
            case "GCP_CLOUD_STORAGE" -> {
                Storage storage = storage();
                if (storage != null) {
                    LOG.info("Deleting GCS bucket '{}' (emptying objects first).", cloudResourceId);
                    for (Blob blob : storage.list(cloudResourceId).iterateAll()) {
                        blob.delete();
                    }
                    storage.delete(cloudResourceId);
                    LOG.info("Successfully deleted GCS bucket '{}'.", cloudResourceId);
                } else {
                    LOG.warn("Simulating deletion of GCS bucket '{}' (GCP client not configured).", cloudResourceId);
                }
            }
            case "GCP_PUBSUB_TOPIC" -> {
                TopicAdminClient client = topicAdmin();
                if (client != null) {
                    client.deleteTopic(cloudResourceId);
                    LOG.info("Deleted Pub/Sub topic '{}'.", cloudResourceId);
                } else {
                    LOG.warn("Simulating deletion of Pub/Sub topic '{}' (GCP client not configured).", cloudResourceId);
                }
            }
            default -> LOG.warn("Simulating termination of GCP {} '{}' in project '{}'. No real GCP call made.",
                    type, cloudResourceId, projectId);
        }
    }

    @Override
    public void simulateOutage(String type, String cloudResourceId) {
        LOG.warn("Chaos Monkey: Simulating outage (GCE stop) for GCP instance '{}'. No real GCP call made.",
                cloudResourceId);
    }

    @Override
    public void recover(String type, String cloudResourceId) {
        LOG.warn("Recovery: Simulating recovery (GCE start) for GCP instance '{}'. No real GCP call made.",
                cloudResourceId);
    }

    @Override
    public Map<String, Object> healthCheck(String type, String cloudResourceId) {
        Map<String, Object> result = new LinkedHashMap<>();
        List<Map<String, String>> checks = new ArrayList<>();
        boolean allPassed = true;

        switch (type) {
            case "GCP_CLOUD_STORAGE" -> {
                Storage storage = storage();
                if (storage == null) {
                    checks.add(Map.of("test", "Bucket Reachable (simulated Write→Read→Delete)", "status", "PASS"));
                } else {
                    String probeKey = ".health-check/probe-" + System.currentTimeMillis() + ".txt";
                    BlobId blobId = BlobId.of(cloudResourceId, probeKey);
                    // Write
                    try {
                        storage.create(BlobInfo.newBuilder(blobId).setContentType("text/plain").build(),
                                "health-check-ping".getBytes(StandardCharsets.UTF_8));
                        checks.add(Map.of("test", "Write Test (create blob)", "status", "PASS"));
                    } catch (Exception e) {
                        checks.add(fail("Write Test (create blob)", e));
                        allPassed = false;
                        break;
                    }
                    // Read
                    try {
                        storage.readAllBytes(blobId);
                        checks.add(Map.of("test", "Read Test (readAllBytes)", "status", "PASS"));
                    } catch (Exception e) {
                        checks.add(fail("Read Test (readAllBytes)", e));
                        allPassed = false;
                    }
                    // Delete (cleanup)
                    try {
                        storage.delete(blobId);
                        checks.add(Map.of("test", "Delete Test (Cleanup)", "status", "PASS"));
                    } catch (Exception e) {
                        checks.add(fail("Delete Test (Cleanup)", e));
                        allPassed = false;
                    }
                }
            }
            case "GCP_PUBSUB_TOPIC" -> {
                TopicAdminClient client = topicAdmin();
                if (client == null) {
                    checks.add(Map.of("test", "Topic Reachable (simulated)", "status", "PASS"));
                } else {
                    try {
                        client.getTopic(cloudResourceId);
                        checks.add(Map.of("test", "Topic Reachable", "status", "PASS"));
                    } catch (Exception e) {
                        checks.add(fail("Topic Reachable", e));
                        allPassed = false;
                    }
                }
            }
            case "GCP_COMPUTE_INSTANCE" -> checks.add(Map.of("test", "Instance State (simulated: RUNNING)", "status", "PASS"));
            case "GCP_FIRESTORE_DB" -> checks.add(Map.of("test", "Database Reachable (simulated)", "status", "PASS"));
            case "GCP_GKE_CLUSTER" -> checks.add(Map.of("test", "Cluster State (simulated: RUNNING)", "status", "PASS"));
            default -> {
                checks.add(Map.of("test", "Unsupported Type", "status", "SKIP"));
                allPassed = false;
            }
        }

        result.put("healthy", allPassed);
        result.put("checks", checks);
        return result;
    }

    private static Map<String, String> fail(String test, Exception e) {
        return Map.of("test", test, "status", "FAIL", "error", String.valueOf(e.getMessage()));
    }

    @Override
    public String generateTerraform(CloudResource resource) {
        String gcpId = resource.getCloudResourceId();
        String name = resource.getName();
        long teamId = resource.getTeamId();
        String type = resource.getType();
        String sanitized = name.toLowerCase().replaceAll("[^a-z0-9\\-]", "-");

        StringBuilder tf = new StringBuilder();
        tf.append("# ============================================================\n");
        tf.append("# Generated by 1Click Cloud Portal\n");
        tf.append("# Resource: ").append(name).append(" (ID: ").append(resource.getId()).append(")\n");
        tf.append("# Type: ").append(type).append(" | Team: ").append(teamId).append("\n");
        tf.append("# ============================================================\n\n");
        tf.append("terraform {\n");
        tf.append("  required_providers {\n");
        tf.append("    google = {\n");
        tf.append("      source  = \"hashicorp/google\"\n");
        tf.append("      version = \"~> 5.0\"\n");
        tf.append("    }\n");
        tf.append("  }\n");
        tf.append("}\n\n");
        tf.append("provider \"google\" {\n");
        tf.append("  project = \"").append(projectId).append("\"\n");
        tf.append("  region  = \"").append(region).append("\"\n");
        tf.append("}\n\n");

        switch (type) {
            case "GCP_COMPUTE_INSTANCE" -> {
                tf.append("resource \"google_compute_instance\" \"this\" {\n");
                tf.append("  name         = \"").append(sanitized).append("\"\n");
                tf.append("  machine_type = \"").append(machineType).append("\"\n");
                tf.append("  zone         = \"").append(region).append("-a\"\n\n");
                if (gcpId != null) {
                    tf.append("  # Existing GCP Instance ID: ").append(gcpId).append("\n\n");
                }
                tf.append("  boot_disk {\n");
                tf.append("    initialize_params {\n");
                tf.append("      image = \"").append(imageFamily).append("\"\n");
                tf.append("    }\n");
                tf.append("  }\n\n");
                tf.append("  network_interface {\n");
                tf.append("    network = \"default\"\n");
                tf.append("    access_config {}\n");
                tf.append("  }\n\n");
                tf.append("  labels = {\n");
                tf.append("    managed_by = \"1clickcloud\"\n");
                tf.append("    team_id    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("output \"instance_id\" {\n");
                tf.append("  value = google_compute_instance.this.instance_id\n");
                tf.append("}\n");
            }
            case "GCP_CLOUD_STORAGE" -> {
                String bucketId = (gcpId != null) ? gcpId : sanitized;
                tf.append("resource \"google_storage_bucket\" \"this\" {\n");
                tf.append("  name          = \"").append(bucketId).append("\"\n");
                tf.append("  location      = \"").append(region.toUpperCase()).append("\"\n");
                tf.append("  force_destroy = true\n\n");
                tf.append("  versioning {\n");
                tf.append("    enabled = true\n");
                tf.append("  }\n\n");
                tf.append("  labels = {\n");
                tf.append("    managed_by = \"1clickcloud\"\n");
                tf.append("    team_id    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n");
            }
            case "GCP_PUBSUB_TOPIC" -> {
                tf.append("resource \"google_pubsub_topic\" \"this\" {\n");
                tf.append("  name = \"").append(sanitized).append("\"\n\n");
                tf.append("  labels = {\n");
                tf.append("    managed_by = \"1clickcloud\"\n");
                tf.append("    team_id    = \"").append(teamId).append("\"\n");
                tf.append("  }\n");
                tf.append("}\n");
            }
            case "GCP_FIRESTORE_DB" -> {
                tf.append("resource \"google_firestore_database\" \"this\" {\n");
                tf.append("  name        = \"").append(sanitized).append("\"\n");
                tf.append("  location_id = \"").append(region).append("\"\n");
                tf.append("  type        = \"FIRESTORE_NATIVE\"\n");
                tf.append("}\n");
            }
            case "GCP_GKE_CLUSTER" -> {
                tf.append("resource \"google_container_cluster\" \"this\" {\n");
                tf.append("  name                     = \"").append(sanitized).append("\"\n");
                tf.append("  location                 = \"").append(region).append("\"\n");
                tf.append("  remove_default_node_pool = true\n");
                tf.append("  initial_node_count       = 1\n");
                tf.append("  min_master_version       = \"1.30\"\n");
                tf.append("}\n\n");
                tf.append("resource \"google_container_node_pool\" \"this\" {\n");
                tf.append("  name       = \"").append(sanitized).append("-nodes\"\n");
                tf.append("  cluster    = google_container_cluster.this.name\n");
                tf.append("  location   = \"").append(region).append("\"\n");
                tf.append("  node_count = 2\n\n");
                tf.append("  node_config {\n");
                tf.append("    machine_type = \"e2-medium\"\n");
                tf.append("    labels = {\n");
                tf.append("      managed_by = \"1clickcloud\"\n");
                tf.append("      team_id    = \"").append(teamId).append("\"\n");
                tf.append("    }\n");
                tf.append("  }\n");
                tf.append("}\n\n");
                tf.append("output \"cluster_endpoint\" {\n");
                tf.append("  value = google_container_cluster.this.endpoint\n");
                tf.append("}\n");
            }
            default -> tf.append("# Terraform generation not yet supported for type: ").append(type).append("\n");
        }

        return tf.toString();
    }

    @Override
    public void seedWithMockData(String type, String cloudResourceId) {
        if (!"GCP_CLOUD_STORAGE".equals(type)) {
            return; // Only Cloud Storage buckets support auto-seed
        }
        Storage storage = storage();
        if (storage == null) {
            LOG.warn("Simulating auto-seed of mock data into GCS bucket '{}' (GCP client not configured). No real objects written.",
                    cloudResourceId);
            return;
        }
        LOG.info("Auto-seeding mock data into GCS bucket: {}", cloudResourceId);
        try {
            String usersJson = "[" +
                    "{\"id\":1,\"name\":\"Alice Johnson\",\"email\":\"alice@example.com\",\"role\":\"admin\"}," +
                    "{\"id\":2,\"name\":\"Bob Smith\",\"email\":\"bob@example.com\",\"role\":\"developer\"}," +
                    "{\"id\":3,\"name\":\"Carol Davis\",\"email\":\"carol@example.com\",\"role\":\"tester\"}," +
                    "{\"id\":4,\"name\":\"Dave Wilson\",\"email\":\"dave@example.com\",\"role\":\"devops\"}," +
                    "{\"id\":5,\"name\":\"Eva Martinez\",\"email\":\"eva@example.com\",\"role\":\"manager\"}" +
                    "]";
            storage.create(BlobInfo.newBuilder(BlobId.of(cloudResourceId, "mock-data/sample-users.json"))
                    .setContentType("application/json").build(), usersJson.getBytes(StandardCharsets.UTF_8));
            LOG.info("Seeded: mock-data/sample-users.json");

            String configJson = "{" +
                    "\"appName\":\"1Click-TestApp\"," +
                    "\"version\":\"2.1.0\"," +
                    "\"environment\":\"staging\"," +
                    "\"features\":{\"darkMode\":true,\"notifications\":true,\"analytics\":false}," +
                    "\"database\":{\"host\":\"db.example.com\",\"port\":5432,\"name\":\"testdb\"}" +
                    "}";
            storage.create(BlobInfo.newBuilder(BlobId.of(cloudResourceId, "mock-data/test-config.json"))
                    .setContentType("application/json").build(), configJson.getBytes(StandardCharsets.UTF_8));
            LOG.info("Seeded: mock-data/test-config.json");

            String invoiceCsv = "invoice_id,customer,amount,currency,date,status\n" +
                    "INV-001,Acme Corp,1500.00,USD,2025-01-15,PAID\n" +
                    "INV-002,Global Tech,3200.50,USD,2025-02-20,PENDING\n" +
                    "INV-003,StartupXYZ,750.00,USD,2025-03-10,PAID\n" +
                    "INV-004,CloudNine Inc,4800.75,USD,2025-04-05,OVERDUE\n" +
                    "INV-005,DataFlow Ltd,2100.00,USD,2025-05-18,PAID";
            storage.create(BlobInfo.newBuilder(BlobId.of(cloudResourceId, "mock-data/dummy-invoice.csv"))
                    .setContentType("text/csv").build(), invoiceCsv.getBytes(StandardCharsets.UTF_8));
            LOG.info("Seeded: mock-data/dummy-invoice.csv");

            LOG.info("Successfully seeded 3 mock data files into bucket: {}", cloudResourceId);
        } catch (Exception e) {
            LOG.warn("Auto-seed failed for bucket '{}' (non-fatal): {}", cloudResourceId, e.getMessage());
        }
    }
}
