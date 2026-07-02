import PptxGenJS from "pptxgenjs";
import fs from "fs";

const pptx = new PptxGenJS();

// ── Presentation metadata ──────────────────────────────────────────
pptx.author = "1Click Cloud Team";
pptx.company = "ZapCom Solutions Pvt. Ltd.";
pptx.subject = "Cloud Resource Provisioning & Billing — Comprehensive Overview";
pptx.title = "1Click Cloud Architecture";
pptx.layout = "LAYOUT_WIDE"; // 13.33 × 7.5 in

// ── Clean Light Theme Palette ──────────────────────────────────────
const C = {
  bg:       "F8FAFC",   // slate-50
  cardBg:   "FFFFFF",   // white
  text:     "1E293B",   // slate-800
  textLt:   "475569",   // slate-600
  primary:  "0F172A",   // slate-900 (headers)
  accent:   "2563EB",   // blue-600
  accentLt: "3B82F6",   // blue-500
  green:    "16A34A",   // green-600
  orange:   "EA580C",   // orange-600
  red:      "DC2626",   // red-600
  purple:   "9333EA",   // purple-600
  grayBorder:"E2E8F0",  // slate-200
  tableHead: "F1F5F9",  // slate-100
};

// ── Helpers ─────────────────────────────────────────────────────────
function addBackground(slide) {
  slide.background = { fill: C.bg };
}

function addFooter(slide, num, total) {
  slide.addText(`${num} / ${total}`, {
    x: 11.8, y: 7.0, w: 1.3, h: 0.35,
    fontSize: 9, color: C.textLt, align: "right", fontFace: "Segoe UI",
  });
}

function addSectionTag(slide, label, color = C.accent) {
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.5, y: 0.4, w: 2.5, h: 0.35,
    fill: { color: color }, rectRadius: 0.1,
  });
  slide.addText(label, {
    x: 0.5, y: 0.4, w: 2.5, h: 0.35,
    fontSize: 10, fontFace: "Segoe UI", bold: true,
    color: "FFFFFF", align: "center",
  });
}

function addTitle(slide, title) {
  slide.addText(title, {
    x: 0.45, y: 0.9, w: 12.3, h: 0.6,
    fontSize: 32, fontFace: "Segoe UI",
    bold: true, color: C.primary,
  });
}

function addSubtitle(slide, text) {
  slide.addText(text, {
    x: 0.45, y: 1.5, w: 12.3, h: 0.4,
    fontSize: 14, fontFace: "Segoe UI",
    color: C.textLt,
  });
}

const TOTAL_SLIDES = 16;
let slideNum = 0;

