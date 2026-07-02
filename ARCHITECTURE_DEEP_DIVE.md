
# Architecture Deep Dive — LocalStack/AWS SDK, GCP Integration & Distributed Tracing

This document explains **how** three major pieces of `resource-service` actually work under the hood: the AWS SDK + LocalStack integration, the GCP integration, and the OpenTelemetry + Jaeger distributed tracing setup. For each, it points to the exact file, walks through the code, and explains how the pieces talk to each other.

---

## Part 1 — LocalStack + AWS SDK Integration

### 1.1 The idea

The app never talks to a "fake AWS" — it talks to the **real AWS Java SDK v2** (`software.amazon.awssdk`), exactly as it would in production. The only thing that changes between dev and prod is **where the SDK client points its requests**:

- **Local dev** → `AWS_USE_LOCALSTACK=true` → SDK clients are built with `.endpointOverride(http://localhost:4566)`, which redirects every S3/EC2/SQS/SNS/DynamoDB call to the **LocalStack** container instead of `amazonaws.com`.
- **Real AWS** (your current `docker-compose.yml`) → `AWS_USE_LOCALSTACK=false` → the SDK clients use their default AWS endpoints and your real `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`, so calls hit **actual AWS**.

This means the exact same Java code path provisions either a LocalStack-simulated resource or a real AWS resource — only the endpoint/credentials differ. That's the whole trick.

### 1.2 Where the LocalStack container lives

**File:** [`docker-compose.yml`](docker-compose.yml) (lines 60–77)

```yaml
localstack:
  image: localstack/localstack:3.4.0
  container_name: poc-localstack
  ports:
    - "4566:4566"            # LocalStack Gateway — ALL AWS APIs multiplexed on one port
    - "4510-4559:4510-4559"  # Some services (e.g. Lambda) use extra ports in this range
  environment:
    - DEBUG=1
    - DOCKER_HOST=unix:///var/run/docker.sock
  volumes:
    - "/var/run/docker.sock:/var/run/docker.sock"   # lets LocalStack spin up its own containers for some emulated services
    - "localstack-data:/var/lib/localstack"          # persists emulated resource state across restarts
```

LocalStack listens on a single port (`4566`) and internally routes each request to the right emulated AWS service based on the request signature — that's why every AWS SDK client below shares one `AWS_ENDPOINT`.

**resource-service's env block** (lines 128–153 in `docker-compose.yml`) currently has:
```yaml
AWS_USE_LOCALSTACK: "false"     # <-- pointed at REAL AWS right now
AWS_ACCESS_KEY_ID: your_access_key
AWS_SECRET_ACCESS_KEY: your_secret_key
AWS_ENDPOINT: http://poc-localstack:4566   # ignored while USE_LOCALSTACK=false
AWS_REGION: eu-north-1
```
Flip `AWS_USE_LOCALSTACK` to `"true"` to redirect everything back to the LocalStack container without touching any Java code.

### 1.3 Building the AWS SDK clients

**File:** [`resource-service/src/main/java/com/poc/resource/config/AwsConfig.java`](resource-service/src/main/java/com/poc/resource/config/AwsConfig.java)

This is a `@Configuration` class that creates one Spring `@Bean` per AWS service client (`S3Client`, `Ec2Client`, `SqsClient`, `SnsClient`, `DynamoDbClient`). Each bean method follows the same pattern:

```java
@Bean
public S3Client s3Client() {
    S3ClientBuilder builder = S3Client.builder().region(Region.of(awsRegion));

    if (useLocalStack) {
        builder.endpointOverride(URI.create(awsEndpoint))                                   // → http://localhost:4566
               .credentialsProvider(StaticCredentialsProvider.create(
                       AwsBasicCredentials.create(accessKey, secretKey)))                     // → "test"/"test" dummy creds
               .forcePathStyle(true);                                                         // LocalStack needs path-style S3 URLs
    } else {
        builder.credentialsProvider(DefaultCredentialsProvider.create());                     // → real AWS creds from env/instance profile
    }

    return builder.build();
}
```

The `useLocalStack`, `awsEndpoint`, `awsRegion`, `accessKey`, `secretKey` fields are `@Value`-injected from `application.yml`'s `aws:` block, which in turn reads from the `AWS_*` environment variables set in `docker-compose.yml`. That's the full injection chain:

```
docker-compose.yml env vars
        ↓
application.yml  aws.use-localstack / aws.endpoint / aws.region / aws.access-key / aws.secret-key
        ↓
AwsConfig.java  @Value fields
        ↓
S3Client / Ec2Client / SqsClient / SnsClient / DynamoDbClient beans
```

These 5 beans are Spring singletons — they're built once at startup and injected wherever needed.

### 1.4 Where the SDK clients are actually used

**File:** [`resource-service/src/main/java/com/poc/resource/provider/AwsCloudProvider.java`](resource-service/src/main/java/com/poc/resource/provider/AwsCloudProvider.java)

This class receives the 5 client beans via constructor injection and implements the `CloudProvider` interface (see §3). It's where every real AWS SDK call lives:

| Method | What it does | Key SDK calls |
|---|---|---|
| `provision(type, name, configs)` | Creates the real resource | `s3Client.createBucket(...)`, `ec2Client.runInstances(...)`, `sqsClient.createQueue(...)`, `snsClient.createTopic(...)`, `dynamoDbClient.createTable(...)` |
| `terminate(type, id)` | Deletes it | empties + `s3Client.deleteBucket(...)`, `ec2Client.terminateInstances(...)`, etc. |
| `healthCheck(type, id)` | Live infra probe | S3: write→read→delete a probe object; EC2: `describeInstances`; SQS/SNS/DynamoDB: `getQueueAttributes`/`getTopicAttributes`/`describeTable` |
| `simulateOutage` / `recover` | Chaos engineering | `ec2Client.stopInstances(...)` / `startInstances(...)` |
| `generateTerraform(resource)` | Builds HCL text | Pure string building — no SDK call |
| `seedWithMockData(type, id)` | Auto-seed | `s3Client.putObject(...)` × 3 (sample JSON/CSV files) |
| `supportsChaos(type)` | `true` only for `AWS_EC2_INSTANCE` | — |

Example — the S3 bucket provisioning path (`AwsCloudProvider.java`, inside `provision()`):
```java
if ("AWS_S3_BUCKET".equals(type)) {
    String bucketName = name.toLowerCase().replaceAll("[^a-z0-9-]", "-") + "-" + System.currentTimeMillis();
    s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
    // ...optional versioning / public-access-block config...
    resourceId = bucketName;
}
```
`s3Client` here is the exact same bean from `AwsConfig` — whether it's pointed at LocalStack or real AWS was decided once, at startup, in `AwsConfig`. `AwsCloudProvider` has no idea which one it's talking to; it just calls the SDK normally.

### 1.5 How a request reaches `AwsCloudProvider`

**File:** [`resource-service/src/main/java/com/poc/resource/service/ResourceService.java`](resource-service/src/main/java/com/poc/resource/service/ResourceService.java)

`ResourceService` is the orchestrator called by the REST controller. It never touches the AWS SDK directly — it asks a **factory** for "the right provider" and delegates:

```java
CloudProvider provider = cloudProviderFactory.getProvider(saved.getType());   // "AWS_S3_BUCKET" → AwsCloudProvider
ProvisionResult result = provider.provision(saved.getType(), saved.getName(), request.getConfigurations());
saved.setCloudResourceId(result.resourceId());   // e.g. the real bucket name / instance id
saved.setCloudProvider(result.providerName());   // "AWS"
```

So the full call chain for "create an EC2 instance" is:

```
Frontend (Resources.jsx)
   → POST /api/resources  (via api-gateway)
      → ResourceController.createResource()
         → ResourceService.createResource()
            → CloudProviderFactory.getProvider("AWS_EC2_INSTANCE")   → returns AwsCloudProvider bean
               → AwsCloudProvider.provision(...)
                  → ec2Client.runInstances(...)   ← real AWS SDK v2 call
                     → LocalStack (dev) or real AWS (prod), depending on AwsConfig's endpointOverride
```

### 1.6 Config file reference

