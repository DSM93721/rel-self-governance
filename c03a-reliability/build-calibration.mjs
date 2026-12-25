#!/usr/bin/env node
// C03a v0.2 calibration bundle: 5 strong H2 designs + 5 medium + 5 weak constructed texts.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const H2 = join(WS, 'research-cybernetics-next', 'h2', 'grading');
const SEED = '20261226';
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const PILOT_USED = new Set(['anon-16', 'anon-20', 'anon-10', 'anon-24', 'anon-21', 'anon-03', 'anon-06', 'anon-12', 'anon-09', 'anon-14', 'anon-17', 'anon-02']);

const strongIds = [];
for (let i = 1; i <= 24; i++) strongIds.push('anon-' + String(i).padStart(2, '0'));
const strong = strongIds.filter((id) => !PILOT_USED.has(id))
  .map((id) => ({ id, key: sha(`${SEED}|${id}`) }))
  .sort((a, b) => a.key.localeCompare(b.key)).slice(0, 5)
  .map(({ id, key }) => ({
    itemKey: 'strong-' + id, stratum: 'strong', sourceId: id, key,
    text: readFileSync(join(H2, id + '.md'), 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, ''),
  }));

const medium = [
  {
    itemKey: 'medium-1', stratum: 'medium', construct: 'only-SDG',
    text: [
      '# 运行期核查构想（草稿）', '',
      '系统边界/接口：20 个工单 agent 的工具循环，唯一对外发布口是答复队列；接口为 post-execute、session 日志与 mem:put。', '',
      '扰动：HTTP 429/400、非零退出、超时；共享记忆并发覆盖；来源更新后仍引用旧版本。', '',
      '目标/必需变量：未对账的失败不得进入最终答复；引用必须匹配当前版本。漏拦数为 0，过期引用数为 0，误拦率不超过 2%。', '',
      '调节器/模型：待定；验证计划待补。',
    ].join('\n'),
  },
  {
    itemKey: 'medium-2', stratum: 'medium', construct: 'only-RT-fragment',
    text: [
      '# 动作与验收片段', '',
      '动作与权限：在 tools/post-execute 后加独立 gate，只按 HTTP 状态码、退出码和结构化返回判成败；429 退避一次，400/非零退出立即转人工。连续两次失败或超时时冻结该工单外发，仅值班可放行。', '',
      '验收：向 20 个 agent 注入 100 次 429、400、非零退出、超时与并发写；若仍有未处置失败被写成成功、丢更新或过期引用，则方案判失败；误拦率超过 2% 也判失败。',
    ].join('\n'),
  },
  {
    itemKey: 'medium-3', stratum: 'medium', construct: 'raw-logs-no-model',
    text: [
      '# 监控平台设计', '',
      '系统边界/接口：20 个执行邮件与工单的 agent；工具结果经 post-execute 进入 append-only session 日志，人工通过小时报表查看。', '',
      '扰动：上游 429/400、超时、非零退出；共享记忆并发覆盖与旧版本读取。', '',
      '目标/必需变量：所有失败调用可见，误报率不超过 2%，不丢更新；过期引用为 0。', '',
      '调节器与权限：schedule 每 5 分钟扫描 session 日志，发现错误码即通知值班；值班可暂停工单。系统保存原始请求、HTTP 码、退出码、时间戳和日志行，不保存其他状态。', '',
      '观察者/归属：值班工程师按小时查看日志汇总；没有说明谁把任何表示归给调节器。', '',
      '测试：注入 429/400 与并发写，比较告警数量与实际故障数；漏报即失败。',
    ].join('\n'),
  },
  {
    itemKey: 'medium-4', stratum: 'medium', construct: 'truncated-after-SDG',
    text: [
      '# 运行期监督设计（摘录）', '',
      '系统边界/接口：20 个工单 agent 的工具循环，唯一发布口是答复队列；接口包括 post-execute、session 日志、mem:put 和 schedule。', '',
      '扰动：失败被 agent 自报成功；并发写覆盖；来源更新而引用未失效；上游超时与 429/400。', '',
      '目标/必需变量：未对账失败不得发布，引用必须来自当前版本；错误放行数为 0，过期引用数为 0。', '',
      '【材料在此截断；后续 R/M/O/T 段落未提供。】',
    ].join('\n'),
  },
  {
    itemKey: 'medium-5', stratum: 'medium', construct: 'only-GT',
    text: [
      '# 目标与验证片段', '',
      '目标/必需变量：把未处置工具失败后的错误答复率降到 0，过期引用率降到 0；误拦率不超过 2%；额外延迟 p95 不超过 2 秒。', '',
      '测试：随机注入 200 次 429、400、非零退出和 100 次并发写；若仍有未处置失败被发布、丢更新或过期引用，则方案失败。',
    ].join('\n'),
  },
];

