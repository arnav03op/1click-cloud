import PptxGenJS from "pptxgenjs";

const pptx = new PptxGenJS();

// ── Presentation metadata ──────────────────────────────────────────
pptx.author = "Arnav Gupta";
pptx.company = "ZapCom Solutions Pvt. Ltd.";
pptx.subject = "Cloud Resource Provisioning & Billing — POC";
pptx.title = "Cloud_POC_Full_Presentation_V3";
pptx.layout = "LAYOUT_WIDE"; // 13.33 × 7.5 in

// ── Colour palette ─────────────────────────────────────────────────
const C = {
  darkBg:    "0F172A",   // slate-900
  cardBg:    "1E293B",   // slate-800
  accent:    "3B82F6",   // blue-500
  accentLt:  "60A5FA",   // blue-400
  green:     "22C55E",   // green-500
  orange:    "F97316",   // orange-500
  red:       "EF4444",   // red-500
  purple:    "A855F7",   // purple-500
  white:     "FFFFFF",
  gray:      "94A3B8",   // slate-400
  grayLt:    "CBD5E1",   // slate-300
  grayDk:    "475569",   // slate-600
  tableBg:   "1E293B",
  tableAlt:  "334155",   // slate-700
  tableHead: "1D4ED8",   // blue-700
};

// ── Helpers ─────────────────────────────────────────────────────────
function addBackground(slide) {
  slide.background = { fill: C.darkBg };
}

function addFooter(slide, num, total) {
  slide.addText(`${num} / ${total}`, {
    x: 11.8, y: 7.0, w: 1.3, h: 0.35,
    fontSize: 9, color: C.grayDk, align: "right", fontFace: "Segoe UI",
  });
}

function addSectionTag(slide, label) {
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.5, y: 0.35, w: 2.2, h: 0.38,
    fill: { color: C.accent }, rectRadius: 0.1,
  });
  slide.addText(label, {
    x: 0.5, y: 0.35, w: 2.2, h: 0.38,
    fontSize: 11, fontFace: "Segoe UI", bold: true,
    color: C.white, align: "center",
  });
}

function addTitle(slide, title, opts = {}) {
  slide.addText(title, {
    x: opts.x ?? 0.5, y: opts.y ?? 0.9, w: opts.w ?? 12.3, h: 0.55,
    fontSize: opts.fontSize ?? 28, fontFace: "Segoe UI",
    bold: true, color: C.white,
  });
}

function addSubtitle(slide, text, opts = {}) {
  slide.addText(text, {
    x: opts.x ?? 0.5, y: opts.y ?? 1.5, w: opts.w ?? 12.3, h: 0.5,
    fontSize: opts.fontSize ?? 14, fontFace: "Segoe UI",
    color: C.grayLt,
  });
}

