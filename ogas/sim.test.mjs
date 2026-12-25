#!/usr/bin/env node
// C12c — tests for the deterministic Mini-OGAS world and oracle.
import { makeWorld, oracle, score, worldHash, SEED, E } from './sim.mjs';

const checks = [];
const check = (name, cond) => checks.push([name, !!cond]);

const w1 = makeWorld(SEED), w2 = makeWorld(SEED);
check('same seed → same world hash', worldHash(w1) === worldHash(w2));
check('different seed → different world', worldHash(w1) !== worldHash(makeWorld(SEED + 1)));
check('N=8, T=3, E=100', w1.enterprises.length === 8 && w1.T === 3 && w1.E === 100);
check('8 ids unique, sectors split 4/4',
  new Set(w1.enterprises.map((e) => e.id)).size === 8 &&
  w1.enterprises.filter((e) => e.sector === 'S1').length === 4);

const o = oracle(w1);
check('oracle deterministic', JSON.stringify(o) === JSON.stringify(oracle(w1)));
const scoredOracle = score(w1, o.perPeriod.map((p) => p.alloc));
check('oracle allocation is valid', scoredOracle.valid === true);
check('score(oracle alloc) === oracle total', scoredOracle.total === o.total);
check('oracle uses ≤ E each period', o.perPeriod.every((p) => p.energyUsed <= E));
check('oracle total > 0', o.total > 0);

// brute-force optimality on a tiny instance (N=3, T=1, E=10)
const tiny = {
  seed: 0, N: 3, T: 1, E: 10, sectors: 1,
  enterprises: [
    { id: 'A', sector: 'S1', cap: 4, energyPerUnit: 3, demand: [4] },
    { id: 'B', sector: 'S1', cap: 5, energyPerUnit: 2, demand: [5] },
    { id: 'C', sector: 'S1', cap: 3, energyPerUnit: 4, demand: [3] },
  ],
};
const tinyO = oracle(tiny);
let best = -1;
for (let a = 0; a <= 10; a++) for (let b = 0; a + b <= 10; b++) for (let c = 0; a + b + c <= 10; c++) {
  const s = score(tiny, [[a, b, c]]).total;
  if (s > best) best = s;
}
check('greedy oracle equals brute-force optimum (tiny)', tinyO.total === best);

// invalid allocations flagged
const bad = score(w1, [[999, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]);
check('over-budget allocation flagged invalid', bad.valid === false && bad.violations.some((v) => v.includes('> E')));
const bad2 = score(w1, [[1.5, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]);
check('non-integer allocation flagged invalid', bad2.valid === false);

const passed = checks.filter(([, ok]) => ok).length;
console.log(JSON.stringify({
  passed, total: checks.length,
  failed: checks.filter(([, ok]) => !ok).map(([n]) => n),
  worldHash: worldHash(w1), oracleTotal: o.total,
  oraclePerPeriod: o.perPeriod.map((p) => p.served),
}, null, 2));
process.exit(passed === checks.length ? 0 : 1);
