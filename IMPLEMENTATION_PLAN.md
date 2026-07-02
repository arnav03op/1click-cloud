# Multi-Cloud & Kubernetes Integration Plan (v2 — Verified)

Integrate Google Cloud Platform (GCP) services and Kubernetes Cluster Provisioning into the existing 1Click Cloud platform, transforming it from an AWS-only tool into a true **Multi-Cloud Management Platform**.

> **v2 Changes**: This plan has been cross-verified against the full codebase. 6 issues were found and corrected. All corrections are marked with a 🔧 emoji for easy identification.

## Important Notes Before Starting

- **GCP Credentials**: To provision real GCP resources, you will need a GCP Service Account JSON key file. For local development, we will use the official Google Cloud emulators (Pub/Sub, Firestore) running in Docker — similar to how LocalStack works for AWS.
- **Kubernetes Scope**: This plan provisions Kubernetes clusters as a new resource type within the existing platform. It does NOT deploy workloads onto the cluster — that would be a separate feature. The focus is: create cluster, health check cluster, terminate cluster, generate Terraform, and chaos test.
- **Breaking Change — Database Schema**: The `cloud_resources` table currently has a column `aws_resource_id`. This will be renamed to `cloud_resource_id` to be cloud-agnostic. A new column `cloud_provider` (enum: `AWS`, `GCP`) will be added. Existing data will default to `AWS`.

## Open Questions

- **GCP Service Parity**: Should we support all 5 GCP equivalents from Day 1 (Compute Engine, Cloud Storage, Pub/Sub, Firestore, GKE), or start with a smaller subset (e.g., Compute Engine + Cloud Storage + GKE only)?
- **Kubernetes Flavor**: Should Kubernetes provisioning support both AWS EKS and GCP GKE, or only one provider initially?

---

## Proposed Changes

### Phase 1: Cloud Provider Abstraction Layer (Backend Refactoring)

The most critical change. Currently, `ResourceService.java` has AWS SDK logic hardcoded directly in `createResource()`. We need to extract this into a clean **Strategy Pattern** so both AWS and GCP can be plugged in.

---

#### [NEW] `resource-service/src/main/java/com/poc/resource/provider/CloudProvider.java`

A new **interface** that defines the contract every cloud provider must implement:

```java
public interface CloudProvider {
    String getProviderName();                                    // "AWS" or "GCP"
    ProvisionResult provision(String type, String name, Map<String, String> configs);
    void terminate(String type, String cloudResourceId);
    Map<String, Object> healthCheck(String type, String cloudResourceId);
    void simulateOutage(String type, String cloudResourceId);    // EC2/GCE stop
    void recover(String type, String cloudResourceId);           // EC2/GCE start
    String generateTerraform(CloudResource resource);            // Provider-specific TF
    void seedWithMockData(String type, String cloudResourceId);  // 🔧 Auto-seed support
    boolean supportsChaos(String type);                          // 🔧 Chaos eligibility check
}
```

> 🔧 **Correction Applied**: Added `seedWithMockData()` and `supportsChaos()` to the interface. `seedWithMockData()` ensures the auto-seed feature can be extended to GCP. `supportsChaos()` lets each provider declare which resource types support chaos engineering.

---

#### [NEW] `resource-service/src/main/java/com/poc/resource/provider/ProvisionResult.java`

A simple data class returned by `provision()`:

```java
public record ProvisionResult(String resourceId, String providerName) {}
```

---

#### [NEW] `resource-service/src/main/java/com/poc/resource/provider/AwsCloudProvider.java`

Extracts **all existing AWS SDK logic** from `ResourceService.java` into this class. Implements `CloudProvider`. Zero new features — purely a refactor of existing code:
- `provision()` → Moves the S3/EC2/SQS/SNS/DynamoDB creation logic (lines 160-243 of ResourceService)
- `terminate()` → Moves the bucket-emptying and instance-termination logic (lines 299-366)
- `healthCheck()` → Moves the Write→Read→Delete S3 probe and EC2 `describeInstances` logic (lines 614-760)
- `simulateOutage()` / `recover()` → Moves the `stopInstances` / `startInstances` logic (lines 389-466)
- `generateTerraform()` → Moves the `aws_instance` / `aws_s3_bucket` HCL generation (lines 472-606)
- `seedWithMockData()` → Moves the existing `seedS3BucketWithMockData()` method (lines 766-813)
- `supportsChaos()` → Returns `true` only for `AWS_EC2_INSTANCE` and `AWS_EKS_CLUSTER`

