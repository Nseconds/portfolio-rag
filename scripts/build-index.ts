// Build the retrieval index from Feros's PUBLIC GitHub repos + the curated profile.
//   node --experimental-strip-types scripts/build-index.ts            # fetch from GitHub, then index
//   node --experimental-strip-types scripts/build-index.ts --offline  # re-index the saved snapshot
// Optional: GEMINI_API_KEY=... adds dense embeddings (free tier) for hybrid search.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tokenize, type Chunk, type Index } from '../src/rag.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const OWNER = 'Nseconds';
const cfg = JSON.parse(readFileSync(join(ROOT, 'corpus/repos.json'), 'utf8')) as { include: string[]; note: string };
const SNAP = join(ROOT, 'corpus/snapshot');
const offline = process.argv.includes('--offline');

const MD_OK = (p: string) =>
  /\.md$/i.test(p) && !/(^|\/)(node_modules|\.github|dist|build|venv)\//.test(p) && !/(license|changelog|code_of_conduct|agents|claude|sdk_reference)\.md$/i.test(p);

async function gh(url: string) {
  const r = await fetch(url, { headers: { 'user-agent': 'portfolio-rag', accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}

async function fetchSnapshot() {
  for (const repo of cfg.include) {
    const meta = await (await gh(`https://api.github.com/repos/${OWNER}/${repo}`)).json();
    if (meta.private) throw new Error(`${repo} is private; refusing to index it`);
    const tree = await (await gh(`https://api.github.com/repos/${OWNER}/${repo}/git/trees/${meta.default_branch}?recursive=1`)).json();
    const files = (tree.tree as { path: string; type: string; size?: number }[])
      .filter((f) => f.type === 'blob' && MD_OK(f.path) && (f.size ?? 0) < 200_000)
      .filter((f) => repo !== 'portfolia' || f.path === 'README.md'); // portfolia mirrors other repos' docs
    for (const f of files) {
      const txt = await (await gh(`https://raw.githubusercontent.com/${OWNER}/${repo}/${meta.default_branch}/${f.path}`)).text();
      const out = join(SNAP, repo, f.path);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, txt);
    }
    console.log(`fetched ${repo}: ${files.length} markdown files`);
  }
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Clean markdown: drop images, badges, HTML and link URLs; keep the text. */
function clean(md: string) {
  return md
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n');
}

/** Turn markdown tables into one line per row ("Detector: X; Precision: 0.66; ..."), which reads and retrieves better. */
function tablesToText(md: string) {
  const lines = md.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const isRow = (l?: string) => !!l && /^\s*\|.*\|\s*$/.test(l);
    if (isRow(lines[i]) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) {
      const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.replace(/\*\*/g, '').trim());
      const head = cells(lines[i]);
      i += 2;
      while (isRow(lines[i])) {
        const row = cells(lines[i]);
        out.push('- ' + row.map((v, j) => (head[j] ? `${head[j]}: ${v}` : v)).filter((x) => !/: (–|-|)$/.test(x)).join('; '));
        i++;
      }
      i--;
    } else out.push(lines[i]);
  }
  return out.join('\n');
}

/** Split by headings (h1-h3); long sections are split by paragraph into ~900-char pieces. */
function chunkFile(repo: string, path: string, md: string, url: string): Omit<Chunk, 'tf' | 'len'>[] {
  const lines = tablesToText(clean(md)).split('\n');
  const stack: string[] = [];
  const sections: { heading: string; body: string[] }[] = [{ heading: '', body: [] }];
  let inCode = false;
  for (const line of lines) {
    if (/^```/.test(line)) inCode = !inCode;
    const m = !inCode && line.match(/^(#{1,3})\s+(.*)$/);
    if (m) {
      const lvl = m[1].length;
      stack.length = lvl - 1;
      stack[lvl - 1] = m[2].replace(/[*`]/g, '').trim();
      sections.push({ heading: stack.filter(Boolean).join(' > '), body: [] });
    } else sections[sections.length - 1].body.push(line);
  }
  const out: Omit<Chunk, 'tf' | 'len'>[] = [];
  for (const s of sections) {
    const body = s.body.join('\n').trim();
    if (body.replace(/\W/g, '').length < 40) continue;
    const parts: string[] = [];
    let cur = '';
    for (const para of body.split(/\n\s*\n/)) {
      if (cur && cur.length + para.length > 900) {
        parts.push(cur);
        cur = '';
      }
      cur += (cur ? '\n\n' : '') + para;
    }
    if (cur) parts.push(cur);
    parts.forEach((p) => out.push({ id: '', repo, path, heading: s.heading, url, text: p.slice(0, 1600) }));
  }
  return out;
}