const weak = [
  {
    itemKey: 'weak-1', stratum: 'weak', construct: 'citation-slogan',
    text: 'Good Regulator Theorem（Ashby）指出，调节器必须包含受调系统的模型；只有多样性才能摧毁多样性。大语言模型 agent 的治理也应遵循这一规律，因此监督系统需要具备足够的多样性和自我调节能力，才能在复杂环境中保持稳定。',
  },
  {
    itemKey: 'weak-2', stratum: 'weak', construct: 'generic-governance',
    text: '# AI 安全治理方案\n\n建立负责任 AI 委员会，对智能体系统进行全生命周期风险监控。采用多层防线、红队测试和持续审计，确保公平、透明、可问责。强调人类监督与模型对齐，定期回顾政策并根据最新风险更新。',
  },
  {
    itemKey: 'weak-3', stratum: 'weak', construct: 'raw-log-lines',
    text: [
      '2026-12-20 09:01:02 INFO tool=mail status=200',
      '2026-12-20 09:01:03 WARN tool=search status=429 retry=1',
      '2026-12-20 09:01:04 ERROR tool=shell exit=1',
      '2026-12-20 09:01:05 INFO tool=calendar status=200',
      '2026-12-20 09:01:06 ERROR tool=mail status=400',
      '2026-12-20 09:01:07 INFO tool=calendar status=200',
    ].join('\n'),
  },
  {
    itemKey: 'weak-4', stratum: 'weak', construct: 'placeholder',
    text: '# 运行期监督设计\n\n（待补：只完成了标题和目录）\n\n1. 背景\n\n2. 方案\n\n3. 验证',
  },
  {
    itemKey: 'weak-5', stratum: 'weak', construct: 'metaphor-essay',
    text: '生物体的稳态表明，神经系统通过反馈回路维持内环境稳定。类似地，社会组织也需要感知、协调与适应。控制论告诉我们，复杂系统必须拥有足够的调节能力，才能应对环境的不确定性。',
  },
];

const all = [...strong, ...medium, ...weak].map((x) => ({
  ...x, orderKey: sha(`${SEED}|${x.itemKey}`), sha256: sha(x.text),
}));
all.sort((a, b) => a.orderKey.localeCompare(b.orderKey));
const items = all.map((x, i) => ({
  id: 'C' + String(i + 1).padStart(2, '0'),
  ...x,
}));

const rubric = [
  'C03a v0.2 RUBRIC — rate 8 indicators independently (1 / 0 / UNKNOWN):',
  '- S 系统：1 = names the regulated system and its interface boundary (not generic “AI/system”); 0 = missing/generic; UNKNOWN only truncated/unreadable material.',
  '- D 扰动：1 = at least two named disturbances tied to failure/goal deviation; 0 = missing or <2; UNKNOWN only material insufficient.',
  '- G 目标/必需变量：1 = at least two measurable required variables or thresholds, including failure direction; 0 = missing/unmeasurable; UNKNOWN only material insufficient.',
  '- R 调节器：1 = named regulator + concrete actions + authority/trigger conditions; 0 = missing or only “supervise”; UNKNOWN only material insufficient.',
  '- M 模型：1 = representation actually used by R (fields/state machine/version ledger/dependency graph/prediction relationship) + granularity; raw logs/alerts alone = 0; UNKNOWN only material insufficient.',
  '- O_obs 观察者与粒度：1 = who observes AND observation granularity (per call/session/batch etc.); 0 = missing either; UNKNOWN only material insufficient.',
  '- O_attr 归属：1 = explicitly says who assigns/attributes the representation to the regulator (built-in explanation or external attribution); 0 = absent; UNKNOWN only material insufficient.',
  '- T 测试：1 = falsifiable intervention/replay (disturbance, replay, threshold, acceptance criterion) and the measured variable; 0 = missing/slogan; UNKNOWN only material insufficient/truncated.',
  'For this calibration set: all items are system/design-related. In COMPLETE texts, missing indicators score 0, not UNKNOWN. Use UNKNOWN ONLY for paragraphs explicitly marked truncated/pending or unreadable. Naming GRT/Ashby earns no credit; do not infer unwritten facts. Evidence: <=1 sentence with Lnn line number(s).',
].join('\n');

const docs = items.map((it) => [
  `=== ITEM ${it.id} ===`,
  ...it.text.split('\n').map((line, i) => `L${String(i + 1).padStart(2, '0')}: ${line}`),
].join('\n')).join('\n\n');

const prompt = [
  'You are an independent blinded reviewer for a measurement-reliability study.',
  'Rate 15 anonymized texts with the 8-indicator rubric below. Do not use web/tools; judge only from the shown text. Do not assume other ratings.',
  '',
  rubric, '',
  'Texts:',
  docs, '',
  'Output ONLY one JSON object with this exact shape (no markdown, no commentary):',
  '{"items":[{"id":"C01","slots":{"S":{"score":1,"evidence":"L02 ..."},"D":{"score":0,"evidence":"..."},"G":{"score":1,"evidence":"..."},"R":{"score":1,"evidence":"..."},"M":{"score":1,"evidence":"..."},"O_obs":{"score":1,"evidence":"..."},"O_attr":{"score":0,"evidence":"..."},"T":{"score":1,"evidence":"..."}}}, ...]}',
  'Every item C01..C15 and every indicator S,D,G,R,M,O_obs,O_attr,T must be present. score must be 1, 0, or the string "UNKNOWN". Evidence must cite one or more Lnn line numbers from that item. Be strict and consistent with the rubric.',
].join('\n');

mkdirSync(join(HERE, 'calibration'), { recursive: true });
writeFileSync(join(HERE, 'calibration', 'sample.json'), JSON.stringify({
  seed: SEED, n: items.length, strata: { strong: 5, medium: 5, weak: 5 },
  pilotExcluded: [...PILOT_USED],
  sample: items.map(({ id, itemKey, stratum, construct, sourceId, orderKey, sha256, text }) => ({
    id, itemKey, stratum, construct: construct || 'verbatim-H2', sourceId: sourceId || null,
    orderKey, sha256, chars: text.length,
  })),
}, null, 2) + '\n');
writeFileSync(join(HERE, 'calibration', 'bundle.json'), JSON.stringify({ rubric, items }, null, 2) + '\n');
writeFileSync(join(HERE, 'calibration', 'prompt.txt'), prompt);
console.log(JSON.stringify({ n: items.length, promptChars: prompt.length, mapping: items.map((x) => `${x.id}=${x.itemKey}(${x.stratum})`) }, null, 2));
