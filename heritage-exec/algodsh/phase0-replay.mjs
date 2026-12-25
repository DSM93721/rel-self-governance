#!/usr/bin/env node
// ALGE-DSH Phase 0: deterministic offline replay over existing zstd session logs.
// No model calls, no profile changes, no publishing. The rule core is the same
// pure module intended for later plugin mounting.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';
import { AlgedonicMonitor } from '../../dsh-superop/lib/algedonic/rules.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const ROOTS = [
  'research-self-governance/c04b-tree/evidence-multi3',
  'research-self-governance/c04b-tree/evidence-hardening',
  'research-blackboard/c06b/evidence-control-loop-02',
  'research-blackboard/c06b/evidence-v4',
  'research-self-governance/c04b-full/evidence',
];
const CANDIDATES = {
  raw_default: { repeatThreshold: 3, repeatWindow: 6, errorThreshold: 3, stepTokenThreshold: 20000, classifyBenign: false },
  raw_strict: { repeatThreshold: 2, repeatWindow: 4, errorThreshold: 2, stepTokenThreshold: 15000, classifyBenign: false },
  raw_permissive: { repeatThreshold: 4, repeatWindow: 8, errorThreshold: 4, stepTokenThreshold: 25000, classifyBenign: false },
  default: { repeatThreshold: 3, repeatWindow: 6, errorThreshold: 3, stepTokenThreshold: 20000, classifyBenign: true },
  strict: { repeatThreshold: 2, repeatWindow: 4, errorThreshold: 2, stepTokenThreshold: 15000, classifyBenign: true },
  permissive: { repeatThreshold: 4, repeatWindow: 8, errorThreshold: 4, stepTokenThreshold: 25000, classifyBenign: true },
};
const BENIGN_REASONS = new Set(['already-claimed', 'already-completed', 'not-owner', 'unknown-task']);
const parseLines = (s) => s.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const textOf = (m) => typeof m?.content === 'string' ? m.content : (m?.content || []).map((c) => c.text || '').join('\n');
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.zstd') ? [join(dir, e.name)] : []);
}
function loadSession(file) {
  const lines = parseLines(zstdDecompressSync(readFileSync(file)).toString('utf8'));
  const header = lines.find((x) => x.type === 'session') || {};
  const calls = new Map();
  for (const x of lines.filter((x) => x.type === 'tool/call')) {
    let args = null;
    const raw = x.data?.arguments;
    if (typeof raw === 'string') { try { args = JSON.parse(raw); } catch { args = raw; } } else args = raw ?? null;
    calls.set(x.data?.callId, { tool: x.data?.name, args, callId: x.data?.callId });
  }
  return { file, header, lines, calls };
}
function replay(session, config) {
  const { classifyBenign, ...ruleConfig } = config;
  const mon = new AlgedonicMonitor(ruleConfig);
  const exceptions = [];
  for (const x of session.lines) {
    if (x.type === 'tool/call') {
      const c = session.calls.get(x.data?.callId) || { tool: x.data?.name, args: null, callId: x.data?.callId };
      for (const e of mon.observe({ kind: 'tool_call', sessionId: String(session.header.id || ''), callId: c.callId, tool: c.tool, args: c.args })) exceptions.push({ ...e, source: 'tool/call' });
    } else if (x.type === 'tool/result') {
      const m = x.data?.message;
      const callId = m?.toolCallId ?? null;
      let parsed = null;
      try { parsed = JSON.parse(textOf(m)); } catch { /* unknown result format */ }
      const ok = parsed?.ok === true ? true : parsed?.ok === false ? false : null;
      const benign = ok === false && BENIGN_REASONS.has(parsed?.reason);
      const call = session.calls.get(callId);
      for (const e of mon.observe({ kind: 'tool_result', sessionId: String(session.header.id || ''), callId, tool: call?.tool, ok, fatal: classifyBenign ? (ok === false && !benign) : undefined })) exceptions.push({ ...e, source: 'tool/result' });
    } else if (x.type === 'assistant/message' && x.data?.usage) {
      const tokens = Number(x.data.usage.totalTokens ?? ((x.data.usage.inputTokens || 0) + (x.data.usage.outputTokens || 0) + (x.data.usage.cacheReadTokens || 0) + (x.data.usage.cacheWriteTokens || 0)));
      for (const e of mon.observe({ kind: 'usage', sessionId: String(session.header.id || ''), step: x.data.step, tokens })) exceptions.push({ ...e, source: 'assistant/message' });
    }
  }
  return exceptions;
}
const sessions = [];
const corpus = ROOTS.map((root) => ({ root, abs: join(WS, root) }));
const allSessions = [];
for (const { root, abs } of corpus) {
  for (const file of walk(abs).sort()) {
    const s = loadSession(file);
    s.root = root; s.rel = relative(WS, file).replace(/\\/g, '/');
    s.toolCalls = s.lines.filter((x) => x.type === 'tool/call').length;
    s.usageSteps = s.lines.filter((x) => x.type === 'assistant/message' && x.data?.usage).length;
    s.explicitFailures = 0;
    s.benignFailures = 0;
    s.fatalFailures = 0;
    for (const x of s.lines.filter((y) => y.type === 'tool/result')) {
      try {
        const parsed = JSON.parse(textOf(x.data?.message));
        if (parsed?.ok === false) {
          s.explicitFailures++;
          if (BENIGN_REASONS.has(parsed.reason)) s.benignFailures++; else s.fatalFailures++;
        }
      } catch {}
    }
    allSessions.push(s);
  }
}
const replayResults = {};
for (const [name, cfg] of Object.entries(CANDIDATES)) {
  const perSession = [];
  for (const s of allSessions) {
    const exceptions = replay(s, cfg);
    if (exceptions.length) perSession.push({
      root: s.root, file: s.rel, sessionId: s.header.id, origin: s.header.origin || 'root',
      toolCalls: s.toolCalls, usageSteps: s.usageSteps, explicitFailures: s.explicitFailures,
      exceptions: exceptions.map((e) => ({ type: e.type, priority: e.priority, evidence: e.evidence })),
    });
  }
  const byType = {};
  for (const s of perSession) for (const e of s.exceptions) byType[e.type] = (byType[e.type] || 0) + 1;
  replayResults[name] = {
    config: cfg, sessions: allSessions.length, sessionsWithException: perSession.length,
    exceptions: Object.values(byType).reduce((a, b) => a + b, 0), byType, sessionsPage: perSession,
  };
}
const out = {
  schema: 'algodsh.phase0-replay/v1',
  at: new Date().toISOString(),
  note: 'Offline replay only; triggers are operational candidates without ground-truth quality labels, not proven missed/false alarms.',
  corpus: ROOTS.map((root) => ({
    root, sessions: allSessions.filter((s) => s.root === root).length,
    toolCalls: allSessions.filter((s) => s.root === root).reduce((n, s) => n + s.toolCalls, 0),
    usageSteps: allSessions.filter((s) => s.root === root).reduce((n, s) => n + s.usageSteps, 0),
    explicitFailures: allSessions.filter((s) => s.root === root).reduce((n, s) => n + s.explicitFailures, 0),
    benignFailures: allSessions.filter((s) => s.root === root).reduce((n, s) => n + s.benignFailures, 0),
    fatalFailures: allSessions.filter((s) => s.root === root).reduce((n, s) => n + s.fatalFailures, 0),
  })),
  totals: {
    sessions: allSessions.length,
    toolCalls: allSessions.reduce((n, s) => n + s.toolCalls, 0),
    usageSteps: allSessions.reduce((n, s) => n + s.usageSteps, 0),
    explicitFailures: allSessions.reduce((n, s) => n + s.explicitFailures, 0),
    benignFailures: allSessions.reduce((n, s) => n + s.benignFailures, 0),
    fatalFailures: allSessions.reduce((n, s) => n + s.fatalFailures, 0),
  },
  candidates: replayResults,
};
const OUT = join(HERE, 'phase0-results.json');
writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({
  totals: out.totals,
  candidates: Object.fromEntries(Object.entries(replayResults).map(([k, v]) => [k, {
    sessionsWithException: v.sessionsWithException, exceptions: v.exceptions, byType: v.byType,
  }])),
  output: OUT,
}, null, 2));
