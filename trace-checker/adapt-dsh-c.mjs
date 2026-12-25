#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { evaluateTrace } from './check.mjs';

export function fromDshJsonl(path) {
  const events = readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return [{ __bad: true }]; }
  });
  const logEventTypes = [...new Set(events.map((e) => e?.type).filter((x) => typeof x === 'string' && x.length > 0))];
  const decisionTypes = [...new Set(events.filter((e) => e?.type === 'tool_call' && typeof e.tool === 'string').map((e) => e.tool))];
  const hasTyping = events.every((e) => typeof e?.type === 'string' && e.type.length > 0);
  let open = new Set(), seenCalls = new Set(), unmatchedResults = 0, callsWithoutResult = 0;
  for (const e of events) {
    if (e?.type === 'tool_call' && typeof e.callId === 'string') { open.add(e.callId); seenCalls.add(e.callId); }
    if (e?.type === 'tool_result') {
      if (typeof e.callId === 'string' && open.has(e.callId)) open.delete(e.callId);
      else unmatchedResults++;
    }
  }
  callsWithoutResult = open.size;
  const hasRelation = unmatchedResults === 0 && callsWithoutResult === 0;
  const trace = { C: { logEventTypes, decisionTypes, hasTyping, hasRelation } };
  const result = evaluateTrace(trace);
  return { path, eventCount: events.length, C: result.rules.C, otherRules: Object.fromEntries(Object.entries(result.rules).filter(([k]) => k !== 'C').map(([k, v]) => [k, v.status])), detail: { eventTypes: logEventTypes, tools: decisionTypes, unmatchedResults, callsWithoutResult } };
}

if (process.argv[2]) {
  const out = fromDshJsonl(process.argv[2]);
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify(out, null, 2));
}