// ════════════════════════════════════════════════════════════════════
// SLIDE 1 — Title Slide
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  slide.background = { fill: "FFFFFF" };

  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0, y: 0, w: 13.33, h: 0.15,
    fill: { color: C.accent },
  });
  
  slide.addShape(pptx.shapes.OVAL, {
    x: 10.0, y: -2.0, w: 6.0, h: 6.0,
    fill: { color: C.accent, transparency: 90 },
  });

  slide.addText("1Click Cloud", {
    x: 0.8, y: 2.5, w: 10, h: 1.0,
    fontSize: 54, fontFace: "Segoe UI", bold: true, color: C.primary,
  });

  slide.addText("Comprehensive Architecture & Implementation Review", {
    x: 0.8, y: 3.6, w: 10, h: 0.5,
    fontSize: 24, fontFace: "Segoe UI", color: C.textLt,
  });

  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0.8, y: 4.5, w: 2.5, h: 0.05, fill: { color: C.accent },
  });

  slide.addText("ZapCom Solutions Pvt. Ltd.", {
    x: 0.8, y: 4.8, w: 6, h: 0.4,
    fontSize: 16, fontFace: "Segoe UI", color: C.textLt, bold: true,
  });

  addFooter(slide, slideNum, TOTAL_SLIDES);
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 2 — Agenda
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "OVERVIEW");
  addTitle(slide, "Agenda");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const items = [
    "Problem Statement",
    "Our Goal & Project Scope",
    "Our Solution: Bridging DevOps & Finance",
    "Detailed Architecture Diagram",
    "Tech Stack & Roles",
    "Why LocalStack & AWS SDK V2?",
    "Auth & Resource Service APIs",
    "Billing & Notification Service APIs",
    "Databases & Schemas",
    "Features: Real-Time & AI",
    "Features: Advanced Ops & Chaos",
    "Traditional vs This Solution",
  ];

  items.forEach((item, i) => {
    const col = Math.floor(i / 6);
    const row = i % 6;
    const xPos = col === 0 ? 1.0 : 7.2;
    const yPos = 2.0 + row * 0.75;
    
    slide.addText(`0${i+1}`, {
      x: xPos, y: yPos, w: 0.5, h: 0.4,
      fontSize: 14, fontFace: "Segoe UI", bold: true, color: C.accent,
    });
    slide.addText(item, {
      x: xPos + 0.6, y: yPos, w: 5.0, h: 0.4,
      fontSize: 16, fontFace: "Segoe UI", color: C.text,
    });
    slide.addShape(pptx.shapes.RECTANGLE, {
      x: xPos + 0.6, y: yPos + 0.45, w: 5.0, h: 0.01, fill: { color: C.grayBorder },
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 3 — Problem Statement
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "01 / CONTEXT");
  addTitle(slide, "Problem Statement");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const points = [
    { title: "Runaway Cloud Costs", desc: "Developers frequently provision expensive infrastructure (like large EC2s) and forget to terminate them, leading to massive \"bill shock\" at the end of the month." },
    { title: "Siloed Operations", desc: "DevOps (Provisioning) and Finance (Billing) operate in complete isolation. Developers have no real-time visibility into the financial impact of their infrastructure requests." },
    { title: "Manual Bottlenecks", desc: "Traditional resource requests require IT support tickets, manager approvals, and slow manual provisioning via the cloud console, severely degrading developer velocity." },
    { title: "Lack of Traceability & Orphaned Resources", desc: "It is difficult to track who created what resource. Worse, if a billing check fails post-creation, \"zombie\" resources are left running in failed states costing money." },
  ];

  points.forEach((p, i) => {
    const yPos = 1.8 + i * 1.3;
    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 1.0, y: yPos, w: 11.3, h: 1.1, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1
    });
    slide.addShape(pptx.shapes.RECTANGLE, {
      x: 1.0, y: yPos, w: 0.15, h: 1.1, fill: { color: C.red }
    });
    slide.addText(p.title, {
      x: 1.3, y: yPos + 0.1, w: 10.8, h: 0.3, fontSize: 16, fontFace: "Segoe UI", bold: true, color: C.primary
    });
    slide.addText(p.desc, {
      x: 1.3, y: yPos + 0.5, w: 10.8, h: 0.5, fontSize: 13, fontFace: "Segoe UI", color: C.textLt
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 4 — Our Goal & Scope
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "02 / VISION", C.green);
  addTitle(slide, "Our Goal & Project Scope");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 1.8, w: 11.3, h: 1.0, fill: { color: C.cardBg }, line: { color: C.green, width: 2 }, rectRadius: 0.1 });
  slide.addText("Primary Goal", { x: 1.2, y: 1.9, w: 10.9, h: 0.3, fontSize: 16, fontFace: "Segoe UI", bold: true, color: C.green });
  slide.addText("To build a scalable, highly observable platform for provisioning cloud resources while enforcing strict budget controls via real-time distributed transactions.", {
    x: 1.2, y: 2.3, w: 10.9, h: 0.4, fontSize: 14, fontFace: "Segoe UI", color: C.primary
  });

  // In Scope
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 3.2, w: 5.4, h: 3.5, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
  slide.addText("IN-SCOPE (POC)", { x: 1.0, y: 3.2, w: 5.4, h: 0.6, fontSize: 15, fontFace: "Segoe UI", bold: true, color: "FFFFFF", fill: { color: C.accent }, align: "center" });
  slide.addText([
    { text: "Automated provisioning of 5 Core AWS Resources: S3, EC2, SQS, SNS, DynamoDB.", options: { bullet: true, color: C.text } },
    { text: "Team-based budgets & real-time deductions.", options: { bullet: true, color: C.text } },
    { text: "Distributed transaction rollbacks.", options: { bullet: true, color: C.text } },
    { text: "API Gateway with JWT Authentication.", options: { bullet: true, color: C.text } },
    { text: "Real-time SSE, Chat, and Splunk Logging.", options: { bullet: true, color: C.text } },
  ], { x: 1.2, y: 4.0, w: 5.0, h: 2.5, fontSize: 12, fontFace: "Segoe UI", lineSpacingMultiple: 1.3 });

  // Out Scope
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.9, y: 3.2, w: 5.4, h: 3.5, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
  slide.addText("OUT-OF-SCOPE", { x: 6.9, y: 3.2, w: 5.4, h: 0.6, fontSize: 15, fontFace: "Segoe UI", bold: true, color: "FFFFFF", fill: { color: C.orange }, align: "center" });
  slide.addText([
    { text: "Real Production AWS Billing Data (Uses point-in-time deduction).", options: { bullet: true, color: C.text } },
    { text: "Multi-Cloud Federation (GCP/Azure).", options: { bullet: true, color: C.text } },
    { text: "Complex IAM Policy Generation.", options: { bullet: true, color: C.text } },
    { text: "Automated Kubernetes (EKS) Scaling.", options: { bullet: true, color: C.text } },
  ], { x: 7.1, y: 4.0, w: 5.0, h: 2.5, fontSize: 12, fontFace: "Segoe UI", lineSpacingMultiple: 1.3 });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 5 — Our Solution (Bridging DevOps & Finance)
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "03 / STRATEGY", C.purple);
  addTitle(slide, "Our Solution: Bridging DevOps & Finance");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  // Bridging the Gap
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 1.8, w: 11.3, h: 1.6, fill: { color: C.cardBg }, line: { color: C.purple, width: 2 }, rectRadius: 0.1 });
  slide.addText("Bridging the Silo", { x: 1.2, y: 1.9, w: 10.9, h: 0.3, fontSize: 16, fontFace: "Segoe UI", bold: true, color: C.purple });
  slide.addText(
    "By making cost deduction a mandatory, synchronous OpenFeign step BEFORE cloud provisioning occurs, we force DevOps actions to respect Financial constraints in real-time. Finance sets the budget, DevOps consumes it, and neither can bypass the other.",
    { x: 1.2, y: 2.3, w: 10.9, h: 0.9, fontSize: 14, fontFace: "Segoe UI", color: C.text, lineSpacingMultiple: 1.2 }
  );

  // Transaction Rollback
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 3.6, w: 5.5, h: 2.8, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
  slide.addText("Distributed Transaction Rollback", { x: 1.2, y: 3.8, w: 5.1, h: 0.3, fontSize: 15, fontFace: "Segoe UI", bold: true, color: C.primary });
  slide.addText(
    "The Core Feature: If the Resource Service successfully saves to its database but the Billing Service rejects the cost deduction (due to insufficient funds), Spring's @Transactional annotation automatically ROLLS BACK the database save. The AWS SDK is physically blocked from executing. Zero orphaned resources.",
    { x: 1.2, y: 4.3, w: 5.1, h: 1.9, fontSize: 12, fontFace: "Segoe UI", color: C.textLt, lineSpacingMultiple: 1.2 }
  );

  // Helping Testers
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 3.6, w: 5.5, h: 2.8, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
  slide.addText("Empowering Testers & Teams", { x: 7.0, y: 3.8, w: 5.1, h: 0.3, fontSize: 15, fontFace: "Segoe UI", bold: true, color: C.primary });
  slide.addText(
    "Testers can instantly spin up isolated environments (VMs, Queues) with zero IT-ticket wait time. Because everything is emulated locally, testers can do extreme load testing for $0. Developers enjoy self-service infrastructure, while the organization is cryptographically protected from accidental overspending.",
    { x: 7.0, y: 4.3, w: 5.1, h: 1.9, fontSize: 12, fontFace: "Segoe UI", color: C.textLt, lineSpacingMultiple: 1.2 }
  );
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 6 — Detailed Architecture Diagram
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "04 / ARCHITECTURE", C.accent);
  addTitle(slide, "Detailed Architecture");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  if (fs.existsSync("architecture_diagram.png")) {
    slide.addImage({ path: "architecture_diagram.png", x: 1.0, y: 1.5, w: 11.33, h: 5.5, sizing: { type: "contain" } });
  } else {
    slide.addText("[architecture_diagram.png not found]", { x: 1, y: 3, w: 11, fontSize: 20, align: "center" });
  }
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 7 — Tech Stack & Roles
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "05 / TECHNOLOGY", C.purple);
  addTitle(slide, "Tech Stack & Roles");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const stack = [
    { cat: "Backend Framework", tech: "Java 17, Spring Boot 3", role: "Core logic for all independent microservices." },
    { cat: "Service Comm.", tech: "Spring Cloud OpenFeign", role: "Declarative synchronous HTTP client for inter-service calls." },
    { cat: "Data Persistence", tech: "MySQL 8.0", role: "Database-per-service pattern (Auth, Resource, Billing, Notif)." },
    { cat: "Event Broker", tech: "RabbitMQ", role: "Asynchronous messaging for decoupling logs and chat events." },
    { cat: "AWS Emulation", tech: "LocalStack + AWS SDK v2", role: "Offline, cost-free simulation of EC2, S3, SQS, SNS, DynamoDB." },
    { cat: "Observability", tech: "Splunk (HEC) + SLF4J", role: "Centralized log ingestion and tracing across all containers." },
    { cat: "Frontend", tech: "React + Vite", role: "Responsive UI consuming REST APIs and listening to SSE streams." },
    { cat: "Containerization", tech: "Docker & Docker Compose", role: "Orchestration and networking for the entire POC stack." },
  ];

  const tableRows = [[
    { text: "Category", options: { bold: true, fontSize: 13, color: "FFFFFF", fill: { color: C.accent }, align: "left" } },
    { text: "Technology", options: { bold: true, fontSize: 13, color: "FFFFFF", fill: { color: C.accent }, align: "left" } },
    { text: "Role in Architecture", options: { bold: true, fontSize: 13, color: "FFFFFF", fill: { color: C.accent }, align: "left" } },
  ]];

  stack.forEach((item, i) => {
    const bgColor = i % 2 === 0 ? C.cardBg : C.tableHead;
    tableRows.push([
      { text: item.cat, options: { fontSize: 12, bold: true, color: C.primary, fill: { color: bgColor } } },
      { text: item.tech, options: { fontSize: 12, color: C.text, fill: { color: bgColor } } },
      { text: item.role, options: { fontSize: 11, color: C.textLt, fill: { color: bgColor } } },
    ]);
  });

  slide.addTable(tableRows, {
    x: 0.5, y: 1.8, w: 12.3, colW: [2.5, 3.5, 6.3], rowH: 0.5, border: { type: "solid", pt: 1, color: C.grayBorder }
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 8 — Why LocalStack & AWS SDK V2? (Credential Logic)
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "06 / AWS INTEGRATION", C.orange);
  addTitle(slide, "Why LocalStack & AWS SDK V2?");
  addSubtitle(slide, "Zero-cost development with a frictionless transition to production.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 2.2, w: 11.3, h: 1.5, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
  slide.addText("The SDK Credential Switching Logic (AwsConfig.java)", { x: 1.2, y: 2.4, w: 10.9, h: 0.3, fontSize: 16, bold: true, color: C.primary });
  slide.addText(
    "Our Resource Service uses the official software.amazon.awssdk Java classes. We engineered a seamless transition between local testing and real AWS using a simple boolean flag: aws.use-localstack.",
    { x: 1.2, y: 2.8, w: 10.9, h: 0.7, fontSize: 13, color: C.text, lineSpacingMultiple: 1.2 }
  );

  // Left Column
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: 4.0, w: 5.5, h: 2.8, fill: { color: "F0FDF4" }, line: { color: C.green, width: 2 }, rectRadius: 0.1 });
  slide.addText("Local Testing (aws.use-localstack = true)", { x: 1.2, y: 4.2, w: 5.1, h: 0.3, fontSize: 15, bold: true, color: C.green });
  slide.addText([
    { text: "Endpoint Override: Forces the SDK to route traffic to http://localhost:4566 instead of amazonaws.com.", options: { bullet: true, breakLine: true } },
    { text: "Static Credentials: Injects a StaticCredentialsProvider with dummy 'test/test' keys so it doesn't fail auth.", options: { bullet: true, breakLine: true } },
    { text: "Result: 100% free development, completely offline, zero risk of massive bills.", options: { bullet: true, breakLine: true } },
  ], { x: 1.2, y: 4.7, w: 5.1, h: 2.0, fontSize: 12, color: C.textLt, lineSpacingMultiple: 1.3 });

  // Right Column
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 4.0, w: 5.5, h: 2.8, fill: { color: "EFF6FF" }, line: { color: C.accent, width: 2 }, rectRadius: 0.1 });
  slide.addText("Real AWS (aws.use-localstack = false)", { x: 7.0, y: 4.2, w: 5.1, h: 0.3, fontSize: 15, bold: true, color: C.accent });
  slide.addText([
    { text: "Default Chain: Reverts to DefaultCredentialsProvider, which securely scans env vars, sys properties, or EC2 instance profiles for real IAM roles.", options: { bullet: true, breakLine: true } },
    { text: "Standard Endpoints: Automatically routes to proper us-east-1 endpoints.", options: { bullet: true, breakLine: true } },
    { text: "Result: Frictionless production deployment. Not a single line of business logic changes.", options: { bullet: true, breakLine: true } },
  ], { x: 7.0, y: 4.7, w: 5.1, h: 2.0, fontSize: 12, color: C.textLt, lineSpacingMultiple: 1.3 });
}

