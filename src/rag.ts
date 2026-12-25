// portfolio-rag runtime core. One file with no imports, so the portfolio website
// can copy it as api/_rag.ts and use it inside a Vercel serverless function.
//
// Pipeline:  question -> retrieve (BM25, + dense vectors when available) -> fuse (RRF)
//            -> grounding check -> answer with numbered citations
//            (LLM if an API key is set, otherwise an extractive answer from the sources).

export type Chunk = {
  id: string;          // "repo/path#n"
  repo: string;        // e.g. "waiter-call-vision" or "profile"
  path: string;        // file path inside the repo
  heading: string;     // section heading path, e.g. "Results > Accuracy"
  url: string;         // link a reader can open
  text: string;        // chunk text (markdown, cleaned)
  tf: Record<string, number>; // term frequencies (heading + text)
  len: number;         // token count
  vec?: number[];      // optional dense embedding (unit length)
};

export type Index = {
  version: number;
  built: string;
  embedModel?: string;
  avgLen: number;
  df: Record<string, number>;
  chunks: Chunk[];
};

export type Hit = { chunk: Chunk; score: number; bm25: number; coverage: number; rank: number };

// ---------------------------------------------------------------- tokenizer
const STOP = new Set(
  ('a an the and or but if of to in on at by for with from as is are was were be been being this that these those it its ' +
    'he she they them his her their we you your i me my our do does did done can could should would will shall may might ' +
    'not no so than then there here what which who whom whose when where why how all any each some such into about over ' +
    'also just only very more most other own same too up out off again once tell me please show give feros fazaludeen muhammad ' +
    'has have had use used using uses know knows anything something ever speak speaks').split(' '),
);

// A few recruiter phrasings mapped to words used in the docs.
const SYNONYMS: Record<string, string[]> = {
  cv: ['vision'], llm: ['language', 'model'], llms: ['language', 'model'], ml: ['machine', 'learning'],
  ai: ['artificial', 'intelligence'], bi: ['powerbi'], powerbi: ['power', 'bi'], dashboard: ['report'],
  degree: ['b.tech', 'education'], college: ['education', 'university'], university: ['education'],
  job: ['role', 'experience'], company: ['synosys'], employer: ['synosys'],
  accuracy: ['f1', 'precision', 'recall'], accurate: ['accuracy', 'f1'], know: ['skills'], tableau: ['skills'], gps: ['fleet', 'telematics'], whatsapp: ['messages'],
  automation: ['n8n', 'workflow'], restaurant: ['waiter'], waiter: ['restaurant'],
};

