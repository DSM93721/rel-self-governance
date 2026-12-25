#!/usr/bin/env node
// No-LLM admission checks for C06B-CL01-02 settled-only option.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as control from '../../dsh-superop/lib/control/index.js';
import * as blackboard from '../../dsh-superop/lib/blackboard/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const TMP = join(WS, '_scratch', 'c06b-control-loop-02', 'config-test');
const RESULT = join(HERE, 'config-test-result-02.json');
const checks = [];
const check = (name, fn) => {
  try { fn(); checks.push({ name, ok: true }); console.log('PASS', name); }
  catch (e) { checks.push({ name, ok: false, error: String(e?.message || e) }); console.log('FAIL', name, e?.message || e); }
};
const fixture = () => {
  const tools = [], listeners = [];
  return {
    tools, listeners,
    ctx: {
      tools: { register(t) { tools.push(t); } },
      on(name, fn) { listeners.push({ name, fn }); },
      agents: { get() { return null; } },
      subagents: { rootOf() { return null; } },
    },
  };
};
const defaultOff = (id) => {
  const lines = readFileSync(join(WS, 'dsh-superop', 'cordis.patch.yml'), 'utf8').split(/\r?\n/);
  const i = lines.findIndex((l) => l.includes(`- id: ${id}`));
  return i >= 0 && lines.slice(i + 1, i + 6).some((l) => /^\s*enabled:\s*false\s*$/.test(l));
};
async function rowRun(settledOnly) {
  const dir = join(TMP, settledOnly === undefined ? 'settled-unset' : settledOnly ? 'settled-true' : 'settled-false');
  mkdirSync(dir, { recursive: true });
  const f = fixture();
  const alarmLog = join(dir, 'alarm.jsonl');
  const treeLog = alarmLog + '.tree.jsonl';
  const saved = process.env.C04B_TREE_SETTLED_ONLY;
  await control.apply(f.ctx, {
    enabled: true, cap: 10, taskId: 'cfg-02', alarmLog,
    ...(settledOnly === undefined ? {} : { settledOnly }),
  });
  const restored = process.env.C04B_TREE_SETTLED_ONLY === saved;
  for (const l of f.listeners.filter((x) => x.name === 'session/event')) {
    await l.fn({ id: 'root-1', header: {} }, { type: 'assistant/message', seq: 1, data: { step: 1, turn: 1, usage: { totalTokens: 5 } } });
    await l.fn({ id: 'child-a', header: { origin: 'subagent', parentSession: 'root-1' } }, { type: 'assistant/message', seq: 2, data: { step: 1, turn: 1, usage: { totalTokens: 6 } } });
  }
  let decision = { kind: 'enter', messages: [] };
  for (const l of f.listeners.filter((x) => x.name === 'agent/pre-step')) {
    decision = await l.fn({ agent: { id: 'root-1', session: { id: 'root-1', header: {} } }, step: 2, turn: 1 }, async () => decision);
  }
  const treeRows = existsSync(treeLog) ? readFileSync(treeLog, 'utf8') : '';
  const alarmRows = existsSync(alarmLog) ? readFileSync(alarmLog, 'utf8') : '';
  return { f, decision, treeRows, alarmRows, restored };
}

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
check('default bundle keeps tool-control and tool-blackboard enabled:false', () => {
  assert.equal(defaultOff('tool-control'), true);
  assert.equal(defaultOff('tool-blackboard'), true);
});
const off = fixture();
await control.apply(off.ctx, { enabled: false });
await blackboard.apply(off.ctx, { enabled: false });
check('both disabled rows register zero tools and zero listeners', () => {
  assert.equal(off.tools.length, 0);
  assert.equal(off.listeners.length, 0);
});
const plain = await rowRun(undefined);
const falseRun = await rowRun(false);
const trueRun = await rowRun(true);
check('default/unset settledOnly keeps first-cross alert (no defer) and injects at once', () => {
  assert.equal(plain.decision.messages.length, 1);
  assert.equal(plain.treeRows.includes('"kind":"tree.defer"'), false);
  assert.equal(plain.alarmRows.includes('"kind":"alarm"'), true);
});
check('settledOnly:false keeps first-cross behavior; true defers while child active', () => {
  assert.equal(falseRun.decision.messages.length, 1);
  assert.equal(falseRun.treeRows.includes('"kind":"tree.defer"'), false);
  assert.equal(trueRun.decision.messages.length, 0);
  assert.equal(trueRun.treeRows.includes('"kind":"tree.defer"'), true);
  assert.equal(trueRun.alarmRows.includes('"kind":"alarm"'), false);
});
check('enabled rows register the same tools/listeners and restore env', () => {
  for (const run of [plain, falseRun, trueRun]) {
    assert.equal(run.restored, true);
    assert.deepEqual(run.f.tools.map((t) => t.name).sort(), ['alarm_ack', 'alarm_emit']);
    assert.equal(run.f.listeners.length, 2);
  }
});
check('only control registers, not blackboard tools', () => assert.equal(plain.f.tools.some((t) => t.name === 'claim_task'), false));

const pass = checks.every((c) => c.ok);
writeFileSync(RESULT, JSON.stringify({ schema: 'c06b.control-loop-02.config-test/v1', at: new Date().toISOString(), pass, checks }, null, 2) + '\n');
console.log(pass ? 'PASS all config checks' : 'FAIL config checks');
process.exit(pass ? 0 : 1);