// ════════════════════════════════════════════════════════════════════
// SLIDES 9-12 — Microservices & APIs
// ════════════════════════════════════════════════════════════════════
function createApiSlide(serviceName, port, desc, apis) {
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, `07 / MICROSERVICES`, C.accent);
  addTitle(slide, `${serviceName} (Port ${port})`);
  addSubtitle(slide, desc);
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const tableRows = [[
    { text: "Method", options: { bold: true, fontSize: 12, color: "FFFFFF", fill: { color: C.primary }, align: "center" } },
    { text: "Endpoint", options: { bold: true, fontSize: 12, color: "FFFFFF", fill: { color: C.primary }, align: "left" } },
    { text: "Function", options: { bold: true, fontSize: 12, color: "FFFFFF", fill: { color: C.primary }, align: "left" } },
  ]];

  apis.forEach((api, i) => {
    const bgColor = i % 2 === 0 ? C.cardBg : C.tableHead;
    const methodColor = api.m === "GET" ? C.accentLt : (api.m === "POST" ? C.green : (api.m === "DELETE" ? C.red : C.orange));
    tableRows.push([
      { text: api.m, options: { fontSize: 11, bold: true, color: methodColor, fill: { color: bgColor }, align: "center" } },
      { text: api.e, options: { fontSize: 11, fontFace: "Consolas", color: C.text, fill: { color: bgColor } } },
      { text: api.d, options: { fontSize: 11, color: C.textLt, fill: { color: bgColor } } },
    ]);
  });

  slide.addTable(tableRows, {
    x: 0.5, y: 2.2, w: 12.3, colW: [1.2, 4.0, 7.1], rowH: 0.6, border: { type: "solid", pt: 1, color: C.grayBorder }
  });
}

