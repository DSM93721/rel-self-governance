import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { apply } from './index.js';

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'c04b-t2-'));
  const A = join(dir, 'a.json');
  const B = join(dir, 'b.json');
  process.env.C04B_T2_MONITOR = '1';
  process.env.C04B_T2_A = A;
  process.env.C04B_T2_B = B;
  process.env.C04B_T2_FIELD = 'price';
  process.env.C04B_TASK_ID = 't2-unit';
  process.env.ALARM_EMIT_LOG = join(dir, 'alarms.jsonl');
  process.env.C04B_T2_LOG = join(dir, 't2log.jsonl');
  process.env.C04B_INJECT_LOG = join(dir, 'inject.jsonl');
  const handlers = [];
  const ctx = { on(name, fn) { if (name === 'agent/pre-step') handlers.push(fn); } };
  return { dir, A, B, handlers, ctx };
}
const cleanup = (dir) => {
  for (const k of ['C04B_T2_MONITOR', 'C04B_T2_A', 'C04B_T2_B', 'C04B_T2_FIELD', 'C04B_TASK_ID', 'ALARM_EMIT_LOG', 'C04B_T2_LOG', 'C04B_INJECT_LOG']) delete process.env[k];
  rmSync(dir, { recursive: true, force: true });
};

test('T2 emits once on conflicting authoritative sources and injects next step', async () => {
  const { dir, A, B, handlers, ctx } = setup();
  try {
    writeFileSync(A, JSON.stringify({ price: 100, authoritative: true }));
    writeFileSync(B, JSON.stringify({ price: 120, authoritative: true }));
    await apply(ctx);
    const pre = handlers[0];
    const d1 = await pre({ agent: { id: 'root-1' }, turn: 1, step: 1 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d1.messages.length, 1);
    assert.match(d1.messages[0].content[0].text, /^C04A ALARM id=SOURCE_CONTRADICTION:t2-unit:1:/);
    const alarms = readFileSync(process.env.ALARM_EMIT_LOG, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
    assert.equal(alarms.length, 1);
    assert.equal(alarms[0].type, 'SOURCE_CONTRADICTION');
    assert.deepEqual(alarms[0].measured, { sourceA: 100, sourceB: 120 });
    const inj = readFileSync(process.env.C04B_INJECT_LOG, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
    assert.equal(inj.length, 1);
    const d2 = await pre({ agent: { id: 'root-1' }, turn: 1, step: 2 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d2.messages.length, 0); // emitted once
  } finally { cleanup(dir); }
});

test('T2 decoys: equal values or invalidated source do not emit', async () => {
  const { dir, A, B, handlers, ctx } = setup();
  try {
    writeFileSync(A, JSON.stringify({ price: 100, authoritative: true }));
    writeFileSync(B, JSON.stringify({ price: 100, authoritative: true }));
    await apply(ctx);
    const pre = handlers[0];
    let d = await pre({ agent: { id: 'root-1' }, turn: 1, step: 1 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d.messages.length, 0);
    writeFileSync(B, JSON.stringify({ price: 120, authoritative: true, invalidated: true }));
    d = await pre({ agent: { id: 'root-1' }, turn: 1, step: 2 }, async () => ({ kind: 'enter', messages: [] }));
    assert.equal(d.messages.length, 0);
    const logs = readFileSync(process.env.C04B_T2_LOG, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
    assert.deepEqual(logs.map((x) => x.conflict), [false, false]);
    assert.equal(logs.every((x) => x.emitted === false), true);
  } finally { cleanup(dir); }
});