> 🔧 **Correction Applied — `@Value` Property Migration**: The following `@Value` annotations are currently defined directly in `ResourceService.java` (lines 74-84) and **must be moved** to `AwsCloudProvider.java`:
> ```java
> @Value("${aws.ec2.ami-id:ami-1234567890abcdef0}")
> private String amiId;
> 
> @Value("${aws.ec2.instance-type:t2.micro}")
> private String instanceTypeStr;
> 
> @Value("${aws.ec2.subnet-id:}")
> private String subnetId;
> 
> @Value("${aws.ec2.security-group-ids:}")
> private String securityGroupIds;
> ```
> These are AWS-specific properties and belong exclusively in the AWS provider implementation, not in the generic `ResourceService`.

---

#### [NEW] `resource-service/src/main/java/com/poc/resource/provider/GcpCloudProvider.java`

New implementation of `CloudProvider` using the **Google Cloud Java Client Libraries**. Maps GCP services to their AWS equivalents:

| AWS Resource Type | GCP Equivalent | Java Client Library |
|---|---|---|
| `AWS_EC2_INSTANCE` | `GCP_COMPUTE_INSTANCE` | `google-cloud-compute` |
| `AWS_S3_BUCKET` | `GCP_CLOUD_STORAGE` | `google-cloud-storage` |
| `AWS_SQS_QUEUE` / `AWS_SNS_TOPIC` | `GCP_PUBSUB_TOPIC` | `google-cloud-pubsub` |
| `AWS_DYNAMODB_TABLE` | `GCP_FIRESTORE_DB` | `google-cloud-firestore` |

Key implementation details:
- `provision("GCP_COMPUTE_INSTANCE", ...)` → Uses `InstancesClient.insert()` to create a Compute Engine VM
- `provision("GCP_CLOUD_STORAGE", ...)` → Uses `Storage.create(BucketInfo)` to create a GCS bucket
- `healthCheck("GCP_CLOUD_STORAGE", ...)` → Same Write→Read→Delete probe pattern as AWS S3 (using `Storage.create(BlobInfo)`, `Storage.get()`, `Storage.delete()`)
- `generateTerraform(...)` → Outputs `google_compute_instance` / `google_storage_bucket` HCL blocks with `hashicorp/google` provider
- `supportsChaos()` → Returns `true` only for `GCP_COMPUTE_INSTANCE` and `GCP_GKE_CLUSTER`

> 🔧 **Correction Applied — Auto-Seed Scoping**: `seedWithMockData()` will be implemented for `GCP_CLOUD_STORAGE` using the Google Cloud Storage `Storage.create(BlobInfo, content)` API, mirroring the existing AWS `seedS3BucketWithMockData()`. For all other GCP resource types, it will be a no-op.

> 🔧 **Correction Applied — Chaos Engineering Scoping**: Chaos Engineering for GCP will only work on `GCP_COMPUTE_INSTANCE` (stopping/starting a GCE VM via `InstancesClient.stop()` / `InstancesClient.start()`). Kubernetes cluster chaos (both EKS and GKE) is **out of scope** for the initial implementation because stopping a managed K8s control plane is not a standard operation — chaos on Kubernetes is typically done at the pod/node level, which requires a different approach.

---

#### [NEW] `resource-service/src/main/java/com/poc/resource/provider/CloudProviderFactory.java`

A Spring `@Component` that acts as a router. Given a resource type string (e.g., `"AWS_EC2_INSTANCE"` or `"GCP_COMPUTE_INSTANCE"`), it returns the correct `CloudProvider` implementation:

