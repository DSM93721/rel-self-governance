#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { evaluateCard } from './card-eval.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const load = (name) => JSON.parse(readFileSync(join(here, 'fixtures', name), 'utf8'));
const checks = [];
const check = (name, cond) => checks.push([name, !!cond]);

const pass = evaluateCard(load('pass.json'));
check('pass E PASS', pass.rules.E.status === 'PASS');
check('pass F PASS', pass.rules.F.status === 'PASS');
check('pass G PASS', pass.rules.G.status === 'PASS');

const viol = evaluateCard(load('violations.json'));
check('violations E UNKNOWN (missing)', viol.rules.E.status === 'UNKNOWN');
check('violations F VIOLATION', viol.rules.F.status === 'VIOLATION');
check('violations G VIOLATION', viol.rules.G.status === 'VIOLATION');

const partial = evaluateCard(load('partial.json'));
check('partial E PASS', partial.rules.E.status === 'PASS');
check('partial F UNKNOWN', partial.rules.F.status === 'UNKNOWN');
check('partial G UNKNOWN', partial.rules.G.status === 'UNKNOWN');

const empty = evaluateCard(load('empty.json'));
check('empty E UNKNOWN', empty.rules.E.status === 'UNKNOWN');
check('empty F UNKNOWN', empty.rules.F.status === 'UNKNOWN');
check('empty G UNKNOWN', empty.rules.G.status === 'UNKNOWN');

check('null card rejected', evaluateCard(null).ok === false);

const passed = checks.filter(([, ok]) => ok).length;
console.log(JSON.stringify({ passed, total: checks.length, failed: checks.filter(([, ok]) => !ok).map(([n]) => n) }, null, 2));
process.exit(passed === checks.length ? 0 : 1);
