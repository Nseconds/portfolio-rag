# Job-Finder Agent

**Upload your resume, get real jobs ranked by how well you fit, see which skills you're missing, and get a tailored application note.**

Live demo: **[mhdferos.vercel.app/jobs/](https://mhdferos.vercel.app/jobs/)** · Built by [Muhammad Feros](https://mhdferos.vercel.app)

**How it works**
1. **Read:** the PDF is parsed in the browser with pdf.js. The file never leaves the device; only its text is sent, and it is not stored.
2. **Profile** (`api/profile.ts`): a free LLM (Gemini → Groq, optional Claude) extracts roles, skills and experience. With no key, a rule-based extractor (`api/_skills.ts`, 80+ skills with aliases) does it, so the app always works for free.
3. **Jobs** (`api/jobs.ts`): fetched in parallel from official APIs (Remotive, Jobicy and Arbeitnow need no key; Adzuna and Jooble use free keys), de-duplicated and cached for 15 minutes.
4. **Score:** 55% skill fit (matched vs required skills), 35% title fit (with role synonyms), 10% freshness.
5. **Apply** (`api/pitch.ts`): a tailored application note plus a learning plan for missing skills; jobs open on the original site; an in-browser tracker (saved → applied → interview → offer) exports to CSV.

**Optional environment variables (Vercel):** `GEMINI_API_KEY`, `GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `JOOBLE_API_KEY`. Paid models give better extraction and notes; the free path works without any of them.

LinkedIn, Naukri and Indeed are deliberately not scraped: their terms forbid it.

## Run locally
```bash
npm install
npm run dev            # front end at http://localhost:5173
npx vercel dev         # front end + /api functions together (needs the free Vercel CLI)
```

## Deploy your own
Import this repo on [vercel.com](https://vercel.com) → Framework: Vite → Deploy. Add any of the optional keys above under **Settings → Environment Variables**.

## Stack
React 18 · TypeScript · Vite · Tailwind · pdf.js · Vercel serverless functions · Gemini / Groq / Claude (optional, free-first)

## Project layout
```
api/        serverless functions: jobs.ts, profile.ts, pitch.ts, _skills.ts (skill dictionary), _llm.ts (LLM chain)
src/jobs/   React app: JobFinder.tsx (UI), resume.ts (PDF text extraction)
```

## License
MIT. See [LICENSE](LICENSE).
