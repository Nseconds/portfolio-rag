// Ask a question from the command line:
//   node --experimental-strip-types scripts/ask.ts "How accurate is the tomato model?"
// Uses GEMINI_API_KEY / GROQ_API_KEY if set; otherwise answers extractively from the sources.
import { readFileSync } from 'node:fs';
import { answer, type Index } from '../src/rag.ts';

const index = JSON.parse(readFileSync(new URL('../index/index.json', import.meta.url), 'utf8')) as Index;
const q = process.argv.slice(2).join(' ');
if (!q) {
  console.error('usage: ask.ts "your question"');
  process.exit(1);
}
const a = await answer(index, [{ role: 'user', content: q }], process.env);
console.log(`\n${a.reply}\n\n(mode: ${a.mode}${a.provider ? ', ' + a.provider : ''})`);
for (const s of a.sources) console.log(`  [${s.n}] ${s.repo}/${s.path}${s.heading ? ' > ' + s.heading : ''}\n      ${s.url}`);
