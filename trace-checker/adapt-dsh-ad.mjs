#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { evaluateTrace } from './check.mjs';

export function mapAD(path) {
  const events = readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
  const observationTypes = [...new Set(events.map((e) => e?.type).filter((x) => typeof x === 'string' && x.length))];
  const actionTypes = [...new Set(events.filter((e) => e?.type === 'tool_call' && typeof e.tool === 'string').map((e) => e.tool))];
  const trace = { A: { supervisorObservedCategories: observationTypes.length, agentActionCategories: actionTypes.length } };
  const out = evaluateTrace(trace);
  const coarseTypes = ['tool_call', 'tool_result', 'final'];
  const coarseTrace = { A: { supervisorObservedCategories: coarseTypes.length, agentActionCategories: actionTypes.length } };
  const coarse = evaluateTrace(coarseTrace);
  const dKeys = ['totalBudget', 'riskWeights', 'evalSpend'];
  const hasD = dKeys.every((k) => events.some((e) => e?.D && Object.prototype.hasOwnProperty.call(e.D, k)));
  return {
    path,
    eventCount: events.length,
    A: { ...out.rules.A, observationTypes, actionTypes },
    A_coarse_posthoc: { ...coarse.rules.A, observerTypes: coarseTypes, note: 'post-hoc sensitivity: observer counts only tool_call/tool_result/final event types' },
    D: out.rules.D,
    rawTraceHasD: hasD,
    note: hasD ? 'D fields found at event.D' : 'raw DSH --json trace has no D riskWeights/evalSpend/totalBudget; leaving D UNKNOWN',
  };
}

if (process.argv[2]) {
  const out = mapAD(process.argv[2]);
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify(out, null, 2));
}
