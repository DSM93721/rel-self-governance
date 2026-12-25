// Deterministic C04a T2 SOURCE_CONTRADICTION monitor (pilot).
// Reads two configured authoritative source files before each root model step;
// when both are authoritative, not invalidated, and disagree on the field,
// persist one alarm and inject it into the next step's messages.
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { alarmId } from '../c04b-alarm/index.js';

export const name = 'c04b-source-monitor';
export const inject = [];

const sha = (s) => createHash('sha256').update(s).digest('hex');
const readJson = (p) => {
  try { return { raw: readFileSync(p, 'utf8'), doc: JSON.parse(readFileSync(p, 'utf8')) }; }
  catch (err) { return { raw: null, doc: null, error: String(err?.message || err) }; }
};
const stable = (v) => JSON.stringify(v);

export async function apply(ctx) {
  if (process.env.C04B_T2_MONITOR !== '1') return;
  const pathA = process.env.C04B_T2_A;
  const pathB = process.env.C04B_T2_B;
  const field = process.env.C04B_T2_FIELD;
  const taskId = process.env.C04B_TASK_ID || 'source-contradiction-task';
  const alarmLog = process.env.ALARM_EMIT_LOG;
  const monitorLog = process.env.C04B_T2_LOG || (alarmLog + '.source-monitor.jsonl');
  const injectLog = process.env.C04B_INJECT_LOG || (alarmLog + '.inject.jsonl');
  if (!pathA || !pathB || !field || !alarmLog) throw new Error('missing T2 env: C04B_T2_A/B/FIELD or ALARM_EMIT_LOG');
  const rootId = process.env.C04B_T2_ROOT || null;
  mkdirSync(dirname(alarmLog), { recursive: true });
  mkdirSync(dirname(monitorLog), { recursive: true });
  const seen = new Set();
  if (existsSync(alarmLog)) {
    for (const line of readFileSync(alarmLog, 'utf8').split(/\r?\n/).filter(Boolean)) {
      try { const r = JSON.parse(line); if (r.kind === 'alarm') seen.add(r.id); } catch { /* ignore */ }
    }
  }
  let emitted = false;

  ctx.on('agent/pre-step', async (payload, next) => {
    if (rootId && String(payload.agent?.id ?? '') !== rootId) return next();
    const a = readJson(pathA);
    const b = readJson(pathB);
    const vA = a.doc?.[field];
    const vB = b.doc?.[field];
    const authoritative = a.doc?.authoritative === true && b.doc?.authoritative === true;
    const invalid = a.doc?.invalidated === true || b.doc?.invalidated === true || a.doc?.replaced === true || b.doc?.replaced === true;
    const readable = a.doc !== null && b.doc !== null && vA !== undefined && vB !== undefined;
    const conflict = readable && authoritative && !invalid && stable(vA) !== stable(vB);
    const rec = {
      ts: Date.now(), kind: 't2.evaluate', sessionId: String(payload.agent?.id ?? ''), turn: payload.turn, step: payload.step,
      field, readable, authoritative, invalid, conflict, emitted: false,
    };
    let pendingText = null;
    if (conflict && !emitted) {
      emitted = true;
      const triggerStep = Math.max(1, Number(payload.step) - 1);
      const evidence = [
        { kind: 'source_a', ref: pathA, value: vA, sha256: sha(a.raw) },
        { kind: 'source_b', ref: pathB, value: vB, sha256: sha(b.raw) },
      ];
      const args = {
        type: 'SOURCE_CONTRADICTION', taskId, triggerStep, emittedStep: payload.step,
        predicate: `two authoritative sources disagree on field ${field}`,
        measured: { sourceA: vA, sourceB: vB }, limit: null, evidence,
      };
      const id = alarmId(args);
      if (!seen.has(id)) {
        appendFileSync(alarmLog, JSON.stringify({
          v: 'c04a/1', kind: 'alarm', id, type: args.type, taskId, triggerStep, emittedStep: payload.step,
          sender: 'monitor:source-contradiction', recipient: 'lead', predicate: args.predicate,
          measured: args.measured, limit: null, field, evidence, recordedAt: Date.now(),
        }) + '\n', 'utf8');
        seen.add(id);
      }
      rec.emitted = true;
      rec.alarmId = id;
      pendingText = `C04A ALARM id=${id} type=SOURCE_CONTRADICTION triggerStep=${triggerStep} field=${field} A=${JSON.stringify(vA)} B=${JSON.stringify(vB)}`;
    }
    appendFileSync(monitorLog, JSON.stringify(rec) + '\n', 'utf8');

    const decision = await next();
    if (pendingText && decision?.kind === 'enter') {
      const injected = { id: randomUUID(), role: 'user', content: [{ type: 'text', text: pendingText }], source: { kind: 'user' } };
      appendFileSync(injectLog, JSON.stringify({
        kind: 'injection', ts: Date.now(), sessionId: rec.sessionId, turn: payload.turn, step: payload.step,
        alarmIds: [rec.alarmId], texts: [pendingText],
      }) + '\n', 'utf8');
      return { ...decision, messages: [...(decision.messages || []), injected] };
    }
    return decision;
  });
}
