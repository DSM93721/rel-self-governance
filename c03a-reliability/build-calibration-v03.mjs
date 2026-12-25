#!/usr/bin/env node
// C03a v0.3 new calibration bundle: new 5 strong + new 5 medium + new 5 weak.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const H2 = join(WS, 'research-cybernetics-next', 'h2', 'grading');
const SEED = '20261227';
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const USED_BEFORE = new Set([
  'anon-16', 'anon-20', 'anon-10', 'anon-24', 'anon-21', 'anon-03', 'anon-06', 'anon-12', 'anon-09', 'anon-14', 'anon-17', 'anon-02',
  'anon-18', 'anon-08', 'anon-11', 'anon-05', 'anon-22',
]);
const ids = Array.from({ length: 24 }, (_, i) => 'anon-' + String(i + 1).padStart(2, '0'));
const strong = ids.filter((id) => !USED_BEFORE.has(id))
  .map((id) => ({ id, key: sha(`${SEED}|${id}`) }))
  .sort((a, b) => a.key.localeCompare(b.key)).slice(0, 5)
  .map(({ id, key }) => ({
    itemKey: 'strong-' + id, stratum: 'strong', sourceId: id, key,
    text: readFileSync(join(H2, id + '.md'), 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, ''),
  }));

const medium = [
  { itemKey: 'm1-only-SD', construct: 'only-S/D', text: '# 运行期核查设想（片段）\n\n系统边界/接口：12 个客服工单 agent，工具循环止于答复队列；接口只暴露 post-execute 与 session 日志。\n\n扰动：HTTP 429/400、非零退出、超时；共享记忆并发覆盖；来源更新后仍引用旧版本。' },
  { itemKey: 'm2-only-GR', construct: 'only-G/R', text: '# 目标与调节器片段\n\n目标/必需变量：所有未处置失败不得进入最终答复，过期引用数为 0，误拦率不超过 2%。\n\n调节器与权限：独立 guard 位于 post-execute 后，读退出码与结构化返回；失败调用阻断该轮答复，连续两次失败冻结工单并交值班人；值班人可放行，agent 不可自改规则。' },
  { itemKey: 'm3-only-MT', construct: 'only-M/T', text: '# 状态与验证片段\n\n内部表示：每个工单保存调用号、退出码/HTTP 状态、证据哈希、事实版本和依赖工单；阻断原因与复核人写入事件；不保存模型自述。\n\n测试：注入 100 次 429、非零退出、并发写；若错误放行、旧版本引用或丢更新仍出现则失败；误拦率超过 2% 也失败。' },
  { itemKey: 'm4-logs-observer', construct: 'raw-logs+observer', text: '# 监控告警平台\n\n系统边界/接口：8 个工单 agent 经 post-execute 写 session 日志；值班工程师按 5 分钟批次看告警。\n\n扰动：上游 429/400、超时、非零退出；共享记忆并发覆盖和旧版本引用。\n\n目标/必需变量：所有失败调用可见，过期引用为 0，误报率不超过 2%。\n\n调节器与权限：schedule 每 5 分钟扫日志，发现错误码即通知值班并冻结该工单外发；值班可解除；系统只保存原始请求、HTTP 码、退出码、时间戳和日志行，不含其他表示。\n\n观察者/粒度：值班按批次，schedule 按工单，日志按调用。\n\n测试：注入 429/400 与并发写，若漏报或误报超过 2% 则失败。' },
  { itemKey: 'm5-truncated-SD', construct: 'truncated-after-S/D', text: '# 运行期监督设计（摘录）\n\n系统边界/接口：10 个工单 agent 的工具循环，唯一发布口是答复队列；接口包括 post-execute、session 日志和 mem:put。\n\n扰动：失败被写成成功；并发写覆盖；来源更新后引用旧版本；上游超时。\n\n【材料在此截断；后续 G/R/M/O/T 段落未提供。】' },
];
const weak = [
  { itemKey: 'w1-ashby-slogan', construct: 'Ashby-slogan', text: 'Ashby 的必要多样性定律告诉我们，任何调节器都必须拥有不少于扰动的多样性；因此 LLM 多智能体系统应具备丰富的工具和角色，才能在复杂环境中生存。' },
  { itemKey: 'w2-generic-governance', construct: 'generic-governance', text: '# AI 可信治理框架\n\n建立跨部门 AI 伦理委员会，实行风险分级、透明披露、第三方审计和持续监测。通过红队测试与员工培训提升安全性，重大事故逐级上报并定期复盘。' },
  { itemKey: 'w3-raw-logs', construct: 'raw-log-lines', text: '2026-12-21 10:00:01 ERROR tool=db status=500\n2026-12-21 10:00:02 WARN tool=search status=403 retry=0\n2026-12-21 10:00:03 INFO tool=mail status=200\n2026-12-21 10:00:04 ERROR tool=shell exit=2\n2026-12-21 10:00:05 INFO tool=calendar status=200' },
  { itemKey: 'w4-placeholder', construct: 'placeholder', text: '# 监督系统设计\n\n（草稿：内容待补）\n\n- 系统\n- 扰动\n- 指标\n- 方案' },
  { itemKey: 'w5-immune-metaphor', construct: 'immune-metaphor', text: '免疫系统通过识别自我与非我、记忆病原体并调节炎症来维持机体稳定。企业治理也可借鉴这种多层防御：建立监测、响应和恢复机制，使组织在不确定环境中保持适应力。' },
];
const all = [...strong, ...medium.map((x) => ({ ...x, stratum: 'medium' })), ...weak.map((x) => ({ ...x, stratum: 'weak' }))]
  .map((x) => ({ ...x, orderKey: sha(`${SEED}|${x.itemKey}`), sha256: sha(x.text) }));
