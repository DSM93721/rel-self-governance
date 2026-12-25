#!/usr/bin/env node
// No-LLM admission check for C06B-CL01. It does not create a model session.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as control from '../../dsh-superop/lib/control/index.js';
import * as blackboard from '../../dsh-superop/lib/blackboard/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const TMP = join(WS, '_scratch', 'c06b-control-loop', 'config-test');
const RESULT = join(HERE, 'config-test-result.json');
const checks = [];
const check = (name, fn) => {
  try { fn(); checks.push({ name, ok: true }); console.log('PASS', name); }
  catch (e) { checks.push({ name, ok: false, error: String(e?.message || e) }); console.log('FAIL', name, e?.message || e); }
};
const fakeCtx = () => {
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
const blockHasEnabledFalse = (id) => {
  const lines = readFileSync(join(WS, 'dsh-superop', 'cordis.patch.yml'), 'utf8').split(/\r?\n/);
  const i = lines.findIndex((l) => l.includes(`- id: ${id}`));
  return i >= 0 && lines.slice(i + 1, i + 6).some((l) => /^\s*enabled:\s*false\s*$/.test(l));
};

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

check('default bundle keeps tool-control enabled:false', () => assert.equal(blockHasEnabledFalse('tool-control'), true));
check('default bundle keeps tool-blackboard enabled:false', () => assert.equal(blockHasEnabledFalse('tool-blackboard'), true));

const off = fakeCtx();
await control.apply(off.ctx, { enabled: false, cap: 1, alarmLog: join(TMP, 'off-alarm.jsonl') });
await blackboard.apply(off.ctx, { enabled: false, dir: join(TMP, 'off-board') });
check('both disabled rows register zero tools and zero listeners', () => {
  assert.equal(off.tools.length, 0);
  assert.equal(off.listeners.length, 0);
});

const boardDir = join(TMP, 'board');
const onBoard = fakeCtx();
await blackboard.apply(onBoard.ctx, { enabled: true, dir: boardDir, tasks: ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'] });
check('enabled blackboard registers the five board tools', () => {
  const names = onBoard.tools.map((t) => t.name).sort();
  assert.deepEqual(names, ['board_list', 'board_note_read', 'board_note_write', 'claim_task', 'complete_task']);
});
const claimTool = onBoard.tools.find((t) => t.name === 'claim_task');
const completeTool = onBoard.tools.find((t) => t.name === 'complete_task');
const who = { agent: { session: { id: 'config-test-agent' } } };
const claimed = await claimTool.execute({ taskId: 'T01' }, who);
const completed = await completeTool.execute({ taskId: 'T01' }, who);
check('enabled board executes claim then owner-only complete', () => {
  assert.equal(claimed.ok, true);
  assert.equal(completed.ok, true);
  assert.equal(completed.completion.agent, 'config-test-agent');
});
const dup = await completeTool.execute({ taskId: 'T01' }, who);
check('enabled board rejects duplicate completion', () => {
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already-completed');
});

const onControl = fakeCtx();
const oldCap = process.env.C04B_BUDGET_CAP;
const oldTree = process.env.C04B_TREE_MONITOR;
process.env.C04B_BUDGET_CAP = 'sentinel-cap';
process.env.C04B_TREE_MONITOR = 'sentinel-tree';
const controlDir = join(TMP, 'control');
await control.apply(onControl.ctx, {
  enabled: true, cap: 60000, taskId: 'config-test',
  alarmLog: join(controlDir, 'alarm.jsonl'), treeLog: join(controlDir, 'tree.jsonl'),
  injectLog: join(controlDir, 'inject.jsonl'), stateFile: join(controlDir, 'state.json'),
});
const restored = process.env.C04B_BUDGET_CAP === 'sentinel-cap' && process.env.C04B_TREE_MONITOR === 'sentinel-tree';
if (oldCap === undefined) delete process.env.C04B_BUDGET_CAP; else process.env.C04B_BUDGET_CAP = oldCap;
if (oldTree === undefined) delete process.env.C04B_TREE_MONITOR; else process.env.C04B_TREE_MONITOR = oldTree;
check('enabled control registers alarm tools and two tree-monitor listeners', () => {
  assert.deepEqual(onControl.tools.map((t) => t.name).sort(), ['alarm_ack', 'alarm_emit']);
  assert.equal(onControl.listeners.length, 2);
  assert.deepEqual(onControl.listeners.map((l) => l.name).sort(), ['agent/pre-step', 'session/event']);
});
check('control config leaves no leaked process env override', () => assert.equal(restored, true));
check('enabled control does not register blackboard tools', () => {
  assert.equal(onControl.tools.some((t) => t.name === 'claim_task' || t.name === 'complete_task'), false);
});

const pass = checks.every((c) => c.ok);
writeFileSync(RESULT, JSON.stringify({
  schema: 'c06b.control-loop.config-test/v1', at: new Date().toISOString(), pass, checks,
}, null, 2) + '\n');
console.log(pass ? 'PASS all config checks' : 'FAIL config checks');
process.exit(pass ? 0 : 1);
