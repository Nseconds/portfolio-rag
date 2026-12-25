# Job-Hunt Copilot: an n8n agent that triages recruiter emails and drafts replies I approve on Telegram

Recruiters email me. Within 5 minutes, the copilot:

1. reads the email, and **Gemini classifies** it: recruiter outreach, interview request, job alert, application update, rejection or other;
2. **scores my fit for the role** against my *real* project docs, using my portfolio RAG ([portfolio-rag](https://github.com/Nseconds/portfolio-rag) → `/api/fit`), with cited matches and honest gaps;
3. **drafts a reply** in my voice that uses only that evidence;
4. sends me the whole thing on **Telegram with ✅ Send / ❌ Skip buttons**;
5. on ✅, replies in the same Gmail thread and logs the email to a Google Sheet. A weekly summary comes to Telegram every Monday.

**Nothing is sent without my tap.**

```mermaid
flowchart LR
  G[Gmail: new email] --> P[Prepare + filter] --> C[Gemini: classify] --> R{Route}
  R -- needs reply --> X[[Reply flow · one run per email]]
  R -- job alert --> L1[(Sheet: logged)]
  R -- other --> I[ignore]
  X --> F[/api/fit · RAG over my repos/] --> D[Gemini: draft reply] --> T{{Telegram: ✅ Send / ❌ Skip}}
  T -- ✅ --> S[Gmail: reply in thread] --> L2[(Sheet: replied)]
  T -- ❌ or 24 h --> L3[(Sheet: skipped / expired)]
  E[Any failure] -.-> A[Telegram alert]
  W[Every Monday 9 am] --> M[Weekly summary → Telegram]
```

## The 4 workflows (`workflows/`)

| File | What it does | Nodes |
|---|---|---|
| `1-triage.json` | Gmail trigger (every 5 min) → clean the email → Gemini classification (JSON) → Switch: reply / job alert / other | 10 |
| `2-reply.json` | Called **once per email**, so every email gets its own approval: fit score → draft → Telegram *send and wait* → Gmail reply → Sheet log | 11 |
| `3-weekly-report.json` | Monday 9 am IST: reads the log → Telegram summary (triaged, replied, skipped, average fit, strong-fit roles) | 5 |
| `4-error-alert.json` | Error workflow: any failed run → Telegram message with the node, error and execution link | 3 |

## Design decisions worth asking me about

- **Human in the loop by design.** The model drafts and I decide. The Telegram node pauses the run until I tap; after 24 h it logs *expired* and sends nothing.
- **One sub-workflow run per email.** A paused approval would otherwise hold every email from the same poll. Execute Workflow in *each item* mode, without waiting, gives each email its own run and its own buttons.
- **Grounded, not generated, claims.** The draft may mention only skills that `/api/fit` matched to a cited source in my repos. A weak fit gets a polite "not the right match" draft, not a stretched one.
- **Guardrails in the prompt and in code.** Salary questions get "happy to discuss on a call", never a number. Nothing about my employer or my reasons for leaving. No replies to my own address or to no-reply senders. Unknown model categories fall back to *other*, and malformed model JSON becomes *other* instead of crashing.
- **Failures are visible.** Gemini calls retry 3 times. If the fit API is down, the run continues and Telegram says *"Fit score unavailable"*. Anything else triggers the error workflow.
- **Workflows are generated from code.** `scripts/build-workflows.mjs` writes the JSON from `src/` (Code-node scripts and prompts). The same scripts are unit-tested, and the JSON is **validated against n8n's own node definitions**.

## Quality checks

| Check | Command | Result |
|---|---|---|
| Unit tests for every Code node (prepare, parse, approval message, weekly summary), with made-up emails | `npm test` | 8/8 pass |
| Workflow validation: node types and versions exist, every parameter is defined and visible, option values allowed, credentials accepted, connections and `$('Node')` references valid | `npm run validate:install && npm run validate` | 4/4 workflows pass; a planted broken copy fails with all 3 errors caught |
| `/api/fit` live (portfolio site, Gemini 3.5 Flash-Lite): a data-analyst JD that also asks for Kubernetes and Spark | – | **partial, 60/100**, 2 s: cited matches for Python/SQL, Power BI + DAX, Tableau, scikit-learn; gaps: Kubernetes, Spark |
| Live end-to-end run with my Gmail and Telegram | – | *pending credential setup; demo video and screenshots will be added here* |

## Run it

Setup takes about 20 minutes, almost all of it connecting accounts. See **[docs/SETUP.md](docs/SETUP.md)**. Everything is free: self-hosted n8n, the Gemini free tier (default model `gemini-3.5-flash-lite`, set in **Settings**), a Telegram bot, a Cloudflare quick tunnel.

```bash
npm run build      # regenerate workflows/*.json from src/
npm test           # Code-node unit tests
npm run validate   # check against n8n node definitions (after npm run validate:install)
```

## Privacy

Email text is sent to Google's Gemini API (and the job description to my own `/api/fit`) for classification and drafting. On the **free tier, Google may use prompts to improve its products**, so use a paid key if that matters to you. The log sheet stores sender address, subject, role and status, never the email body. API keys and OAuth tokens live only in n8n's encrypted credential store; the workflow files contain none.

## Files

```
workflows/            importable n8n workflows (generated)
src/*.js              Code-node scripts (unit-tested)
src/prompts/*.md      classification and reply prompts
scripts/build-workflows.mjs   src → workflows/*.json
scripts/validate.cjs          validate against n8n node definitions
tests/                node:test suites + made-up sample emails
deploy/start-windows.ps1      n8n + Cloudflare quick tunnel on Windows
deploy/docker-compose.yml     always-on server
docs/SETUP.md, docs/log-template.csv
```

MIT licence.