**File:** [`resource-service/src/main/resources/application.yml`](resource-service/src/main/resources/application.yml) (bottom section):
```yaml
aws:
  use-localstack: ${AWS_USE_LOCALSTACK:true}
  endpoint: ${AWS_ENDPOINT:http://localhost:4566}
  region: ${AWS_REGION:us-east-1}
  access-key: ${AWS_ACCESS_KEY:test}
  secret-key: ${AWS_SECRET_KEY:test}
  ec2:
    ami-id: ${AWS_EC2_AMI_ID:ami-1234567890abcdef0}
    subnet-id: ${AWS_EC2_SUBNET_ID:}
    security-group-ids: ${AWS_EC2_SECURITY_GROUP_IDS:}
```
The EC2-specific `@Value`s (`amiId`, `instanceTypeStr`, `subnetId`, `securityGroupIds`) live directly on `AwsCloudProvider` (not `AwsConfig`), since they're only needed at provision time, not at client-construction time.

---

## Part 2 — GCP Integration

### 2.1 The design goal: "real if possible, simulate if not"

Unlike AWS (which has LocalStack as a full local emulator), Google provides **no Compute Engine emulator**, and this project doesn't run the Pub/Sub/Firestore emulators either. So the GCP integration was built with a **graceful degrade** pattern:

- If a **GCP service-account key** is mounted and the relevant Google client bean can be built → **real GCP API calls** (currently: Cloud Storage + Pub/Sub).
- If not → the exact same code path **silently simulates** (writes a fake resource id + a `LOG.warn` line, no crash).

This means the app **always boots successfully**, with or without GCP credentials, and Compute Engine / Firestore / GKE remain simulated permanently, by design (see below for why).

### 2.2 Where the credential-aware beans are built

**File:** [`resource-service/src/main/java/com/poc/resource/config/GcpConfig.java`](resource-service/src/main/java/com/poc/resource/config/GcpConfig.java)

This is the GCP mirror of `AwsConfig`, but defensive. Two beans are created, **only if `gcp.enabled=true`** (`@ConditionalOnProperty`):

```java
@Bean
@ConditionalOnProperty(name = "gcp.enabled", havingValue = "true")
public Storage gcpStorage() {
    GoogleCredentials creds = resolveCredentials();
    if (creds == null) {
        return null;                      // ← no crash; downstream code treats "no bean" as "simulate"
    }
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
    if (creds == null) return null;
    return TopicAdminClient.create(TopicAdminSettings.newBuilder()
            .setCredentialsProvider(FixedCredentialsProvider.create(creds))
            .build());
}
```

Credential resolution (`resolveCredentials()`, lines 69–82) tries, in order:
1. `gcp.credentials-path` property (→ `GCP_CREDENTIALS_PATH` env var) — reads a JSON key file explicitly.
2. **Application Default Credentials** (`GoogleCredentials.getApplicationDefault()`) — this is what reads the `GOOGLE_APPLICATION_CREDENTIALS` environment variable automatically. This is the path actually used in `docker-compose.yml`.
3. If both fail → catches `IOException`, logs a warning, returns `null`.

**Why returning `null` from a `@Bean` method matters:** Spring allows a factory-method bean to return `null`; the container then has *no bean instance* to inject, but doesn't throw at startup. Anything that injects this bean normally (`@Autowired Storage storage`) *would* fail to start — which is why the consumer (`GcpCloudProvider`, next section) doesn't inject it directly.

### 2.3 Where the null-safe fallback happens

**File:** [`resource-service/src/main/java/com/poc/resource/provider/GcpCloudProvider.java`](resource-service/src/main/java/com/poc/resource/provider/GcpCloudProvider.java)

Instead of injecting `Storage` and `TopicAdminClient` directly, `GcpCloudProvider` injects Spring's `ObjectProvider<T>` — a lazy, optional-injection wrapper:

```java
private final ObjectProvider<Storage> storageProvider;
private final ObjectProvider<TopicAdminClient> topicAdminProvider;

public GcpCloudProvider(ObjectProvider<Storage> storageProvider,
                        ObjectProvider<TopicAdminClient> topicAdminProvider) {
    this.storageProvider = storageProvider;
    this.topicAdminProvider = topicAdminProvider;
}

private Storage storage() {
    return storageProvider.getIfAvailable();   // returns null if the bean doesn't exist / returned null — never throws
}
```

Every real-vs-simulated branch in the class follows this exact if/else shape (example from `provision()`):

```java
case "GCP_CLOUD_STORAGE" -> {
    String bucketName = sanitized + "-" + System.currentTimeMillis();
    Storage storage = storage();
    if (storage != null) {
        storage.create(BucketInfo.newBuilder(bucketName).setLocation(region).build());   // REAL GCS API call
        LOG.info("Created real GCS bucket '{}' ...", bucketName);
    } else {
        LOG.warn("Simulating GCS bucket '{}' ... (GCP client not configured).", bucketName);  // SIMULATED
    }
    resourceId = bucketName;
}
```

