# Distributed Tracing Integration Plan — OpenTelemetry + Jaeger

Add end-to-end distributed tracing to all 5 microservices so that every request flowing through the system can be visualized as a single trace, making it immediately obvious **which service failed** and **where latency is introduced**.

## Architecture Overview

```
┌──────────┐     ┌──────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ Frontend │────►│ API Gateway  │────►│ Resource Service │────►│ Billing Service │
│          │     │  (port 8080) │     │   (port 8081)    │     │   (port 8082)   │
└──────────┘     └──────────────┘     └────────┬─────────┘     └─────────────────┘
                                               │ RabbitMQ
                                               ▼
                                      ┌──────────────────┐
                                      │Notification Svc  │
                                      │  (port 8084)     │
                                      └──────────────────┘

                 All services export traces via OTLP to:
                      ┌──────────────────┐
                      │   Jaeger UI      │
                      │  (port 16686)    │
                      └──────────────────┘
```

## Technology Choices

| Component | Choice | Why |
|---|---|---|
| **Tracing Standard** | OpenTelemetry (OTel) | Industry standard, vendor-neutral, W3C Trace Context |
| **Spring Boot Bridge** | Micrometer Tracing | Native integration with Spring Boot 3.2.5 — zero custom code |
| **Trace Exporter** | OTLP (OpenTelemetry Protocol) | Standard wire format, supported by all backends |
| **Trace Collector/UI** | Jaeger | Lightweight, Docker-ready, beautiful UI, supports OTLP natively |
| **Trace Propagation** | W3C `traceparent` header | Auto-propagated across HTTP (REST + Feign) and RabbitMQ by Spring |

> **Why not Zipkin?** Jaeger has a superior UI for dependency graphs, supports OTLP natively (no bridge needed), and is the CNCF graduated project for tracing.

> **Why not the OTel Java Agent?** The Java Agent approach (attaching a `-javaagent` JAR) works but is heavyweight and harder to control. Spring Boot 3.2.5's built-in Micrometer Tracing with OTel exporter gives us the same result with simple Maven dependencies and `application.yml` config — zero JVM flags, zero custom code.

## Current State (Verified)

| Service | Spring Boot | Feign | RabbitMQ | Splunk Logback | Tracing |
|---|---|---|---|---|---|
| `api-gateway` | 3.2.5 | ❌ | ❌ | ✅ | ❌ None |
| `auth-service` | 3.2.5 | ❌ | ❌ | ✅ | ❌ None |
| `resource-service` | 3.2.5 | ✅ (→ billing) | ✅ (publisher) | ✅ | ❌ None |
| `billing-service` | 3.2.5 | ❌ | ✅ (publisher) | ✅ | ❌ None |
| `notification-service` | 3.2.5 | ✅ (→ resource, billing, auth) | ✅ (consumer + publisher) | ✅ | ❌ None |

### Communication Paths to Trace

1. **HTTP (Gateway → Services)**: API Gateway routes requests to downstream services via HTTP. The `traceparent` header must be propagated.
2. **OpenFeign (Resource → Billing)**: Synchronous inter-service call for budget deduction. Trace context must flow through Feign.
3. **OpenFeign (Notification → Resource/Billing/Auth)**: AI tool service fetches data from other services.
4. **RabbitMQ (Resource/Billing → Notification)**: Async event publishing. Trace context must be injected into AMQP message headers and extracted by the consumer.

---

## Proposed Changes

### Phase 1: Jaeger Collector in Docker

#### [MODIFY] `docker-compose.yml`

Add a Jaeger all-in-one container. This single container runs the collector, query engine, and UI:

```yaml
# ---------------------------------------------------------------
# Jaeger — Distributed Tracing (OpenTelemetry Collector + UI)
# ---------------------------------------------------------------
jaeger:
  image: jaegertracing/jaeger:2.1
  container_name: poc-jaeger
  restart: unless-stopped
  environment:
    - COLLECTOR_OTLP_ENABLED=true
  ports:
    - "16686:16686"     # Jaeger Web UI
    - "4317:4317"       # OTLP gRPC receiver
    - "4318:4318"       # OTLP HTTP receiver
  networks:
    - poc_network
```