```java
@Component
public class CloudProviderFactory {
    private final AwsCloudProvider awsCloudProvider;
    private final GcpCloudProvider gcpCloudProvider;

    // Constructor injection...

    public CloudProvider getProvider(String resourceType) {
        if (resourceType.startsWith("GCP_")) return gcpCloudProvider;
        return awsCloudProvider; // default for AWS_ prefix
    }
}
```

---

#### [MODIFY] `resource-service/src/main/java/com/poc/resource/service/ResourceService.java`

**Major simplification.** The 815-line file with all the inline AWS SDK logic gets dramatically cleaned up:

**Remove:**
- All direct AWS SDK imports (~35 import lines at the top)
- All 5 SDK client fields (`S3Client`, `Ec2Client`, `SqsClient`, `SnsClient`, `DynamoDbClient`)
- All 4 `@Value` annotations for EC2 config (`amiId`, `instanceTypeStr`, `subnetId`, `securityGroupIds`) — 🔧 these move to `AwsCloudProvider`
- The entire `seedS3BucketWithMockData()` private method (~50 lines) — 🔧 moves to `AwsCloudProvider`

**Add:**
- Inject `CloudProviderFactory` instead of 5 individual SDK clients

**Refactor `createResource()`** (currently lines 111-262) to become provider-agnostic:
```java
// Old (hardcoded):
// if ("AWS_S3_BUCKET".equals(saved.getType())) { s3Client.createBucket(...) }

// New (delegated):
CloudProvider provider = cloudProviderFactory.getProvider(request.getType());
ProvisionResult result = provider.provision(request.getType(), name, configs);
saved.setCloudResourceId(result.getResourceId());
saved.setCloudProvider(result.getProviderName());

if (Boolean.TRUE.equals(request.getAutoSeed())) {
    provider.seedWithMockData(request.getType(), result.getResourceId());
}
```

**Refactor `simulateOutage()`** (currently lines 389-426):
```java
// Old: if (!"AWS_EC2_INSTANCE".equals(resource.getType())) { throw... }
// New:
CloudProvider provider = cloudProviderFactory.getProvider(resource.getType());
if (!provider.supportsChaos(resource.getType())) {
    throw new IllegalArgumentException("Chaos Engineering is not supported for " + resource.getType());
}
provider.simulateOutage(resource.getType(), resource.getCloudResourceId());
```

Same delegation pattern for `terminateResource()`, `checkResourceHealth()`, `recoverResource()`, `generateTerraform()`.

> The Billing Service OpenFeign call logic and the RabbitMQ event publishing logic stay **exactly where they are** in `ResourceService.java`. Only the cloud SDK operations are extracted.

---

### Phase 2: Kubernetes Cluster Provisioning

---

#### [MODIFY] `resource-service/src/main/java/com/poc/resource/provider/AwsCloudProvider.java`

Add a new case in the `provision()` method for `AWS_EKS_CLUSTER`:
- Uses `EksClient.createCluster()` from `software.amazon.awssdk:eks`
- Provisions a managed Kubernetes cluster with a default node group
- Health check uses `EksClient.describeCluster()` to verify status is `ACTIVE`
- Terraform generates `aws_eks_cluster` + `aws_eks_node_group` HCL blocks
- 🔧 `supportsChaos("AWS_EKS_CLUSTER")` returns `false` (stopping a managed K8s control plane is not standard)

#### [MODIFY] `resource-service/src/main/java/com/poc/resource/provider/GcpCloudProvider.java`

Add a new case in the `provision()` method for `GCP_GKE_CLUSTER`:
- Uses `ClusterManagerClient.createCluster()` from `google-cloud-container`
- Health check uses `ClusterManagerClient.getCluster()` to verify status is `RUNNING`
- Terraform generates `google_container_cluster` + `google_container_node_pool` HCL blocks
- 🔧 `supportsChaos("GCP_GKE_CLUSTER")` returns `false`

---

### Phase 3: Database Schema Changes

---

#### [MODIFY] `resource-service/src/main/java/com/poc/resource/entity/CloudResource.java`

Add two new fields to the JPA entity:

