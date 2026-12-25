#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'pilot09.json'), 'utf8'));
const key = JSON.parse(readFileSync(join(HERE, '..', 'research-agent-cybernetics', 'r3', 'hard-src', 'gpqa-d3', 'hidden', 'key.json'), 'utf8'));
const truth = Object.fromEntries(key.items.map((x) => [x.id, x.correct_letter]));
const ids = Object.keys(truth);
const picks = (r) => Object.fromEntries(r.answers.map((a) => [a.id, a.choice]));
const per = rows.map((r) => { const p = picks(r); const detail = Object.fromEntries(ids.map((id) => [id, p[id] === truth[id]])); const n = Object.values(detail).filter(Boolean).length; return { role: r.role, Q: n / ids.length, correct: n, detail, answers: p }; });
let pairs = 0, exactCells = 0, bothCorrect = 0, bothWrong = 0, discordant = 0;
for (let i = 0; i < per.length; i++) for (let j = i + 1; j < per.length; j++) {
  pairs++;
  for (const id of ids) {
    if (per[i].answers[id] === per[j].answers[id]) exactCells++;
    if (per[i].detail[id] && per[j].detail[id]) bothCorrect++;
    else if (!per[i].detail[id] && !per[j].detail[id]) bothWrong++;
    else discordant++;
  }
}
const out = { n: ids.length, truth, perAgent: per, meanQ: per.reduce((s, r) => s + r.Q, 0) / per.length, pairwiseExactAgreement: exactCells / (pairs * ids.length), pairCells: { bothCorrect, bothWrong, discordant, total: pairs * ids.length }, errorPatterns: per.map((r) => ({ role: r.role, wrong: ids.filter((id) => !r.detail[id]) })), perTaskWrong: Object.fromEntries(ids.map((id) => [id, per.filter((r) => !r.detail[id]).length])) };
out.perTaskAnswers = Object.fromEntries(ids.map((id) => [id, per.map((r) => r.answers[id])]));
writeFileSync(join(HERE, 'pilot09-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
