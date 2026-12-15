# Muhammad Feros Fazaludeen: profile

Source: the curated profile on Feros's portfolio website (github.com/Nseconds/portfolia). This is the same text the website already shows publicly.

## Basics
- Role: AI/ML Engineer at Synosys Technologies (since June 2025), Kozhikode, Kerala, India.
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
- Node.js/Express REST backend, WebSocket real-time sync, React/TypeScript dashboard.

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

## Skills
Python, SQL/MySQL, pandas, NumPy, scikit-learn, XGBoost, LightGBM, DBSCAN, TensorFlow, OpenCV, LLM integration, Ollama, structured extraction, retrieval-augmented generation (RAG), LLM evaluation, Flask, Node.js/Express, WebSockets, React/TypeScript, Power BI (Power Query, DAX, PBIP), Tableau, n8n automation, Git/GitHub, Vercel.

## How he works
- Cares about the unglamorous parts: data cleaning, evaluation, real constraints and shipping.
- Validates numbers against an independent calculation before trusting a dashboard.
- Uses synthetic or public data for public demos and never publishes client data.