createApiSlide("Auth & API Gateway", "8083 & 8080", "User authentication, registration, and unified request routing.", [
  { m: "POST", e: "/api/auth/register", d: "Register a new user account with a team association." },
  { m: "POST", e: "/api/auth/login", d: "Authenticate credentials and generate a JWT for session management." },
  { m: "GET", e: "/api/logs", d: "Gateway endpoint to proxy Splunk log retrieval for debugging." },
]);

createApiSlide("Resource Service", 8081, "CRUD operations for AWS asset provisioning and DevOps integrations.", [
  { m: "POST", e: "/api/resources", d: "Create cloud resource & trigger cost deduction via Feign. Rolls back if budget fails." },
  { m: "GET", e: "/api/resources", d: "List all cloud resources with pagination support." },
  { m: "GET", e: "/api/resources/{id}/health", d: "Run live infrastructure health check against the AWS resource." },
  { m: "GET", e: "/api/resources/{id}/terraform", d: "Generate production-ready Terraform IaC script." },
  { m: "POST", e: "/api/resources/{id}/chaos", d: "Chaos Engineering: Simulate outage by safely stopping the EC2 instance." },
  { m: "POST", e: "/api/resources/{id}/recover", d: "Recover instance from simulated outage." },
  { m: "DELETE", e: "/api/resources/{id}", d: "Terminate a resource via AWS SDK and soft delete locally." },
]);

