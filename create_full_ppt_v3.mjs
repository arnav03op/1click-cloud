import PptxGenJS from "pptxgenjs";
import fs from "fs";
import path from "path";

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5

// ── Color Palette ──
const DARK_BG   = "1A1A2E";
const ACCENT    = "0F3460";
const HIGHLIGHT = "E94560";
const WHITE     = "FFFFFF";
const LIGHT_GRAY = "CCCCCC";
const MID_GRAY  = "AAAAAA";
const CARD_BG   = "16213E";
const TEXT_GRAY  = "E0E0E0";
const GREEN     = "00C853";
const ORANGE    = "FF9800";

// ── Helpers ──
function addBackground(slide) {
  slide.background = { fill: DARK_BG };
}

function addSlideNumber(slide, num, total) {
  slide.addText(`${num} / ${total}`, {
    x: 12.0, y: 7.0, w: 1.2, h: 0.35,
    fontSize: 9, color: MID_GRAY, align: "right",
  });
}

function addTitle(slide, title) {
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0, y: 0, w: 13.33, h: 1.1, fill: { color: ACCENT },
  });
  slide.addText(title, {
    x: 0.5, y: 0.15, w: 12.5, h: 0.8,
    fontSize: 28, bold: true, color: WHITE, fontFace: "Segoe UI",
  });
}

function addBullets(slide, items, opts = {}) {
  const x = opts.x || 0.6;
  const y = opts.y || 1.4;
  const w = opts.w || 12.1;
  const h = opts.h || 5.6;
  const fontSize = opts.fontSize || 14;

  const textRows = items.map((item) => {
    if (typeof item === "string") {
      return { text: item, options: { bullet: { code: "2022" }, indentLevel: 0, fontSize, color: TEXT_GRAY, fontFace: "Segoe UI", breakLine: true, paraSpaceAfter: 6 } };
    }
    return { text: item.text, options: { bullet: { code: "2022" }, indentLevel: item.level || 1, fontSize: fontSize - 1, color: LIGHT_GRAY, fontFace: "Segoe UI", breakLine: true, paraSpaceAfter: 4 } };
  });

  slide.addText(textRows, { x, y, w, h, valign: "top" });
}

const TOTAL = 18;

// ═══════════════════════════════════════════════════
// SLIDE 1 — TITLE
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addSlideNumber(slide, 1, TOTAL);

  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: ACCENT }, rectRadius: 0,
  });

  slide.addText("1Click", {
    x: 1, y: 1.2, w: 11.33, h: 1.5,
    fontSize: 52, bold: true, color: WHITE, fontFace: "Segoe UI", align: "center",
  });

  slide.addText("Cloud Resource Provisioning & Billing Platform", {
    x: 2, y: 2.8, w: 9.33, h: 0.8,
    fontSize: 22, color: LIGHT_GRAY, fontFace: "Segoe UI", align: "center",
  });

  slide.addText("A Microservices-based Proof of Concept for Automated Cloud Management", {
    x: 2, y: 3.8, w: 9.33, h: 0.8,
    fontSize: 16, color: MID_GRAY, fontFace: "Segoe UI", align: "center",
  });

  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 5.5, y: 5.0, w: 2.33, h: 0.05, fill: { color: HIGHLIGHT },
  });

  slide.addText("github.com/arnav03op/1click", {
    x: 2, y: 5.5, w: 9.33, h: 0.5,
    fontSize: 13, color: MID_GRAY, fontFace: "Segoe UI", align: "center",
  });
}

// ═══════════════════════════════════════════════════
// SLIDE 2 — OBJECTIVE
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Project Objective");
  addSlideNumber(slide, 2, TOTAL);

  slide.addText("Primary Goal", {
    x: 0.6, y: 1.3, w: 12, h: 0.5,
    fontSize: 18, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI",
  });

  slide.addText(
    "To build a robust, scalable, and automated system for provisioning cloud resources (like VMs, databases, and storage) while enforcing strict budget controls and cost tracking in real-time.",
    { x: 0.6, y: 1.85, w: 12, h: 0.9, fontSize: 14, color: TEXT_GRAY, fontFace: "Segoe UI" }
  );

  slide.addText("Key Focus Areas", {
    x: 0.6, y: 2.9, w: 12, h: 0.5,
    fontSize: 18, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI",
  });

  addBullets(slide, [
    "Financial Accountability — Prevent budget overruns by tying resource creation directly to team-specific financial quotas.",
    "Automation — Eliminate manual resource provisioning by automating the creation and destruction of AWS cloud assets via SDK.",
    "Reliability — Implement cross-service transactional integrity (Distributed Transactions) to ensure that a resource is never provisioned if the budget deduction fails.",
    "Observability — Provide real-time visibility into system activities and centralized logging for auditing and debugging across all microservices.",
  ], { y: 3.45, h: 4.0, fontSize: 13 });
}