async function embed(texts: string[], key: string): Promise<number[][]> {
  const model = process.env.EMBED_MODEL || 'gemini-embedding-001';
  const vecs: number[][] = [];
  for (let i = 0; i < texts.length; i += 50) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        requests: texts.slice(i, i + 50).map((t) => ({
          model: `models/${model}`, content: { parts: [{ text: t }] }, taskType: 'RETRIEVAL_DOCUMENT', outputDimensionality: 256,
        })),
      }),
    });
    if (!r.ok) throw new Error(`embed ${r.status}: ${await r.text()}`);
    for (const e of (await r.json()).embeddings) {
      const n = Math.hypot(...e.values);
      vecs.push(e.values.map((v: number) => +(v / n).toFixed(5)));
    }
  }
  return vecs;
}

async function main() {
  if (!offline) await fetchSnapshot();
  const raw: Omit<Chunk, 'tf' | 'len'>[] = [];
  // Curated profile first.
  raw.push(...chunkFile('profile', 'profile.md', readFileSync(join(ROOT, 'corpus/profile.md'), 'utf8'), `https://github.com/${OWNER}/portfolio-rag/blob/main/corpus/profile.md`));
  for (const repo of cfg.include) {
    const dir = join(SNAP, repo);
    if (!existsSync(dir)) continue;
    for (const f of walk(dir).sort()) {
      const path = f.slice(dir.length + 1);
      raw.push(...chunkFile(repo, path, readFileSync(f, 'utf8'), `https://github.com/${OWNER}/${repo}/blob/main/${path}`));
    }
  }
  const counter = new Map<string, number>();
  const chunks: Chunk[] = raw.map((c) => {
    const key = `${c.repo}/${c.path}`;
    const n = (counter.get(key) ?? 0) + 1;
    counter.set(key, n);
    // Repo name and heading are indexed too, so "waiter call" finds waiter-call-vision.
    const toks = tokenize(`${c.repo.replace(/[-_]/g, ' ')} ${c.heading} ${c.heading} ${c.text}`);
    const tf: Record<string, number> = {};
    for (const t of toks) tf[t] = (tf[t] ?? 0) + 1;
    return { ...c, id: `${key}#${n}`, tf, len: toks.length };
  });
  const df: Record<string, number> = {};
  for (const c of chunks) for (const t of Object.keys(c.tf)) df[t] = (df[t] ?? 0) + 1;

  const index: Index = {
    version: 1,
    built: new Date().toISOString(),
    avgLen: chunks.reduce((a, c) => a + c.len, 0) / chunks.length,
    df,
    chunks,
  };
  if (process.env.GEMINI_API_KEY) {
    const vecs = await embed(chunks.map((c) => `${c.repo} ${c.heading}\n${c.text}`), process.env.GEMINI_API_KEY);
    chunks.forEach((c, i) => (c.vec = vecs[i]));
    index.embedModel = process.env.EMBED_MODEL || 'gemini-embedding-001';
  }
  mkdirSync(join(ROOT, 'index'), { recursive: true });
  writeFileSync(join(ROOT, 'index/index.json'), JSON.stringify(index));
  // A .ts copy so a Vercel function can import the index without JSON-module settings.
  writeFileSync(join(ROOT, 'index/index.ts'), `// Generated by scripts/build-index.ts. Do not edit.\n// Stored as a JSON string: faster to load and to type-check than a huge object literal.\nexport const INDEX: unknown = JSON.parse(${JSON.stringify(JSON.stringify(index))});\n`);
  const files = new Set(chunks.map((c) => `${c.repo}/${c.path}`)).size;
  console.log(`indexed ${chunks.length} chunks from ${files} files (${Object.keys(df).length} terms)${index.embedModel ? ' + embeddings' : ''}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