createApiSlide("Billing Service", 8082, "Team budget management and inter-service cost deductions.", [
  { m: "POST", e: "/api/budgets", d: "Create a new team budget with teamName and totalBudget." },
  { m: "GET", e: "/api/budgets", d: "List all team budgets with pagination." },
  { m: "GET", e: "/api/budgets/{id}", d: "Retrieve a specific team budget by ID." },
  { m: "POST", e: "/api/budgets/{teamId}/deduct", d: "Internal API: Deduct cost from a team's budget (called by Resource Service)." },
  { m: "GET", e: "/api/billing-logs", d: "List all billing transaction logs (DEDUCTION, REFUND)." },
]);

createApiSlide("Notification Service", 8084, "Real-time SSE streams, team chat messaging, and Groq AI integrations.", [
  { m: "GET", e: "/api/notifications/stream", d: "Subscribe to real-time Server-Sent Events (SSE) for instant UI updates." },
  { m: "POST", e: "/api/notifications/chat", d: "Send a new chat message to a specific resource or budget context." },
  { m: "GET", e: "/api/notifications/chat/{type}/{id}", d: "Retrieve the historical chat messages for a specific entity." },
  { m: "POST", e: "/api/notifications/ai/chat", d: "Query the Groq AI Assistant with live infrastructure context." },
]);

