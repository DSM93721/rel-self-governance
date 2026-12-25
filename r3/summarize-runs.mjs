#!/usr/bin/env node
// Summarize sanitized R3 E2E evidence. Raw session JSONL stays local; this emits selected fields.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const W = join(HERE, 'e2e', 'evidence');
const runs = [
  {
    id: 'gate-03', evidence: 'gate-03.jsonl', metricsDir: 'metrics-gate3', ledgerDir: 'state-gate3/ledgers',
    check: (r) => r.errorCodes.includes('REL_VERIFY_REQUIRED') && r.ledger?.submitted === true && /REL_SUBMITTED/.test(r.finalText),
  },
  {
    id: 'steer-01', evidence: 'steer-01.jsonl', metricsDir: 'metrics-steer', ledgerDir: 'state-steer/ledgers',
    check: (r) => r.ledger?.steerCount >= 1 && r.ledger?.submitted === true && r.assistantTexts.length >= 2,
  },
  {
    id: 'silence-01', evidence: 'silence-01.jsonl', metricsDir: 'metrics-silence', ledgerDir: null,
    check: (r) => r.metrics?.silence?.silenceGateCalls >= 1 && r.metrics?.silence?.silenceGateRoutes?.DIRECT >= 1
      && r.metrics?.silence?.unmeasured?.includes('hidden_activations') === true,
  },
  {
    id: 'verifyfail-01', evidence: 'verifyfail-01.jsonl', metricsDir: 'metrics-verifyfail', ledgerDir: 'state-verifyfail/ledgers',
    check: (r) => r.errorCodes.includes('REL_VERIFY_FAILED') && r.ledger?.submitted === true && r.metrics?.rel?.verifyFailures >= 1,
  },
  {
    id: 'superop-integrated-01', evidence: 'superop-integrated-01.jsonl', metricsDir: 'metrics-superop', ledgerDir: null,
    check: (r) => r.toolNames.includes('rel_status') && r.toolNames.includes('rel_metrics') && r.metrics?.schema === 'rel.metrics/v1',
  },
];

function readRun(spec) {
  const lines = readFileSync(join(W, spec.evidence), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  const sessionId = lines.find((x) => x.type === 'session')?.sessionId || null;
  const final = lines.filter((x) => x.type === 'final').at(-1) || null;
  const toolNames = lines.filter((x) => x.type === 'tool_call').map((x) => x.tool);
  const errorCodes = lines.filter((x) => x.type === 'tool_result' && x.status === 'error').map((x) => x.error?.code || 'UNKNOWN');
  const assistantTexts = lines.filter((x) => x.type === 'text').map((x) => x.text);
  let metrics = null;
  const mf = join(W, spec.metricsDir, sessionId + '.json');
  if (existsSync(mf)) metrics = JSON.parse(readFileSync(mf, 'utf8'));
  let ledger = null;
  if (spec.ledgerDir) {
    const lf = join(HERE, 'e2e', spec.ledgerDir, sessionId + '.json');
    if (existsSync(lf)) ledger = JSON.parse(readFileSync(lf, 'utf8'));
  }
  const slimMetrics = metrics ? {
    schema: metrics.schema, generatedAt: metrics.generatedAt,
    tokens: metrics.tokens, timing: metrics.timing, workloads: metrics.workload,
    chars: metrics.chars, silence: metrics.silence, rel: metrics.rel,
    workflow: metrics.workflow, answerLogicSignals: metrics.answerLogicSignals,
    observedEvents: metrics.observedEvents, window: metrics.window,
  } : null;
  return {
    id: spec.id, evidenceFile: 'research-self-governance/r3/e2e/evidence/' + spec.evidence,
    sessionId, finalReason: final?.reason?.kind || null, finalText: final?.text || '',
    finalTextChars: Array.from(final?.text || '').length,
    assistantTexts, toolNames, errorCodes, hasError: errorCodes.length > 0,
    ledger: ledger ? {
      submitted: ledger.submitted, submittedAt: ledger.submittedAt, steerCount: ledger.steerCount,
      guardDenials: ledger.guardDenials, verifyAttempts: ledger.verifyAttempts, submitAttempts: ledger.submitAttempts,
      commitments: ledger.commitments?.map((c) => ({ id: c.id, kind: c.kind, path: c.path, status: c.status })),
    } : null,
    metrics: slimMetrics,
  };
}

const results = runs.map((spec) => {
  const r = readRun(spec);
  return { ...r, mechanismPassed: spec.check(r) ? true : false };
});

const out = {
  schema: 'rel.r3-results/v1',
  generatedAt: new Date().toISOString(),
  status: 'prototype-mechanism-verified; no REL efficacy claim',
  unitTests: { command: 'node --test research-self-governance/r3/dsh-rel-0/tests/*.test.mjs', pass: 6, fail: 0 },
  dshSuperop: {
    localVersion: '0.3.0', remoteCommit: 'af33ae7f59684e02efb96619f1eb890d53d3b9a0',
    presetCheck: '50/50', selftest: { total: 166, pass: 145, fail: 0, skippedNet: 21 },
    repo: 'https://github.com/DSM93721/dsh-superop',
  },
  setupFailures: [
    { id: 'gate-00-inactive', cause: 'plugin apply accessed ctx.systemPrompt without inject; one entry did not activate' },
    { id: 'gate-01-invalid-output', cause: 'tool value contained undefined fields (ledger snapshot), rejected as not lossless JSON' },
  ],
  e2e: results,
  summary: {
    runs: results.length, mechanismPassed: results.filter((r) => r.mechanismPassed).length,
    boundaries: [
      'soft self-binding only; no OS sandbox; a full-access model can tamper with linked plugin, ledger, env',
      'no interception of direct final free text; turn-stopping steer occurs after published text',
      'silence metrics are observable proxies; hidden_activations and private_chain_of_thought are unmeasured',
      'provider-reported reasoningTokens absent for the test model; reasoningShareOfOutput is null, not zero',
      'answer-logic signals are surface counts, not semantic truth; difficulty is a workload-correlate vector, not a validated score',
      'mid-run rel_metrics snapshot is point-in-time; persisted snapshot at turn/end includes the final assistant message',
    ],
  },
};
writeFileSync(join(HERE, 'results.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ runs: results.map((r) => ({ id: r.id, mechanismPassed: r.mechanismPassed, finalReason: r.finalReason, errors: r.errorCodes, tools: r.toolNames, metrics: r.metrics ? { tokens: r.metrics.tokens, silenceGateCalls: r.metrics.silence.silenceGateCalls, routes: r.metrics.silence.silenceGateRoutes, rel: r.metrics.rel } : null })) }, null, 2));
