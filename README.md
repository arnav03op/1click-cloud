# Cloud Resource Provisioning & Billing — POC

A microservices proof-of-concept demonstrating cloud resource provisioning with cross-service budget management, transactional rollback, and centralized logging.

## Architecture

| Service | Port | Database | Description |
|---------|------|----------|-------------|
| **API Gateway** | 8080 | — | Single entry point, routes requests to backend services |
| **Resource Service (A)** | 8081 | `resource_db` | CRUD for cloud assets (VM, Storage, DB) |
| **Billing Service (B)** | 8082 | `billing_db` | Team budgets, cost deduction, billing logs |
| **MySQL 8.0** | 3306 | — | Shared database server |
| **Splunk Enterprise** | 8000 (Web), 8088 (HEC) | — | Centralized log aggregation |

### Communication Flow

```
Client → API Gateway (8080)
              |
              +--/api/resources/**--→ Resource Service (A) --[OpenFeign]--→ Billing Service (B)
              |                              |                                      |
              +--/api/budgets/**---→ Billing Service (B)                             |
              +--/api/billing-logs/**-→ Billing Service (B)                          |
                                             v                                      v
                                        resource_db                            billing_db
                                             \                                     /
                                              +----→ Splunk (HEC port 8088) ←----+
```

---

## Quick Start

### Prerequisites
- **Docker** & **Docker Compose** installed
- **Java 17** & **Maven 3.9+** (only for local builds)

### 1. Boot the Full Stack

```bash
docker-compose up --build -d
```

Wait ~60 seconds for MySQL health check and Spring Boot startup.

### 2. Verify Services Are Running

| URL | Service |
|-----|---------|
| http://localhost:8080 | API Gateway (single entry point) |
| http://localhost:8081/swagger-ui.html | Resource Service Swagger |
| http://localhost:8082/swagger-ui.html | Billing Service Swagger |
| http://localhost:8000 | Splunk Web (login: `admin` / `SplunkPoc123!`) |

---

## Demonstrating the @Transactional Rollback

This is the key feature of the POC — when Resource Service (A) creates a resource, it saves to its DB **then** calls Billing Service (B) to deduct the cost. If Billing returns an error, the resource INSERT is **rolled back**.

### Step 1: Create a Team Budget (Service B)

Open **http://localhost:8082/swagger-ui.html** → expand **Team Budgets** → `POST /api/budgets`

```json
{
  "teamName": "Alpha",
  "totalBudget": 100.00
}
```

**Expected**: `201 Created` — Team "Alpha" has $100 budget. Note the `id` (e.g., `1`).

### Step 2: Create a Resource Within Budget (Service A) ✅

Open **http://localhost:8081/swagger-ui.html** → expand **Cloud Resources** → `POST /api/resources`

```json
{
  "name": "web-server-01",
  "type": "VM",
  "teamId": 1,
  "costPerHour": 25.00
}
```

**Expected**: `201 Created` — Resource saved, $25 deducted. Remaining budget: $75.

### Step 3: Trigger the Rollback — Exceed Budget (Service A) ❌

Try creating an expensive resource that exceeds the remaining $75:

```json
{
  "name": "big-data-cluster",
  "type": "DATABASE",
  "teamId": 1,
  "costPerHour": 999.99
}
```

**Expected**:
- HTTP `409 Conflict` response with message: *"Insufficient budget for team 1..."*
- The resource `big-data-cluster` is **NOT** in the database (rolled back)
- Service A logs show: `ERROR ... ROLLBACK: Insufficient funds for resource 'big-data-cluster'`

### Step 4: Verify the Rollback

1. **Check resources exist**: `GET /api/resources` on Service A → only `web-server-01` should appear
2. **Check budget unchanged**: `GET /api/budgets/1` on Service B → `usedBudget` should still be `25.00`
3. **Check billing logs**: `GET /api/billing-logs` on Service B → only 1 deduction log for `web-server-01`

### Step 5: View Logs in Splunk

1. Open http://localhost:8000 → login with `admin` / `SplunkPoc123!`
2. Go to **Search & Reporting**
3. Run: `index=main source=resource-service`
4. Look for the `ERROR` log with `ROLLBACK: Insufficient funds`

---

## API Quick Reference

### Resource Service (Port 8081)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/resources` | Create resource (triggers Feign call to Billing) |
| `GET` | `/api/resources?page=0&size=10` | List resources (paginated) |
| `GET` | `/api/resources/{id}` | Get resource by ID |
| `PUT` | `/api/resources/{id}` | Update resource |
| `DELETE` | `/api/resources/{id}` | Terminate resource (soft delete) |

### Billing Service (Port 8082)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/budgets` | Create team budget |
| `GET` | `/api/budgets?page=0&size=10` | List budgets (paginated) |
| `GET` | `/api/budgets/{id}` | Get budget by ID |
| `POST` | `/api/budgets/{teamId}/deduct` | Deduct from budget (internal) |
| `GET` | `/api/billing-logs?page=0&size=10` | List all billing logs |
| `GET` | `/api/billing-logs/team/{teamId}` | Logs by team |

---

## Local Development (Without Docker)

```bash
# Start MySQL locally on port 3306 and create both databases

# Build & run Billing Service
cd billing-service
mvn clean package -DskipTests
java -jar target/billing-service-1.0.0.jar \
  --spring.datasource.url=jdbc:mysql://localhost:3306/billing_db?useSSL=false&allowPublicKeyRetrieval=true

# Build & run Resource Service
cd resource-service
mvn clean package -DskipTests
java -jar target/resource-service-1.0.0.jar \
  --spring.datasource.url=jdbc:mysql://localhost:3306/resource_db?useSSL=false&allowPublicKeyRetrieval=true \
  --billing-service.url=http://localhost:8082

# Build & run API Gateway
cd api-gateway
mvn clean package -DskipTests
java -jar target/api-gateway-1.0.0.jar
# Gateway runs on port 8080 and routes to localhost:8081 and localhost:8082
```

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| Java 17 | Language runtime |
| Spring Boot 3.2.5 | Application framework |
| Spring Cloud Gateway MVC | API Gateway / request routing |
| Spring Data JPA | ORM / Database access |
| Spring Cloud OpenFeign | Declarative HTTP client |
| MySQL 8.0 | Relational database |
| springdoc-openapi | Swagger UI / API docs |
| SLF4J + Logback | Logging framework |
| Splunk Enterprise | Centralized log management |
| Docker + Compose | Containerization & orchestration |
