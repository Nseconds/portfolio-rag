# Manglish Extraction Benchmark

**Which small LLM reads messy customer messages best?**

Small businesses in Kerala and the UAE get orders on WhatsApp like:

> *Habibi 3 shawarma bukra rathri 9 manikku, Al Nahda building 4*

That's English + Malayalam (in Latin script) + Gulf Arabic in one line. This benchmark tests how well models turn such messages into structured data:

```json
{"intent": "order", "item": "shawarma", "quantity": 3, "day": "tomorrow",
 "time": "21:00", "location": "al nahda", "phone": null, "amount": null}
```

## Dataset
- **60 hand-written messages** (`data/messages.jsonl`, built by `data/build_dataset.py`), each with gold labels for 8 fields: intent, item, quantity, day, time, location, phone, amount.
- Mixes: Manglish + English, Malayalam script, Arabic words (*bukra, habibi, yalla, shukran, dirham*), and tricky cases like corrections ("12 alla 24" = not 12, 24) and Malayalam time words (*ravile, uchakku, vaikunneram, rathri*).
- 6 intents: order, booking, enquiry, complaint, payment, cancel.
- Synthetic: written for this benchmark, **no real customer data**. Licence CC BY 4.0.

## Scoring
- **Field accuracy:** share of the 8 fields that match gold. Null = null counts, so inventing a phone number is penalised.
- **Filled-field accuracy:** only the fields the message actually contains, so a model that answers null everywhere gets no credit.
- **All fields right**, **valid JSON** rate, per-field and per-language-mix breakdowns, seconds per message.
- Free-text fields match if one contains the other, with accepted aliases (*biriyani|biryani*, *mathi|sardine*). Times are normalised to 24-hour HH:MM, phones to digits.

## Leaderboard
See [`results/LEADERBOARD.md`](results/LEADERBOARD.md).

| Model | Field accuracy | Filled-field accuracy | All fields right |
|---|---|---|---|
| Rule-based baseline | 87.7% | 81.6% | 45% |

Honest note on the baseline: its keyword rules were written while looking at these same messages, so it is an optimistic reference for what hand-made rules can do, not a fair competitor. Its weak spots (item 53%, quantity 73%) are exactly where understanding the language matters.

LLM results are added by running `run_leaderboard.ps1` (Ollama on a laptop): Qwen2.5 0.5B/1.5B, Llama 3.2 1B, Gemma 3 1B and Phi-4-mini.

## Run it
```bash
pip install -r requirements.txt
python -m bench.run --model baseline
python -m bench.run --model ollama:qwen2.5:1.5b       # Ollama running locally
python -m bench.run --model gemini:gemini-2.5-flash --sleep 4   # GEMINI_API_KEY set
python -m bench.leaderboard
```
Raw model outputs are saved in `results/<model>.jsonl`, so runs can be re-scored without calling the model again.

## Tests
`pytest`: dataset checks, normalisation rules, JSON parsing of chatty outputs, scoring of perfect and empty answers, and the baseline.

## Layout
| Path | What |
|---|---|
| `data/build_dataset.py` | Messages and gold labels |
| `bench/run.py` | Prompt, model runners (baseline, Ollama, Gemini) |
| `bench/score.py` | Normalisation and metrics |
| `bench/baseline.py` | Rule-based extractor |
| `bench/leaderboard.py` | Builds the leaderboard table |

## Licence
Code MIT, dataset CC BY 4.0.