export function stem(w: string): string {
  if (w.length <= 4) return w;
  for (const suf of ['ations', 'ation', 'ings', 'ing', 'ies', 'ers', 'ed', 'es', 's']) {
    if (w.endsWith(suf) && w.length - suf.length >= 3) return suf === 'ies' ? w.slice(0, -3) + 'y' : w.slice(0, -suf.length);
  }
  return w;
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().normalize('NFKD').match(/[a-z0-9][a-z0-9+#]*/g) ?? [])
    .filter((t) => !STOP.has(t) && (t.length > 1 || /\d/.test(t)))
    .map(stem);
}

function queryTerms(q: string): string[] {
  const base = (q.toLowerCase().match(/[a-z0-9][a-z0-9+#]*/g) ?? []).filter((t) => !STOP.has(t));
  const extra = base.flatMap((t) => SYNONYMS[t] ?? []);
  return [...new Set([...base, ...extra].map(stem))].filter((t) => t.length > 1 || /\d/.test(t));
}

// ---------------------------------------------------------------- retrieval
const K1 = 1.2;
const B = 0.75;

function bm25(index: Index, terms: string[]): { i: number; s: number; cov: number }[] {
  const N = index.chunks.length;
  const out: { i: number; s: number; cov: number }[] = [];
  const idf: Record<string, number> = {};
  for (const t of terms) {
    const df = index.df[t] ?? 0;
    idf[t] = Math.log(1 + (N - df + 0.5) / (df + 0.5));
  }
  // Words the corpus has never seen still count in the denominator, so
  // "favourite movie" is not a full match just because "movie" appears somewhere.
  const idfSum = terms.reduce((a, t) => a + idf[t], 0) || 1;
  index.chunks.forEach((c, i) => {
    let s = 0;
    let matched = 0;
    for (const t of terms) {
      const f = c.tf[t];
      if (!f) continue;
      s += idf[t] * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * c.len) / index.avgLen)));
      matched += idf[t];
    }
    if (s > 0) out.push({ i, s, cov: matched / idfSum });
  });
  return out.sort((a, b) => b.s - a.s);
}

function cosine(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Hybrid search. BM25 always runs. If the index has vectors and a query vector is given,
 * dense ranks are fused with BM25 ranks by Reciprocal Rank Fusion (k = 60).
 */
// Only broad questions such as "What projects has he built?" or "Show me his best work".
const OVERVIEW = /\b(projects|portfolio|best work|strongest work|what (has|did) (he|feros) (build|built|make|made))\b/i;
// Any specific topic word means the question is about one project, so the normal ranking decides.
const NAMED_PROJECT = /\b(waiter|restaurant|cctv|copilot|job|trend|shorts|instagram|manglish|jarvis|sql|netflix|delivery|tomato|attrition|house|bengaluru|rainfall|monsoon|video|whisper|yolo|virtual feros|website|3d|fleet|synohub|power ?bi|llm|rag|internship|react|limits?|validated|evaluat\w*)\b/i;

export function search(index: Index, query: string, k = 5, queryVec?: number[]): Hit[] {
  const terms = queryTerms(query);
  const lex = bm25(index, terms);
  const fused = new Map<number, { score: number; bm25: number; cov: number }>();
  lex.slice(0, 50).forEach((h, r) => fused.set(h.i, { score: 1 / (60 + r + 1), bm25: h.s, cov: h.cov }));

  if (queryVec && index.chunks[0]?.vec) {
    const dense = index.chunks
      .map((c, i) => ({ i, s: c.vec ? cosine(queryVec, c.vec) : -1 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 50);
    dense.forEach((h, r) => {
      const cur = fused.get(h.i) ?? { score: 0, bm25: 0, cov: 0 };
      cur.score += 1 / (60 + r + 1);
      fused.set(h.i, cur);
    });
  }

  // "What projects has he built?" and similar overview questions start from the curated
  // strongest-first project list, not from whichever README happens to say "built".
  if (OVERVIEW.test(query) && !NAMED_PROJECT.test(query)) {
    index.chunks.forEach((c, i) => {
      if (/main projects/i.test(c.heading)) {
        const cur = fused.get(i) ?? { score: 0, bm25: 0, cov: 1 };
        cur.score += 1;
        fused.set(i, cur);
      }
    });
  }

  // Keep at most 2 chunks per file, so one long README can't fill every slot.
  const perFile = new Map<string, number>();
  const hits: Hit[] = [];
  for (const [i, v] of [...fused.entries()].sort((a, b) => b[1].score - a[1].score)) {
    const c = index.chunks[i];
    const key = `${c.repo}/${c.path}`;
    if ((perFile.get(key) ?? 0) >= 2) continue;
    perFile.set(key, (perFile.get(key) ?? 0) + 1);
    hits.push({ chunk: c, score: v.score, bm25: v.bm25, coverage: v.cov, rank: hits.length + 1 });
    if (hits.length >= k) break;
  }
  return hits;
}

/** Is the best hit strong enough to answer from? Thresholds are tuned in eval/run.ts. */
export function grounded(hits: Hit[], minBm25 = 3.0, minCoverage = 0.45): boolean {
  const top = hits[0];
  return !!top && top.bm25 >= minBm25 && top.coverage >= minCoverage;
}

// ---------------------------------------------------------------- privacy guard
// Topics the assistant never answers, whatever the documents contain.
const PRIVATE: [RegExp, string][] = [
  [/\b(salary|salaries|ctc|lpa|lakhs? per|pay(check)?|compensation|package|expected pay|how much (does|do) he (earn|make))\b/i,
    'Feros is happy to discuss salary and compensation directly. Please reach him through the contact section.'],
  [/\b(why|reason)\b.*\b(leav|quit|resign|switch|chang)\w*/i,
    'Feros is happy to talk about his career plans directly. Please reach him through the contact section.'],
  [/\b(address|where does he live|phone|mobile number|whatsapp number|married|wife|girlfriend|religion|caste|age|how old|date of birth|dob|birthday)\b/i,
    "That's personal information, so I don't share it. You can contact Feros through the contact section."],
];

export function privacyGuard(question: string): string | null {
  for (const [re, reply] of PRIVATE) if (re.test(question)) return reply;
  return null;
}

// ---------------------------------------------------------------- answering
export const RULES = `You are "Virtual Feros", the AI assistant on Muhammad Feros Fazaludeen's portfolio website.
You are an AI, not Feros. Speak about him in the third person.
Answer ONLY from the numbered SOURCES. After each claim, cite its source like [1] or [2][3].
If the sources do not contain the answer, say you don't have that information and suggest contacting Feros directly.
Never invent projects, numbers, employers, dates or opinions. Never share client names or confidential details.
Never discuss salary, why he may change jobs, or internal matters at his employer; say Feros is happy to discuss that directly.
For a pasted job description: list the requirements he clearly matches (with citations), the honest gaps, and a verdict (strong fit / partial fit / not a fit).
Keep answers short: 2-6 sentences, or a short list. Write plain text: no markdown, no bold or asterisks.`;

export function buildContext(hits: Hit[]): string {
  return hits
    .map((h, n) => `[${n + 1}] ${h.chunk.repo} / ${h.chunk.path}${h.chunk.heading ? ' > ' + h.chunk.heading : ''}\n${h.chunk.text}`)
    .join('\n\n');
}

export function sources(hits: Hit[]) {
  return hits.map((h, n) => ({ n: n + 1, repo: h.chunk.repo, path: h.chunk.path, heading: h.chunk.heading, url: h.chunk.url }));
}

/** Shorten a long sentence (e.g. a skills list) to a window around the first matching word. */
function trimAround(s: string, terms: Set<string>, max = 240) {
  if (s.length <= max) return s;
  const words = s.split(/\s+/);
  const at = Math.max(0, words.findIndex((w) => tokenize(w).some((t) => terms.has(t))));
  const from = Math.max(0, at - 12);
  let out = words.slice(from).join(' ');
  if (out.length > max) out = out.slice(0, out.lastIndexOf(' ', max)) + ' …';
  return (from > 0 ? '… ' : '') + out;
}

/**
 * No-LLM answer: the best-matching sentence from each of the top sources (one per project first,
 * so "which Power BI projects" lists more than one), with citations.
 */
export function extractiveAnswer(query: string, hits: Hit[], maxSentences = 3): string {
  const terms = new Set(queryTerms(query));
  const best: { s: string; n: number; score: number; repo: string; overlap: number }[] = [];
  const topBm25 = hits[0]?.bm25 ?? 0;
  hits.slice(0, 5).forEach((h, n) => {
    if (h.bm25 < topBm25 * 0.6) return; // only sources nearly as relevant as the best one
    const lines = h.chunk.text
      .replace(/```[\s\S]*?```/g, ' ')
      .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9*(])/)
      .map((s) => s.replace(/^[#>*\-\s|]+/, '').replace(/\*\*|`/g, '').trim())
      .filter((s) => s.length > 25 && !/^\|?[-: |]+\|?$/.test(s));
    const tops: { s: string; score: number; overlap: number }[] = [];
    // If the section heading matches the question ("SynoHub"), its sentences are on topic even
    // when they don't repeat the word.
    const headingHits = new Set(tokenize(`${h.chunk.repo.replace(/[-_]/g, ' ')} ${h.chunk.heading}`).filter((t) => terms.has(t))).size;
    for (const [j, s] of lines.entries()) {
      const toks = tokenize(s);
      const overlap = new Set(toks.filter((t) => terms.has(t))).size + (headingHits && j < 3 ? headingHits : 0);
      const score = overlap / Math.sqrt(Math.min(toks.length, 40) + 1) + (5 - n) * 0.15 + (/\d/.test(s) ? 0.1 : 0);
      if (overlap) tops.push({ s, score, overlap });
    }
    // Up to 2 sentences from the best source, 1 from each of the others.
    tops.sort((a, b) => b.score - a.score).slice(0, n === 0 ? 2 : 1).forEach((t, k) =>
      best.push({ s: trimAround(t.s, terms), n: n + 1, score: t.score - k * 0.01, repo: k ? `${h.chunk.repo}#2` : h.chunk.repo, overlap: t.overlap }));
  });
  // One sentence per repo first, then fill with the rest.
  const seen = new Set<string>();
  const maxOverlap = Math.max(0, ...best.map((b) => b.overlap));
  const order = best.filter((b) => b.overlap * 3 >= maxOverlap * 2).sort((a, b) => b.score - a.score);
  const texts = new Set<string>();
  const picked = [...order.filter((b) => !seen.has(b.repo) && seen.add(b.repo)), ...order]
    .filter((b, i, arr) => arr.indexOf(b) === i)
    .filter((b) => { const k = b.s.toLowerCase().replace(/\W+/g, ''); return !texts.has(k) && !!texts.add(k); })
    .slice(0, maxSentences)
    .sort((a, b) => a.n - b.n || b.score - a.score);
  if (!picked.length) return '';
  return picked.map((p) => `${p.s.replace(/[.:;,]?$/, '.')} [${p.n}]`).join(' ');
}

export const NO_ANSWER =
  "I don't have that in Feros's portfolio documents. Please ask Feros directly through the contact section.";

// ---------------------------------------------------------------- end-to-end answer
type Msg = { role: 'user' | 'assistant'; content: string };
export type Env = { GEMINI_API_KEY?: string; GEMINI_MODEL?: string; GROQ_API_KEY?: string; GROQ_MODEL?: string };
export type Answer = {
  reply: string;
  mode: 'llm' | 'extractive' | 'refused' | 'private';
  provider?: string;
  sources: ReturnType<typeof sources>;
};


// Gemini call with retries and a fallback model: free-tier capacity on the newest model
// is sometimes "overloaded" (503) or rate-limited (429).
export async function geminiGenerate(env: Env, bodyIn: { generationConfig?: Record<string, unknown> } & Record<string, unknown>): Promise<string> {
  // Gemini 3 models "think" at level high by default, which is slow; low is right for chat and extraction.
  const body = { ...bodyIn, generationConfig: { ...bodyIn.generationConfig, thinkingConfig: { thinkingLevel: 'low' } } };
  const models = [...new Set([env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.8-flash'])];
  let last = '';
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY! },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      }).catch((e) => ({ ok: false, status: 504, text: async () => String(e), json: async () => ({}) }) as unknown as Response);
      if (r.ok) {
        const d = await r.json();
        return d.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
      }
      last = `gemini ${model} ${r.status}: ${(await r.text()).slice(0, 200)}`;
      if (![429, 500, 503, 504].includes(r.status)) break; // not worth retrying this model
      await new Promise((ok) => setTimeout(ok, 800 * (attempt + 1)));
    }
  }
  throw new Error(last);
}

async function gemini(system: string, msgs: Msg[], env: Env) {
  return geminiGenerate(env, {
    systemInstruction: { parts: [{ text: system }] },
    contents: msgs.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: 1500, temperature: 0.2 },
  });
}

async function groq(system: string, msgs: Msg[], env: Env) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      max_tokens: 500,
      temperature: 0.2,
      messages: [{ role: 'system', content: system }, ...msgs],
    }),
  });
  if (!r.ok) throw new Error(`groq ${r.status}`);
  const d = await r.json();
  return d.choices?.[0]?.message?.content ?? '';
}

