# portfolio-rag: a RAG assistant that answers recruiters from my real project docs

**Virtual Feros**, the chat on my portfolio site, now runs on retrieval-augmented generation (RAG). It finds the relevant parts of my public GitHub READMEs and project guides, then answers with numbered citations that link to the exact file. If the docs don't cover a question, or the question is private (salary, age, address), it says so instead of guessing.

- No paid service needed. Retrieval runs in-process (BM25, no vector DB). The LLM step uses a free Gemini or Groq key when one is set; without a key the assistant answers **extractively** (quoted sentences from the sources), so it never goes down.
- Only public repos are indexed. Private and client work is never fetched: the build script checks each repo's visibility and refuses private ones.
- Evaluated on a tuning set and a held-out set, including off-topic and private questions it must refuse.

```
question ─► privacy guard ─► retrieve top-5 chunks ─► grounding check ─► answer + [n] citations
            (salary, age,     BM25 + optional dense    (score and query    LLM (Gemini → Groq),
             address …)       vectors, fused by RRF     coverage high       or extractive
                                                        enough?)            fallback
```

## Results

`node --experimental-strip-types eval/run.ts` (191 chunks from 25 files in 17 public repos + a curated profile):

| Metric | Tuning set (35 + 8 questions) | Held-out set (12 + 6) |
|---|---|---|
| Recall@1 (right project is the top source) | 0.914 | 1.00 |
| Recall@3 | 1.00 | 1.00 |
| MRR | 0.957 | 1.00 |
| In-scope questions answered | 94.3% | 83.3% |
| Off-topic / private questions refused | 100% | 100%* |

\* The first held-out run let **"How old is he?"** through: BM25 matched "old" in a dataset README. I added age wording to the privacy guard. That makes this one held-out item no longer unseen, so the honest held-out refusal rate before the fix was **5 of 6**.

**Limits:**
- The question sets are small and written by me.
- The thresholds (`grounded()`: BM25 ≥ 3.0 and query coverage ≥ 0.45) were tuned on the tuning set.
- When the assistant refuses an answerable question (e.g. "What did his internship involve?"), it is because the wording differs from the docs. That is what the dense-vector mode below is for.

## How it works

| Step | File | Details |
|---|---|---|
| Fetch | `scripts/build-index.ts` | GitHub REST API → every `.md` in each repo listed in `corpus/repos.json` (skips licences, agent instruction files and third-party SDK docs). Saved to `corpus/snapshot/`, so the index can be rebuilt offline. |
| Clean + chunk | `scripts/build-index.ts` | Removes images, badges, HTML and link URLs. **Markdown tables become one line per row** ("Detector: Learned classifier; Precision: 0.69; …"), so numbers are both retrievable and quotable. Splits at h1–h3 headings; long sections into ~900-character pieces. Repo name and heading are indexed with the text. |
| Lexical retrieval | `src/rag.ts` `search()` | BM25 (k1 = 1.2, b = 0.75), light stemming, stop words, a small synonym map for recruiter wording (cv → vision, accurate → accuracy). At most 2 chunks per file, so one long README can't fill all 5 slots. |
| Dense retrieval (optional) | `src/rag.ts` | With `GEMINI_API_KEY` at build time, chunks get 256-dimension `gemini-embedding-001` vectors; at question time the query is embedded and the two rankings are merged by **Reciprocal Rank Fusion** (k = 60). |
| Grounding check | `grounded()` | Answers only when the best chunk has a BM25 score ≥ 3.0 **and** covers ≥ 45% of the question's information (IDF-weighted). Words the corpus has never seen count against coverage, which is what stops "favourite movie" matching the Netflix project. |
| Privacy guard | `privacyGuard()` | Salary, reasons for changing jobs, age, address, phone, family and religion get a fixed polite reply, whatever the documents say. |
| Answer | `answer()` | The LLM gets the rules plus the numbered sources and must cite them; only cited sources are returned. With no key, `extractiveAnswer()` picks the best-matching sentences (up to 2 from the top source, 1 per other project) and cites them. Follow-ups ("how accurate is it?") are retrieved together with the previous question. |

`src/rag.ts` has **no imports**, so the website copies it as `api/_rag.ts` and runs it inside a Vercel serverless function. API keys stay in Vercel environment variables and never reach the browser.

## Run it

Node 22.6+ (uses `--experimental-strip-types`; no dependencies).

```bash
npm run build-index          # fetch public docs from GitHub, then index
npm run build-index:offline  # re-index corpus/snapshot only
npm run eval                 # recall@k, MRR, answer and refusal rates → eval/results.json
npm run ask -- "How accurate is the waiter call detector?"
GROQ_API_KEY=... npm run ask -- "Is he a fit for a junior data analyst role?"
```

Behind a proxy, Node's `fetch` needs `NODE_USE_ENV_PROXY=1`.

## Update the website

```bash
npm run build-index
cp src/rag.ts ../portfolia/api/_rag.ts        # keep the "copied from" line at the top
cp index/index.ts ../portfolia/api/_rag_index.ts
```

## Repo layout

```
src/rag.ts             retrieval, grounding, privacy guard, answering (runtime, no imports)
scripts/build-index.ts fetch → clean → chunk → index (+ optional embeddings)
scripts/ask.ts         command-line Q&A
corpus/repos.json      which public repos are indexed (and why some are not)
corpus/profile.md      curated profile (same facts as the website)
corpus/snapshot/       copies of the indexed markdown files
index/                 generated index (index.json, index.ts for the website)
eval/                  questions (tuning + held-out), runner, results.json
```

MIT licence. The indexed documents are my own public READMEs.
