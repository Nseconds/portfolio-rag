# Trend-to-Shorts Agent (GTA 6 edition)

An AI agent that finds what gamers are talking about right now, writes an **original** 30–45 s Short about it, renders a 9:16 video with original graphics and voice, then **waits for your approval** before uploading.

Web demo (script + storyboard): [mhdferos.vercel.app/shorts/](https://mhdferos.vercel.app/shorts/)

```
trends (YouTube Data API / Reddit) → topic → LLM script (confirmed vs rumour) → Pillow frames
→ TTS voice → ffmpeg 1080×1920 render → human review → YouTube upload (private by default)
```

## Run the agent
```bash
cd agent
pip install -r requirements.txt          # ffmpeg must be installed too
cp .env.example .env                       # all keys optional
python shorts.py trends
python shorts.py make                      # top trend → out/<date>-<topic>/short.mp4
python shorts.py make --topic "GTA 6 map size" --voice gtts
python shorts.py approve out/<folder>      # uploads as PRIVATE; add --public when sure
```

## Web demo
`web/` is the storyboard demo (script + 9:16 preview + browser voice). `web/api/shorts.ts` writes the script with the free LLM chain, or a safe template with no key.
```bash
cd web && npm install && npm run dev
```

## Cost (free first)
| Part | Free option | Paid option (better quality) |
|---|---|---|
| Trends | YouTube Data API (10k units/day free), Reddit JSON | — |
| Script | Gemini free tier → Groq free tier → template | Claude / GPT: sharper hooks, fewer errors |
| Voice | gTTS (online) or Piper (offline, natural) | ElevenLabs: much more human |
| Visuals | Pillow original graphics | AI image/video models (Higgsfield, Runway, Veo) |
| Upload | YouTube API (free) | — |

## Monetisation rules (read before posting)
- **YouTube's inauthentic / mass-produced content policy**: repetitive, template-only AI videos are not monetised, and violations can demonetise the whole channel. Use this agent as a *draft maker*: edit the script, add your own voice or opinion, vary the visuals.
- **No re-uploads**: the agent never downloads other creators' videos or Rockstar footage. Trends are only used to choose topics.
- The upload marks the video as containing synthetic media (`containsSyntheticMedia: true`), as YouTube requires for realistic AI content.
- Scripts must label **confirmed facts vs rumours**; the prompt forbids inventing dates or announcements.

## Tested
Ran offline (no keys, no network): sample trends → template script → 7 frames → 35.9 s 1080×1920 H.264 video with a silent track, in about 18 s on a laptop-class CPU.

## License
MIT. See [LICENSE](LICENSE).
