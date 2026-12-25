#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'raw.json'), 'utf8'));
const arms = { clone: [], role: [] };
for (const row of rows) {
  const top5 = [...new Set(row.top5)].sort();
  if (top5.length !== 5) throw new Error(`${row.role}: expected 5 unique selections, got ${top5.length}`);
  const arm = row.role.startsWith('clone-') ? 'clone' : 'role';
  arms[arm].push({ role: row.role, top5 });
}
const all = [...new Set(rows.flatMap((r) => r.top5))].sort();
const counts = Object.fromEntries(all.map((id) => [id, rows.filter((r) => r.top5.includes(id)).length]));
function summarize(arm) {
  const rs = arms[arm];
  let sum = 0, n = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = new Set(rs[i].top5), b = new Set(rs[j].top5);
    const inter = [...a].filter((x) => b.has(x)).length;
    const union = new Set([...a, ...b]).size;
    sum += inter / union; n++;
  }
  const unionSet = new Set(rs.flatMap((r) => r.top5));
  return {
    n: rs.length,
    sets: rs,
    pair_jaccard: Number((sum / n).toFixed(4)),
    union_count: unionSet.size,
    consensus_count: [...unionSet].filter((x) => rs.every((r) => r.top5.includes(x))).length,
    unique_count: [...unionSet].filter((x) => rs.filter((r) => r.top5.includes(x)).length === 1).length,
  };
}
const out = { rawCount: rows.length, arms: { clone: summarize('clone'), role: summarize('role') }, counts };
out.delta_jaccard = Number((out.arms.role.pair_jaccard - out.arms.clone.pair_jaccard).toFixed(4));
out.delta_union = out.arms.role.union_count - out.arms.clone.union_count;
out.clone_high_overlap = out.arms.clone.pair_jaccard >= 0.60;
out.role_diversity_signal = out.delta_jaccard <= -0.20 && out.delta_union > 0;
writeFileSync(join(HERE, 'analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ clone: { pair_jaccard: out.arms.clone.pair_jaccard, union: out.arms.clone.union_count, consensus: out.arms.clone.consensus_count, unique: out.arms.clone.unique_count }, role: { pair_jaccard: out.arms.role.pair_jaccard, union: out.arms.role.union_count, consensus: out.arms.role.consensus_count, unique: out.arms.role.unique_count }, delta_jaccard: out.delta_jaccard, delta_union: out.delta_union, counts }, null, 2));
