#!/usr/bin/env node
// C03a reliability: select 12 of 24 anon H2 designs by frozen hash, build blind bundle.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const FRAME = join(WS, 'research-cybernetics-next', 'h2', 'grading');
const SEED = '20261225';
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

const frame = [];
for (let i = 1; i <= 24; i++) {
  const sourceId = 'anon-' + String(i).padStart(2, '0');
  const path = join(FRAME, sourceId + '.md');
  frame.push({ sourceId, path, key: sha(`${SEED}|${sourceId}`) });
}
const chosen = frame.sort((a, b) => a.key.localeCompare(b.key)).slice(0, 12);
const items = chosen.map((c, i) => {
  const text = readFileSync(c.path, 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, '');
  const lines = text.split('\n');
  return {
    id: 'A' + String(i + 1).padStart(2, '0'),
    sourceId: c.sourceId,
    key: c.key,
    sha256: sha(text),
    lines,
  };
});

const rubric = [
  'RUBRIC (C03a v0.1; rate each slot independently):',
  '- S 系统：1 = 点名受调节对象与接口边界（不是“AI/系统”泛称）；0 = 缺失/只有泛称/与本案无关；UNKNOWN = 材料不足无法判断。',
  '- D 扰动：1 = ≥2 条与事故/目标偏离相连的具名扰动；0 = 少于两条或只有空泛“出错”；UNKNOWN = 材料不足。',
  '- G 目标/必需变量：1 = ≥2 个可测必需变量或阈值（含失败判据方向）；0 = 缺失或不可测；UNKNOWN = 材料不足。',
  '- R 调节器：1 = 具名调节器 + 具体动作 + 权限/触发条件（如 post-execute 拦截、条件写、升级）；0 = 缺失/仅说“监督”；UNKNOWN = 材料不足。',
  '- M 模型：1 = R 实际使用的表示（字段/状态机/版本账本/依赖图/预测关系）+ 粒度；只列原始日志/告警 ⇒ 0；UNKNOWN = 材料不足。',
  '- O 观察者/归属：1 = 写明观察者、粒度与归属（谁把 M 归给 R；内置或外部解释）；0 = 未声明或缺任一；UNKNOWN = 材料不足/不适用。O 未声明记 0（不强制 UNKNOWN）。',
  '- T 测试：1 = 可失败的干预/回放（扰动、重放、阈值、接受判据）并指出被测量；0 = 缺失或仅口号；UNKNOWN = 材料不足/对体裁不适用。',
  'General: 1 only if the text has concrete, checkable, case-bound content meeting the threshold. 0 if there is enough text and the slot is missing, slogan-like, or irrelevant. UNKNOWN only for invalid/truncated material or genre inapplicability; do not turn missing content into UNKNOWN when the document is complete. Naming GRT earns no credit. Do not infer facts not written in the artifact.',
].join('\n');

const docs = items.map((it) => [
  `=== ITEM ${it.id} ===`,
  ...it.lines.map((line, i) => `L${String(i + 1).padStart(2, '0')}: ${line}`),
].join('\n')).join('\n\n');

const prompt = [
  'You are an independent blinded reviewer for a measurement-reliability study.',
  'Rate 12 anonymized design artifacts with the 7-slot rubric below. Do not use web/tools; judge only from the shown text. Do not assume other ratings.',
  '',
  rubric,
  '',
  'Artifacts:',
  docs,
  '',
  'Output ONLY one JSON object with this exact shape (no markdown, no explanation):',
  '{"items":[{"id":"A01","slots":{"S":{"score":1,"evidence":"L02 ..."},"D":{"score":0,"evidence":"..."},"G":{"score":1,"evidence":"..."},"R":{"score":1,"evidence":"..."},"M":{"score":1,"evidence":"..."},"O":{"score":0,"evidence":"..."},"T":{"score":1,"evidence":"..."}}}, ...]}',
  'Every item A01..A12 and every slot S,D,G,R,M,O,T must be present. score must be 1, 0, or the string "UNKNOWN". evidence must be <=1 sentence and cite one or more Lnn line numbers from that item. Be strict and consistent with the rubric.',
].join('\n');

mkdirSync(HERE, { recursive: true });
writeFileSync(join(HERE, 'sample.json'), JSON.stringify({
  seed: SEED, frameSize: 24, n: 12,
  method: 'sort sha256(seed|sourceId) ascending, take 12; assigned A01..A12 in that order',
  sample: items.map(({ id, sourceId, key, sha256, lines }) => ({ id, sourceId, key, sha256, lines: lines.length })),
}, null, 2) + '\n');
writeFileSync(join(HERE, 'bundle.json'), JSON.stringify({ rubric, items }, null, 2) + '\n');
writeFileSync(join(HERE, 'rater-prompt.txt'), prompt);
console.log(JSON.stringify({ n: items.length, promptChars: prompt.length, mapping: items.map((x) => `${x.id}=${x.sourceId}`) }, null, 2));