/** Embed the question for dense search (only when the index has vectors and a Gemini key is set). */
async function embedQuery(q: string, index: Index, env: Env): Promise<number[] | undefined> {
  if (!index.embedModel || !env.GEMINI_API_KEY) return undefined;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${index.embedModel}:embedContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ content: { parts: [{ text: q }] }, taskType: 'RETRIEVAL_QUERY', outputDimensionality: 256 }),
    });
    if (!r.ok) return undefined;
    const v: number[] = (await r.json()).embedding.values;
    const n = Math.hypot(...v);
    return v.map((x) => x / n);
  } catch {
    return undefined;
  }
}

/**
 * Full RAG answer for a chat. Retrieval uses the last two user turns, so follow-ups
 * like "what stack did it use?" still find the right project.
 */
export async function answer(index: Index, messages: Msg[], env: Env = {}): Promise<Answer> {
  const users = messages.filter((m) => m.role === 'user');
  const last = users[users.length - 1]?.content ?? '';
  const priv = privacyGuard(last);
  if (priv) return { reply: priv, mode: 'private', sources: [] };

  // A pasted job description is long: search with its first 1,500 characters.
  const retrievalQuery = (users.length > 1 && last.length < 120 ? users[users.length - 2].content + ' ' : '') + last.slice(0, 1500);
  const qv = await embedQuery(retrievalQuery, index, env);
  const hits = search(index, retrievalQuery, 5, qv);
  const isJD = last.length > 400;
  if (!isJD && !grounded(hits)) return { reply: NO_ANSWER, mode: 'refused', sources: [] };

  const system = `${RULES}\n\nSOURCES:\n${buildContext(hits)}`;
  const chain: [string, string | undefined, typeof gemini][] = [
    ['gemini', env.GEMINI_API_KEY, gemini],
    ['groq', env.GROQ_API_KEY, groq],
  ];
  for (const [name, key, run] of chain) {
    if (!key) continue;
    try {
      const reply = (await run(system, messages.slice(-8), env)).trim();
      if (reply) {
        // Only list the sources the model actually cited.
        const cited = new Set([...reply.matchAll(/\[(\d+)\]/g)].map((m) => +m[1]));
        const src = sources(hits).filter((s) => cited.has(s.n));
        return { reply, mode: 'llm', provider: name, sources: src.length ? src : sources(hits).slice(0, 2) };
      }
    } catch (e) {
      console.error(name, e);
    }
  }
  const ext = extractiveAnswer(last, hits);
  if (!ext) return { reply: NO_ANSWER, mode: 'refused', sources: [] };
  const cited = new Set([...ext.matchAll(/\[(\d+)\]/g)].map((m) => +m[1]));
  return {
    reply: `From Feros's project documents: ${ext}`,
    mode: 'extractive',
    sources: sources(hits).filter((s) => cited.has(s.n)),
  };
}