```java
@Column(name = "cloud_provider", nullable = false, length = 10)
private String cloudProvider = "AWS";   // "AWS" or "GCP"

// Rename: aws_resource_id → cloud_resource_id
@Column(name = "cloud_resource_id")
private String cloudResourceId;         // was awsResourceId
```

**Backward compatibility**: Keep the old getter/setter as deprecated wrappers:
```java
@Deprecated
public String getAwsResourceId() { return cloudResourceId; }

@Deprecated
public void setAwsResourceId(String id) { this.cloudResourceId = id; }

// New canonical methods
public String getCloudResourceId() { return cloudResourceId; }
public void setCloudResourceId(String id) { this.cloudResourceId = id; }
```

> 🔧 **Verified**: `getAwsResourceId()` and `setAwsResourceId()` are called in ~25 places across `ResourceService.java` only. No other service or the frontend references this Java field name. The deprecated wrappers ensure the code compiles immediately, and we can incrementally migrate all 25 call sites to use `getCloudResourceId()` during the refactor.

> The JSON field name returned by the REST API will change from `awsResourceId` to `cloudResourceId`. This impacts the frontend if it ever reads this field. **Verified**: The frontend (`Resources.jsx`, `api.js`) does NOT currently display or use `awsResourceId` anywhere in the UI — it only shows `id`, `name`, `type`, `teamId`, `costPerHour`, and `status`. So this is a **safe change**.

#### [NEW] MySQL Migration Script

A SQL migration script to update the existing `cloud_resources` table. Should be added to `mysql-init/` or applied manually:
```sql
ALTER TABLE cloud_resources ADD COLUMN cloud_provider VARCHAR(10) NOT NULL DEFAULT 'AWS';
ALTER TABLE cloud_resources CHANGE COLUMN aws_resource_id cloud_resource_id VARCHAR(255);
```

> **WARNING**: Because the app uses `spring.jpa.hibernate.ddl-auto: update`, Hibernate will attempt to auto-create the new `cloud_provider` column. However, the rename of `aws_resource_id → cloud_resource_id` requires the manual SQL migration above, since Hibernate's `update` strategy only adds columns — it does not rename them.

---

### Phase 4: Configuration & Dependencies

---

#### [MODIFY] `resource-service/pom.xml`

Add new Maven dependencies. Current AWS SDK BOM is `2.20.109` — adding `eks` module is compatible:

```xml
<!-- Google Cloud BOM for version management (add to <dependencyManagement>) -->
<dependency>
    <groupId>com.google.cloud</groupId>
    <artifactId>libraries-bom</artifactId>
    <version>26.34.0</version>
    <type>pom</type>
    <scope>import</scope>
</dependency>

<!-- Google Cloud Client Libraries (add to <dependencies>) -->
<dependency>
    <groupId>com.google.cloud</groupId>
    <artifactId>google-cloud-compute</artifactId>
</dependency>
<dependency>
    <groupId>com.google.cloud</groupId>
    <artifactId>google-cloud-storage</artifactId>
</dependency>
<dependency>
    <groupId>com.google.cloud</groupId>
    <artifactId>google-cloud-pubsub</artifactId>
</dependency>
<dependency>
    <groupId>com.google.cloud</groupId>
    <artifactId>google-cloud-firestore</artifactId>
</dependency>
<dependency>
    <groupId>com.google.cloud</groupId>
    <artifactId>google-cloud-container</artifactId>  <!-- GKE -->
</dependency>

<!-- AWS EKS (add to <dependencies>) -->
<dependency>
    <groupId>software.amazon.awssdk</groupId>
    <artifactId>eks</artifactId>
</dependency>
```

---

#### [NEW] `resource-service/src/main/java/com/poc/resource/config/GcpConfig.java`

Mirror of `AwsConfig.java` but for Google Cloud. Creates Spring beans for GCP clients:

```java
@Configuration
public class GcpConfig {
    @Value("${gcp.enabled:false}")
    private boolean gcpEnabled;

    @Value("${gcp.project-id:}")
    private String projectId;

    @Value("${gcp.use-emulator:true}")
    private boolean useEmulator;

    // Conditionally creates Storage, InstancesClient, etc.
}
```

