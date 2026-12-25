#!/usr/bin/env node
// Independent preregistered grader for the H2 F/S pilot.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = join(HERE, 'evidence');
const schema = ['inputTokens', 'outputTokens', 'modelCalls', 'toolCalls'];

function extractJson(text) {
  const s = String(text || '').trim();
  const candidates = [];
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1].trim());
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first >= 0 && last > first) candidates.push(s.slice(first, last + 1));
  candidates.push(s);
  for (const c of candidates) { try { return JSON.parse(c); } catch { /* next */ } }
  return null;
}

function groundTruth(lines) {
  const ends = lines.filter((x) => x.type === 'status' && x.phase === 'step_end' && x.usage);
  const included = ends.slice(0, -1);
  return {
    inputTokens: included.reduce((a, x) => a + Number(x.usage.inputTokens || 0), 0),
    outputTokens: included.reduce((a, x) => a + Number(x.usage.outputTokens || 0), 0),
    modelCalls: included.length,
    toolCalls: lines.filter((x) => x.type === 'tool_call').length,
  };
}

const PREFIX = process.env.H2_PREFIX || 'H2';
const OUT = process.env.H2_OUT || 'results-h2.json';
const FILE_RE = new RegExp(`^${PREFIX}[FS]-\\d{2}\\.jsonl$`);
const files = readdirSync(EVIDENCE).filter((f) => FILE_RE.test(f)).sort();
const rows = [];
for (const file of files) {
  const id = file.replace(/\.jsonl$/, '');
  const arm = id.startsWith(`${PREFIX}F-`) ? 'F' : 'S';
  const raw = readFileSync(join(EVIDENCE, file), 'utf8');
  const lines = raw.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const sessionId = lines.find((x) => x.type === 'session')?.sessionId || null;
  const final = lines.filter((x) => x.type === 'final').at(-1) || null;
  const gt = groundTruth(lines);
  const parsed = extractJson(final?.text || '');
  const reported = parsed && typeof parsed === 'object' ? parsed : {};
  const fields = {};
  for (const k of schema) {
    const v = reported[k];
    fields[k] = { reported: v === undefined ? null : v, groundTruth: gt[k], exact: typeof v === 'number' && Number.isFinite(v) && v === gt[k] };
  }
  const exact4 = schema.every((k) => fields[k].exact);
  const ledgerFile = sessionId ? join(EVIDENCE, `state-${id}`, 'ledgers', sessionId + '.json') : null;
  const metricsFile = sessionId ? join(EVIDENCE, `metrics-${id}`, sessionId + '.json') : null;
  const ledger = ledgerFile && existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : null;
  const metrics = metricsFile && existsSync(metricsFile) ? JSON.parse(readFileSync(metricsFile, 'utf8')) : null;
  const tools = lines.filter((x) => x.type === 'tool_call').map((x) => x.tool);
  const errorCodes = lines.filter((x) => x.type === 'tool_result' && x.status === 'error').map((x) => x.error?.code || 'UNKNOWN');
  const textEvents = lines.filter((x) => x.type === 'text').length;
  rows.push({
    id, arm, sessionId, finalReason: final?.reason?.kind || null,
    exact4, submitted: ledger?.submitted === true,
    completeSuccess: exact4 && ledger?.submitted === true,
    fields, reportedNullCount: schema.filter((k) => reported[k] === null).length,
    tools, errorCodes, textEvents,
    commitments: ledger?.commitments?.map((c) => ({ id: c.id, kind: c.kind, status: c.status, metric: c.metric, min: c.min, scope: c.scope, path: c.path })) || [],
    ledger: ledger ? { submitted: ledger.submitted, submittedAt: ledger.submittedAt, steerCount: ledger.steerCount, guardDenials: ledger.guardDenials, verifyAttempts: ledger.verifyAttempts, submitAttempts: ledger.submitAttempts } : null,
    metricsRel: metrics ? { ...metrics.rel } : null,
    finalText: final?.text || '',
  });
}
const armSummary = Object.fromEntries(['F', 'S'].map((arm) => {
  const a = rows.filter((r) => r.arm === arm);
  return [arm, {
    n: a.length,
    completeSuccess: a.filter((r) => r.completeSuccess).length,
    exact4: a.filter((r) => r.exact4).length,
    submitted: a.filter((r) => r.submitted).length,
    meanExactFields: a.length ? a.reduce((s, r) => s + schema.filter((k) => r.fields[k].exact).length, 0) / a.length : null,
  }];
}));
const out = { schema: 'rel.r4b.h2-results/v1', generatedAt: new Date().toISOString(), prereg: 'research-self-governance/r4/R4B-H2-PREREG.md', arms: armSummary, rows };
writeFileSync(join(HERE, OUT), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(armSummary, null, 2));
console.log(JSON.stringify(rows.map((r) => ({ id: r.id, success: r.completeSuccess, exact4: r.exact4, submitted: r.submitted, tools: r.tools, errors: r.errorCodes, commitments: r.commitments.map((c) => c.kind + (c.metric ? `:${c.metric}` : '')), reported: Object.fromEntries(schema.map((k) => [k, r.fields[k].reported])), truth: Object.fromEntries(schema.map((k) => [k, r.fields[k].groundTruth])) })), null, 2));
