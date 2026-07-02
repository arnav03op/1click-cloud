# Prompt for Claude Code — Execute Distributed Tracing Plan

Copy and paste the prompt below into Claude Code (or any AI coding assistant) to execute the plan.

---

## The Prompt

```
Read the file DISTRIBUTED_TRACING_PLAN.md in the project root. It contains a complete, phased implementation plan for adding OpenTelemetry + Jaeger distributed tracing to this Spring Boot microservices project.

Execute the plan phase by phase. Here's what each phase requires:

**Phase 1 — Docker Compose:**
- Add a Jaeger all-in-one container (jaegertracing/jaeger:2.1) to docker-compose.yml with ports 16686, 4317, 4318
- Add `OTEL_EXPORTER_OTLP_ENDPOINT: http://jaeger:4318` environment variable to ALL 5 services (api-gateway, auth-service, resource-service, billing-service, notification-service)
- Add `jaeger` to each service's `depends_on` block

**Phase 2 — Maven Dependencies:**
- Add these 3 dependencies to ALL 5 service pom.xml files:
  1. spring-boot-starter-actuator
  2. micrometer-tracing-bridge-otel
  3. opentelemetry-exporter-otlp
- Check if any service already has spring-boot-starter-actuator before adding duplicates

**Phase 3 — Application Configuration:**
- Add the `management.tracing` and `management.otlp.tracing` config blocks to each service's application.yml
- Set sampling probability to 1.0, propagation type to w3c
- Set endpoint to ${OTEL_EXPORTER_OTLP_ENDPOINT:http://localhost:4318}/v1/traces
- Do NOT duplicate existing `spring.application.name` or `management` keys — merge into existing config

**Phase 4 — Logback Pattern Update:**
- Update the log pattern in ALL logback-spring.xml files (api-gateway, resource-service, billing-service, notification-service) to include traceId and spanId:
  `%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] [traceId=%X{traceId:-none} spanId=%X{spanId:-none}] %-5level %logger{36} - %msg%n`
- Apply this to BOTH the console appender AND the Splunk HEC appender patterns

**Phase 5 (Optional) — Frontend:**
- Add a Jaeger UI link (http://localhost:16686) to the frontend sidebar navigation

**Important rules:**
- Do NOT create any new Java files. This is a zero-code-change integration — everything works through dependencies and configuration.
- Preserve all existing comments and configuration. Only ADD, do not remove or reformat.
- After completing all phases, run `mvn clean compile` in each service directory to verify no compilation errors.
- Show me a summary of all files changed when done.
```
