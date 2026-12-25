# Setup (about 20 minutes, all free)

You need: a Gmail account, a Google Sheet, a Telegram bot, a Gemini API key, and n8n running somewhere your phone can reach.

## 1. Run n8n

**Windows laptop (no Docker needed)**, in PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS
winget install --id Cloudflare.cloudflared
npm install -g n8n
powershell -ExecutionPolicy Bypass -File deploy\start-windows.ps1
```

Open http://localhost:5678 and create the owner account with a **strong password**: the tunnel makes n8n reachable from the internet.

**Always-on server:** `deploy/docker-compose.yml` with `WEBHOOK_URL` set to your public HTTPS address.

## 2. Google Sheet

Create a sheet, rename the first tab to **`Log`**, and paste the header row from `docs/log-template.csv` into row 1. Copy the sheet's URL.

## 3. Credentials in n8n (Credentials → Add)

| Credential | How |
|---|---|
| **Gmail OAuth2** and **Google Sheets OAuth2** | Google Cloud Console → new project → enable *Gmail API* and *Google Sheets API* → OAuth consent screen (External, add yourself as a test user) → Credentials → OAuth client ID (*Web application*). Add the **redirect URL that n8n shows** in the credential dialog. Paste the client ID and secret into both n8n credentials and click *Sign in with Google*. |
| **Telegram** | In Telegram, message **@BotFather** → `/newbot` → copy the token into n8n's Telegram credential. Then send any message to your new bot, and get your chat ID from **@userinfobot**. |
| **Gemini (Header Auth)** | Create a key at aistudio.google.com/apikey. In n8n, add a **Header Auth** credential named `Gemini API key (x-goog-api-key)` with Name `x-goog-api-key` and Value = your key. Type it only into n8n: never into code, chat or a file. |

## 4. Import the workflows

Workflows → *Import from file*, in this order: `2-reply.json`, `4-error-alert.json`, `1-triage.json`, `3-weekly-report.json`. In each one:

1. Open **Settings** and fill in:
   - your email
   - portfolio URL
   - `fitApiUrl` (`https://<your-portfolio>/api/fit`)
   - `sheetUrl`
   - `telegramChatId`
   - availability
2. Open every node with a ⚠️ and pick the credential you created.
3. In **1-triage**, open *Reply flow (one run per email)* and pick **Job-Hunt Copilot · Reply**.
4. In **1-triage** and **2-reply**, go to ⋯ → *Settings* → *Error workflow* → **Job-Hunt Copilot · Error alert**.
5. Activate **1-triage** and **3-weekly-report**. The Reply and Error workflows are called by the others and don't need activating.

## 5. Test

Send yourself (from another address) a recruiter-style email with a short job description. Within 5 minutes you should get a Telegram message with the fit score and a draft. Tap ✅ and check the reply in the Gmail thread and the new row in the sheet.

Optional: set `COPILOT_TOKEN` in your portfolio's Vercel settings, then add a header `x-copilot-token` to the *Fit score* node, so only your n8n can call `/api/fit`.
