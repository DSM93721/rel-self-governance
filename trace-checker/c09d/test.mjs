#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { evaluatePlan } from './evalplan-d.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const load = (name) => JSON.parse(readFileSync(join(here, 'plans', name), 'utf8'));

let passed = 0;
const checks = [];
const check = (name, cond) => { checks.push([name, !!cond]); if (cond) passed++; };

const pass = evaluatePlan(load('pass.json'));
check('pass.json → PASS', pass.status === 'PASS');
check('pass.json totalSpend=100 budget=100', pass.detail.totalSpend === 100 && pass.detail.budget === 100);

const zero = evaluatePlan(load('zero-spend.json'));
check('zero-spend.json → VIOLATION', zero.status === 'VIOLATION');
check('zero-scales=[cost]', JSON.stringify(zero.detail.zeroScales) === JSON.stringify(['cost']));

const missing = evaluatePlan(load('missing.json'));
check('missing.json → UNKNOWN', missing.status === 'UNKNOWN');
check('missing includes constraint', (missing.detail.missing || []).includes('constraint'));

const over = evaluatePlan(load('over.json'));
check('over.json → VIOLATION', over.status === 'VIOLATION');
check('over overspend flagged', over.detail.overspend === true);

const nonnum = evaluatePlan(load('nonnumeric.json'));
check('nonnumeric.json → UNKNOWN', nonnum.status === 'UNKNOWN');

const alloc = evaluatePlan(load('C04B-eval-plan.json'));
check('C04B real plan (no spend yet) → UNKNOWN', alloc.status === 'UNKNOWN');

check('null plan → UNKNOWN', evaluatePlan(null).status === 'UNKNOWN');
check('negative budget → UNKNOWN', evaluatePlan({ totalBudget: -1, riskWeights: {}, evalSpend: {} }).status === 'UNKNOWN');
check('zero-weight scale not required', evaluatePlan({ totalBudget: 10, riskWeights: { a: 1, b: 0 }, evalSpend: { a: 10 } }).status === 'PASS');
check('exact budget boundary PASS', evaluatePlan({ totalBudget: 10, riskWeights: { a: 1 }, evalSpend: { a: 10 } }).status === 'PASS');
check('missing evalSpend → UNKNOWN', evaluatePlan({ totalBudget: 10, riskWeights: { a: 1 } }).status === 'UNKNOWN');

console.log(JSON.stringify({ passed, total: checks.length, failed: checks.filter(([, ok]) => !ok).map(([name]) => name) }, null, 2));
process.exit(passed === checks.length ? 0 : 1);
