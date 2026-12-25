#!/usr/bin/env node
// Deterministic C03a inter-rater reliability: per-slot 3-class agreement and Cohen's kappa.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLOTS = ['S', 'D', 'G', 'R', 'M', 'O', 'T'];
const r1 = JSON.parse(readFileSync(join(HERE, 'ratings-R1.json'), 'utf8'));
const r2 = JSON.parse(readFileSync(join(HERE, 'ratings-R2.json'), 'utf8'));
if (r1.error || r2.error) throw new Error('one or both ratings invalid');
const byId = (r) => Object.fromEntries(r.items.map((x) => [x.id, x]));
const a = byId(r1), b = byId(r2);
const ids = Array.from({ length: 12 }, (_, i) => 'A' + String(i + 1).padStart(2, '0'));
const norm = (v) => (v === 'UNKNOWN' ? 'UNKNOWN' : String(v));

function kappa(pa, pb) {
  const n = pa.length;
  if (n === 0) return { n, agreement: null, po: null, pe: null, kappa: null, note: 'no pairs' };
  const cats = [...new Set([...pa, ...pb])];
  const po = pa.filter((v, i) => v === pb[i]).length / n;
  const pe = cats.reduce((s, c) => {
    const ca = pa.filter((v) => v === c).length / n;
    const cb = pb.filter((v) => v === c).length / n;
    return s + ca * cb;
  }, 0);
  if (Math.abs(1 - pe) < 1e-12) return { n, agreement: po, po, pe, kappa: null, note: 'UNDEFINED: expected agreement = 1' };
  return { n, agreement: po, po, pe, kappa: (po - pe) / (1 - pe), note: 'defined' };
}

const slots = {};
for (const s of SLOTS) {
  const pa = ids.map((id) => norm(a[id].slots[s].score));
  const pb = ids.map((id) => norm(b[id].slots[s].score));
  const k3 = kappa(pa, pb);
  const binIdx = ids.map((_, i) => i).filter((i) => pa[i] !== 'UNKNOWN' && pb[i] !== 'UNKNOWN');
  const kb = kappa(binIdx.map((i) => pa[i]), binIdx.map((i) => pb[i]));
  const disagreements = ids.map((id, i) => pa[i] !== pb[i] ? { id, r1: pa[i], r2: pb[i], e1: a[id].slots[s].evidence, e2: b[id].slots[s].evidence } : null).filter(Boolean);
  slots[s] = { kappa3: k3, binary: kb, disagreements };
}

const allDefined = SLOTS.every((s) => slots[s].kappa3.kappa !== null);
const allAbove = allDefined && SLOTS.every((s) => slots[s].kappa3.kappa >= 0.80 && slots[s].kappa3.agreement >= 0.90);
const verdict = allAbove ? 'RELIABLE-ADEQUATE' : 'NOT-ESTABLISHED';
const out = {
  schema: 'c03a.reliability/v1',
  nItems: ids.length,
  verdict,
  allKappaDefined: allDefined,
  threshold: 'defined 3-class Cohen kappa >= 0.80 and agreement >= 0.90 for every slot',
  slots,
};
writeFileSync(join(HERE, 'reliability.json'), JSON.stringify(out, null, 2) + '\n');
for (const s of SLOTS) {
  const k = slots[s].kappa3, b = slots[s].binary;
  console.log(JSON.stringify({
    slot: s, agree3: k.agreement, kappa3: k.kappa, pe3: k.pe,
    nBinary: b.n, agreeBinary: b.agreement, kappaBinary: b.kappa,
    disagreements: slots[s].disagreements.length,
  }));
}
console.log(JSON.stringify({ verdict, allKappaDefined: allDefined }));
