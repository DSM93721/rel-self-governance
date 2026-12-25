#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(HERE, 'pilot04.json'), 'utf8'));
const key = JSON.parse(readFileSync(join(HERE, 'arc-key.json'), 'utf8'));
const ids = key.items.map((x) => x.id);
const tid = Object.fromEntries(key.items.map((x) => [x.id, x.task_id]));
const norm = (x) => JSON.stringify(x);
const per = rows.map((r) => {
  const solved = []; const detail = {};
  for (const id of ids) {
    const today = r.answers[tid[id]];
    const ok = norm(today) === norm(key.items.find((k) => k.id === id).answer);
    detail[id] = ok; if (ok) solved.push(id);
  }
  return { role: r.role, arm: r.role.startsWith('arc-clone-') ? 'clone' : 'method', Q: solved.length / ids.length, solved, detail };
});
const out = { tasks: ids, perAgent: per };
out.arms = {};
for (const arm of ['clone', 'method']) {
  const rs = per.filter((r) => r.arm === arm);
  let exactAgreeTasks = 0, bothCorrect = 0, bothWrong = 0, discordant = 0, pairs = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rows.find((x) => x.role === rs[i].role).answers;
    const b = rows.find((x) => x.role === rs[j].role).answers;
    pairs++;
    for (const task of ids) {
      if (norm(a[tid[task]]) === norm(b[tid[task]])) exactAgreeTasks++;
      const ca = rs[i].detail[task], cb = rs[j].detail[task];
      if (ca && cb) bothCorrect++;
      else if (!ca && !cb) bothWrong++;
      else discordant++;
    }
  }
  const cells = pairs * ids.length;
  out.arms[arm] = {
    n: rs.length,
    meanQ: rs.reduce((s, r) => s + r.Q, 0) / rs.length,
    unionSolved: [...new Set(rs.flatMap((r) => r.solved))].sort(),
    consensusSolved: ids.filter((id) => rs.every((r) => r.detail[id])),
    uniqueSolved: ids.filter((id) => rs.filter((r) => r.detail[id]).length === 1),
    pairwiseExactAnswerAgreement: exactAgreeTasks / cells,
    pairwiseCellCounts: { bothCorrect, bothWrong, discordant, total: cells },
  };
}
out.deltaMeanQ = out.arms.method.meanQ - out.arms.clone.meanQ;
out.deltaExactAgreement = out.arms.method.pairwiseExactAnswerAgreement - out.arms.clone.pairwiseExactAnswerAgreement;
out.methodDiversitySignal = out.deltaExactAgreement <= -0.25 && out.arms.method.unionSolved.length > out.arms.clone.unionSolved.length;
out.methodQualitySignal = out.deltaMeanQ >= 0.25;
writeFileSync(join(HERE, 'pilot04-analysis.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