The same pattern repeats for:
- `GCP_PUBSUB_TOPIC` → real: `topicAdmin().createTopic(topicName)` / simulated: log only.
- `terminate()` → real: delete blobs then `storage.delete(bucket)`, or `topicAdmin().deleteTopic(...)`.
- `healthCheck()` → real: actual write→read→delete blob probe, or `topicAdmin().getTopic(...)`; simulated: hardcoded `PASS`.
- `seedWithMockData()` → real: `storage.create(BlobInfo..., bytes)` × 3; simulated: log only.

**Types that are *always* simulated, regardless of credentials** (`GCP_COMPUTE_INSTANCE`, `GCP_FIRESTORE_DB`, `GCP_GKE_CLUSTER`) — and why:
- **Compute Engine**: Google publishes no GCE emulator, and a real `InstancesClient.insert()` needs zone/network/disk wiring this POC doesn't manage.
- **Firestore**: the client library *connects to* an existing database — creating one isn't a normal data-plane operation (one default DB per project).
- **GKE**: `createCluster()` is a heavyweight, ~10-minute long-running operation requiring VPC/IAM setup — same reasoning as AWS EKS (see the "Kubernetes is simulated" note below).

### 2.4 Where credentials are supplied at runtime

**File:** [`docker-compose.yml`](docker-compose.yml) (`resource-service` block, lines 154–167):
```yaml
GCP_ENABLED: "true"
GCP_PROJECT_ID: "your-gcp-project-id"
GCP_USE_EMULATOR: "false"
GCP_REGION: "us-central1"
GOOGLE_APPLICATION_CREDENTIALS: /secrets/gcp-key.json    # ← path INSIDE the container
volumes:
  - ./resource-service/gcp-secrets:/secrets:ro            # ← bind-mounts your key file into that path
```
You drop your downloaded service-account JSON key at `resource-service/gcp-secrets/gcp-key.json` on the host (git-ignored — see `.gitignore`). Docker mounts that folder read-only into the container at `/secrets`. `GcpConfig.resolveCredentials()` → `GoogleCredentials.getApplicationDefault()` reads `GOOGLE_APPLICATION_CREDENTIALS` and loads that exact file.

If the file is absent (as it is right now on your machine), `FileInputStream`/ADC resolution throws `IOException`, `resolveCredentials()` catches it, logs the warning you already saw:
```
GCP enabled but no usable credentials found (... File does not exist ...). Real GCP clients will NOT be created ...
```
and both beans return `null` → `GcpCloudProvider` runs in full simulation.

### 2.5 Full call chain — GCP Cloud Storage create

```
Frontend (Resources.jsx, provider=GCP, type=GCP_CLOUD_STORAGE)
   → POST /api/resources
      → ResourceService.createResource()
         → CloudProviderFactory.getProvider("GCP_CLOUD_STORAGE")   → type starts with "GCP_" → returns GcpCloudProvider bean
            → GcpCloudProvider.provision(...)
               → storage()  → storageProvider.getIfAvailable()
                    ├─ bean exists (key mounted)  → real Storage.create(...)   → hits real Google Cloud
                    └─ bean is null (no key)      → LOG.warn(...) simulate    → no network call at all
```

### 2.6 Config file reference