// ═══════════════════════════════════════════════════
// SLIDE 3 — PROBLEM STATEMENT
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "The Problem Statement");
  addSlideNumber(slide, 3, TOTAL);

  slide.addText("In modern enterprise cloud environments, organizations face several critical challenges:", {
    x: 0.6, y: 1.3, w: 12, h: 0.55, fontSize: 14, color: TEXT_GRAY, fontFace: "Segoe UI",
  });

  addBullets(slide, [
    "Runaway Cloud Costs — Developers often provision expensive resources (like large EC2 instances or high-throughput databases) and forget to terminate them, leading to massive, unexpected cloud bills.",
    "Siloed Operations — Provisioning (DevOps) and Billing (Finance) are usually disconnected. Developers request resources without knowing the financial impact.",
    "Manual Bottlenecks — Traditional resource requests require IT tickets, manual approvals, and manual provisioning via cloud consoles, which slows down development velocity.",
    "Lack of Traceability — It is difficult to track who provisioned what resource, for which team, and how much it cost at the exact time of creation.",
    "Orphaned Resources in Failed States — If a billing check fails after a resource is created, the system is left in an inconsistent state, leading to \"zombie\" resources that cost money but aren't officially tracked.",
  ], { y: 1.95, h: 5.2, fontSize: 13 });
}

// ═══════════════════════════════════════════════════
// SLIDE 4 — SCOPE
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Project Scope");
  addSlideNumber(slide, 4, TOTAL);

  slide.addText("In-Scope", {
    x: 0.6, y: 1.3, w: 5.8, h: 0.45, fontSize: 18, bold: true, color: GREEN, fontFace: "Segoe UI",
  });

  addBullets(slide, [
    "Automated provisioning and termination of 5 core AWS resources: S3 (Storage), EC2 (Compute), SQS (Messaging), SNS (Notifications), and DynamoDB (NoSQL).",
    "Team-based budget management and real-time cost deduction.",
    "Distributed transaction rollback — if billing fails, resource creation is aborted.",
    "Secure, unified API routing via a Gateway with JWT-based Authentication.",
    "Real-time event notifications via Server-Sent Events (SSE) and RabbitMQ.",
    "Context-aware real-time chat/discussion on resources and budgets.",
    "Centralized log aggregation for all microservices via Splunk.",
    "Full-featured React frontend with Dashboard, Resource Manager, and Budget Manager.",
  ], { x: 0.6, y: 1.8, w: 5.8, h: 4.8, fontSize: 12 });

  slide.addText("Out-of-Scope (for this POC)", {
    x: 6.8, y: 1.3, w: 6.0, h: 0.45, fontSize: 18, bold: true, color: ORANGE, fontFace: "Segoe UI",
  });

  addBullets(slide, [
    "Continuous/Hourly usage billing (currently relies on point-in-time cost deduction upon creation).",
    "Complex IAM policy generation for provisioned resources.",
    "Multi-cloud support (currently restricted to AWS / LocalStack).",
  ], { x: 6.8, y: 1.8, w: 6.0, h: 4.8, fontSize: 12 });
}

// ═══════════════════════════════════════════════════
// SLIDE 5 — ARCHITECTURE DIAGRAM (IMAGE)
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  // White background for the diagram slide
  slide.background = { fill: WHITE };
  addSlideNumber(slide, 5, TOTAL);

  // Title bar
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0, y: 0, w: 13.33, h: 0.8, fill: { color: ACCENT },
  });
  slide.addText("1Click — Detailed Microservices Architecture", {
    x: 0.5, y: 0.1, w: 12.5, h: 0.6,
    fontSize: 24, bold: true, color: WHITE, fontFace: "Segoe UI",
  });

  // Embed the architecture diagram image
  const imgPath = path.resolve("architecture_diagram.png");
  if (fs.existsSync(imgPath)) {
    const imgData = fs.readFileSync(imgPath);
    const base64 = imgData.toString("base64");
    slide.addImage({
      data: `image/png;base64,${base64}`,
      x: 1.8, y: 1.0, w: 9.7, h: 6.2,
      sizing: { type: "contain", w: 9.7, h: 6.2 },
    });
  } else {
    slide.addText("(Architecture diagram image not found — place architecture_diagram.png in project root)", {
      x: 1, y: 3, w: 11, h: 1, fontSize: 16, color: "FF0000", fontFace: "Segoe UI", align: "center",
    });
  }
}