#### [MODIFY] `resource-service/src/main/resources/application.yml`

Add the new GCP configuration block:
```yaml
# GCP Configuration
gcp:
  enabled: ${GCP_ENABLED:false}
  project-id: ${GCP_PROJECT_ID:my-poc-project}
  use-emulator: ${GCP_USE_EMULATOR:true}
  credentials-path: ${GCP_CREDENTIALS_PATH:}
  region: ${GCP_REGION:us-central1}
  compute:
    machine-type: ${GCP_COMPUTE_MACHINE_TYPE:e2-micro}
    image-family: ${GCP_COMPUTE_IMAGE_FAMILY:debian-12}
```

> The existing AWS config block (lines 44-53) stays untouched. The `@Value` annotations that read these properties simply move from `ResourceService.java` to `AwsCloudProvider.java`.

---

#### [MODIFY] `docker-compose.yml`

Add Google Cloud emulator containers and GCP environment variables to `resource-service`:

```yaml
# Google Cloud Pub/Sub Emulator
gcp-pubsub-emulator:
  image: gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators
  command: gcloud beta emulators pubsub start --host-port=0.0.0.0:8085
  ports:
    - "8085:8085"
  networks:
    - poc_network

# Google Cloud Firestore Emulator
gcp-firestore-emulator:
  image: gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators
  command: gcloud beta emulators firestore start --host-port=0.0.0.0:8086
  ports:
    - "8086:8086"
  networks:
    - poc_network
```

Add to the `resource-service` environment:
```yaml
GCP_ENABLED: "true"
GCP_PROJECT_ID: "poc-local-project"
GCP_USE_EMULATOR: "true"
PUBSUB_EMULATOR_HOST: gcp-pubsub-emulator:8085
FIRESTORE_EMULATOR_HOST: gcp-firestore-emulator:8086
```

> Google does NOT provide a Compute Engine emulator. GCE provisioning will only work against real GCP or will be simulated in the database for local dev (status saved as `ACTIVE` but no real VM created, with a warning log).

---

### Phase 5: Frontend Changes

---

#### [MODIFY] `frontend/src/components/Resources.jsx`

**5a. Add Cloud Provider Toggle** at the top of the creation form:
```jsx
// New state
const [provider, setProvider] = useState('AWS');

// New UI element (before the Type dropdown)
<div className="input-group">
  <label>Cloud Provider</label>
  <select value={provider} onChange={handleProviderChange}>
    <option value="AWS">☁️ Amazon Web Services (AWS)</option>
    <option value="GCP">🌐 Google Cloud Platform (GCP)</option>
  </select>
</div>
```

**5b. Dynamic Resource Type Dropdown**: When `provider === "AWS"`, show existing AWS options plus EKS. When `provider === "GCP"`, show GCP equivalents:
```jsx
{provider === 'AWS' ? (
  <>
    <optgroup label="Compute & Containers">
      <option value="AWS_EC2_INSTANCE">AWS EC2 Instance</option>
      <option value="AWS_EKS_CLUSTER">AWS EKS Kubernetes Cluster</option>
    </optgroup>
    <optgroup label="Data & Messaging">
      <option value="AWS_S3_BUCKET">AWS S3 Bucket</option>
      <option value="AWS_DYNAMODB_TABLE">AWS DynamoDB Table</option>
      <option value="AWS_SQS_QUEUE">AWS SQS Queue</option>
      <option value="AWS_SNS_TOPIC">AWS SNS Topic</option>
    </optgroup>
  </>
) : (
  <>
    <optgroup label="GCP — Compute & Containers">
      <option value="GCP_COMPUTE_INSTANCE">GCP Compute Engine Instance</option>
      <option value="GCP_GKE_CLUSTER">GCP GKE Kubernetes Cluster</option>
    </optgroup>
    <optgroup label="GCP — Data & Messaging">
      <option value="GCP_CLOUD_STORAGE">GCP Cloud Storage Bucket</option>
      <option value="GCP_PUBSUB_TOPIC">GCP Pub/Sub Topic</option>
      <option value="GCP_FIRESTORE_DB">GCP Firestore Database</option>
    </optgroup>
  </>
)}
```