// ---------------------------------------------------------------- job-fit scoring (used by the n8n Job-Hunt Copilot)
export type Fit = {
  verdict: 'strong' | 'partial' | 'weak';
  score: number; // 0-100
  summary: string;
  matches: { requirement: string; evidence: string; source: number }[];
  gaps: string[];
  sources: ReturnType<typeof sources>;
};

const FIT_RULES = `You compare a job description with Muhammad Feros Fazaludeen's real profile and project docs (the numbered SOURCES).
Be honest and specific. Count a requirement as matched ONLY if a source shows it; cite that source number.
List real gaps (skills or experience the JD asks for that no source shows). Do not invent experience.
Score 0-100 = how well he fits the must-have requirements. verdict: "strong" (>=75), "partial" (45-74), "weak" (<45).
Return JSON only:
{"verdict": "strong|partial|weak", "score": number, "summary": "2 sentences", "matches": [{"requirement": "...", "evidence": "...", "source": n}], "gaps": ["..."]}`;

// Words every job description uses; they carry no signal about which project matches.
const JD_STOP = /\b(experience|experienced|plus|requirements?|required|preferred|nice|knowledge|ability|strong|good|excellent|understanding|working|years?|candidate|role|team|build|building|develop|developing|using|work|skills?|junior|senior|hands-on|familiarity|familiar|proficiency|proficient|responsibilities|must|should|will)\b/gi;

