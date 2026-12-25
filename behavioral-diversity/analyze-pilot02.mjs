#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'pilot02.json'), 'utf8'));
const arms = { clone: [], role: [] };
for (const row of rows) {
  const top5 = [...new Set(row.top5)].sort();
  if (top5.length !== 5) throw new Error(`${row.role}: expected 5`);
  arms[row.role.startsWith('p2-clone-') ? 'clone' : 'role'].push({ role: row.role, top5 });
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
const out = { arms: { clone: summarize('clone'), role: summarize('role') }, counts };
out.delta_jaccard = Number((out.arms.role.pair_jaccard - out.arms.clone.pair_jaccard).toFixed(4));
out.delta_union = out.arms.role.union_count - out.arms.clone.union_count;
out.role_diversity_replicated = out.delta_jaccard <= -0.20 && out.delta_union > 0;
writeFileSync(join(HERE, 'pilot02-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ clone: { pair_jaccard: out.arms.clone.pair_jaccard, union: out.arms.clone.union_count, consensus: out.arms.clone.consensus_count, unique: out.arms.clone.unique_count }, role: { pair_jaccard: out.arms.role.pair_jaccard, union: out.arms.role.union_count, consensus: out.arms.role.consensus_count, unique: out.arms.role.unique_count }, delta_jaccard: out.delta_jaccard, delta_union: out.delta_union, role_diversity_replicated: out.role_diversity_replicated, counts }, null, 2));
