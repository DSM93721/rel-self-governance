#!/usr/bin/env node
// Score C03a v0.3: 7 indicators, 15 new items, 3-class agreement + Cohen kappa.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const SLOTS = ['S', 'D', 'G', 'R', 'M', 'O_obs', 'T'];
const r1 = JSON.parse(readFileSync(join(HERE, 'v03-ratings-R1.json'), 'utf8'));
const r2 = JSON.parse(readFileSync(join(HERE, 'v03-ratings-R2.json'), 'utf8'));
if (r1.error || r2.error) throw new Error('v0.3 ratings invalid');
const a = Object.fromEntries(r1.items.map((x) => [x.id, x]));
const b = Object.fromEntries(r2.items.map((x) => [x.id, x]));
const ids = Array.from({ length: 15 }, (_, i) => 'D' + String(i + 1).padStart(2, '0'));
const norm = (v) => (v === 'UNKNOWN' ? 'UNKNOWN' : String(v));
function kappa(pa, pb) {
  const n = pa.length;
  if (n === 0) return { n, agreement: null, pe: null, kappa: null, note: 'no pairs' };
  const cats = [...new Set([...pa, ...pb])];
  const po = pa.filter((v, i) => v === pb[i]).length / n;
  const pe = cats.reduce((s, c) => s + (pa.filter((v) => v === c).length / n) * (pb.filter((v) => v === c).length / n), 0);
  if (Math.abs(1 - pe) < 1e-12) return { n, agreement: po, pe, kappa: null, note: 'UNDEFINED: expected agreement = 1' };
  return { n, agreement: po, pe, kappa: (po - pe) / (1 - pe), note: 'defined' };
}
const dist = (ratings, s) => ids.reduce((o, id) => { const v = norm(ratings[id].slots[s].score); o[v] = (o[v] || 0) + 1; return o; }, {});
const slots = {};
for (const s of SLOTS) {
  const pa = ids.map((id) => norm(a[id].slots[s].score));
  const pb = ids.map((id) => norm(b[id].slots[s].score));
  const k3 = kappa(pa, pb);
  const idx = ids.map((_, i) => i).filter((i) => pa[i] !== 'UNKNOWN' && pb[i] !== 'UNKNOWN');
  const kb = kappa(idx.map((i) => pa[i]), idx.map((i) => pb[i]));
  const disagreements = ids.map((id, i) => pa[i] !== pb[i] ? { id, r1: pa[i], r2: pb[i], e1: a[id].slots[s].evidence, e2: b[id].slots[s].evidence } : null).filter(Boolean);
  slots[s] = { r1: dist(a, s), r2: dist(b, s), kappa3: k3, binary: kb, disagreements };
}
const allDefined = SLOTS.every((s) => slots[s].kappa3.kappa !== null);
const allAbove = allDefined && SLOTS.every((s) => slots[s].kappa3.kappa >= 0.80 && slots[s].kappa3.agreement >= 0.90);
const ks = SLOTS.map((s) => slots[s].kappa3.kappa).filter((x) => x !== null);
const out = {
  schema: 'c03a.reliability/v0.3', nItems: ids.length,
  verdict: allAbove ? 'RELIABLE-ADEQUATE' : 'NOT-ESTABLISHED',
  allKappaDefined: allDefined,
  threshold: 'defined 3-class Cohen kappa >= 0.80 and agreement >= 0.90 for all 7 indicators',
  definedSlotCount: ks.length, macroMeanDefinedKappa: ks.length ? ks.reduce((x, y) => x + y, 0) / ks.length : null,
  slots,
};
writeFileSync(join(HERE, 'v03-reliability.json'), JSON.stringify(out, null, 2) + '\n');
for (const s of SLOTS) {
  const x = slots[s];
  console.log(JSON.stringify({ slot: s, r1: x.r1, r2: x.r2, agree3: x.kappa3.agreement, kappa3: x.kappa3.kappa, nBinary: x.binary.n, kappaBinary: x.binary.kappa, disagreements: x.disagreements.length }));
}
console.log(JSON.stringify({ verdict: out.verdict, allKappaDefined: allDefined, macroMeanDefinedKappa: out.macroMeanDefinedKappa }));
