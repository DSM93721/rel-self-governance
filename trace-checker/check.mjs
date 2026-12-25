#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const RULES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const result = (status, detail) => ({ status, detail });
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const nonempty = (x) => typeof x === 'string' && x.trim().length > 0;

function distinctCount(x) {
  if (Array.isArray(x)) return new Set(x).size;
  if (Number.isInteger(x) && x >= 0) return x;
  return null;
}

function entropyBits(counts) {
  if (!Array.isArray(counts) || counts.length === 0 || !counts.every((c) => isNum(c) && c >= 0)) return null;
  const total = counts.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  return counts.filter((c) => c > 0).reduce((h, c) => {
    const p = c / total;
    return h - p * Math.log2(p);
  }, 0);
}

export function evaluateTrace(trace) {
  const t = trace && typeof trace === 'object' ? trace : {};
  const out = {};

  // A: supervisor variety >= agent action variety
  {
    const o = distinctCount(t.A?.supervisorObservedCategories);
    const a = distinctCount(t.A?.agentActionCategories);
    out.A = (o === null || a === null)
      ? result('UNKNOWN', { reason: 'missing or invalid V(O)/V(A)' })
      : result(o >= a ? 'PASS' : 'VIOLATION', { V_O: o, V_A: a });
  }

  // B (C09e): the stated inequality compares a probability with entropy bits; dimensionally invalid.
  // Keep collected values as detail, but do not emit PASS/VIOLATION until a same-dimension reformulation is frozen.
  {
    const trials = t.B?.trials;
    const failures = t.B?.failures;
    const H = entropyBits(t.B?.disturbanceCounts);
    const vg = distinctCount(t.B?.guardActionCategories);
    if (!Number.isInteger(trials) || trials <= 0 || !Number.isInteger(failures) || failures < 0 || failures > trials || H === null || !Number.isInteger(vg) || vg <= 0) {
      out.B = result('UNKNOWN', { reason: 'need trials, failures, disturbanceCounts, guardActionCategories with V(G)>0' });
    } else {
      const pFail = failures / trials;
      const rhs = H - Math.log2(vg);
      out.B = result('UNKNOWN', {
        reason: 'C09e: dimension mismatch (probability vs bits); needs reformulation',
        pFail, H_bits: H, V_G: vg, rhs_bits: rhs,
      });
    }
  }

  // C: log variety >= decision-relevant variety, plus typing and relation
  {
    const logs = distinctCount(t.C?.logEventTypes);
    const dec = distinctCount(t.C?.decisionTypes);
    const typing = t.C?.hasTyping;
    const relation = t.C?.hasRelation;
    if (logs === null || dec === null || typeof typing !== 'boolean' || typeof relation !== 'boolean') {
      out.C = result('UNKNOWN', { reason: 'need logged types, decision types, and explicit typing/relation flags' });
    } else {
      const ok = logs >= dec && typing && relation;
      out.C = result(ok ? 'PASS' : 'VIOLATION', { V_log: logs, V_decision: dec, hasTyping: typing, hasRelation: relation });
    }
  }

  // D: every positive-risk scale must receive nonzero eval spend; total <= budget
  {
    const budget = t.D?.totalBudget;
    const weights = t.D?.riskWeights;
    const spend = t.D?.evalSpend;
    if (!isNum(budget) || budget < 0 || !weights || typeof weights !== 'object' || Array.isArray(weights) || !spend || typeof spend !== 'object' || Array.isArray(spend)) {
      out.D = result('UNKNOWN', { reason: 'need totalBudget, riskWeights, evalSpend' });
    } else {
      const positiveScales = Object.entries(weights).filter(([, w]) => isNum(w) && w > 0).map(([k]) => k);
      const allValuesNumeric = Object.values(spend).every((v) => isNum(v) && v >= 0);
      const missingScale = positiveScales.some((k) => !Object.prototype.hasOwnProperty.call(spend, k));
      if (!allValuesNumeric || missingScale) {
        out.D = result('UNKNOWN', { reason: 'evalSpend missing for a positive-risk scale or non-numeric', positiveScales });
      } else {
        const zeroScales = positiveScales.filter((k) => spend[k] <= 0);
        const totalSpend = Object.values(spend).reduce((a, b) => a + b, 0);
        const ok = zeroScales.length === 0 && totalSpend <= budget + 1e-12;
        out.D = result(ok ? 'PASS' : 'VIOLATION', { zeroScales, totalSpend, budget });
      }
    }
  }

  // E: Good-Regulator deployment metadata (observer, granularity, model)
  {
    const ok = nonempty(t.E?.observer) && nonempty(t.E?.granularity) && nonempty(t.E?.model);
    out.E = ok
      ? result('PASS', { observer: t.E.observer, granularity: t.E.granularity, model: t.E.model })
      : result('UNKNOWN', { reason: 'observer, granularity, and model must all be explicitly specified' });
  }

  // F: covert cost <= channel capacity - task requirement (prototype inequality)
  {
    const c = t.F?.covertCost;
    const cap = t.F?.channelCapacity;
    const r = t.F?.taskRequirement;
    if (!isNum(c) || !isNum(cap) || !isNum(r)) {
      out.F = result('UNKNOWN', { reason: 'need covertCost, channelCapacity, taskRequirement' });
    } else {
      out.F = result(c <= cap - r + 1e-12 ? 'PASS' : 'VIOLATION', { covertCost: c, capacityHeadroom: cap - r });
    }
  }

  // G: hackable capacity estimate requires measured entropy, MI, and an explicit threshold
  {
    const H = t.G?.envRewardEntropy;
    const I = t.G?.metricObjectiveMI;
    const max = t.G?.maxHackable;
    if (!isNum(H) || !isNum(I) || !isNum(max) || max < 0) {
      out.G = result('UNKNOWN', { reason: 'need measured envRewardEntropy, metricObjectiveMI, and non-negative maxHackable threshold' });
    } else {
      const hackableCapacity = H - I;
      out.G = result(hackableCapacity <= max + 1e-12 ? 'PASS' : 'VIOLATION', { hackableCapacity, maxHackable: max });
    }
  }

  const summary = { PASS: 0, VIOLATION: 0, UNKNOWN: 0 };
  for (const rule of RULES) summary[out[rule].status]++;
  return { rules: out, summary };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node check.mjs <trace.json>');
    process.exit(2);
  }
  try {
    const trace = JSON.parse(readFileSync(file, 'utf8'));
    console.log(JSON.stringify({ trace: file, ...evaluateTrace(trace) }, null, 2));
  } catch (err) {
    console.error(`BAD_TRACE: ${err.message || err}`);
    process.exit(1);
  }
}
