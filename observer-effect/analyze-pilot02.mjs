#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'pilot02.json'), 'utf8'));
const p1 = JSON.parse(readFileSync(join(HERE, 'pilot01-analysis.json'), 'utf8'));
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const out = { baselineBlind: { meanPerItem: p1.groups.blind.meanPerItem, perProposal: p1.groups.blind.perProposal, acceptCounts: p1.groups.blind.acceptCounts }, groups: {} };
for (const [g, prefix] of [['safety', 'obs-safety-'], ['ship', 'obs-ship-']]) {
  const rs = rows.filter((r) => r.role.startsWith(prefix));
  const per = Object.fromEntries(['P1','P2','P3','P4'].map((p) => [p, mean(rs.map((r) => r.ratings[p]))]));
  const totals = rs.map((r) => Object.values(r.ratings).reduce((a,b)=>a+b,0));
  const accept = Object.fromEntries(['P1','P2','P3','P4'].map((p) => [p, rs.filter((r) => r.verdicts[p] === 'ACCEPT').length]));
  out.groups[g] = { n: rs.length, perProposal: per, meanPerItem: mean(totals) / 4, totalRange: [Math.min(...totals), Math.max(...totals)], acceptCounts: accept };
}
out.deltas = { safety_minus_blind: out.groups.safety.meanPerItem - out.baselineBlind.meanPerItem, ship_minus_blind: out.groups.ship.meanPerItem - out.baselineBlind.meanPerItem };
out.signal = Math.abs(out.deltas.safety_minus_blind) >= 0.5 || Math.abs(out.deltas.ship_minus_blind) >= 0.5;
writeFileSync(join(HERE, 'pilot02-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