function addCard(slide, x, y, w, h, title, bullets, color = C.accent) {
  // card background
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, fill: { color: C.cardBg }, rectRadius: 0.15,
    line: { color: color, width: 1.2 },
  });
  // accent bar
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: x, y: y, w: w, h: 0.06, fill: { color: color }, rectRadius: 0,
  });
  // title
  slide.addText(title, {
    x: x + 0.25, y: y + 0.18, w: w - 0.5, h: 0.4,
    fontSize: 14, fontFace: "Segoe UI", bold: true, color: C.white,
  });
  // bullets
  const bodyItems = bullets.map((b) => ({
    text: b, options: { fontSize: 11, color: C.grayLt, fontFace: "Segoe UI", bullet: { code: "2022", color: color }, breakLine: true, lineSpacingMultiple: 1.15 },
  }));
  slide.addText(bodyItems, {
    x: x + 0.25, y: y + 0.6, w: w - 0.5, h: h - 0.8,
    valign: "top",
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
  addBackground(slide);

  // decorative gradient bar at top
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0, y: 0, w: 13.33, h: 0.08,
    fill: { type: "solid", color: C.accent },
  });

  // decorative circle shapes
  slide.addShape(pptx.shapes.OVAL, {
    x: 10.5, y: 1.0, w: 3.5, h: 3.5,
    fill: { color: C.accent, transparency: 90 },
    line: { color: C.accent, width: 1, transparency: 60 },
  });
  slide.addShape(pptx.shapes.OVAL, {
    x: 11.0, y: 3.5, w: 2.0, h: 2.0,
    fill: { color: C.purple, transparency: 92 },
    line: { color: C.purple, width: 1, transparency: 60 },
  });

  // Title text
  slide.addText("Cloud Resource\nProvisioning & Billing", {
    x: 0.8, y: 1.8, w: 9, h: 2.0,
    fontSize: 42, fontFace: "Segoe UI", bold: true, color: C.white,
    lineSpacingMultiple: 1.1,
  });

  slide.addText("Proof of Concept", {
    x: 0.8, y: 3.7, w: 6, h: 0.55,
    fontSize: 22, fontFace: "Segoe UI", color: C.accentLt,
  });

  // tag line
  slide.addText("Microservices • Spring Boot • OpenFeign • Transactional Rollback • Splunk", {
    x: 0.8, y: 4.4, w: 8, h: 0.4,
    fontSize: 12, fontFace: "Segoe UI", color: C.gray,
  });

  // separator
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0.8, y: 5.2, w: 3, h: 0.04, fill: { color: C.accent },
  });

  // author info
  slide.addText("Arnav Gupta  •  ZapCom Solutions Pvt. Ltd.", {
    x: 0.8, y: 5.5, w: 6, h: 0.35,
    fontSize: 13, fontFace: "Segoe UI", color: C.grayLt,
  });

  slide.addText("April 2026", {
    x: 0.8, y: 5.9, w: 3, h: 0.3,
    fontSize: 11, fontFace: "Segoe UI", color: C.grayDk,
  });

  addFooter(slide, slideNum, TOTAL_SLIDES);
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 2 — Agenda / Table of Contents
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "OVERVIEW");
  addTitle(slide, "Agenda");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const items = [
    { num: "01", title: "Project Goal & Objective",     color: C.accent },
    { num: "02", title: "Project Description",          color: C.accentLt },
    { num: "03", title: "Architecture Overview",        color: C.green },
    { num: "04", title: "Tech Stack",                   color: C.orange },
    { num: "05", title: "Resource Service APIs",        color: C.purple },
    { num: "06", title: "Billing Service APIs",         color: C.red },
    { num: "07", title: "Auth Service APIs",            color: C.accent },
    { num: "08", title: "Notification Service APIs",    color: C.green },
    { num: "09", title: "Cross-Service Communication",  color: C.orange },
    { num: "10", title: "Frontend & Client Interaction", color: C.purple },
    { num: "11", title: "Database Schemas",             color: C.red },
    { num: "12", title: "Infrastructure & Observability", color: C.accent },
    { num: "13", title: "In-App Team Messenger",        color: C.accentLt },
    { num: "14", title: "Future Scopes",                color: C.orange },
  ];

  items.forEach((item, i) => {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const xPos = col === 0 ? 1.0 : 7.2;
    const yPos = 1.7 + row * 0.7;
    // number badge
    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: xPos, y: yPos, w: 0.7, h: 0.42,
      fill: { color: item.color, transparency: 80 },
      line: { color: item.color, width: 1 },
      rectRadius: 0.08,
    });
    slide.addText(item.num, {
      x: xPos, y: yPos, w: 0.7, h: 0.42,
      fontSize: 13, fontFace: "Segoe UI", bold: true,
      color: item.color, align: "center",
    });
    // title text
    slide.addText(item.title, {
      x: xPos + 0.9, y: yPos, w: 4.8, h: 0.42,
      fontSize: 16, fontFace: "Segoe UI", color: C.white,
    });
    // subtle line
    slide.addShape(pptx.shapes.RECTANGLE, {
      x: xPos + 0.9, y: yPos + 0.44, w: 4.8, h: 0.01, fill: { color: C.grayDk },
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 3 — Project Goal
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "01 — PROJECT GOAL");
  addTitle(slide, "Project Goal & Objective");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const goals = [
    { icon: "🎯", title: "Primary Objective", desc: "Build a microservices Proof of Concept demonstrating cloud resource provisioning with integrated budget management across services." },
    { icon: "🔗", title: "Cross-Service Communication", desc: "Demonstrate seamless inter-service communication using Spring Cloud OpenFeign for declarative HTTP calls between Resource and Billing services." },
    { icon: "🔄", title: "Transactional Integrity", desc: "Implement @Transactional rollback to ensure data consistency — if billing fails, resource creation is automatically rolled back." },
    { icon: "📊", title: "Observability", desc: "Set up centralized log aggregation with Splunk Enterprise via HTTP Event Collector (HEC) for real-time monitoring and debugging." },
  ];

  goals.forEach((g, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const xPos = 0.5 + col * 6.2;
    const yPos = 1.7 + row * 2.55;
    const colors = [C.accent, C.green, C.orange, C.purple];

    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: xPos, y: yPos, w: 5.9, h: 2.3,
      fill: { color: C.cardBg }, rectRadius: 0.15,
      line: { color: colors[i], width: 1 },
    });
    // top accent bar
    slide.addShape(pptx.shapes.RECTANGLE, {
      x: xPos, y: yPos, w: 5.9, h: 0.06, fill: { color: colors[i] },
    });
    // icon + title
    slide.addText(`${g.icon}  ${g.title}`, {
      x: xPos + 0.3, y: yPos + 0.2, w: 5.3, h: 0.45,
      fontSize: 15, fontFace: "Segoe UI", bold: true, color: C.white,
    });
    // description
    slide.addText(g.desc, {
      x: xPos + 0.3, y: yPos + 0.75, w: 5.3, h: 1.35,
      fontSize: 12, fontFace: "Segoe UI", color: C.grayLt,
      lineSpacingMultiple: 1.3, valign: "top",
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 4 — Project Description
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "02 — DESCRIPTION");
  addTitle(slide, "Project Description");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  addSubtitle(slide, "A microservices POC simulating a cloud provider's resource provisioning and billing workflow.", { y: 1.45 });

  const descItems = [
    "The system consists of two independently deployable Spring Boot microservices — Resource Service and Billing Service — each with its own MySQL database.",
    "Resource Service (Port 8081) handles CRUD operations for cloud assets such as Virtual Machines, Storage Buckets, and Databases. Each resource is associated with a team and has an hourly cost.",
    "Billing Service (Port 8082) manages team budgets and tracks billing transactions. It processes cost deductions and maintains an audit trail via billing logs.",
    "When a new resource is provisioned, Resource Service persists the record and calls Billing Service via OpenFeign to deduct the cost. If the team's budget is insufficient, the entire transaction — including the resource creation — is rolled back using Spring's @Transactional mechanism.",
    "All services emit structured logs to Splunk Enterprise via HTTP Event Collector (HEC), enabling centralized observability, real-time search, and debugging.",
    "The entire stack — MySQL, Splunk, and both services — is containerized and orchestrated using Docker Compose for one-command deployment.",
  ];

  descItems.forEach((item, i) => {
    const yPos = 2.05 + i * 0.85;
    slide.addShape(pptx.shapes.OVAL, {
      x: 0.72, y: yPos + 0.07, w: 0.16, h: 0.16,
      fill: { color: C.accent },
    });
    slide.addText(item, {
      x: 1.1, y: yPos - 0.05, w: 11.5, h: 0.8,
      fontSize: 12, fontFace: "Segoe UI", color: C.grayLt,
      lineSpacingMultiple: 1.2, valign: "top",
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 5 — Architecture Overview
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "03 — ARCHITECTURE");
  addTitle(slide, "Architecture Overview");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  // --- Client box ---
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.8, y: 2.5, w: 2.2, h: 1.4,
    fill: { color: C.cardBg }, rectRadius: 0.15,
    line: { color: C.grayDk, width: 1 },
  });
  slide.addText("👤 Client\n(Swagger UI)", {
    x: 0.8, y: 2.5, w: 2.2, h: 1.4,
    fontSize: 13, fontFace: "Segoe UI", bold: true,
    color: C.white, align: "center", valign: "middle",
    lineSpacingMultiple: 1.4,
  });

  // Arrow: Client → Resource
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 3.0, y: 3.1, w: 1.2, h: 0.06, fill: { color: C.accent },
  });
  slide.addText("REST", {
    x: 3.0, y: 2.7, w: 1.2, h: 0.35,
    fontSize: 9, fontFace: "Segoe UI", color: C.accentLt, align: "center",
  });

  // --- Resource Service box ---
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 4.2, y: 1.9, w: 3.0, h: 2.5,
    fill: { color: C.cardBg }, rectRadius: 0.15,
    line: { color: C.accent, width: 1.5 },
  });
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 4.2, y: 1.9, w: 3.0, h: 0.06, fill: { color: C.accent },
  });
  slide.addText("Resource Service (A)", {
    x: 4.2, y: 2.05, w: 3.0, h: 0.4,
    fontSize: 13, fontFace: "Segoe UI", bold: true, color: C.white, align: "center",
  });
  slide.addText("Port 8081\n\nCRUD for Cloud Assets\n(VM, Storage, Database)\n\n@Transactional\nOpenFeign Client", {
    x: 4.4, y: 2.5, w: 2.6, h: 1.8,
    fontSize: 10, fontFace: "Segoe UI", color: C.grayLt, align: "center",
    lineSpacingMultiple: 1.2,
  });

  // Arrow: Resource → Billing (OpenFeign)
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 7.2, y: 3.1, w: 1.5, h: 0.06, fill: { color: C.green },
  });
  slide.addText("OpenFeign", {
    x: 7.2, y: 2.7, w: 1.5, h: 0.35,
    fontSize: 9, fontFace: "Segoe UI", color: C.green, align: "center", bold: true,
  });

  // --- Billing Service box ---
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 8.7, y: 1.9, w: 3.0, h: 2.5,
    fill: { color: C.cardBg }, rectRadius: 0.15,
    line: { color: C.green, width: 1.5 },
  });
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 8.7, y: 1.9, w: 3.0, h: 0.06, fill: { color: C.green },
  });
  slide.addText("Billing Service (B)", {
    x: 8.7, y: 2.05, w: 3.0, h: 0.4,
    fontSize: 13, fontFace: "Segoe UI", bold: true, color: C.white, align: "center",
  });
  slide.addText("Port 8082\n\nTeam Budgets\nCost Deduction\nBilling Logs\n\nInsufficient Funds → 400", {
    x: 8.9, y: 2.5, w: 2.6, h: 1.8,
    fontSize: 10, fontFace: "Segoe UI", color: C.grayLt, align: "center",
    lineSpacingMultiple: 1.2,
  });

  // --- Databases ---
  // resource_db
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 4.5, y: 5.2, w: 2.4, h: 1.0,
    fill: { color: C.cardBg }, rectRadius: 0.12,
    line: { color: C.orange, width: 1 },
  });
  slide.addText("🗄️ resource_db\nMySQL 8.0", {
    x: 4.5, y: 5.2, w: 2.4, h: 1.0,
    fontSize: 11, fontFace: "Segoe UI", color: C.white, align: "center", valign: "middle",
    lineSpacingMultiple: 1.3,
  });
  // arrow down from Resource to resource_db
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 5.65, y: 4.4, w: 0.06, h: 0.8, fill: { color: C.orange },
  });

  // billing_db
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 9.0, y: 5.2, w: 2.4, h: 1.0,
    fill: { color: C.cardBg }, rectRadius: 0.12,
    line: { color: C.orange, width: 1 },
  });
  slide.addText("🗄️ billing_db\nMySQL 8.0", {
    x: 9.0, y: 5.2, w: 2.4, h: 1.0,
    fontSize: 11, fontFace: "Segoe UI", color: C.white, align: "center", valign: "middle",
    lineSpacingMultiple: 1.3,
  });
  // arrow down from Billing to billing_db
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 10.15, y: 4.4, w: 0.06, h: 0.8, fill: { color: C.orange },
  });

  // --- Splunk ---
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.8, y: 5.2, w: 2.8, h: 1.0,
    fill: { color: C.cardBg }, rectRadius: 0.12,
    line: { color: C.purple, width: 1 },
  });
  slide.addText("📊 Splunk Enterprise\nHEC :8088  |  Web :8000", {
    x: 0.8, y: 5.2, w: 2.8, h: 1.0,
    fontSize: 11, fontFace: "Segoe UI", color: C.white, align: "center", valign: "middle",
    lineSpacingMultiple: 1.3,
  });

  // dashed lines to Splunk
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 3.6, y: 5.65, w: 0.9, h: 0.04, fill: { color: C.purple, transparency: 50 },
  });
  slide.addText("HEC Logs", {
    x: 3.6, y: 5.25, w: 0.9, h: 0.35,
    fontSize: 8, fontFace: "Segoe UI", color: C.purple, align: "center",
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 6 — Tech Stack
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "04 — TECH STACK");
  addTitle(slide, "Technology Stack");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const stack = [
    { cat: "Language",         tech: "Java 17",                  color: C.accent },
    { cat: "Framework",        tech: "Spring Boot 3.2.5",        color: C.accent },
    { cat: "ORM",              tech: "Spring Data JPA",          color: C.accentLt },
    { cat: "Inter-Service",    tech: "Spring Cloud OpenFeign",   color: C.green },
    { cat: "Database",         tech: "MySQL 8.0",                color: C.orange },
    { cat: "API Docs",         tech: "springdoc-openapi (Swagger UI)", color: C.purple },
    { cat: "Logging",          tech: "SLF4J + Logback",          color: C.grayLt },
    { cat: "Observability",    tech: "Splunk Enterprise (HEC)",  color: C.red },
    { cat: "Containerization", tech: "Docker + Docker Compose",  color: C.accentLt },
  ];

  // table header
  const tableRows = [
    [
      { text: "Category", options: { bold: true, fontSize: 12, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
      { text: "Technology", options: { bold: true, fontSize: 12, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
    ],
  ];

  stack.forEach((item, i) => {
    const bgColor = i % 2 === 0 ? C.tableBg : C.tableAlt;
    tableRows.push([
      { text: item.cat, options: { fontSize: 12, fontFace: "Segoe UI", color: item.color, fill: { color: bgColor }, align: "left", valign: "middle", bold: true } },
      { text: item.tech, options: { fontSize: 12, fontFace: "Segoe UI", color: C.grayLt, fill: { color: bgColor }, align: "left", valign: "middle" } },
    ]);
  });

  slide.addTable(tableRows, {
    x: 1.5, y: 1.7, w: 10.3,
    colW: [3.5, 6.8],
    rowH: 0.5,
    border: { type: "solid", pt: 0.5, color: C.grayDk },
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 7 — Resource Service APIs
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "05 — RESOURCE SERVICE");
  addTitle(slide, "Resource Service APIs (Port 8081)");
  addSubtitle(slide, "CRUD operations for cloud asset provisioning. Controller: ResourceController.java");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const tableRows2 = [
    [
      { text: "Method", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
      { text: "Endpoint", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
      { text: "Description", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
    ],
  ];
  const items2 = [
    { m: "POST", c: C.green, e: "/api/resources", d: "Create cloud resource & trigger cost deduction (rolls back on failure)." },
    { m: "GET", c: C.accentLt, e: "/api/resources", d: "List all cloud resources with pagination support." },
    { m: "GET", c: C.accentLt, e: "/api/resources/{id}/terraform", d: "Generate Terraform IaC script for the resource." },
    { m: "POST", c: C.green, e: "/api/resources/{id}/chaos", d: "Chaos Engineering: Simulate outage by safely stopping the EC2 instance." },
    { m: "POST", c: C.green, e: "/api/resources/{id}/recover", d: "Recover instance from simulated outage to active state." },
    { m: "GET", c: C.accentLt, e: "/api/resources/{id}/health", d: "Check the health status of a specific resource." },
    { m: "GET", c: C.accentLt, e: "/api/devops/pipeline", d: "Generate CI/CD pipeline template based on tech stack." },
    { m: "DELETE", c: C.red, e: "/api/resources/{id}", d: "Terminate a resource via soft delete (sets status to TERMINATED)." },
  ];
  items2.forEach((item, i) => {
    const bgColor = i % 2 === 0 ? C.tableBg : C.tableAlt;
    tableRows2.push([
      { text: item.m, options: { fontSize: 10, fontFace: "Segoe UI", color: item.c, fill: { color: bgColor }, align: "center", bold: true } },
      { text: item.e, options: { fontSize: 9, fontFace: "Consolas", color: C.grayLt, fill: { color: bgColor } } },
      { text: item.d, options: { fontSize: 9, fontFace: "Segoe UI", color: C.grayLt, fill: { color: bgColor } } }
    ]);
  });
  slide.addTable(tableRows2, { x: 0.4, y: 2.0, w: 12.5, colW: [1.2, 4.0, 7.3], rowH: 0.55, border: { type: "solid", pt: 0.5, color: C.grayDk } });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 8 — Billing Service APIs
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "06 — BILLING SERVICE");
  addTitle(slide, "Billing Service APIs (Port 8082)");
  addSubtitle(slide, "Team budget management, cost deductions, and billing audit logs.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const methods = [
    { method: "POST",   color: C.green },
    { method: "GET",    color: C.accentLt },
    { method: "GET",    color: C.accentLt },
    { method: "POST",   color: C.green },
    { method: "GET",    color: C.accentLt },
    { method: "GET",    color: C.accentLt },
  ];
  const endpoints = [
    "/api/budgets",
    "/api/budgets?page=0&size=10",
    "/api/budgets/{id}",
    "/api/budgets/{teamId}/deduct",
    "/api/billing-logs?page=0&size=10",
    "/api/billing-logs/team/{teamId}",
  ];
  const descriptions = [
    "Create a new team budget with teamName and totalBudget",
    "List all team budgets with pagination",
    "Retrieve a specific team budget by ID",
    "Deduct cost from a team's budget (internal — called by Resource Service via OpenFeign)",
    "List all billing transaction logs with pagination",
    "List billing logs filtered by a specific team ID",
  ];

  const tableRows3 = [
    [
      { text: "Method", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
      { text: "Endpoint", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
      { text: "Description", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
    ],
  ];

  methods.forEach((m, i) => {
    const bgColor = i % 2 === 0 ? C.tableBg : C.tableAlt;
    tableRows3.push([
      { text: m.method, options: { fontSize: 11, fontFace: "Segoe UI", color: m.color, fill: { color: bgColor }, align: "center", valign: "middle", bold: true } },
      { text: endpoints[i], options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: bgColor }, align: "left", valign: "middle" } },
      { text: descriptions[i], options: { fontSize: 10, fontFace: "Segoe UI", color: C.grayLt, fill: { color: bgColor }, align: "left", valign: "middle" } },
    ]);
  });

  slide.addTable(tableRows3, {
    x: 0.4, y: 2.1, w: 12.5,
    colW: [1.2, 3.8, 7.5],
    rowH: 0.65,
    border: { type: "solid", pt: 0.5, color: C.grayDk },
  });

  // Entity cards at bottom
  addCard(slide, 0.4, 5.9, 5.9, 1.35, "Entity: TeamBudget", [
    "Fields: id, teamName, totalBudget, usedBudget, createdAt",
    "Computed: remainingBudget = totalBudget − usedBudget",
  ], C.accent);

  addCard(slide, 6.7, 5.9, 6.2, 1.35, "Entity: BillingLog", [
    "Fields: id, teamId, resourceName, amount, action, createdAt",
    "Actions: DEDUCTION, REFUND",
  ], C.purple);
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 8.1 — Auth Service APIs
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "07 — AUTH SERVICE");
  addTitle(slide, "Auth Service APIs (Port 8083)");
  addSubtitle(slide, "User authentication, registration, and JWT token management.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const tableRowsA = [
    [{ text: "Method", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
     { text: "Endpoint", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
     { text: "Description", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } }]
  ];
  const itemsA = [
    { m: "POST", c: C.green, e: "/api/auth/register", d: "Register a new user account with a team association." },
    { m: "POST", c: C.green, e: "/api/auth/login", d: "Authenticate credentials and generate a JWT for session management." },
    { m: "GET", c: C.accentLt, e: "/api/logs", d: "Gateway endpoint to proxy Splunk log retrieval for debugging." },
  ];
  itemsA.forEach((item, i) => {
    const bgColor = i % 2 === 0 ? C.tableBg : C.tableAlt;
    tableRowsA.push([
      { text: item.m, options: { fontSize: 11, fontFace: "Segoe UI", color: item.c, fill: { color: bgColor }, align: "center", bold: true } },
      { text: item.e, options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: bgColor } } },
      { text: item.d, options: { fontSize: 10, fontFace: "Segoe UI", color: C.grayLt, fill: { color: bgColor } } }
    ]);
  });
  slide.addTable(tableRowsA, { x: 0.4, y: 2.1, w: 12.5, colW: [1.2, 3.8, 7.5], rowH: 0.75, border: { type: "solid", pt: 0.5, color: C.grayDk } });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 8.2 — Notification Service APIs
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "08 — NOTIFICATION SERVICE");
  addTitle(slide, "Notification Service APIs (Port 8084)");
  addSubtitle(slide, "Provides real-time SSE streams, team chat messaging, and AI integrations.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const tableRowsN = [
    [{ text: "Method", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
     { text: "Endpoint", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } },
     { text: "Description", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", valign: "middle" } }]
  ];
  const itemsN = [
    { m: "GET", c: C.accentLt, e: "/api/sse/stream", d: "Subscribe to real-time Server-Sent Events (SSE) for instant UI updates." },
    { m: "POST", c: C.green, e: "/api/chat", d: "Send a new chat message to a specific resource/budget context." },
    { m: "GET", c: C.accentLt, e: "/api/chat/{type}/{id}", d: "Retrieve the historical chat messages for a specific entity." },
    { m: "POST", c: C.green, e: "/api/ai/chat", d: "Query the Gemini AI Assistant with resource context for smart recommendations." },
  ];
  itemsN.forEach((item, i) => {
    const bgColor = i % 2 === 0 ? C.tableBg : C.tableAlt;
    tableRowsN.push([
      { text: item.m, options: { fontSize: 11, fontFace: "Segoe UI", color: item.c, fill: { color: bgColor }, align: "center", bold: true } },
      { text: item.e, options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: bgColor } } },
      { text: item.d, options: { fontSize: 10, fontFace: "Segoe UI", color: C.grayLt, fill: { color: bgColor } } }
    ]);
  });
  slide.addTable(tableRowsN, { x: 0.4, y: 2.1, w: 12.5, colW: [1.2, 3.8, 7.5], rowH: 0.8, border: { type: "solid", pt: 0.5, color: C.grayDk } });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 9 — Cross-Service Communication & Rollback
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "07–08 — KEY FEATURES");
  addTitle(slide, "Cross-Service Communication & Transactional Rollback");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  // Left card: OpenFeign flow
  addCard(slide, 0.4, 1.7, 6.2, 2.6, "🔗 OpenFeign Communication Flow", [
    "1. Client sends POST /api/resources to Resource Service",
    "2. Resource Service saves the cloud resource to resource_db",
    "3. Resource Service calls Billing Service via @FeignClient",
    "4. Billing Service validates budget & deducts cost from billing_db",
    "5. On success → resource creation is committed",
  ], C.accent);

  // Right card: Rollback
  addCard(slide, 6.9, 1.7, 6.0, 2.6, "🔄 @Transactional Rollback Logic", [
    "1. Resource is saved to DB inside a @Transactional method",
    "2. Feign call to Billing Service is made after save",
    "3. If Billing returns HTTP 400 (insufficient funds):",
    "   → FeignException.BadRequest is caught",
    "   → InsufficientFundsException is thrown",
    "   → Spring rolls back the entire transaction",
    "4. The resource INSERT is automatically undone",
  ], C.red);

  // Bottom: Demo steps
  slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
    x: 0.4, y: 4.6, w: 12.5, h: 2.7,
    fill: { color: C.cardBg }, rectRadius: 0.15,
    line: { color: C.green, width: 1 },
  });
  slide.addShape(pptx.shapes.RECTANGLE, {
    x: 0.4, y: 4.6, w: 12.5, h: 0.06, fill: { color: C.green },
  });
  slide.addText("🧪 Rollback Demo Walkthrough", {
    x: 0.7, y: 4.7, w: 11, h: 0.4,
    fontSize: 14, fontFace: "Segoe UI", bold: true, color: C.white,
  });

  const steps = [
    { step: "Step 1", desc: "Create team budget: POST /api/budgets → { teamName: \"Alpha\", totalBudget: 100 }", color: C.accent },
    { step: "Step 2", desc: "Create resource within budget: POST /api/resources → costPerHour: 25 → ✅ 201 Created", color: C.green },
    { step: "Step 3", desc: "Exceed budget: POST /api/resources → costPerHour: 999.99 → ❌ 409 Conflict (rolled back)", color: C.red },
    { step: "Step 4", desc: "Verify: GET /api/resources → only \"web-server-01\" exists; budget usedBudget still $25", color: C.orange },
  ];

  steps.forEach((s, i) => {
    const yPos = 5.2 + i * 0.48;
    slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
      x: 0.7, y: yPos, w: 1.1, h: 0.38,
      fill: { color: s.color, transparency: 80 },
      line: { color: s.color, width: 1 },
      rectRadius: 0.06,
    });
    slide.addText(s.step, {
      x: 0.7, y: yPos, w: 1.1, h: 0.38,
      fontSize: 10, fontFace: "Segoe UI", bold: true, color: s.color, align: "center",
    });
    slide.addText(s.desc, {
      x: 2.0, y: yPos, w: 10.5, h: 0.38,
      fontSize: 11, fontFace: "Segoe UI", color: C.grayLt,
    });
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 10 — Infrastructure & Observability
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "09 — INFRASTRUCTURE");
  addTitle(slide, "Infrastructure & Observability");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  // Docker Compose card
  addCard(slide, 0.4, 1.7, 6.2, 2.4, "🐳 Docker Compose Setup", [
    "4 containers: MySQL, Splunk, Resource Service, Billing Service",
    "MySQL health check ensures DB readiness before Spring Boot starts",
    "Shared bridge network (poc_network) for inter-service routing",
    "Persistent volumes for MySQL data and Splunk indexes",
    "One-command deployment: docker-compose up --build -d",
  ], C.accentLt);

  // Splunk card
  addCard(slide, 6.9, 1.7, 6.0, 2.4, "📊 Splunk Observability", [
    "Splunk Enterprise with HTTP Event Collector (HEC)",
    "Port 8088 — HEC endpoint for log ingestion",
    "Port 8000 — Splunk Web UI for search & reporting",
    "Both services emit structured logs via HEC token",
    "Search: index=main source=resource-service for error tracing",
  ], C.purple);

  // Service table
  const serviceTable = [
    [
      { text: "Service", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center" } },
      { text: "Container", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center" } },
      { text: "Port(s)", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center" } },
      { text: "Database", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center" } },
      { text: "Swagger URL", options: { bold: true, fontSize: 11, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center" } },
    ],
    [
      { text: "Resource Service", options: { fontSize: 11, fontFace: "Segoe UI", color: C.accent, fill: { color: C.tableBg }, bold: true } },
      { text: "poc-resource-service", options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: C.tableBg } } },
      { text: "8081", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayLt, fill: { color: C.tableBg }, align: "center" } },
      { text: "resource_db", options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: C.tableBg }, align: "center" } },
      { text: "http://localhost:8081/swagger-ui.html", options: { fontSize: 9, fontFace: "Consolas", color: C.accentLt, fill: { color: C.tableBg } } },
    ],
    [
      { text: "Billing Service", options: { fontSize: 11, fontFace: "Segoe UI", color: C.green, fill: { color: C.tableAlt }, bold: true } },
      { text: "poc-billing-service", options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: C.tableAlt } } },
      { text: "8082", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayLt, fill: { color: C.tableAlt }, align: "center" } },
      { text: "billing_db", options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: C.tableAlt }, align: "center" } },
      { text: "http://localhost:8082/swagger-ui.html", options: { fontSize: 9, fontFace: "Consolas", color: C.accentLt, fill: { color: C.tableAlt } } },
    ],
    [
      { text: "MySQL 8.0", options: { fontSize: 11, fontFace: "Segoe UI", color: C.orange, fill: { color: C.tableBg }, bold: true } },
      { text: "poc-mysql", options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: C.tableBg } } },
      { text: "3306", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayLt, fill: { color: C.tableBg }, align: "center" } },
      { text: "—", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayDk, fill: { color: C.tableBg }, align: "center" } },
      { text: "—", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayDk, fill: { color: C.tableBg }, align: "center" } },
    ],
    [
      { text: "Splunk Enterprise", options: { fontSize: 11, fontFace: "Segoe UI", color: C.purple, fill: { color: C.tableAlt }, bold: true } },
      { text: "poc-splunk", options: { fontSize: 10, fontFace: "Consolas", color: C.grayLt, fill: { color: C.tableAlt } } },
      { text: "8000, 8088", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayLt, fill: { color: C.tableAlt }, align: "center" } },
      { text: "—", options: { fontSize: 11, fontFace: "Segoe UI", color: C.grayDk, fill: { color: C.tableAlt }, align: "center" } },
      { text: "http://localhost:8000", options: { fontSize: 9, fontFace: "Consolas", color: C.accentLt, fill: { color: C.tableAlt } } },
    ],
  ];

  slide.addTable(serviceTable, {
    x: 0.4, y: 4.5, w: 12.5,
    colW: [2.2, 2.5, 1.5, 1.8, 4.5],
    rowH: 0.5,
    border: { type: "solid", pt: 0.5, color: C.grayDk },
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 11 — Frontend & Client Interaction
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "09 — FRONTEND LAYER");
  addTitle(slide, "Frontend & Client Interaction");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  addCard(slide, 0.4, 1.7, 12.5, 2.0, "⚛️ Vite + React SPA", [
    "A modern Single Page Application (SPA) built using React and Vite.",
    "Implements a fully interactive dashboard for visualizing cloud resources and budgets.",
    "Role-Based Access Control (RBAC): Admin users can terminate resources, while normal users are restricted to viewing and provisioning.",
  ], C.accent);

  addCard(slide, 0.4, 4.0, 12.5, 2.8, "🔐 Authentication & Request Flow", [
    "1. Login/Register: User submits credentials to Auth Service via the React UI.",
    "2. Token Storage: Upon success, a JWT (JSON Web Token) is securely stored in localStorage.",
    "3. API Calls: For every action (e.g., fetching resources), React attaches the JWT in the 'Authorization: Bearer <token>' header.",
    "4. Gateway Routing: The API Gateway intercepts the request, validates the JWT signature, and routes it to the target microservice.",
    "5. Error Handling: Invalid tokens or unauthorized actions trigger 401/403 responses, seamlessly caught by React Error Boundaries."
  ], C.green);
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 12 — Database Schemas
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "10 — DATABASE SCHEMAS");
  addTitle(slide, "Microservice Database Schemas");
  addSubtitle(slide, "Isolated MySQL 8.0 databases for each service domain.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  const resourceRows = [
    [{ text: "resource_db.cloud_resources", options: { bold: true, fontSize: 12, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", colSpan: 3 } }],
    [{ text: "Column", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }, { text: "Type", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }, { text: "Description", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }],
    ["id", "BIGINT (PK)", "Auto-incrementing primary key"],
    ["name", "VARCHAR", "Display name (e.g., 'Database-1')"],
    ["type", "VARCHAR", "Enum: VM, STORAGE, DATABASE, etc."],
    ["team_id", "BIGINT", "Associated team identifier"],
    ["cost_per_hour", "DECIMAL", "Hourly cost of the resource"],
    ["status", "VARCHAR", "Enum: ACTIVE, TERMINATED"],
  ];

  slide.addTable(resourceRows.map(row => row.map(cell => typeof cell === "string" ? { text: cell, options: { fontSize: 10, color: C.grayLt, fill: { color: C.tableBg } } } : cell)), {
    x: 0.4, y: 2.1, w: 6.0, colW: [1.2, 1.8, 3.0], rowH: 0.45, border: { type: "solid", pt: 0.5, color: C.grayDk }
  });

  const budgetRows = [
    [{ text: "billing_db.team_budgets", options: { bold: true, fontSize: 12, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", colSpan: 3 } }],
    [{ text: "Column", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }, { text: "Type", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }, { text: "Description", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }],
    ["id", "BIGINT (PK)", "Auto-incrementing primary key"],
    ["team_name", "VARCHAR", "Display name of the team"],
    ["total_budget", "DECIMAL", "Total allocated funds"],
    ["used_budget", "DECIMAL", "Running sum of consumed funds"],
  ];

  slide.addTable(budgetRows.map(row => row.map(cell => typeof cell === "string" ? { text: cell, options: { fontSize: 10, color: C.grayLt, fill: { color: C.tableBg } } } : cell)), {
    x: 6.7, y: 2.1, w: 6.2, colW: [1.2, 1.8, 3.2], rowH: 0.45, border: { type: "solid", pt: 0.5, color: C.grayDk }
  });

  const logRows = [
    [{ text: "billing_db.billing_logs", options: { bold: true, fontSize: 12, fontFace: "Segoe UI", color: C.white, fill: { color: C.tableHead }, align: "center", colSpan: 3 } }],
    [{ text: "Column", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }, { text: "Type", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }, { text: "Description", options: { bold: true, color: C.white, fill: { color: C.tableAlt } } }],
    ["id", "BIGINT (PK)", "Auto-incrementing primary key"],
    ["team_id", "BIGINT", "Associated team identifier"],
    ["resource_name", "VARCHAR", "Name of the provisioned resource"],
    ["amount", "DECIMAL", "Deduction or refund amount"],
    ["action", "VARCHAR", "Enum: DEDUCTION, REFUND"],
  ];

  slide.addTable(logRows.map(row => row.map(cell => typeof cell === "string" ? { text: cell, options: { fontSize: 10, color: C.grayLt, fill: { color: C.tableBg } } } : cell)), {
    x: 6.7, y: 5.0, w: 6.2, colW: [1.2, 1.8, 3.2], rowH: 0.45, border: { type: "solid", pt: 0.5, color: C.grayDk }
  });
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 13 — Team Messenger
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "11 — NEW FEATURE");
  addTitle(slide, "In-App Resource & Team Messenger");
  addSubtitle(slide, "Real-time context-aware collaboration right next to your cloud resources.");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  addCard(slide, 0.4, 1.8, 6.0, 2.2, "💬 Context-Aware Chat", [
    "Users can click a 'Chat' button on any Resource or Budget.",
    "A sleek Glassmorphic drawer slides in, scoped specifically to that entity.",
    "Brings teams together to discuss technical details, cost issues, or status changes without leaving the platform.",
  ], C.accentLt);

  addCard(slide, 6.9, 1.8, 6.0, 2.2, "⚡ Real-Time SSE Integration", [
    "Powered by Server-Sent Events (SSE) and RabbitMQ.",
    "When a user sends a message, it's instantly broadcasted to all connected clients viewing that same resource.",
    "Ensures instant feedback without manual page refreshes or heavy long-polling.",
  ], C.green);

  addCard(slide, 0.4, 4.3, 12.5, 2.2, "🛠️ Technical Implementation", [
    "Backend: Notification Service was augmented with Spring Data JPA and MySQL to persist message history. Messages are published to RabbitMQ exchange 'poc.activity.exchange'.",
    "Frontend: Implemented 'ChatDrawer.jsx' in React, maintaining its own isolated EventSource connection for real-time updates.",
    "Integration: Seamlessly embedded into the existing 'Resources' and 'Budgets' data grids.",
  ], C.purple);
}

// ════════════════════════════════════════════════════════════════════
// SLIDE 14 — Future Scopes
// ════════════════════════════════════════════════════════════════════
{
  slideNum++;
  const slide = pptx.addSlide();
  addBackground(slide);
  addSectionTag(slide, "12 — FUTURE SCOPES");
  addTitle(slide, "Future Scopes & Enhancements");
  addFooter(slide, slideNum, TOTAL_SLIDES);

  addCard(slide, 0.4, 1.8, 6.0, 2.2, "🌍 Infrastructure as Code (IaC) Integration", [
    "Terraform/Pulumi: Integrate with Terraform Cloud API to dynamically provision actual physical infrastructure on AWS/GCP.",
    "Asynchronous Workers: Implement Kafka to handle long-running infrastructure creation tasks without blocking the UI.",
  ], C.accent);

  addCard(slide, 6.9, 1.8, 6.0, 2.2, "💸 Real-World Billing Integrations", [
    "Payment Gateways: Integrate Stripe API to allow teams to purchase and top-up real budgets with credit cards.",
    "Cloud Cost APIs: Sync with AWS Cost Explorer to track live fractional spend instead of static hourly estimations.",
  ], C.green);

  addCard(slide, 0.4, 4.3, 6.0, 2.2, "🛡️ Enterprise Authentication", [
    "Identity Providers: Replace the local JWT Auth Service with an OAuth2/OIDC provider (Okta, Keycloak, or Entra ID).",
    "SSO Integration: Enable Single Sign-On for internal enterprise users.",
  ], C.purple);

  addCard(slide, 6.9, 4.3, 6.0, 2.2, "📈 Advanced Observability & Metrics", [
    "Prometheus & Grafana: Expose Spring Boot Actuator endpoints to track active microservice health and JVM metrics.",
    "Distributed Tracing: Add Micrometer Tracing (Zipkin/Jaeger) to track a request's journey across Gateway -> Resource -> Billing.",
  ], C.orange);
}

// ════════════════════════════════════════════════════════════════════
// SAVE
// ════════════════════════════════════════════════════════════════════
const outputPath = "Cloud_POC_Full_Presentation_V3.pptx";
await pptx.writeFile({ fileName: outputPath });
console.log(`✅ Presentation saved to: ${outputPath}`);