Also add `OTEL_EXPORTER_OTLP_ENDPOINT` environment variable to **each** service's `environment:` block:
```yaml
# Add to auth-service, resource-service, billing-service, notification-service, api-gateway:
OTEL_EXPORTER_OTLP_ENDPOINT: http://jaeger:4318
```

And add `jaeger` to each service's `depends_on:`:
```yaml
depends_on:
  jaeger:
    condition: service_started
  # ... existing depends_on entries
```

---

### Phase 2: Maven Dependencies (All 5 Services)

The same 3 dependencies need to be added to **every** service's `pom.xml`:

```xml
<!-- ═══════════════════════════════════════════════════════ -->
<!-- Distributed Tracing: Micrometer + OpenTelemetry + OTLP -->
<!-- ═══════════════════════════════════════════════════════ -->

<!-- 1. Spring Boot Actuator (required — provides the Micrometer observation API) -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>

<!-- 2. Micrometer Tracing bridge for OpenTelemetry -->
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-tracing-bridge-otel</artifactId>
</dependency>

<!-- 3. OpenTelemetry OTLP exporter (sends traces to Jaeger) -->
<dependency>
    <groupId>io.opentelemetry</groupId>
    <artifactId>opentelemetry-exporter-otlp</artifactId>
</dependency>
```

#### Service-specific notes:

##### [MODIFY] `api-gateway/pom.xml`
Add the 3 dependencies above. The API Gateway uses `spring-cloud-starter-gateway-mvc` (servlet-based), which is fully compatible with Micrometer Tracing.

##### [MODIFY] `auth-service/pom.xml`
Add the 3 dependencies above. Standard Spring MVC — no special considerations.

##### [MODIFY] `resource-service/pom.xml`
Add the 3 dependencies above. This service uses both **OpenFeign** and **RabbitMQ**. Micrometer Tracing auto-instruments both:
- Feign: Trace context is automatically propagated via `traceparent` HTTP header
- RabbitMQ: Trace context is automatically injected into AMQP message headers on publish

##### [MODIFY] `billing-service/pom.xml`
Add the 3 dependencies above. Uses **RabbitMQ** (publisher). Auto-instrumented.

##### [MODIFY] `notification-service/pom.xml`
Add the 3 dependencies above. Uses both **OpenFeign** and **RabbitMQ** (consumer + publisher). Auto-instrumented.

> **Why does auto-instrumentation work with zero code?**
> Spring Boot 3.2.5 uses the Observation API. When `micrometer-tracing-bridge-otel` is on the classpath, Spring Boot auto-configures:
> - `ObservationRestTemplateCustomizer` → traces outgoing REST calls
> - `ObservationFeignCustomizer` → traces Feign client calls
> - `ObservationRabbitListenerCustomizer` → traces RabbitMQ consumers
> - `RabbitTemplateCustomizer` → injects trace context into published messages
> - Servlet filter → traces incoming HTTP requests

---

### Phase 3: Application Configuration (All 5 Services)

Add tracing configuration to each service's `application.yml`:

#### [MODIFY] `resource-service/src/main/resources/application.yml`

```yaml
# ─── Distributed Tracing (OpenTelemetry → Jaeger) ───
management:
  tracing:
    sampling:
      probability: 1.0      # Trace 100% of requests (use 0.1 for 10% in production)
    propagation:
      type: w3c              # W3C Trace Context (traceparent header)
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces

spring:
  application:
    name: resource-service   # Already exists — this becomes the service name in Jaeger
```

#### [MODIFY] `billing-service/src/main/resources/application.yml`

```yaml
management:
  tracing:
    sampling:
      probability: 1.0
    propagation:
      type: w3c
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces
```

