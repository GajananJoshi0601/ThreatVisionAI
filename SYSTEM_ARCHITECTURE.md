# UnveilThreat AI - System Architecture

UnveilThreat AI is a sophisticated security analysis platform designed to detect privacy leaks, security threats, and hidden risks in images, documents, and digital links. It leverages a multi-layered AI pipeline to provide deep insights, risk scoring, and explainable AI (XAI) results.

---

## 🏗️ High-Level Architecture

The system follows a modern **three-tier architecture**:

1.  **Frontend (Presentation Layer):** A high-performance React application providing interactive dashboards and real-time analysis visualization.
2.  **Backend (Application Layer):** A Django REST Framework (DRF) server managing user authentication, scan history, and orchestrating the AI pipeline.
3.  **AI/ML Engine (Analysis Layer):** A modular Python-based pipeline that performs deep inspection using computer vision, OCR, NLP, and external security APIs.

---

## 1. 🖥️ Frontend (React + TypeScript)
- **Tech Stack:** Vite, React, TypeScript, Tailwind CSS, Lucide Icons, Shadcn UI.
- **Key Modules:**
    - **Dashboard:** Real-time stats (Safety Score, Privacy Leaks, Hidden Data).
    - **Analysis Interface:** Supports file drag-and-drop and URL input.
    - **Consequence Graph:** An interactive D3/SVG-based graph visualization showing the flow from *Signals* -> *Risks* -> *Consequences*.
    - **Explainability View:** SHAP-based visualizations explaining why a specific risk score was assigned.
    - **History & Reports:** Detailed breakdown of previous simulations.

## 2. ⚙️ Backend (Django REST Framework)
- **Tech Stack:** Django, DRF, JWT Authentication, SQLite/PostgreSQL.
- **Responsibilities:**
    - **API Gateway:** Manages all client requests.
    - **User Management:** Secure signup, login, and profile management.
    - **Task Orchestration:** Receives files/URLs and routes them to the appropriate AI pipeline.
    - **Data Persistence:** Stores scan metadata, risk scores, and full analysis JSONs in the `Simulation` model.
    - **Post-Processing:** Computes aggregated stats and metadata exposure metrics.

## 3. 🧠 AI/ML Engine (Core Analysis)
This is the "brain" of the system, located in the `ai-ml/` directory.

### A. Image Analysis Pipeline (`image_pipeline.py`)
- **EXIF Extraction:** Metadata mining (GPS, Camera specs, Timestamps).
- **Computer Vision:**
    - Face Detection & Demographics.
    - Scene Understanding & Object Detection.
    - Brand/Logo Recognition.
- **OCR & Document Inference:** Extracts text and identifies sensitive document types (Aadhaar, PAN, Passports) within images.
- **Security:** QR/Barcode scanning and Reverse Image Search.
- **Privacy Zone Detection:** Identifying sensitive areas in the visual field.

### B. Document Analysis Pipeline (`document_pipeline.py`)
- **Parsers:** Handles PDF, DOCX, and PPTX formats.
- **Recursive Extraction:** Extracts text, external links, and *embedded images*.
- **Nested Analysis:** Embedded images are recursively passed back to the Image Pipeline for full inspection.

### C. Link Analysis Engine (`link_utils.py`)
- **Heuristics:** Checks for typosquatting and suspicious keywords.
- **Unshortening:** Follows redirects to find the final destination.
- **External Intel:** Integrates with VirusTotal API for multi-engine reputation checks.

### D. Risk & Consequence Engine
- **Risk Scoring (`risk_engine.py`):** Weighted scoring system based on detected threats.
- **Consequence Graph (`consequence_graph.py`):** Maps technical signals to real-world impacts (e.g., "GPS Data" -> "Location Tracking" -> "Stalking Risk").
- **Explainability (`explainability/`):** Uses Feature Builders and SHAP to provide transparency on AI decisions.

---

## 🔄 Data Flow Summary

1.  **Input:** User uploads a file (Image/Doc) or enters a URL via the Frontend.
2.  **Ingestion:** Backend saves the file and triggers the `process_image` or `process_document` function.
3.  **Decomposition:** If it's a document, it's broken down into text and images.
4.  **Feature Extraction:** Multiple AI models scan for faces, text, metadata, and malicious links.
5.  **Risk Synthesis:** The `risk_engine` calculates a score, and the `consequence_graph` builds the impact map.
6.  **Reporting:** Results are stored in the database and returned to the Frontend for visualization.

---

## 🎨 AI Image Generation Prompt (Architecture Diagram)
*Use this prompt in Midjourney, DALL-E 3, or Stable Diffusion to create a visual representation:*

> "A futuristic, high-tech isometric 3D schematic diagram of a cybersecurity AI system named 'UnveilThreat AI'. The central core is a glowing brain-like processor labeled 'AI Analysis Engine'. To the left, a sleek user interface floating panel representing the 'React Frontend'. To the right, a structured server rack representing the 'Django Backend'. Glowing data streams connect them. Transparent layers show icons for 'Face Detection', 'OCR Text', 'Metadata', and 'Malware Scanning'. The aesthetic is dark mode, cyber-blue and neon-purple accents, hyper-realistic, 8k resolution, cinematic lighting, tech-infographic style."
