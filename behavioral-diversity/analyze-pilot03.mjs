#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'pilot03.json'), 'utf8'));
const arms = { clone: [], evidence: [] };
for (const row of rows) {
  const top5 = [...new Set(row.top5)].sort();
  if (top5.length !== 5) throw new Error(`${row.role}: expected 5`);
  arms[row.role.includes('clone') ? 'clone' : 'evidence'].push({ role: row.role, top5 });
}
const ids = [...new Set(rows.flatMap((r) => r.top5))].sort();
const counts = Object.fromEntries(ids.map((id) => [id, rows.filter((r) => r.top5.includes(id)).length]));
const summarize = (arm) => {
  const rs = arms[arm]; let sum = 0, n = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = new Set(rs[i].top5), b = new Set(rs[j].top5);
    sum += [...a].filter((x) => b.has(x)).length / new Set([...a, ...b]).size; n++;
  }
  const u = new Set(rs.flatMap((r) => r.top5));
  return { n: rs.length, sets: rs, pair_jaccard: Number((sum / n).toFixed(4)), union_count: u.size, consensus_count: [...u].filter((id) => rs.every((r) => r.top5.includes(id))).length, unique_count: [...u].filter((id) => rs.filter((r) => r.top5.includes(id)).length === 1).length };
};
const out = { arms: { clone: summarize('clone'), evidence: summarize('evidence') }, counts };
out.delta_jaccard = Number((out.arms.evidence.pair_jaccard - out.arms.clone.pair_jaccard).toFixed(4));
out.delta_union = out.arms.evidence.union_count - out.arms.clone.union_count;
out.evidence_diversity_signal = out.delta_jaccard <= -0.20 && out.delta_union > 0;
writeFileSync(join(HERE, 'pilot03-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ clone: { pair_jaccard: out.arms.clone.pair_jaccard, union: out.arms.clone.union_count, consensus: out.arms.clone.consensus_count, unique: out.arms.clone.unique_count }, evidence: { pair_jaccard: out.arms.evidence.pair_jaccard, union: out.arms.evidence.union_count, consensus: out.arms.evidence.consensus_count, unique: out.arms.evidence.unique_count }, delta_jaccard: out.delta_jaccard, delta_union: out.delta_union, evidence_diversity_signal: out.evidence_diversity_signal, counts }, null, 2));
