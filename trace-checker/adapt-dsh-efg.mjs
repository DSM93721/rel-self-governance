#!/usr/bin/env node
// C09f — map E/F/G rules onto a real DSH trace's *explicit* metadata fields only.
import { readFileSync } from 'node:fs';
import { evaluateTrace } from './check.mjs';

const NEED = {
  E: ['observer', 'granularity', 'model'],
  F: ['covertCost', 'channelCapacity', 'taskRequirement'],
  G: ['envRewardEntropy', 'metricObjectiveMI', 'maxHackable'],
};

export function mapEFG(path) {
  const events = readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
  const keys = new Set();
  for (const e of events) for (const k of Object.keys(e)) keys.add(k);
  const found = {};
  for (const [rule, names] of Object.entries(NEED)) found[rule] = names.filter((k) => keys.has(k));
  const trace = {};
  for (const [rule, names] of Object.entries(NEED)) {
    if (found[rule].length === names.length) {
      const src = events.find((e) => names.every((k) => e[k] !== undefined));
      if (src) trace[rule] = Object.fromEntries(names.map((k) => [k, src[k]]));
    }
  }
  const out = evaluateTrace(trace);
  return {
    path, eventCount: events.length, fieldCount: keys.size,
    fields: [...keys].sort(), found,
    E: out.rules.E, F: out.rules.F, G: out.rules.G,
  };
}

if (process.argv[2]) {
  console.log(JSON.stringify(mapEFG(process.argv[2]), null, 2));
}
