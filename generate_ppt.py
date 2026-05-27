import collections 
import collections.abc
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN

def create_presentation():
    prs = Presentation()

    # Slide 1: Title
    title_slide_layout = prs.slide_layouts[0]
    slide = prs.slides.add_slide(title_slide_layout)
    title = slide.shapes.title
    subtitle = slide.placeholders[1]

    title.text = "Cloud Resource Provisioning & Billing Architecture"
    subtitle.text = "Microservices Proof of Concept"

    # Slide 2: High-Level Architecture Overview
    bullet_slide_layout = prs.slide_layouts[1]
    slide = prs.slides.add_slide(bullet_slide_layout)
    shapes = slide.shapes
    title_shape = shapes.title
    body_shape = shapes.placeholders[1]

    title_shape.text = "High-Level Architecture Overview"
    tf = body_shape.text_frame
    tf.text = "Core Components:"
    
    p = tf.add_paragraph()
    p.text = "1. API Gateway: Single entry point, routing, and centralized authentication."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "2. Auth Service: Identity management and JWT generation."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "3. Resource Service: Manages cloud asset lifecycle."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "4. Billing Service: Manages team budgets and quota enforcement."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Infrastructure: MySQL 8.0, Splunk Enterprise, Docker Compose."

    # Slide 3: API Gateway & Security Pre-filtering
    slide = prs.slides.add_slide(bullet_slide_layout)
    shapes = slide.shapes
    title_shape = shapes.title
    body_shape = shapes.placeholders[1]

    title_shape.text = "API Gateway & Security Pre-filtering"
    tf = body_shape.text_frame
    tf.text = "How it works:"
    
    p = tf.add_paragraph()
    p.text = "Client sends 'Authorization: Bearer <JWT>'."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "API Gateway intercepts the request using JwtAuthenticationFilter."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Validates the token signature and expiration."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Strips the JWT and injects 'X-Auth-User' and 'X-Auth-Roles' headers."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Forwards the request securely to downstream services, hiding the JWT complexity."
    p.level = 1

    # Slide 4: Service-to-Service Communication
    slide = prs.slides.add_slide(bullet_slide_layout)
    shapes = slide.shapes
    title_shape = shapes.title
    body_shape = shapes.placeholders[1]

    title_shape.text = "Service-to-Service Communication"
    tf = body_shape.text_frame
    tf.text = "How it works:"
    
    p = tf.add_paragraph()
    p.text = "Resource Service needs to deduct a budget before provisioning."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Uses Spring Cloud OpenFeign for declarative REST communication."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Secures the internal call using an 'X-Internal-Service' shared secret header."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Validated by the Billing Service's InternalApiFilter."
    p.level = 1

    # Slide 5: Architecture Diagram
    blank_slide_layout = prs.slide_layouts[5] # Title only
    slide = prs.slides.add_slide(blank_slide_layout)
    slide.shapes.title.text = "Data Flow Diagram"
    
    import base64
    import zlib
    import urllib.request

    mermaid = """
flowchart TD
    classDef client fill:#f9f,stroke:#333,stroke-width:2px,color:#000;
    classDef gateway fill:#ff9,stroke:#333,stroke-width:2px,color:#000;
    classDef service fill:#bbf,stroke:#333,stroke-width:2px,color:#000;
    classDef db fill:#bfb,stroke:#333,stroke-width:2px,color:#000;

    Client(("Client\\n(Postman)")):::client

    subgraph API_Gateway_Layer ["API Gateway (Port 8080)"]
        Gateway["API Gateway\\n(JwtAuthenticationFilter)"]:::gateway
    end

    subgraph Microservices_Layer ["Backend Microservices"]
        direction LR
        Auth["Auth Service\\n(:8083)"]:::service
        Resource["Resource Service\\n(:8081)"]:::service
        Billing["Billing Service\\n(:8082)"]:::service
    end

    subgraph DB_Layer ["MySQL Database"]
        direction LR
        DB_Auth[("Auth DB")]:::db
        DB_Resource[("Resource DB")]:::db
        DB_Billing[("Billing DB")]:::db
    end

    Client -- "1. POST /login" --> Gateway
    Gateway -- "2. Route Request" --> Auth
    Auth -- "3. Verify User" --> DB_Auth
    Auth -- "4. Generate JWT" --> Gateway
    Gateway -- "5. Return JWT" --> Client

    Client -- "6. POST /resources (JWT)" --> Gateway
    Gateway -- "7. Validate & Inject X-Auth" --> Resource
    Resource -- "8. Insert Pending" --> DB_Resource
    Resource -- "9. OpenFeign: Deduct" --> Billing
    Billing -- "10. Validate Budget & Deduct" --> DB_Billing
    Billing -- "11. 200 OK" --> Resource
    Resource -- "12. Commit Transaction & 201 Created" --> Gateway
    Gateway -- "13. Return 201 Created" --> Client
    """
    
    try:
        compressed = zlib.compress(mermaid.encode('utf-8'), 9)
        encoded = base64.urlsafe_b64encode(compressed).decode('ascii')
        url = "https://kroki.io/mermaid/png/" + encoded
        
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response, open("diagram.png", 'wb') as out_file:
            out_file.write(response.read())
        
        slide.shapes.add_picture("diagram.png", Inches(0.5), Inches(1.5), width=Inches(9.0))
    except Exception as e:
        print("Failed to download diagram:", e)

    # Slide 6: Detailed Step-by-Step Data Flow (Part 1)
    slide = prs.slides.add_slide(bullet_slide_layout)
    shapes = slide.shapes
    title_shape = shapes.title
    body_shape = shapes.placeholders[1]

    title_shape.text = "Detailed Step-by-Step Data Flow (1/2)"
    tf = body_shape.text_frame
    
    tf.text = "1. Client Interaction"
    p = tf.add_paragraph()
    p.text = "Client sends POST to API Gateway (/api/resources) with JWT token."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "2. Gateway Pre-Filtering"
    
    p = tf.add_paragraph()
    p.text = "JwtAuthenticationFilter validates the signature using the shared secret."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Extracts username & roles, injects X-Auth-User & X-Auth-Roles headers."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Routes the modified request to the Resource Service."
    p.level = 1

    p = tf.add_paragraph()
    p.text = "3. Resource Service Authorization"
    
    p = tf.add_paragraph()
    p.text = "GatewayHeaderAuthFilter reads the injected headers and populates SecurityContext."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "4. Transaction Initiation"
    
    p = tf.add_paragraph()
    p.text = "ResourceService opens @Transactional. Inserts pending CloudResource."
    p.level = 1
    
    for paragraph in tf.paragraphs:
        paragraph.font.size = Pt(16)

    # Slide 7: Detailed Step-by-Step Data Flow (Part 2)
    slide = prs.slides.add_slide(bullet_slide_layout)
    shapes = slide.shapes
    title_shape = shapes.title
    body_shape = shapes.placeholders[1]

    title_shape.text = "Detailed Step-by-Step Data Flow (2/2)"
    tf = body_shape.text_frame
    
    tf.text = "5. Cross-Service Communication (OpenFeign)"
    p = tf.add_paragraph()
    p.text = "Resource Service makes a synchronous HTTP request to the Billing Service."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Feign interceptor attaches the X-Internal-Service secret header."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "6. Billing Deduction & Logging"
    
    p = tf.add_paragraph()
    p.text = "Billing Service validates the internal secret via InternalApiFilter."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Queries DB: checks if team has enough remainingBudget."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Updates usedBudget and writes a record to the BillingLog table."
    p.level = 1

    p = tf.add_paragraph()
    p.text = "7. Transaction Completion"
    
    p = tf.add_paragraph()
    p.text = "Billing Service returns 200 OK."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Resource Service commits @Transactional database changes."
    p.level = 1
    p = tf.add_paragraph()
    p.text = "Returns the created resource (201 Created) through the Gateway."
    p.level = 1
    
    for paragraph in tf.paragraphs:
        paragraph.font.size = Pt(16)

    # Slide 8: Transactional Integrity & Rollback
    slide = prs.slides.add_slide(bullet_slide_layout)
    shapes = slide.shapes
    title_shape = shapes.title
    body_shape = shapes.placeholders[1]

    title_shape.text = "Transactional Integrity & Rollback"
    tf = body_shape.text_frame
    tf.text = "What happens if a team exceeds their budget?"
    
    p = tf.add_paragraph()
    p.text = "Billing Service rejects the Feign call (returns 400 Bad Request)."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Resource Service catches the FeignException.BadRequest."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Throws an InsufficientFundsException."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Triggers Spring's @Transactional rollback."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "The pending DB insert for the cloud resource is instantly discarded."
    p.level = 1
    
    p = tf.add_paragraph()
    p.text = "Ensures absolute data integrity (no orphaned resources)."
    p.level = 1

    prs.save('Cloud_Architecture_Presentation.pptx')
    print("Presentation saved successfully as Cloud_Architecture_Presentation.pptx")

if __name__ == '__main__':
    create_presentation()
