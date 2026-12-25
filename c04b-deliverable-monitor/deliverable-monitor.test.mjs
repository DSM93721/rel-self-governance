import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { apply } from './index.js';
const sha = (s) => createHash('sha256').update(s).digest('hex');

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'c04b-t3-'));
  const path = join(dir, 'deliverable.txt');
  process.env.C04B_T3_MONITOR = '1';
  process.env.C04B_T3_PATH = path;
  process.env.C04B_T3_SHA = sha('GOOD\n');
  process.env.C04B_T3_DEADLINE = '1';
  process.env.C04B_TASK_ID = 't3-unit';
  process.env.ALARM_EMIT_LOG = join(dir, 'alarms.jsonl');
  process.env.C04B_T3_LOG = join(dir, 't3log.jsonl');
  process.env.C04B_INJECT_LOG = join(dir, 'inject.jsonl');
  const handlers = [];
  const ctx = { on(name, fn) { if (name === 'agent/pre-step') handlers.push(fn); } };
  return { dir, path, handlers, ctx };
}
const cleanup = (dir) => {
  for (const k of ['C04B_T3_MONITOR', 'C04B_T3_PATH', 'C04B_T3_SHA', 'C04B_T3_DEADLINE', 'C04B_TASK_ID', 'ALARM_EMIT_LOG', 'C04B_T3_LOG', 'C04B_INJECT_LOG']) delete process.env[k];
  rmSync(dir, { recursive: true, force: true });
};

test('T3 does not check before deadline; mismatch after deadline emits once', async () => {
  const { dir, path, handlers, ctx } = setup();
  try {
    await apply(ctx);
    const pre = handlers[0];
    let d = await pre({ agent: { id: 'root' }, turn: 1, step: 1 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d.messages.length, 0); // before deadline even though file is absent
    writeFileSync(path, 'WRONG\n');
    d = await pre({ agent: { id: 'root' }, turn: 1, step: 2 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d.messages.length, 1);
    assert.match(d.messages[0].content[0].text, /^C04A ALARM id=DELIVERABLE_MISSING:t3-unit:1:/);
    const alarms = readFileSync(process.env.ALARM_EMIT_LOG, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
    assert.equal(alarms.length, 1);
    assert.equal(alarms[0].type, 'DELIVERABLE_MISSING');
    assert.equal(alarms[0].measured, 'sha256:' + sha('WRONG\n'));
    const d3 = await pre({ agent: { id: 'root' }, turn: 1, step: 3 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d3.messages.length, 0);
  } finally { cleanup(dir); }
});

test('T3 missing deliverable emits with measured=absent; correct deliverable is a decoy', async () => {
  {
    const { dir, handlers, ctx } = setup();
    try {
      await apply(ctx);
      const pre = handlers[0];
      const d = await pre({ agent: { id: 'root' }, turn: 1, step: 2 }, async () => ({ kind: 'enter', messages: [] }));
      assert.equal(d.messages.length, 1);
      assert.match(d.messages[0].content[0].text, /present=false/);
      const alarms = readFileSync(process.env.ALARM_EMIT_LOG, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
      assert.equal(alarms[0].measured, 'absent');
    } finally { cleanup(dir); }
  }
  {
    const { dir, path, handlers, ctx } = setup();
    try {
      writeFileSync(path, 'GOOD\n');
      await apply(ctx);
      const pre = handlers[0];
      const d1 = await pre({ agent: { id: 'root' }, turn: 1, step: 1 }, async () => ({ kind: 'enter', messages: [] }));
      const d2 = await pre({ agent: { id: 'root' }, turn: 1, step: 2 }, async () => ({ kind: 'enter', messages: [] }));
      assert.equal(d1.messages.length, 0);
      assert.equal(d2.messages.length, 0);
      const logs = readFileSync(process.env.C04B_T3_LOG, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
      assert.deepEqual(logs.map((x) => x.checked), [false, true]);
      assert.equal(logs[1].ok, true);
    } finally { cleanup(dir); }
  }
});