// ═══════════════════════════════════════════════════
// SLIDE 6 — MICROSERVICES DEEP DIVE 1/2
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Microservices Deep Dive (1/2) — Core Services");
  addSlideNumber(slide, 6, TOTAL);

  // Card 1: API Gateway
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 12.5, h: 1.7, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("1. API Gateway  (Port 8080)", { x: 0.6, y: 1.4, w: 6, h: 0.4, fontSize: 15, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Description: The front door of the application. Built using Spring Cloud Gateway MVC (servlet-based, non-reactive). Provides a single uniform API endpoint.\n\nImportance: Hides the complexity of the microservices architecture from the client. Handles cross-cutting concerns like request routing to the correct backend service and validates JWT tokens before letting traffic into the internal network. Routes: /api/auth/**, /api/resources/**, /api/budgets/**, /api/billing-logs/**, /api/notifications/**.",
    { x: 0.6, y: 1.8, w: 12.1, h: 1.2, fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Card 2: Auth Service
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 3.25, w: 12.5, h: 1.5, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("2. Auth Service  (Port 8083)", { x: 0.6, y: 3.3, w: 6, h: 0.4, fontSize: 15, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Description: Centralized identity provider managing user registration and authentication. Uses its own dedicated auth_db database.\n\nImportance: Secures the entire platform. Generates JWT (JSON Web Tokens) using HS256 algorithm required for accessing all protected endpoints. Ensures that only authenticated and authorized users can provision resources or modify budgets.",
    { x: 0.6, y: 3.7, w: 12.1, h: 1.0, fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Card 3: Resource Service
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 4.95, w: 12.5, h: 2.1, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("3. Resource Service [Service A]  (Port 8081)", { x: 0.6, y: 5.0, w: 8, h: 0.4, fontSize: 15, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Description: The engine of the platform. Handles full CRUD operations for cloud assets (AWS S3, EC2, SQS, SNS, DynamoDB). Contains the AWS SDK V2 integration and directly communicates with AWS/LocalStack to provision and terminate real cloud resources.\n\nImportance: Orchestrates the critical provisioning workflow — it initiates the synchronous OpenFeign call to the Billing Service to deduct cost and manages the @Transactional rollback if that call fails. Publishes PROVISIONED/TERMINATED events to RabbitMQ. Stores the awsResourceId for later lifecycle management. Uses resource_db.",
    { x: 0.6, y: 5.4, w: 12.1, h: 1.6, fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );
}

// ═══════════════════════════════════════════════════
// SLIDE 7 — MICROSERVICES DEEP DIVE 2/2
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Microservices Deep Dive (2/2) — Supporting Services");
  addSlideNumber(slide, 7, TOTAL);

  // Card 4: Billing Service
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 12.5, h: 2.1, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("4. Billing Service [Service B]  (Port 8082)", { x: 0.6, y: 1.4, w: 8, h: 0.4, fontSize: 15, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Description: The financial ledger of the platform. Manages team-level budgets (totalBudget, usedBudget) and transactional cost deductions. Maintains an immutable audit trail of all billing logs (deductions) in billing_db.\n\nImportance: Enforces financial constraints at the infrastructure level. Evaluates whether a team has sufficient remaining budget to afford a requested resource. If funds are insufficient, it actively rejects the request (HTTP 400/409), which triggers the Resource Service to abort AWS provisioning and roll back its database save. Publishes BUDGET_CREATED events to RabbitMQ.",
    { x: 0.6, y: 1.8, w: 12.1, h: 1.6, fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Card 5: Notification Service
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 3.65, w: 12.5, h: 2.1, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("5. Notification Service  (Port 8084)", { x: 0.6, y: 3.7, w: 8, h: 0.4, fontSize: 15, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Description: Real-time event consumer and broadcaster. Listens to RabbitMQ for activity events (PROVISIONED, TERMINATED, BUDGET_CREATED) and streams them to connected frontend clients using Server-Sent Events (SSE). Also manages the real-time chat/discussion feature with persistent storage in notification_db.\n\nImportance: Dramatically improves user experience by providing live updates without page refresh. Eliminates the need for clients to constantly poll the server. Powers both the Live Activity Feed and the Context-Aware Chat Drawer on the frontend, enabling real-time collaboration between team members.",
    { x: 0.6, y: 4.1, w: 12.1, h: 1.6, fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Infrastructure summary
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 5.95, w: 12.5, h: 1.1, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("Supporting Infrastructure", { x: 0.6, y: 6.0, w: 8, h: 0.35, fontSize: 15, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "MySQL 8.0 (Shared DB server hosting resource_db, billing_db, auth_db, notification_db)  •  RabbitMQ 3 (AMQP message broker with Management UI)  •  Splunk Enterprise (HEC-based centralized log aggregation)  •  LocalStack 3.4.0 (AWS cloud emulator for offline development)",
    { x: 0.6, y: 6.35, w: 12.1, h: 0.65, fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );
}

// ═══════════════════════════════════════════════════
// SLIDE 8 — TECH STACK
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Comprehensive Technology Stack");
  addSlideNumber(slide, 8, TOTAL);

  const rows = [
    [{ text: "Category", options: { bold: true, color: WHITE, fill: { color: ACCENT }, fontSize: 12 } },
     { text: "Technology", options: { bold: true, color: WHITE, fill: { color: ACCENT }, fontSize: 12 } },
     { text: "Purpose / Details", options: { bold: true, color: WHITE, fill: { color: ACCENT }, fontSize: 12 } }],
    ["Application Framework", "Java 17 + Spring Boot 3.2.5", "Foundation for all microservices, auto-configuration, embedded Tomcat"],
    ["API Gateway", "Spring Cloud Gateway MVC", "Servlet-based request routing, JWT validation filter, single entry point"],
    ["Sync Communication", "Spring Cloud OpenFeign", "Declarative REST client for Resource ↔ Billing synchronous calls"],
    ["Async Communication", "RabbitMQ + Spring AMQP", "Event-driven pub/sub (PROVISIONED, TERMINATED, BUDGET_CREATED, CHAT)"],
    ["Security & Auth", "Spring Security + jjwt 0.12.5", "JWT generation (HS256), token validation, stateless authentication"],
    ["Database & ORM", "MySQL 8.0 + Spring Data JPA", "4 isolated databases, Hibernate ORM, JPA repositories"],
    ["Cloud Integration", "AWS SDK V2 for Java", "S3, EC2, SQS, SNS, DynamoDB — provision & terminate via SDK"],
    ["Cloud Emulator", "LocalStack 3.4.0", "Full AWS API emulation locally, zero-cost development & testing"],
    ["Observability", "Splunk Enterprise + HEC", "Centralized log aggregation via Logback appender over HTTPS"],
    ["API Documentation", "springdoc-openapi 2.3.0", "Auto-generated Swagger UI for every service endpoint"],
    ["Containerization", "Docker + Docker Compose", "8-container orchestration with health checks, named volumes, bridge network"],
    ["Frontend", "React 19 + Vite", "SPA with Dashboard, Resource Manager, Budget Manager, Activity Feed, Chat"],
    ["Real-Time Streaming", "Server-Sent Events (SSE)", "Push-based live notifications from Notification Service to React UI"],
  ];

  const colWidths = [2.5, 3.2, 6.5];

  const tableRows = rows.map((row, rIdx) =>
    row.map((cell, cIdx) => {
      if (rIdx === 0) return cell;
      return {
        text: cell,
        options: {
          fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI",
          fill: { color: rIdx % 2 === 0 ? CARD_BG : DARK_BG },
          border: { pt: 0.5, color: "333355" },
        },
      };
    })
  );

  slide.addTable(tableRows, {
    x: 0.4, y: 1.3, w: 12.5,
    colW: colWidths,
    border: { pt: 0.5, color: "333355" },
    rowH: [0.4, ...new Array(rows.length - 1).fill(0.38)],
    autoPage: false,
  });
}

// ═══════════════════════════════════════════════════
// SLIDE 9 — DATABASE ARCHITECTURE
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Data Architecture: Database-per-Service");
  addSlideNumber(slide, 17, TOTAL);

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 12.5, h: 2.3, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("1. The Strategy & The Benefit", { x: 0.6, y: 1.4, w: 12, h: 0.4, fontSize: 16, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  addBullets(slide, [
    "The Strategy: Instead of using a single monolithic database where everything is tangled together, we implemented the 'Database-per-Service' microservice pattern using MySQL 8.0.",
    "The Benefit: Strict Data Isolation. If the Resource Service crashes or its database gets corrupted, the Billing and Authentication systems remain 100% online and unaffected. It also prevents developers from writing 'spaghetti queries' across different domains."
  ], { x: 0.6, y: 1.8, w: 12.1, h: 1.7, fontSize: 13 });

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 3.85, w: 12.5, h: 2.3, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("2. The 4 Isolated Databases", { x: 0.6, y: 3.9, w: 12, h: 0.4, fontSize: 16, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  addBullets(slide, [
    "auth_db: A highly secured schema dedicated entirely to user identity and access control.",
    "resource_db: Tracks the lifecycle state (Pending, Active, Terminated) and AWS mappings of all provisioned cloud assets.",
    "billing_db: Acts as an immutable financial ledger to track team budgets and monetary transactions.",
    "notification_db: Stores historical chat messages and system broadcast events."
  ], { x: 0.6, y: 4.3, w: 12.1, h: 1.7, fontSize: 13 });
}

// ═══════════════════════════════════════════════════
// SLIDE 10 — CORE ENTITY SCHEMAS
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Core Entity Schemas (Under the Hood)");
  addSlideNumber(slide, 18, TOTAL);

  // Left Column
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 6.1, h: 2.6, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("Auth Schema (auth_db)", { x: 0.6, y: 1.4, w: 5.8, h: 0.4, fontSize: 15, bold: true, color: ORANGE, fontFace: "Segoe UI" });
  addBullets(slide, [
    "users: id, username, password (hashed), enabled",
    "roles: id, name"
  ], { x: 0.6, y: 1.8, w: 5.7, h: 2.0, fontSize: 12 });

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 4.15, w: 6.1, h: 2.6, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("Resource Schema (resource_db)", { x: 0.6, y: 4.2, w: 5.8, h: 0.4, fontSize: 15, bold: true, color: ORANGE, fontFace: "Segoe UI" });
  addBullets(slide, [
    "cloud_resources: id, name, type (e.g. AWS_S3_BUCKET), status (PENDING/ACTIVE), team_id, aws_resource_id, created_at"
  ], { x: 0.6, y: 4.6, w: 5.7, h: 2.0, fontSize: 12 });

  // Right Column
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 1.35, w: 6.1, h: 2.6, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("Billing Schema (billing_db)", { x: 7.0, y: 1.4, w: 5.8, h: 0.4, fontSize: 15, bold: true, color: ORANGE, fontFace: "Segoe UI" });
  addBullets(slide, [
    "team_budgets: id, team_name, total_budget, used_budget, created_at",
    "billing_logs: id, team_id, resource_name, amount, action, created_at"
  ], { x: 7.0, y: 1.8, w: 5.7, h: 2.0, fontSize: 12 });

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 4.15, w: 6.1, h: 2.6, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("Notification Schema (notification_db)", { x: 7.0, y: 4.2, w: 5.8, h: 0.4, fontSize: 15, bold: true, color: ORANGE, fontFace: "Segoe UI" });
  addBullets(slide, [
    "chat_messages: id, entity_type, entity_id, sender, content, timestamp"
  ], { x: 7.0, y: 4.6, w: 5.7, h: 2.0, fontSize: 12 });
}

// ═══════════════════════════════════════════════════
// SLIDE 11 — AWS INTEGRATION STRATEGY
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "AWS Integration Strategy (LocalStack & Real AWS)");
  addSlideNumber(slide, 17, TOTAL);

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 12.5, h: 2.3, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("1. Dual-Environment Architecture", { x: 0.6, y: 1.4, w: 12, h: 0.4, fontSize: 16, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  addBullets(slide, [
    "Used the official AWS SDK for Java (v2) in our microservices.",
    "Local Development (LocalStack): Configured Java AWS Clients to override the default AWS endpoint to http://localstack:4566 using dummy credentials. Runs locally via Docker.",
    "Real AWS Integration: By simply removing the override and providing real AWS Access Keys, the exact same code connects seamlessly to the real AWS cloud."
  ], { x: 0.6, y: 1.8, w: 12.1, h: 1.7, fontSize: 13 });

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 3.85, w: 12.5, h: 2.3, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("2. Why We Used This Strategy", { x: 0.6, y: 3.9, w: 12, h: 0.4, fontSize: 16, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  addBullets(slide, [
    "The Goal: Dynamically provision real cloud resources on-demand based on user UI clicks.",
    "The Problem: Developing and testing directly against real AWS is slow and incurs unpredictable costs.",
    "The Solution: LocalStack provided a free, offline, lightning-fast sandbox for testing. Once perfected, injecting real keys flipped the switch to true cloud integration."
  ], { x: 0.6, y: 4.3, w: 12.1, h: 1.7, fontSize: 13 });
}

// ═══════════════════════════════════════════════════
// SLIDE 12 — ALTERNATIVES AND CHALLENGES
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Alternatives Considered & Implementation Challenges");
  addSlideNumber(slide, 18, TOTAL);

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 6.1, h: 5.6, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("3. Other Options & Why We Rejected Them", { x: 0.6, y: 1.4, w: 5.8, h: 0.45, fontSize: 16, bold: true, color: ORANGE, fontFace: "Segoe UI" });
  addBullets(slide, [
    "Terraform (IaC): Fantastic for static pipelines, but NOT designed for programmatic, millisecond-level dynamic provisioning driven by a UI. Too slow and state-heavy.",
    "Real AWS Sandbox Account: Creating/destroying hundreds of resources during dev leads to huge bills, requires internet, and introduces security risks of storing real keys locally.",
    "Software Mocks (e.g., Mockito): Provides false security. Mocks only test your own code, not the actual network requests, XML/JSON parsing, or real AWS API constraints."
  ], { x: 0.6, y: 1.9, w: 5.7, h: 4.9, fontSize: 12 });

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 1.35, w: 6.1, h: 5.6, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("4. Why it Took a Lot of Time to Implement", { x: 7.0, y: 1.4, w: 5.8, h: 0.45, fontSize: 16, bold: true, color: ORANGE, fontFace: "Segoe UI" });
  addBullets(slide, [
    "Wrestling with the AWS SDK: The SDK defaults heavily to the real cloud. We had to carefully architect custom configuration beans to conditionally inject EndpointOverrides, disable SSL enforcement, and switch credential providers.",
    "Docker Networking Complexities: Ensuring backend services could resolve the LocalStack container over the internal Docker network, while still working in production.",
    "Service Quirks: Services like S3 behave slightly differently locally. We had to explicitly configure the SDK to handle 'Path-Style Access' for LocalStack while preserving standard 'Virtual-Hosted Access' for real AWS."
  ], { x: 7.0, y: 1.9, w: 5.7, h: 4.9, fontSize: 12 });
}

// ═══════════════════════════════════════════════════
// SLIDE 13 — WHY IT IS THE BEST OPTION
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Why This Strategy is the Absolute Best Option");
  addSlideNumber(slide, 17, TOTAL);

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.5, y: 2.0, w: 10.33, h: 3.5, fill: { color: CARD_BG }, rectRadius: 0.1 });
  
  addBullets(slide, [
    "Zero Development Cost: We can run thousands of tests locally and provision infinite resources for $0.",
    "Incredible Speed: Provisioning local resources takes milliseconds, giving developers a massive productivity boost and fast feedback loop.",
    "True Production Parity: Because we use the official AWS SDK, the exact same Java code that talks to LocalStack is proven to work with real AWS. The transition from testing to a live, real AWS environment is completely frictionless—it just takes a simple swap of API keys."
  ], { x: 2.0, y: 2.5, w: 9.33, h: 2.8, fontSize: 16 });
}
// ═══════════════════════════════════════════════════
// SLIDE 14 — DATA FLOW
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Detailed Data Flow — Resource Provisioning Lifecycle");
  addSlideNumber(slide, 18, TOTAL);

  slide.addText("Tracing the lifecycle of creating a resource (e.g., Web Server VM):", {
    x: 0.6, y: 1.3, w: 12, h: 0.4, fontSize: 13, italic: true, color: LIGHT_GRAY, fontFace: "Segoe UI",
  });

  const steps = [
    { num: "1", title: "Authentication", desc: "Client registers/logs in via Auth Service (/api/auth/login), receives a signed JWT token containing user identity." },
    { num: "2", title: "Request Routing", desc: "Client sends POST /api/resources to the API Gateway with the JWT in the Authorization header. The Gateway's JwtAuthenticationFilter validates the token and routes the request to the Resource Service." },
    { num: "3", title: "Local DB Persist", desc: "Resource Service initiates a local @Transactional database transaction. It saves the pending resource (\"web-server-01\") to its MySQL database (resource_db)." },
    { num: "4", title: "Sync Billing Check", desc: "Before touching AWS, Resource Service pauses and makes an HTTP OpenFeign call to the Billing Service: \"Deduct $25 from team 1's budget\"." },
    { num: "5a", title: "Budget OK ✓", desc: "Billing Service deducts the amount, saves a billing log, and returns HTTP 200 OK. Flow continues to Step 6." },
    { num: "5b", title: "Budget Fails ✗", desc: "Billing Service returns HTTP 400. Resource Service catches the FeignException, and Spring's @Transactional annotation automatically ROLLS BACK the database save from Step 3. Process stops." },
    { num: "6", title: "AWS Provisioning", desc: "If billing succeeded, Resource Service triggers the AWS SDK to provision the actual resource (e.g., ec2Client.runInstances). Updates the DB with the new awsResourceId." },
    { num: "7", title: "Async Event", desc: "Resource Service publishes a PROVISIONED event to RabbitMQ exchange." },
    { num: "8", title: "Real-Time Notify", desc: "Notification Service consumes the RabbitMQ message and pushes an SSE (Server-Sent Event) to the React UI: \"Your Web Server is ready!\"" },
  ];

  let yPos = 1.8;
  steps.forEach((s) => {
    slide.addShape(pptx.shapes.OVAL, { x: 0.5, y: yPos, w: 0.4, h: 0.4, fill: { color: HIGHLIGHT } });
    slide.addText(s.num, { x: 0.5, y: yPos, w: 0.4, h: 0.4, fontSize: 10, bold: true, color: WHITE, fontFace: "Segoe UI", align: "center", valign: "middle" });
    slide.addText(s.title, { x: 1.05, y: yPos, w: 2.1, h: 0.4, fontSize: 11, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI", valign: "middle" });
    slide.addText(s.desc, { x: 3.2, y: yPos - 0.03, w: 9.6, h: 0.55, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "middle" });
    yPos += 0.6;
  });
}

// ═══════════════════════════════════════════════════
// SLIDE 15 — KEY FEATURES (1/2)
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Key Features & Capabilities (1/2)");
  addSlideNumber(slide, 17, TOTAL);

  // Feature 1
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("💬  Real-Time Collaboration & Chatting", { x: 0.6, y: 1.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: Integrated chat functionality (ChatDrawer) tied directly to specific cloud resources or budgets.\n\n" +
    "How it Works: Users can open a discussion thread on a specific EC2 instance or Team Budget. Messages are sent via the API and broadcasted instantly to all connected clients viewing that resource using Server-Sent Events (SSE). Chat history is persisted in notification_db.\n\n" +
    "Value: Eliminates the need to switch to external tools like Slack or Teams when discussing why a specific cloud resource is being provisioned or why a budget is nearing its limit. The context is built directly into the platform.",
    { x: 0.6, y: 1.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Feature 2
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 1.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("📡  Live Activity Feed", { x: 7.0, y: 1.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: A real-time, system-wide ticker (ActivityFeed component) that displays ongoing operations across the platform without requiring a page refresh.\n\n" +
    "How it Works: When backend microservices complete actions (e.g., Resource Service creates a VM, Billing Service creates a budget), they publish events (PROVISIONED, TERMINATED, BUDGET_CREATED) to RabbitMQ. The Notification Service consumes these messages and pushes them to the React frontend via an open SSE stream.\n\n" +
    "Value: Provides a \"single pane of glass\" for administrators to watch infrastructure spinning up or down dynamically, creating a highly responsive and engaging user experience.",
    { x: 7.0, y: 1.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Feature 3
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 4.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("🔄  Automated Cross-Service Transactional Rollbacks", { x: 0.6, y: 4.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: Guaranteed consistency between infrastructure state and financial state using distributed transactions.\n\n" +
    "How it Works: If the Resource Service successfully saves to its database but the synchronous OpenFeign call to deduct funds from the Billing Service fails (e.g., due to insufficient budget or HTTP 400), Spring's @Transactional annotation automatically rolls back the local database save. No orphaned resources are created.\n\n" +
    "Value: Prevents \"zombie resources\" and ensures you never provision an asset that you haven't successfully billed for. Maintains data integrity across service boundaries.",
    { x: 0.6, y: 4.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Feature 4
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 4.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("💰  Strict Financial Quota Enforcement", { x: 7.0, y: 4.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: Hard caps on team spending that physically prevent over-provisioning.\n\n" +
    "How it Works: The Billing Service mathematically evaluates every resource request against the team's remaining budget (totalBudget − usedBudget) in real-time. If the requested costPerHour exceeds the remaining budget, the API returns an HTTP 409/400 and physically blocks the AWS SDK from executing.\n\n" +
    "Value: Proactive cost control that prevents runaway cloud bills before the money is spent, unlike traditional reactive end-of-month billing alerts.",
    { x: 7.0, y: 4.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );
}

// ═══════════════════════════════════════════════════
// SLIDE 16 — KEY FEATURES (2/2)
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Key Features & Capabilities (2/2)");
  addSlideNumber(slide, 18, TOTAL);

  // Feature 5
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 1.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("🗑️  Automated Cloud Teardown", { x: 0.6, y: 1.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: One-click termination of resources that invokes actual AWS SDK destruction commands.\n\n" +
    "How it Works: Terminating a resource via the UI changes its status to \"TERMINATED\" locally and immediately triggers the backend to physically destroy the cloud asset (e.g., terminating the EC2 instance via terminateInstances, deleting the SQS queue, emptying and deleting the S3 bucket, deleting the SNS topic, or deleting the DynamoDB table).\n\n" +
    "Value: Stops financial bleeding instantly. Developers don't need AWS console access to clean up their unused infrastructure. Prevents forgotten resources from accumulating costs.",
    { x: 0.6, y: 1.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Feature 6
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 1.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("📊  Centralized Audit & Logging (Splunk)", { x: 7.0, y: 1.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: Unified logging architecture across all 5 microservices feeding into a single Splunk instance.\n\n" +
    "How it Works: Every microservice utilizes a Splunk Logback appender (splunk-library-javalogging 1.11.8) to push logs directly to a centralized Splunk Enterprise instance via the HTTP Event Collector (HEC) on port 8088.\n\n" +
    "Value: Unparalleled traceability. Administrators can search across the entire cluster using queries like index=main source=resource-service to track a user's request from the API Gateway, through Auth Service, into Resource Service, and finally to Billing Service.",
    { x: 7.0, y: 1.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Feature 7
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 0.4, y: 4.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("🐳  Containerized Portability (Docker)", { x: 0.6, y: 4.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: The entire infrastructure spins up with a single docker-compose up command.\n\n" +
    "How it Works: Docker Compose orchestrates 8 containers (MySQL, Splunk, RabbitMQ, LocalStack, Auth Service, Resource Service, Billing Service, Notification Service, API Gateway) with health checks, named volumes for data persistence, dependency ordering, and a shared bridge network.\n\n" +
    "Value: Any developer can clone the repo and have the full system running in under 2 minutes. No manual setup, no environment-specific configuration drift. Reproducible across all machines.",
    { x: 0.6, y: 4.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );

  // Feature 8
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 4.35, w: 6.1, h: 2.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText("🔐  JWT-Based Security & API Gateway", { x: 7.0, y: 4.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI" });
  slide.addText(
    "Feature: Stateless, token-based authentication securing all API endpoints with user registration and login.\n\n" +
    "How it Works: Auth Service issues JWT tokens upon login. The API Gateway intercepts every incoming request, validates the JWT signature using a shared secret (HS256), and only forwards authenticated requests to downstream services. Internal service-to-service calls use a separate internal service secret.\n\n" +
    "Value: No session management overhead. Horizontal scalability — any instance can validate any token. Clean separation between public-facing auth and internal service communication.",
    { x: 7.0, y: 4.8, w: 5.7, h: 2.3, fontSize: 10, color: TEXT_GRAY, fontFace: "Segoe UI", valign: "top" }
  );
}

// ═══════════════════════════════════════════════════
// SLIDE 17 — TRADITIONAL vs. OUR PLATFORM
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Paradigm Shift: Traditional IT vs. 1Click");
  addSlideNumber(slide, 17, TOTAL);

  const rows = [
    [
      { text: "Feature", options: { bold: true, color: WHITE, fill: { color: ACCENT }, fontSize: 12, fontFace: "Segoe UI" } },
      { text: "Traditional IT / Cloud Ops", options: { bold: true, color: WHITE, fill: { color: ACCENT }, fontSize: 12, fontFace: "Segoe UI" } },
      { text: "1Click Platform", options: { bold: true, color: WHITE, fill: { color: ACCENT }, fontSize: 12, fontFace: "Segoe UI" } },
    ],
    [
      { text: "Provisioning Speed", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Days/Weeks (Manual IT Tickets, Approval Chains)", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Milliseconds/Seconds (Fully Automated API Call)", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
    ],
    [
      { text: "Cost Control", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
      { text: "Reactive (Finding out at end of month via billing reports)", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
      { text: "Proactive (Blocked before money is spent — real-time enforcement)", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
    ],
    [
      { text: "Developer Experience", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Must learn complex AWS Consoles, CLI tools", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Simple, abstract API endpoint / Beautiful React UI", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
    ],
    [
      { text: "Visibility", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
      { text: "Disparate logs scattered across servers", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
      { text: "Centralized Splunk Dashboard + Live Activity Feed", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
    ],
    [
      { text: "Error Handling", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Orphaned resources if provisioning process fails midway", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Automated @Transactional rollbacks — zero orphans", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
    ],
    [
      { text: "Financial Alignment", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
      { text: "DevOps and Finance are siloed, no real-time link", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
      { text: "Architecture physically links infrastructure with budgets", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: DARK_BG } } },
    ],
    [
      { text: "Team Communication", options: { bold: true, fontSize: 11, color: WHITE, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "External tools (Slack, Teams), context lost", options: { fontSize: 11, color: TEXT_GRAY, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
      { text: "Built-in context-aware chat on each resource/budget", options: { fontSize: 11, color: GREEN, fontFace: "Segoe UI", fill: { color: CARD_BG } } },
    ],
  ];

  slide.addTable(rows, {
    x: 0.4, y: 1.3, w: 12.5,
    colW: [2.5, 5.0, 5.0],
    border: { pt: 0.5, color: "333355" },
    rowH: [0.45, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6],
    autoPage: false,
  });

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.5, y: 6.2, w: 10.33, h: 0.8, fill: { color: CARD_BG }, rectRadius: 0.1 });
  slide.addText(
    "Conclusion: 1Click transforms cloud infrastructure from a high-risk, unmanaged expense into an agile, self-service, and financially secure product.",
    { x: 1.7, y: 6.3, w: 9.93, h: 0.6, fontSize: 13, bold: true, color: HIGHLIGHT, fontFace: "Segoe UI", align: "center", valign: "middle" }
  );
}

// ═══════════════════════════════════════════════════
// SLIDE 18 — THANK YOU
// ═══════════════════════════════════════════════════
{
  const slide = pptx.addSlide();
  addBackground(slide);
  addSlideNumber(slide, 18, TOTAL);

  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: ACCENT },
  });

  slide.addText("Thank You!", {
    x: 1, y: 2.0, w: 11.33, h: 1.5,
    fontSize: 48, bold: true, color: WHITE, fontFace: "Segoe UI", align: "center",
  });

  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 5.5, y: 3.8, w: 2.33, h: 0.05, fill: { color: HIGHLIGHT },
  });

  slide.addText("1Click — Cloud Resource Provisioning & Billing Platform", {
    x: 2, y: 4.2, w: 9.33, h: 0.6,
    fontSize: 16, color: LIGHT_GRAY, fontFace: "Segoe UI", align: "center",
  });

  slide.addText("GitHub: github.com/arnav03op/1click", {
    x: 2, y: 5.2, w: 9.33, h: 0.4,
    fontSize: 14, color: MID_GRAY, fontFace: "Segoe UI", align: "center",
  });
}

// ═══════════════════════════════════════════════════
// WRITE FILE
// ═══════════════════════════════════════════════════
const outputPath = "Cloud_POC_Full_Presentation_V3.pptx";
await pptx.writeFile({ fileName: outputPath });
console.log(`\n✅ PPT created successfully: ${outputPath}`);
console.log(`   Total slides: ${TOTAL}`);