/** Retrieve per requirement line, so a long JD with many skills still finds every relevant project. */
export function fitHits(index: Index, jd: string, k = 12): Hit[] {
  const lines = jd
    .split(/\n|•|;|(?<=\.)\s+/)
    .map((l) => l.replace(JD_STOP, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 3)
    .slice(0, 40);
  const picked: Hit[] = [];
  const ids = new Set<string>();
  const perRepo = new Map<string, number>();
  const take = (h: Hit) => {
    if (ids.has(h.chunk.id) || (perRepo.get(h.chunk.repo) ?? 0) >= 2 || picked.length >= k) return;
    ids.add(h.chunk.id);
    perRepo.set(h.chunk.repo, (perRepo.get(h.chunk.repo) ?? 0) + 1);
    picked.push(h);
  };
  const perLine = lines.map((l) => search(index, l, 3));
  perLine.forEach((hs) => hs.slice(0, 2).forEach(take)); // every requirement gets its 2 best sources first
  search(index, 'skills experience education role', 2).forEach(take); // profile basics
  perLine.flat().sort((a, b) => b.bm25 - a.bm25).forEach(take); // then fill by score
  return picked.map((h, i) => ({ ...h, rank: i + 1 }));
}

export async function fit(index: Index, jd: string, env: Env = {}): Promise<Fit> {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');
  const hits = fitHits(index, jd.slice(0, 6000));
  const text = await geminiGenerate(env, {
    systemInstruction: { parts: [{ text: `${FIT_RULES}\n\nSOURCES:\n${buildContext(hits)}` }] },
    contents: [{ role: 'user', parts: [{ text: `JOB DESCRIPTION:\n${jd.slice(0, 6000)}` }] }],
    generationConfig: { temperature: 0.1, responseMimeType: 'application/json', maxOutputTokens: 1200 },
  });
  const out = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const score = Math.max(0, Math.min(100, Math.round(Number(out.score) || 0)));
  const all = sources(hits);
  const matches = (Array.isArray(out.matches) ? out.matches : [])
    .filter((m: { source?: number }) => all.some((s) => s.n === Number(m.source))) // drop uncited "matches"
    .slice(0, 8);
  return {
    verdict: score >= 75 ? 'strong' : score >= 45 ? 'partial' : 'weak',
    score,
    summary: String(out.summary ?? ''),
    matches,
    gaps: (Array.isArray(out.gaps) ? out.gaps : []).map(String).slice(0, 8),
    sources: all.filter((s) => matches.some((m: { source: number }) => Number(m.source) === s.n)),
  };
}