#### [MODIFY] `auth-service/src/main/resources/application.yml`

```yaml
management:
  tracing:
    sampling:
      probability: 1.0
    propagation:
      type: w3c
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces
```

#### [MODIFY] `notification-service/src/main/resources/application.yml`

```yaml
management:
  tracing:
    sampling:
      probability: 1.0
    propagation:
      type: w3c
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces
```

#### [MODIFY] `api-gateway/src/main/resources/application.yml`

```yaml
management:
  tracing:
    sampling:
      probability: 1.0
    propagation:
      type: w3c
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces
```

---

### Phase 4: Logback — Inject TraceId into Splunk Logs

This is the bridge between **tracing and logging**. By injecting `traceId` and `spanId` into every log line, you can click on a Splunk log entry and jump directly to the corresponding Jaeger trace.

Update the log pattern in **all 4** `logback-spring.xml` files:

#### [MODIFY] `resource-service/src/main/resources/logback-spring.xml`
#### [MODIFY] `billing-service/src/main/resources/logback-spring.xml`
#### [MODIFY] `notification-service/src/main/resources/logback-spring.xml`
#### [MODIFY] `api-gateway/src/main/resources/logback-spring.xml`

Change the pattern from:
```xml
<pattern>%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] %-5level %logger{36} - %msg%n</pattern>
```

To:
```xml
<pattern>%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] [traceId=%X{traceId:-none} spanId=%X{spanId:-none}] %-5level %logger{36} - %msg%n</pattern>
```

This uses Logback's MDC (Mapped Diagnostic Context). Micrometer Tracing automatically populates `traceId` and `spanId` into the MDC for every request.

**Example log output after the change:**
```
2026-07-02 10:15:23.456 [http-nio-8081-exec-1] [traceId=a1b2c3d4e5f6789012345678 spanId=9876543210abcdef] INFO  c.p.r.s.ResourceService - Creating resource: my-web-server
```

> **Splunk Correlation**: The `traceId` will appear in every Splunk log entry across all services for the same request. You can search Splunk with `traceId=a1b2c3d4e5f6789012345678` to see logs from ALL services involved in a single request chain.

---

### Phase 5 (Optional): Frontend — Jaeger UI Link

#### [MODIFY] `frontend/src/components/Sidebar.jsx` (or equivalent navigation component)

Add a link to the Jaeger UI in the sidebar/nav:

```jsx
<a href="http://localhost:16686" target="_blank" rel="noopener noreferrer">
  🔍 Distributed Traces (Jaeger)
</a>
```

This opens the Jaeger UI where you can:
- Search traces by service name
- View the full call chain (gateway → resource → billing)
- See which service failed and how long each hop took
- View the dependency graph between all services

---

## What Gets Auto-Traced (Zero Code)

| Interaction | Auto-Traced? | How |
|---|---|---|
| HTTP requests to any service | ✅ | Servlet filter auto-creates spans |
| API Gateway → downstream routing | ✅ | Spring Cloud Gateway MVC propagates `traceparent` header |
| Resource Service → Billing Service (Feign) | ✅ | `ObservationFeignCustomizer` propagates trace context |
| Notification Service → Resource/Billing/Auth (Feign) | ✅ | Same Feign auto-instrumentation |
| Resource Service → RabbitMQ publish | ✅ | `RabbitTemplateCustomizer` injects trace headers into AMQP |
| Notification Service ← RabbitMQ consume | ✅ | `@RabbitListener` extracts trace context from AMQP headers |
| Billing Service → RabbitMQ publish | ✅ | Same RabbitTemplate auto-instrumentation |
| MySQL/JDBC queries | ✅ | Micrometer auto-instruments JDBC via Observation API |

---

## Example Trace: "Create Resource" Flow

When a user creates a resource, Jaeger will show a trace like this:

```
Trace: a1b2c3d4e5f6789012345678
│
├── api-gateway: POST /api/resources (12ms)
│   └── resource-service: POST /api/resources (450ms)
│       ├── resource-service: MySQL INSERT cloud_resources (8ms)
│       ├── resource-service: AWS S3 createBucket (120ms)
│       ├── resource-service: Feign → billing-service (85ms)
│       │   └── billing-service: POST /api/budgets/{id}/deduct (80ms)
│       │       ├── billing-service: MySQL UPDATE budgets (5ms)
│       │       └── billing-service: RabbitMQ publish activity (2ms)
│       └── resource-service: RabbitMQ publish activity (3ms)
│           └── notification-service: RabbitMQ consume (15ms)
│               └── notification-service: SSE broadcast (1ms)
```

If the **billing-service** fails (e.g., insufficient funds), the trace will show:
```
├── resource-service: Feign → billing-service (85ms) ❌ ERROR
│   └── billing-service: POST /api/budgets/{id}/deduct (80ms) ❌ 400 Bad Request
│       └── billing-service: InsufficientFundsException thrown
```

---

## Summary of All Changes

| File | Change |
|---|---|
| `docker-compose.yml` | Add Jaeger container + `OTEL_EXPORTER_OTLP_ENDPOINT` env var to all 5 services |
| `api-gateway/pom.xml` | +3 dependencies (actuator, micrometer-tracing-bridge-otel, opentelemetry-exporter-otlp) |
| `auth-service/pom.xml` | +3 dependencies (same) |
| `resource-service/pom.xml` | +3 dependencies (same) |
| `billing-service/pom.xml` | +3 dependencies (same) |
| `notification-service/pom.xml` | +3 dependencies (same) |
| `api-gateway/application.yml` | +`management.tracing` config block |
| `auth-service/application.yml` | +`management.tracing` config block |
| `resource-service/application.yml` | +`management.tracing` config block |
| `billing-service/application.yml` | +`management.tracing` config block |
| `notification-service/application.yml` | +`management.tracing` config block |
| `api-gateway/logback-spring.xml` | Updated pattern with `traceId` + `spanId` |
| `resource-service/logback-spring.xml` | Updated pattern with `traceId` + `spanId` |
| `billing-service/logback-spring.xml` | Updated pattern with `traceId` + `spanId` |
| `notification-service/logback-spring.xml` | Updated pattern with `traceId` + `spanId` |
| Frontend sidebar (optional) | Jaeger UI link |

### New Java Code: **ZERO**

This is the key advantage of Spring Boot 3.2.5 + Micrometer Tracing. Everything is auto-configured via dependencies and `application.yml`. No custom interceptors, no manual span creation, no annotation processing.

---

## Verification Plan

### Automated Tests
```bash
# Build all services to ensure no compilation errors
cd api-gateway && mvn clean compile
cd auth-service && mvn clean compile
cd resource-service && mvn clean compile
cd billing-service && mvn clean compile
cd notification-service && mvn clean compile
```

### Manual Verification
1. **Start the stack**: `docker-compose up --build`
2. **Open Jaeger UI**: Navigate to `http://localhost:16686`
3. **Create a resource** via the frontend
4. **In Jaeger**: Select `resource-service` from the "Service" dropdown → Click "Find Traces" → You should see the full trace spanning Gateway → Resource → Billing → Notification
5. **Verify RabbitMQ tracing**: The trace should show a span for the RabbitMQ publish in `resource-service` and a child span for the consume in `notification-service`
6. **Verify error tracing**: Try creating a resource with a team that has no budget → The Jaeger trace should show the `billing-service` span marked as an error with the `InsufficientFundsException`
7. **Verify Splunk correlation**: Check Splunk logs → Every log line should now contain `traceId=xxx spanId=yyy` → Search by traceId to see cross-service logs
8. **Dependency Graph**: In Jaeger, go to "System Architecture" tab → You should see an auto-generated dependency graph showing all services and their connections