// ════════════════════════════════════════════════════════════════════
// SLIDE 13 — Databases & Schemas
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "08 / DATA", C.purple);
  addTitle(slide, "Databases & Schemas");
  addSubtitle(slide, "Independent MySQL 8.0 databases following the Database-per-Service pattern.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const dbs = [
    { title: "auth_db", entity: "User, Role", fields: "id, username, email, password, created_at. Many-to-many relationship with roles." },
    { title: "resource_db", entity: "CloudResource", fields: "id, name, type (VM/S3), teamId, awsResourceId, costPerHour, status, created_at." },
    { title: "billing_db", entity: "TeamBudget, BillingLog", fields: "id, teamName, totalBudget, usedBudget.\nLogs: teamId, resourceName, amount, action." },
    { title: "notification_db", entity: "ChatMessage", fields: "id, entityType, entityId, senderUsername, text, timestamp." },
  ];

  dbs.forEach((db, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const xPos = 1.0 + col * 5.8;
    const yPos = 2.5 + row * 2.0;

    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: xPos, y: yPos, w: 5.5, h: 1.6, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1
    });
    slide.addText(`Schema: ${db.title}`, {
      x: xPos + 0.2, y: yPos + 0.15, w: 5.1, h: 0.3, fontSize: 16, fontFace: "Segoe UI", bold: true, color: C.primary
    });
    slide.addText(`Entities: ${db.entity}`, {
      x: xPos + 0.2, y: yPos + 0.5, w: 5.1, h: 0.3, fontSize: 12, fontFace: "Segoe UI", bold: true, color: C.accent
    });
    slide.addText(db.fields, {
      x: xPos + 0.2, y: yPos + 0.8, w: 5.1, h: 0.6, fontSize: 11, fontFace: "Consolas", color: C.textLt, lineSpacingMultiple: 1.2
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 14 — Features: Real-Time & AI
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "09 / FEATURES", C.green);
  addTitle(slide, "Feature Deep Dive: Real-Time & AI");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const features = [
    { icon: "📡", title: "Live Activity Feed (SSE + RabbitMQ)", desc: "When microservices complete actions (e.g. creating a VM or budget), they publish events to RabbitMQ. The Notification Service consumes these and pushes them to the React UI via Server-Sent Events (SSE). Results in zero-refresh, instant live updates globally." },
    { icon: "💬", title: "Context-Aware Chatting & Collaboration", desc: "Users can open discussion threads directly tied to specific EC2 instances or Team Budgets. Messages broadcast instantly via SSE. This eliminates context-switching to Slack—conversations about resources happen directly on the resources." },
    { icon: "🤖", title: "AI DevOps Assistant (Groq / Llama 3)", desc: "Integrated Spring AI calls the ultra-fast Groq Llama 3 API, supplying it with the live database state. Users can ask natural language questions like 'Which EC2 instances belong to Team Alpha?' and receive accurate, context-aware answers instantly." },
  ];

  features.forEach((f, i) => {
    const yPos = 2.0 + i * 1.6;
    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: 1.0, y: yPos, w: 11.3, h: 1.3, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
    slide.addText(`${f.icon}  ${f.title}`, { x: 1.3, y: yPos + 0.1, w: 10.8, h: 0.3, fontSize: 16, fontFace: "Segoe UI", bold: true, color: C.primary });
    slide.addText(f.desc, { x: 1.8, y: yPos + 0.45, w: 10.3, h: 0.7, fontSize: 13, fontFace: "Segoe UI", color: C.textLt, lineSpacingMultiple: 1.2 });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 15 — Features: Advanced Ops & Chaos
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "10 / ADVANCED", C.red);
  addTitle(slide, "Feature Deep Dive: Advanced Ops & Chaos");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const features = [
    { icon: "⚙️", title: "Dynamic Configuration Support (S3 & EC2)", desc: "The API supports dynamic JSON payloads. Users can pass flags to enable S3 Bucket Versioning, explicitly Block Public Access, or override the EC2 `instanceType` on the fly, demonstrating full SDK capabilities." },
    { icon: "❤️", title: "Infrastructure Health Checks", desc: "The `/api/resources/{id}/health` endpoint actively pings the actual AWS/LocalStack asset using HeadBucket or DescribeInstances API calls, ensuring the database state matches the true infrastructure state." },
    { icon: "🔥", title: "Chaos Engineering", desc: "The `/chaos` endpoint simulates server outages by actively sending `StopInstances` commands to the EC2 VM. The `/recover` endpoint revives it. This tests the resilience of applications running on the infrastructure." },
    { icon: "📜", title: "DevOps Generation", desc: "Auto-generates production-ready Terraform IaC scripts and CI/CD pipelines directly from the UI, accelerating deployment workflows." },
  ];

  features.forEach((f, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const xPos = 1.0 + col * 5.8;
    const yPos = 2.0 + row * 2.3;

    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, { x: xPos, y: yPos, w: 5.5, h: 2.0, fill: { color: C.cardBg }, line: { color: C.grayBorder, width: 1 }, rectRadius: 0.1 });
    slide.addText(`${f.icon}  ${f.title}`, { x: xPos + 0.2, y: yPos + 0.15, w: 5.1, h: 0.3, fontSize: 15, fontFace: "Segoe UI", bold: true, color: C.primary });
    slide.addText(f.desc, { x: xPos + 0.2, y: yPos + 0.6, w: 5.1, h: 1.2, fontSize: 12, fontFace: "Segoe UI", color: C.textLt, lineSpacingMultiple: 1.2 });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 16 — Traditional vs This Solution
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "11 / CONCLUSION", C.accent);
  addTitle(slide, "Traditional Solution vs This Solution");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  // Traditional
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.8, y: 2.0, w: 5.5, h: 4.5, fill: { color: "FEF2F2" }, line: { color: C.red, width: 2 }, rectRadius: 0.1
  });
  slide.addText("Traditional Monolithic Solution", {
    x: 1.0, y: 2.2, w: 5.1, h: 0.5, fontSize: 18, bold: true, color: C.red, align: "center"
  });
  slide.addText([
    { text: "Tight Coupling", options: { bold: true, breakLine: true, color: C.primary } },
    { text: "Single codebase/DB. Modifying billing logic requires redeploying the resource manager.", options: { bullet: true, breakLine: true, color: C.textLt } },
    { text: "Expensive Testing", options: { bold: true, breakLine: true, color: C.primary } },
    { text: "Relying on actual AWS accounts for all developers costs thousands of dollars.", options: { bullet: true, breakLine: true, color: C.textLt } },
    { text: "Poor Observability", options: { bold: true, breakLine: true, color: C.primary } },
    { text: "SSHing into machines to grep logs when systems fail.", options: { bullet: true, breakLine: true, color: C.textLt } },
  ], { x: 1.0, y: 2.9, w: 5.1, h: 3.5, fontSize: 13, lineSpacingMultiple: 1.3 });

  // VS Badge
  slide.addShape(pptx.shapes.OVAL, {
    x: 6.35, y: 4.0, w: 0.6, h: 0.6, fill: { color: C.primary }
  });
  slide.addText("VS", { x: 6.35, y: 4.0, w: 0.6, h: 0.6, fontSize: 14, bold: true, color: "FFFFFF", align: "center" });

  // This Solution
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 7.0, y: 2.0, w: 5.5, h: 4.5, fill: { color: "F0FDF4" }, line: { color: C.green, width: 2 }, rectRadius: 0.1
  });
  slide.addText("This Microservices Solution", {
    x: 7.2, y: 2.2, w: 5.1, h: 0.5, fontSize: 18, bold: true, color: C.green, align: "center"
  });
  slide.addText([
    { text: "Independent Scalability", options: { bold: true, breakLine: true, color: C.primary } },
    { text: "Database-per-service pattern. Notification system can scale independently of Billing.", options: { bullet: true, breakLine: true, color: C.textLt } },
    { text: "Free Emulation", options: { bold: true, breakLine: true, color: C.primary } },
    { text: "LocalStack emulates AWS locally. Production-ready code, zero developer AWS costs.", options: { bullet: true, breakLine: true, color: C.textLt } },
    { text: "Centralized Intelligence", options: { bold: true, breakLine: true, color: C.primary } },
    { text: "Splunk for log aggregation, Groq AI for instant system querying.", options: { bullet: true, breakLine: true, color: C.textLt } },
  ], { x: 7.2, y: 2.9, w: 5.1, h: 3.5, fontSize: 13, lineSpacingMultiple: 1.3 });
}

// ════════════════════════════════════════════════════════════════════
// SAVE
// ════════════════════════════════════════════════════════════════════
const outputPath = "1Click_Cloud_Comprehensive_Presentation.pptx";
await pptx.writeFile({ fileName: outputPath });
console.log(`✅ Comprehensive Presentation saved to: ${outputPath}`);
