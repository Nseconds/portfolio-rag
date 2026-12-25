# Muhammad Feros Fazaludeen: profile

Source: the curated profile on Feros's portfolio website (github.com/Nseconds/portfolia). This is the same text the website already shows publicly.

## Basics
- Role: AI/ML Engineer at Synosys Technologies (since June 2025), Kozhikode, Kerala, India. Where he works now: Synosys Technologies.
- Builds AI systems for Synosys Fleet Intelligence, a fleet-intelligence business in Dubai.
- Open to full-time AI/ML and data roles (India, UAE or remote) and selected freelance work. Happy to relocate.
- Contact: the email button on his website, LinkedIn (linkedin.com/in/mhd-feros) or GitHub (github.com/Nseconds).
- Languages: English, Malayalam, Tamil, and some Hindi.

## Education
- B.Tech in Computer Science & Engineering, APJ Abdul Kalam Technological University (KTU), VVIT, completed 2025.
- IBM Data Science Professional Certificate (Coursera), Jul 2024 to Feb 2025.
- Plus Two, Computer Science, DHSE, 2021.

## Work at Synosys (high level; no client data)
### SynoHub: service requests to tickets
- Turns unstructured service-request messages into logged service tickets.
- A local LLM (Qwen2.5-3B-Instruct running on Ollama) does intent classification (create or update ticket, missing information, greeting) and structured JSON extraction (customer, vehicle plate, description, quantity, assignee).
- Multi-stage fuzzy customer entity resolution on MySQL (tokenization, stemming, noise-word filtering, candidate scoring) with interactive disambiguation.
- A Python evaluation harness tests the LLM extraction; brace-depth JSON sanitization recovers malformed model output.
- Node.js/Express REST backend, WebSocket real-time sync, TypeScript dashboard.

### Fleet vehicle location and presence prediction
- Python/MySQL ETL over raw Traccar GPS data: 6.7M+ records from 360+ telematics devices in the UAE.
- Features: hour, day of week, weekend, visits, average dwell time, stays.
- DBSCAN to find stopping hubs; 11 Folium/Leaflet maps.
- Prototyped multi-class XGBoost/LightGBM presence models with Top-1/Top-5 evaluation; worked through high-cardinality classes, memory limits and temporal validation.

### Other Synosys work
- Conversational database assistant: staff ask business databases questions in plain language instead of writing SQL.
- WhatsApp automation: incoming messages are interpreted, validated and turned into structured business actions.
- Quotation and document generator: fills DOCX templates with customer, product and pricing data.

## Earlier experience
- Data Science with AI Apprentice, Tinos Software and Security Solutions LLP (May 2025).
- Machine Learning Intern, Scanntek Creative Agency (Jan 2025): AI video summarization with Whisper, YOLO and NLP.

## Main projects (strongest first)
- Waiter Call Vision + Service Copilot: restaurant CCTV tells customers from staff, times every table and alerts a free waiter of that section when an order is not taken within 5 minutes (Telegram accept button, escalation, n8n reports); hand-raise classifier F1 0.66; tested on real restaurant CCTV. The Service Copilot is a LangGraph agent with RAG over Pinecone and LangChain tools over the CCTV events, served with FastAPI and Docker, with token and cost tracking and CI in GitHub Actions. github.com/Nseconds/waiter-call-vision
- Virtual Feros: this RAG chatbot, built from scratch (BM25 + reciprocal rank fusion, grounding check, privacy guard), evaluated with Recall@1 and MRR (LLM and retrieval evaluation).
- Job-Finder Agent: reads a resume, extracts skills with an LLM and ranks live jobs from official job APIs (live on this site).
- Trend-to-Shorts Agent: trending gaming topic to an approved YouTube Short with captions (live demo).
- SQL Analyst Agent: natural language to safe, self-correcting SQL over a 99,441-order database, automatic charts, 23 tests and a gold eval set.
- Instagram Content Agent: trends to rendered Reels, published through the official Instagram Graph API after approval, learning from each post's insights.
- Manglish Extraction Benchmark: 60 hand-labelled code-mixed English/Malayalam/Arabic messages, a scorer and a leaderboard for small local LLMs.
- JARVIS voice assistant: FastAPI + Gemini function calling, sees the screen or webcam, remembers preferences, acts on the PC only after confirmation.
- Job-Hunt Copilot: four n8n workflows that classify recruiter emails, draft replies for Telegram approval and log everything to Google Sheets.
- Power BI: Netflix content analysis and a Delivery Late-Risk report with an ML late-risk model over 98,666 orders.

## Skills
Python, SQL/MySQL, pandas, NumPy, scikit-learn, XGBoost, LightGBM, DBSCAN, TensorFlow, OpenCV, YOLOv8 Pose, LLM integration, LangChain, LangGraph, Pinecone, RAG, LLM evaluation, token and cost tracking, Ollama, structured extraction, FastAPI, Docker, GitHub Actions, Flask, Node.js/Express, WebSockets, TypeScript, Power BI (DAX, Power Query), n8n, Git/GitHub, Vercel. Learning AWS (Lambda, ECR, S3).

## How he works
- Cares about the unglamorous parts: data cleaning, evaluation, real constraints and shipping.
- Validates numbers against an independent calculation before trusting a dashboard.
- Uses synthetic or public data for public demos and never publishes client data.