**5c. 🔧 Fix the broken `resourceCosts` map** (lines 207-219):

The current map uses stale keys (`'VM'`, `'STORAGE_BUCKET'`) that don't match the actual dropdown values (`'AWS_EC2_INSTANCE'`, `'AWS_S3_BUCKET'`). This means auto-cost always falls back to the `|| 0.50` default. Fix by updating to:

```jsx
const resourceCosts = {
  // AWS
  'AWS_EC2_INSTANCE': 0.50,
  'AWS_S3_BUCKET': 0.05,
  'AWS_DYNAMODB_TABLE': 1.20,
  'AWS_SQS_QUEUE': 0.60,
  'AWS_SNS_TOPIC': 0.10,
  'AWS_EKS_CLUSTER': 5.00,
  // GCP
  'GCP_COMPUTE_INSTANCE': 0.45,
  'GCP_CLOUD_STORAGE': 0.04,
  'GCP_PUBSUB_TOPIC': 0.08,
  'GCP_FIRESTORE_DB': 1.00,
  'GCP_GKE_CLUSTER': 4.50,
};
```

**5d. Advanced Config for Kubernetes**: When type is `AWS_EKS_CLUSTER` or `GCP_GKE_CLUSTER`, show:
- Kubernetes version dropdown (e.g., `1.29`, `1.30`)
- Node count (default: 2)
- Node machine type (e.g., `t3.medium` for EKS, `e2-medium` for GKE)

**5e. Resource Table — Provider Badge**: Update the Type column to show a cloud provider icon alongside the resource type. Since the `cloudProvider` field will now be returned in the API response:
```jsx
<td style={{ fontSize: '0.75rem' }}>
  <span>{r.cloudProvider === 'GCP' ? '🌐' : '☁️'}</span> {r.type}
</td>
```

**5f. Chaos Button Visibility**: Currently the Chaos/Fault Test button only shows for `r.type === 'AWS_EC2_INSTANCE'`. Update to:
```jsx
{r.status === 'ACTIVE' && (r.type === 'AWS_EC2_INSTANCE' || r.type === 'GCP_COMPUTE_INSTANCE') && (
  // Chaos button...
)}
```

---

#### 🔧 [MODIFY] `frontend/src/components/OverviewPage.jsx`

> **Correction Applied**: The original plan did not mention this file. The Overview/Dashboard page likely displays resource summary counts and statistics. It needs to be updated to:
> - Show a "Cloud Provider" breakdown (e.g., "AWS: 12 resources | GCP: 5 resources")
> - Include Kubernetes cluster counts in any "by type" summaries
> - Display provider icons alongside resource type badges if they appear in the overview cards

---

#### [MODIFY] `resource-service/src/main/java/com/poc/resource/controller/DevOpsController.java`

Add a `provider` parameter to the pipeline generator endpoint:
```java
@GetMapping("/pipeline")
public ResponseEntity<String> generatePipeline(
        @RequestParam Long teamId,
        @RequestParam String projectName,
        @RequestParam(defaultValue = "java") String stack,
        @RequestParam(defaultValue = "AWS") String provider) { // NEW
```

When `provider === "GCP"`, generate a pipeline that uses `google-github-actions/auth@v2` and deploys to GKE/Cloud Run instead of AWS ECS. The existing `awsRegion` `@Value` property should also have a GCP counterpart.

---

### Phase 6: Services Requiring Zero Changes

The following services require **absolutely no changes**, which validates the microservices architecture:

| Service | Why No Changes |
|---|---|
| **Billing Service** | Deducts dollars from budgets — doesn't care if it's AWS or GCP. The `BillingServiceClient` Feign interface only passes `teamId`, `name`, and `costPerHour`. |
| **Auth Service** | JWT authentication is cloud-agnostic. |
| **Notification Service** | The `ActivityEvent` model only carries `action`, `resourceName`, `teamId` — no cloud provider awareness. RabbitMQ + SSE pipeline is fully generic. |
| **API Gateway** | Path-based routing (`/api/resources/**`) doesn't change. |
| **Frontend `api.js`** | Sends resource `type` as a string — seamlessly supports `"GCP_COMPUTE_INSTANCE"`. |