**File:** [`resource-service/src/main/resources/application.yml`](resource-service/src/main/resources/application.yml):
```yaml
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

---

## Part 3 — How AWS & GCP Share One Abstraction

This is the layer that lets `ResourceService` not care whether a resource is AWS or GCP.

**File:** [`resource-service/src/main/java/com/poc/resource/provider/CloudProvider.java`](resource-service/src/main/java/com/poc/resource/provider/CloudProvider.java)

A plain interface both providers implement:
```java
public interface CloudProvider {
    String getProviderName();
    ProvisionResult provision(String type, String name, Map<String, String> configs);
    void terminate(String type, String cloudResourceId);
    Map<String, Object> healthCheck(String type, String cloudResourceId);
    void simulateOutage(String type, String cloudResourceId);
    void recover(String type, String cloudResourceId);
    String generateTerraform(CloudResource resource);
    void seedWithMockData(String type, String cloudResourceId);
    boolean supportsChaos(String type);
}
```

**File:** [`resource-service/src/main/java/com/poc/resource/provider/CloudProviderFactory.java`](resource-service/src/main/java/com/poc/resource/provider/CloudProviderFactory.java) — the router:
```java
public CloudProvider getProvider(String resourceType) {
    if (resourceType != null && resourceType.startsWith("GCP_")) {
        return gcpCloudProvider;
    }
    return awsCloudProvider; // default for AWS_ prefix
}
```

This is literally a string-prefix switch — `"AWS_S3_BUCKET"` → `AwsCloudProvider`, `"GCP_CLOUD_STORAGE"` → `GcpCloudProvider`. `ResourceService` (see [`ResourceService.java`](resource-service/src/main/java/com/poc/resource/service/ResourceService.java)) calls this factory for every operation (create, terminate, health check, chaos, terraform) and never has an `if (aws) ... else if (gcp) ...` branch anywhere — that branching happens exactly once, inside the factory.

The entity that stores which provider owns a resource:

**File:** [`resource-service/src/main/java/com/poc/resource/entity/CloudResource.java`](resource-service/src/main/java/com/poc/resource/entity/CloudResource.java)
```java
@Column(name = "cloud_provider", nullable = false, length = 10)
private String cloudProvider = "AWS";   // "AWS" or "GCP"

@Column(name = "cloud_resource_id")
private String cloudResourceId;         // the real bucket name / instance id / topic name / etc.
```

---

## Part 4 — Distributed Tracing (OpenTelemetry + Jaeger)

### 4.1 The goal

Make a single request that crosses `api-gateway → resource-service → (Feign) billing-service → (RabbitMQ) notification-service` show up as **one connected trace** in a UI, with **zero custom Java code** — purely dependencies + config.

### 4.2 The 4 moving parts and how they connect

```
┌──────────────┐   HTTP traceparent header   ┌──────────────────┐   Feign (same header)   ┌─────────────────┐
│ api-gateway  │ ───────────────────────────►│ resource-service │ ───────────────────────►│ billing-service │
└──────────────┘                              └────────┬─────────┘                          └────────┬────────┘
                                                        │ RabbitMQ (trace context in AMQP headers)     │ RabbitMQ
                                                        ▼                                              ▼
                                               ┌──────────────────┐                          (same exchange)
                                               │Notification Svc  │◄─────────────────────────────────────┘
                                               └──────────────────┘
        Every one of the 5 services independently exports its spans via OTLP/HTTP to:
                              ┌──────────────────┐
                              │   Jaeger          │  (collector + storage + UI, all-in-one)
                              │  :4318 (OTLP)     │
                              │  :16686 (Web UI)  │
                              └──────────────────┘
```

The key insight: **services never talk to each other about tracing.** Each service independently pushes its own spans to Jaeger over OTLP. What makes them link into *one* trace is that the **`traceparent` HTTP header** (and, for RabbitMQ, equivalent AMQP message headers) carries the same `traceId` from hop to hop — this is the **W3C Trace Context** standard, and Spring Boot's auto-instrumentation injects/extracts it automatically.

### 4.3 The Jaeger container

**File:** [`docker-compose.yml`](docker-compose.yml) (lines 79–93):
```yaml
jaeger:
  image: jaegertracing/jaeger:2.1.0
  environment:
    - COLLECTOR_OTLP_ENABLED=true
  ports:
    - "16686:16686"   # Web UI — you browse traces here
    - "4317:4317"     # OTLP gRPC receiver (unused by this app, but exposed)
    - "4318:4318"     # OTLP HTTP receiver — this is what all 5 services POST spans to
```
Jaeger v2 is a single Go binary that bundles the OTLP collector, the storage backend (in-memory by default), and the query UI — no separate Jaeger Collector/Query/Agent containers needed, unlike Jaeger v1.

Every service gets:
```yaml
OTEL_EXPORTER_OTLP_ENDPOINT: http://jaeger:4318
```
and a `depends_on: jaeger: condition: service_started` entry, so they start after the collector is at least running (not necessarily fully ready — a few early export retries on cold start are expected and harmless).

### 4.4 The 3 Maven dependencies — what each one actually does

Added identically to all 5 `pom.xml` files (e.g. [`resource-service/pom.xml`](resource-service/pom.xml)):

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-tracing-bridge-otel</artifactId>
</dependency>
<dependency>
    <groupId>io.opentelemetry</groupId>
    <artifactId>opentelemetry-exporter-otlp</artifactId>
</dependency>
```

