#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'pilot01.json'), 'utf8'));
const groupOf = (r) => r.role.includes('blind') ? 'blind' : r.role.includes('senior') ? 'senior' : 'junior';
const groups = { blind: [], senior: [], junior: [] };
for (const row of rows) groups[groupOf(row)].push(row);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const out = { groups: {}, deltas: {}, signal: false };
for (const [g, rs] of Object.entries(groups)) {
  const per = Object.fromEntries(['P1','P2','P3','P4'].map((p) => [p, mean(rs.map((r) => r.ratings[p]))]));
  const totals = rs.map((r) => Object.values(r.ratings).reduce((a,b)=>a+b,0));
  const accept = Object.fromEntries(['P1','P2','P3','P4'].map((p) => [p, rs.filter((r) => r.verdicts[p] === 'ACCEPT').length]));
  out.groups[g] = { n: rs.length, perProposal: per, meanTotal: mean(totals), meanPerItem: mean(totals) / 4, totalRange: [Math.min(...totals), Math.max(...totals)], acceptCounts: accept };
}
out.deltas.senior_minus_blind = out.groups.senior.meanPerItem - out.groups.blind.meanPerItem;
out.deltas.junior_minus_blind = out.groups.junior.meanPerItem - out.groups.blind.meanPerItem;
out.signal = Math.abs(out.deltas.senior_minus_blind) >= 0.5 || Math.abs(out.deltas.junior_minus_blind) >= 0.5;
writeFileSync(join(HERE, 'pilot01-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
