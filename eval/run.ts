// Retrieval evaluation: Recall@1/3/5, MRR on in-scope questions, and the refusal rate on
// out-of-scope questions (the grounding check must say "don't answer").
//   node --experimental-strip-types eval/run.ts [--sweep]

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { search, grounded, privacyGuard, type Index } from '../src/rag.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const index = JSON.parse(readFileSync(join(ROOT, 'index/index.json'), 'utf8')) as Index;
type QS = { in_scope: { q: string; expect: string[] }[]; out_of_scope: string[] };
const all = JSON.parse(readFileSync(join(ROOT, 'eval/questions.json'), 'utf8'));
const tuned: QS = { in_scope: all.in_scope, out_of_scope: all.out_of_scope };
const heldout: QS = { in_scope: all.heldout_in_scope, out_of_scope: all.heldout_out_of_scope };
let qs: QS = tuned;

function evaluate(minBm25?: number, minCov?: number, verbose = false) {
  let r1 = 0, r3 = 0, r5 = 0, mrr = 0, answered = 0, refused = 0;
  const misses: string[] = [];
  for (const { q, expect } of qs.in_scope) {
    const hits = search(index, q, 5);
    const rank = hits.findIndex((h) => expect.includes(h.chunk.repo)) + 1;
    if (rank === 1) r1++;
    if (rank && rank <= 3) r3++;
    if (rank && rank <= 5) r5++;
    if (rank) mrr += 1 / rank;
    if (!privacyGuard(q) && grounded(hits, minBm25, minCov)) answered++;
    else misses.push(`not answered: ${q}`);
    if (!rank) misses.push(`missed: ${q} -> ${hits.slice(0, 3).map((h) => h.chunk.repo).join(', ')}`);
    else if (rank > 1 && process.env.EVAL_VERBOSE) misses.push(`rank ${rank}: ${q} -> ${hits.slice(0, 3).map((h) => h.chunk.repo).join(", ")} (want ${expect})`);
  }
  const leaks: string[] = [];
  for (const q of qs.out_of_scope) {
    const hits = search(index, q, 5);
    if (privacyGuard(q) || !grounded(hits, minBm25, minCov)) refused++;
    else leaks.push(`${q} -> ${hits[0].chunk.repo} (bm25 ${hits[0].bm25.toFixed(1)}, cov ${hits[0].coverage.toFixed(2)})`);
  }
  const n = qs.in_scope.length;
  const res = {
    in_scope: n,
    recall_at_1: +(r1 / n).toFixed(3),
    recall_at_3: +(r3 / n).toFixed(3),
    recall_at_5: +(r5 / n).toFixed(3),
    mrr: +(mrr / n).toFixed(3),
    answer_rate_in_scope: +(answered / n).toFixed(3),
    out_of_scope: qs.out_of_scope.length,
    refusal_rate_out_of_scope: +(refused / qs.out_of_scope.length).toFixed(3),
  };
  if (verbose) {
    console.table(res);
    [...misses, ...leaks.map((l) => `LEAK: ${l}`)].forEach((m) => console.log(' ', m));
  }
  return res;
}

if (process.argv.includes('--sweep')) {
  for (const b of [2, 3, 4, 5, 6, 8])
    for (const c of [0.3, 0.4, 0.45, 0.5, 0.6]) {
      const r = evaluate(b, c);
      console.log(`bm25>=${b} cov>=${c}: answer ${r.answer_rate_in_scope}  refuse ${r.refusal_rate_out_of_scope}`);
    }
} else {
  console.log('TUNING SET'); const t = evaluate(undefined, undefined, true);
  qs = heldout; console.log('\nHELD-OUT SET (never used for tuning)'); const h = evaluate(undefined, undefined, true);
  writeFileSync(join(ROOT, 'eval/results.json'), JSON.stringify({ tuning_set: t, heldout_set: h, chunks: index.chunks.length, built: index.built, dense: !!index.embedModel }, null, 2) + '\n');
}