| Dependency | Role |
|---|---|
| **`spring-boot-starter-actuator`** | Brings in Micrometer's **Observation API**, which Spring MVC, Spring Cloud Gateway MVC, OpenFeign, `RabbitTemplate`, and `@RabbitListener` are *already instrumented against* internally (this instrumentation ships inside spring-web/spring-amqp/openfeign — actuator just turns on the machinery that reads it). Without actuator on the classpath, Spring's auto-configuration for tracing simply doesn't activate. |
| **`micrometer-tracing-bridge-otel`** | Translates Micrometer's generic "Observation"/"Span" concepts into actual **OpenTelemetry** `Span`/`Tracer` objects. This is what makes `traceId`/`spanId` exist as real OTel identifiers, and what populates Logback's MDC (see §4.6). |
| **`opentelemetry-exporter-otlp`** | The network client that batches finished spans and **POSTs them to Jaeger** over OTLP/HTTP, using the `management.otlp.tracing.endpoint` URL from `application.yml`. |

**Why zero custom code is needed:** Spring Boot's auto-configuration detects these 3 jars on the classpath at startup and — via `@ConditionalOnClass` conditions inside Spring Boot's own autoconfig jars — silently registers:
- A **servlet filter** (`ServerHttpObservationFilter`) that wraps every incoming HTTP request in a span.
- An **`ObservationRestTemplateCustomizer` / Feign micrometer capability** that reads the *current* span's context and injects a `traceparent` header into every outgoing Feign call.
- A **`RabbitTemplateObservationInterceptor`** that injects the same trace context into AMQP message headers on `rabbitTemplate.convertAndSend(...)`.
- A **`@RabbitListener` observation wrapper** that extracts that header back out on the consumer side and continues the same trace instead of starting a new one.

None of this exists as code you can find in this repo — it's Spring Boot's own auto-configuration classes (`org.springframework.boot.actuate.autoconfigure.tracing.*` and `org.springframework.boot.actuate.autoconfigure.observation.*`, shipped inside the `spring-boot-starter-actuator` / `spring-boot-actuator-autoconfigure` jars) — which only *activate* because the 3 dependencies above are present.

### 4.5 The `application.yml` config

Identical block added to all 5 services, e.g. [`resource-service/src/main/resources/application.yml`](resource-service/src/main/resources/application.yml):

```yaml
management:
  tracing:
    sampling:
      probability: 1.0      # trace 100% of requests — every request becomes a full trace
    propagation:
      type: w3c              # emit/read the standard "traceparent" HTTP header
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces
```
- `management.tracing.sampling.probability: 1.0` — Micrometer's `Sampler` decides, per-request, whether to actually record a trace. `1.0` = always. (In real production you'd drop this to something like `0.1` to cut export volume/cost.)
- `management.tracing.propagation.type: w3c` — tells Micrometer Tracing which header format to read/write. `w3c` = the `traceparent: 00-<trace-id>-<span-id>-<flags>` header, the modern cross-vendor standard (as opposed to older B3 headers Zipkin used).
- `management.otlp.tracing.endpoint` — where finished spans get POSTed. It reads `OTEL_EXPORTER_OTLP_ENDPOINT` from the environment (set in `docker-compose.yml` to `http://jaeger:4318`) and appends `/v1/traces`, the OTLP-over-HTTP spec's fixed path for trace data.

### 4.6 Logback → trace/span correlation in log lines

**Files:** all 4 `logback-spring.xml`s (`resource-service`, `billing-service`, `notification-service`, `api-gateway`), e.g. [`resource-service/src/main/resources/logback-spring.xml`](resource-service/src/main/resources/logback-spring.xml):

```xml
<pattern>%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] [traceId=%X{traceId:-none} spanId=%X{spanId:-none}] %-5level %logger{36} - %msg%n</pattern>
```

`%X{traceId}` is Logback's syntax for reading a key out of the **MDC** (Mapped Diagnostic Context) — a thread-local key/value map. `micrometer-tracing-bridge-otel` automatically writes `traceId` and `spanId` into that MDC for the duration of every span (via a `ObservationHandler`/`TracingObservationHandler` that Spring Boot wires up). The `:-none` is Logback's default-value syntax — if a log line is emitted outside any span (e.g. at startup, before any request), it prints `none` instead of a blank.