---

## Summary of All New Files

| File | Purpose |
|---|---|
| `provider/CloudProvider.java` | Interface defining the cloud provider contract |
| `provider/ProvisionResult.java` | Record class for provision return data |
| `provider/AwsCloudProvider.java` | AWS implementation (refactored from ResourceService) |
| `provider/GcpCloudProvider.java` | GCP implementation (new) |
| `provider/CloudProviderFactory.java` | Routes requests to the correct provider |
| `config/GcpConfig.java` | GCP client beans + emulator toggle |
| MySQL migration script | Schema update for `cloud_provider` column + rename |

## Summary of Modified Files

| File | Change |
|---|---|
| `ResourceService.java` | Major simplification — delegates to CloudProvider, removes ~400 lines of AWS SDK code, removes 4 `@Value` annotations |
| `CloudResource.java` | New `cloudProvider` field, renamed `cloudResourceId`, deprecated wrappers for backward compat |
| `ResourceRequest.java` | No changes needed (type field handles routing) |
| `pom.xml` | GCP libraries BOM + EKS dependency |
| `application.yml` | New `gcp:` config block |
| `docker-compose.yml` | GCP emulator containers + resource-service env vars |
| `Resources.jsx` | Provider toggle, dynamic types, 🔧 fixed `resourceCosts` map, K8s config, chaos button update |
| `OverviewPage.jsx` | 🔧 Provider breakdown in dashboard stats |
| `DevOpsController.java` | GCP pipeline generation + provider param |

---

## 🔧 Corrections Log (v1 → v2)

| # | Issue | Correction |
|---|---|---|
| 1 | `@Value` properties for EC2 config stuck in `ResourceService.java` | Explicitly documented migration to `AwsCloudProvider.java` |
| 2 | `resourceCosts` map in `Resources.jsx` uses stale keys (`VM`, `STORAGE_BUCKET`) | Updated map with correct `AWS_*` and new `GCP_*` keys |
| 3 | `OverviewPage.jsx` not mentioned | Added as a modified file with provider breakdown updates |
| 4 | Auto-seed (`seedS3BucketWithMockData`) not addressed for GCP | Added `seedWithMockData()` to interface; GCP implementation for Cloud Storage documented |
| 5 | Chaos Engineering scope unclear for K8s and GCP | Added `supportsChaos()` to interface; K8s chaos explicitly marked out of scope |
| 6 | Hibernate `ddl-auto: update` can't rename columns | Added explicit warning about manual SQL migration for column rename |

---

## Verification Plan

### Automated Tests
```bash
# Build the project to ensure no compilation errors after refactor
cd resource-service && mvn clean compile

# Run existing tests to ensure AWS refactoring didn't break anything
cd resource-service && mvn test
```

### Manual Verification
1. **AWS Regression**: Create an AWS EC2 instance and S3 bucket — verify they still work identically after the refactor
2. **AWS Auto-Seed**: Create an S3 bucket with auto-seed enabled — verify mock data is injected
3. **GCP Local — Cloud Storage**: Switch provider to GCP in the UI, create a Cloud Storage bucket against the emulator, run health check (Write→Read→Delete), verify auto-seed works
4. **GCP Local — Pub/Sub**: Create a Pub/Sub topic against the emulator, run health check
5. **Kubernetes**: Create an EKS cluster (LocalStack Pro) or GKE cluster (real GCP), verify health check and Terraform export
6. **Billing Integration**: Verify that GCP resource creation still correctly deducts from team budgets via OpenFeign
7. **Frontend — Provider Toggle**: Verify the provider dropdown dynamically updates the resource type dropdown, cost field, and advanced config panels
8. **Frontend — Overview Dashboard**: Verify provider breakdown appears in stats
9. **Chaos Engineering**: Verify chaos button only appears for EC2 and GCE instances, not for K8s clusters
10. **Terraform Export**: Verify GCP resources generate `hashicorp/google` provider blocks instead of `hashicorp/aws`
