# Muhammad Feros Fazaludeen: AI/ML Engineer Portfolio

Live: **[mhdferos.vercel.app](https://mhdferos.vercel.app)**

I'm an AI/ML Engineer at Synosys Technologies (Kozhikode, India), building AI systems for a fleet-intelligence business in Dubai. This site shows my work and, step by step, live demos of the AI agents I build.

## What's on the site

- **SynoHub**: a local LLM (Qwen2.5-3B on Ollama) turns unstructured service requests into structured tickets, with fuzzy customer entity resolution.
- **Fleet Intelligence**: Python/MySQL ETL over 6.7M+ GPS records from 360+ vehicles, DBSCAN stopping hubs and XGBoost/LightGBM presence models.
- **WhatsApp Automation** and document generation.
- **The Lab**: upcoming live demos (a portfolio RAG assistant, a SQL analyst agent, a fleet agent on synthetic GPS data, and a restaurant "waiter call" vision system).

Work done at Synosys is described only. No client data or company code is published here. Public demos use synthetic data.

## Tech

React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · deployed on Vercel.

```bash
npm install
npm run dev     # local dev server
npm run build   # type-check + production build
```

## Credits

The hand-drawn, paper-scrapbook visual style was inspired by the "Creative Artsy" portfolio template style. All content is my own.

## Contact

muhammadferosfazal@gmail.com · [LinkedIn](https://www.linkedin.com/in/mhd-feros) · [GitHub](https://github.com/Nseconds)

## Job-Finder Agent (`/jobs/`)

Upload a resume and get live, scored job matches. Live at **[mhdferos.vercel.app/jobs/](https://mhdferos.vercel.app/jobs/)**.

**How it works**
1. **Read:** the PDF is parsed in the browser with pdf.js. The file never leaves the device; only its text is sent, and it is not stored.
2. **Profile** (`api/profile.ts`): a free LLM (Gemini → Groq, optional Claude) extracts roles, skills and experience. With no key, a rule-based extractor (`api/_skills.ts`, 80+ skills with aliases) does it, so the app always works for free.
3. **Jobs** (`api/jobs.ts`): fetched in parallel from official APIs (Remotive, Jobicy and Arbeitnow need no key; Adzuna and Jooble use free keys), de-duplicated and cached for 15 minutes.
4. **Score:** 55% skill fit (matched vs required skills), 35% title fit (with role synonyms), 10% freshness.
5. **Apply** (`api/pitch.ts`): a tailored application note plus a learning plan for missing skills; jobs open on the original site; an in-browser tracker (saved → applied → interview → offer) exports to CSV.

**Optional environment variables (Vercel):** `GEMINI_API_KEY`, `GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `JOOBLE_API_KEY`. Paid models give better extraction and notes; the free path works without any of them.

LinkedIn, Naukri and Indeed are deliberately not scraped: their terms forbid it.

## License
MIT. See [LICENSE](LICENSE).