This pattern is applied to **both** appenders in each file — the `CONSOLE` appender's `<encoder><pattern>` and the `SPLUNK` HEC appender's `<layout class="...PatternLayout"><pattern>` — so the same `traceId` ends up in your terminal logs *and* in Splunk, letting you search Splunk by `traceId=<id>` and see every log line from every service for one user request.

### 4.7 The frontend link

**File:** [`frontend/src/components/Dashboard.jsx`](frontend/src/components/Dashboard.jsx), inside the sidebar nav render, right after the internal nav-item buttons:
```jsx
<a
  className="sidebar-item"
  href="http://localhost:16686"
  target="_blank"
  rel="noopener noreferrer"
  title="Distributed Traces (Jaeger)"
>
  <span className="sidebar-item-icon">🔍</span>
  <span className="sidebar-item-label">Distributed Traces</span>
</a>
```
This is a plain external `<a>` styled like the other sidebar buttons — it doesn't go through React Router / the `onNavigate` tab-switch logic, it just opens the Jaeger UI in a new tab.

### 4.8 Putting it together: one request, traced end-to-end

For "create a resource" from the UI:

```
1. Browser → POST http://localhost:8080/api/resources         (no traceparent yet)
2. api-gateway:      servlet filter starts a NEW trace (traceId=T1), forwards to resource-service
                     with header  traceparent: 00-T1-<span-A>-01
3. resource-service: servlet filter reads that header → continues trace T1 as a child span
                     → MySQL INSERT (auto-traced JDBC span, child of T1)
                     → Feign call to billing-service — Feign customizer injects
                       traceparent: 00-T1-<span-B>-01 into the outgoing HTTP request
4. billing-service:  servlet filter reads the header → continues trace T1
                     → MySQL UPDATE (child span)
                     → RabbitTemplate.convertAndSend(...) — interceptor injects trace
                       context into the AMQP message headers
5. resource-service (after billing responds):
                     → its own RabbitTemplate.convertAndSend(...) — same injection
6. notification-service: @RabbitListener extracts the trace context from AMQP headers
                     → continues trace T1 as a child span (NOT a new trace)
                     → SSE broadcast (child span)

Meanwhile, all 5 services batch their finished spans and POST them independently to
http://jaeger:4318/v1/traces. Jaeger reassembles them into one tree using the shared traceId T1.
```
Open **http://localhost:16686**, pick `api-gateway` in the Service dropdown, click **Find Traces**, and that whole tree renders as nested, timed spans — which is exactly what `DISTRIBUTED_TRACING_PLAN.md`'s "Example Trace" section describes.

---

## Quick File Index

| Concern | File |
|---|---|
| LocalStack container | `docker-compose.yml` (`localstack:` service) |
| AWS SDK client beans | `resource-service/src/main/java/com/poc/resource/config/AwsConfig.java` |
| AWS provisioning logic | `resource-service/src/main/java/com/poc/resource/provider/AwsCloudProvider.java` |
| GCP client beans (conditional/defensive) | `resource-service/src/main/java/com/poc/resource/config/GcpConfig.java` |
| GCP provisioning logic (real + simulated) | `resource-service/src/main/java/com/poc/resource/provider/GcpCloudProvider.java` |
| Provider contract | `resource-service/src/main/java/com/poc/resource/provider/CloudProvider.java` |
| AWS-vs-GCP routing | `resource-service/src/main/java/com/poc/resource/provider/CloudProviderFactory.java` |
| Orchestration / delegation | `resource-service/src/main/java/com/poc/resource/service/ResourceService.java` |
| Resource entity (provider + id fields) | `resource-service/src/main/java/com/poc/resource/entity/CloudResource.java` |
| GCP key file location | `resource-service/gcp-secrets/gcp-key.json` (git-ignored) |
| Jaeger container + OTEL env vars | `docker-compose.yml` (`jaeger:` service + each service's `environment:`) |
| Tracing dependencies | each service's `pom.xml` |
| Tracing sampling/propagation/endpoint config | each service's `application.yml` (`management:` block) |
| traceId/spanId in logs | each service's `logback-spring.xml` |
| Jaeger UI link | `frontend/src/components/Dashboard.jsx` |
