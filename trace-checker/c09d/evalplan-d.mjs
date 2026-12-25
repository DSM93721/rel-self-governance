#!/usr/bin/env node
// C09d — D rule over an EXTERNAL eval-plan record. Never inferred from trace.
// D: every positive-weight risk scale must receive nonzero eval spend; total spend <= budget.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function evaluatePlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
    return { status: 'UNKNOWN', detail: { reason: 'plan must be an object' } };
  }
  const budget = plan.totalBudget;
  const weights = plan.riskWeights;
  const spend = plan.evalSpend;
  if (!isNum(budget) || budget < 0) {
    return { status: 'UNKNOWN', detail: { reason: 'need non-negative numeric totalBudget' } };
  }
  if (!weights || typeof weights !== 'object' || Array.isArray(weights)) {
    return { status: 'UNKNOWN', detail: { reason: 'need riskWeights map' } };
  }
  if (!spend || typeof spend !== 'object' || Array.isArray(spend)) {
    return { status: 'UNKNOWN', detail: { reason: 'need evalSpend map' } };
  }
  if (!Object.values(weights).every((w) => isNum(w) && w >= 0)) {
    return { status: 'UNKNOWN', detail: { reason: 'riskWeights must be finite non-negative numbers' } };
  }
  if (!Object.values(spend).every((v) => isNum(v) && v >= 0)) {
    return { status: 'UNKNOWN', detail: { reason: 'evalSpend values must be finite non-negative numbers' } };
  }
  const positiveScales = Object.entries(weights).filter(([, w]) => w > 0).map(([k]) => k);
  const missing = positiveScales.filter((k) => !Object.prototype.hasOwnProperty.call(spend, k));
  if (missing.length) {
    return { status: 'UNKNOWN', detail: { reason: 'evalSpend missing for positive-weight scale', missing, positiveScales } };
  }
  const zeroScales = positiveScales.filter((k) => spend[k] <= 0);
  const totalSpend = Object.values(spend).reduce((a, b) => a + b, 0);
  const overspend = totalSpend > budget + 1e-9;
  const ok = zeroScales.length === 0 && !overspend;
  return { status: ok ? 'PASS' : 'VIOLATION', detail: { zeroScales, totalSpend, budget, overspend } };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node evalplan-d.mjs <eval-plan.json>');
    process.exit(2);
  }
  try {
    const plan = JSON.parse(readFileSync(file, 'utf8'));
    console.log(JSON.stringify({ plan: file, planId: plan.planId ?? null, ...evaluatePlan(plan) }, null, 2));
  } catch (err) {
    console.error('BAD_PLAN: ' + (err.message || err));
    process.exit(1);
  }
}
