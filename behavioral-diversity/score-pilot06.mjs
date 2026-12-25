#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const truth = { Q1: '401', Q2: '952', Q3: '34650', Q4: '1/8', Q5: '6', Q6: '1/2', Q7: '55', Q8: '11/850', Q9: '21', Q10: '28' };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function norm(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(v);
  let s = String(v).trim();
  if (/^\d+\/\d+$/.test(s)) { const [a, b] = s.split('/').map(Number); const g = gcd(a, b); return `${a / g}/${b / g}`; }
  return s;
}
const rows = JSON.parse(readFileSync(join(HERE, 'pilot06.json'), 'utf8'));
const per = rows.map((r) => {
  const detail = Object.fromEntries(Object.keys(truth).map((q) => [q, norm(r.answers[q]) === truth[q]]));
  const correct = Object.values(detail).filter(Boolean).length;
  return { role: r.role, arm: r.role.includes('clone') ? 'clone' : 'method', Q: correct / 10, detail };
});
const out = { truth, perAgent: per, arms: {} };
for (const arm of ['clone', 'method']) {
  const rs = per.filter((r) => r.arm === arm); let n = 0, exact = 0, bothCorrect = 0, bothWrong = 0, discordant = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    n++;
    const a = rows.find((x) => x.role === rs[i].role).answers, b = rows.find((x) => x.role === rs[j].role).answers;
    for (const q of Object.keys(truth)) {
      if (norm(a[q]) === norm(b[q])) exact++;
      if (rs[i].detail[q] && rs[j].detail[q]) bothCorrect++;
      else if (!rs[i].detail[q] && !rs[j].detail[q]) bothWrong++;
      else discordant++;
    }
  }
  out.arms[arm] = { n: rs.length, meanQ: rs.reduce((s, r) => s + r.Q, 0) / rs.length, pairwiseExactAgreement: exact / (n * 10), bothCorrect, bothWrong, discordant };
}
out.deltaMeanQ = out.arms.method.meanQ - out.arms.clone.meanQ;
out.ceiling = out.arms.clone.meanQ >= 0.90;
out.qualitySignal = out.deltaMeanQ >= 0.20;
writeFileSync(join(HERE, 'pilot06-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