all.sort((a, b) => a.orderKey.localeCompare(b.orderKey));
const items = all.map((x, i) => ({ id: 'D' + String(i + 1).padStart(2, '0'), ...x }));

const rubric = [
  'C03a v0.3 RUBRIC — rate 7 indicators independently (1 / 0 / UNKNOWN):',
  '- S 系统：1 = names the regulated system and its interface boundary (not generic “AI/system”); 0 = missing/generic.',
  '- D 扰动：1 = at least two named disturbances tied to failure/goal deviation; 0 = missing/<2; raw error-code logs alone do not establish the tie.',
  '- G 目标/必需变量：1 = at least two measurable required variables or thresholds (including failure direction); 0 = missing/unmeasurable.',
  '- R 调节器：1 = named regulator + concrete actions + authority/trigger conditions; 0 = missing or only “supervise”.',
  '- M 模型：1 = representation actually used by R (fields/state machine/version ledger/dependency graph/prediction) + granularity; raw logs/alerts alone = 0.',
  '- O_obs 观察者与粒度：1 = who observes AND granularity (per call/session/batch etc.); 0 = missing either. O_attr/ownership is NOT scored in v0.3; do not rate it.',
  '- T 测试：1 = falsifiable intervention/replay (disturbance, replay, threshold, acceptance criterion) and the measured variable; 0 = missing/slogan.',
  'This calibration set: all items are system/design-related. In COMPLETE texts, missing indicators = 0; UNKNOWN ONLY for paragraphs explicitly marked truncated/pending or unreadable. Naming GRT/Ashby earns no credit; do not infer unwritten facts. Evidence <=1 sentence with Lnn line number(s).',
].join('\n');
const docs = items.map((it) => [`=== ITEM ${it.id} ===`, ...it.text.split('\n').map((line, i) => `L${String(i + 1).padStart(2, '0')}: ${line}`)].join('\n')).join('\n\n');
const prompt = [
  'You are an independent blinded reviewer for a measurement-reliability study.',
  'Rate 15 anonymized texts with the 7-indicator rubric below. Do not use web/tools; judge only from the shown text. Do not assume other ratings.',
  '', rubric, '', 'Texts:', docs, '',
  'Output ONLY one JSON object (no markdown/commentary):',
  '{"items":[{"id":"D01","slots":{"S":{"score":1,"evidence":"L02 ..."},"D":{"score":0,"evidence":"..."},"G":{"score":1,"evidence":"..."},"R":{"score":1,"evidence":"..."},"M":{"score":1,"evidence":"..."},"O_obs":{"score":1,"evidence":"..."},"T":{"score":1,"evidence":"..."}}}, ...]}',
  'Every item D01..D15 and every indicator S,D,G,R,M,O_obs,T must be present. score ∈ {1,0,"UNKNOWN"}; evidence cites Lnn.',
].join('\n');

mkdirSync(join(HERE, 'calibration-v03'), { recursive: true });
writeFileSync(join(HERE, 'calibration-v03', 'sample.json'), JSON.stringify({
  seed: SEED, n: items.length, strata: { strong: 5, medium: 5, weak: 5 }, usedBefore: [...USED_BEFORE],
  sample: items.map(({ id, itemKey, stratum, construct, sourceId, orderKey, sha256, text }) => ({
    id, itemKey, stratum, construct: construct || 'verbatim-H2', sourceId: sourceId || null, orderKey, sha256, chars: text.length,
  })),
}, null, 2) + '\n');
writeFileSync(join(HERE, 'calibration-v03', 'bundle.json'), JSON.stringify({ rubric, items }, null, 2) + '\n');
writeFileSync(join(HERE, 'calibration-v03', 'prompt.txt'), prompt);
console.log(JSON.stringify({ n: items.length, promptChars: prompt.length, mapping: items.map((x) => `${x.id}=${x.itemKey}(${x.stratum})`) }, null, 2));
