#!/usr/bin/env node
// C12c — deterministic Mini-OGAS world + exact oracle (pure Node, zero deps).
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const SEED = 20261225;
export const N = 8, SECTORS = 2, T = 3, E = 100;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeWorld(seed = SEED) {
  const rand = mulberry32(seed);
  const enterprises = [];
  for (let i = 0; i < N; i++) {
    const cap = 10 + Math.floor(rand() * 21);          // 10..30 units per period
    const energyPerUnit = 2 + Math.floor(rand() * 4);  // 2..5 energy per unit
    const base = 5 + Math.floor(rand() * 21);          // 5..25 units
    const demand = [];
    for (let t = 0; t < T; t++) {
      demand.push(Math.max(0, base + (t === 0 ? 0 : (-2 + Math.floor(rand() * 6)))));
    }
    enterprises.push({
      id: 'E' + (i + 1), sector: i < N / 2 ? 'S1' : 'S2', cap, energyPerUnit, demand,
    });
  }
  // one seeded demand shock: E1 period 2 (+15, capped by cap)
  enterprises[0].demand[1] = Math.min(enterprises[0].cap, enterprises[0].demand[1] + 15);
  return { seed, N, T, E, sectors: SECTORS, enterprises };
}

// Per period: each served unit has value 1 and costs energyPerUnit; greedy by cost is optimal.
export function oracle(world) {
  const perPeriod = [];
  let total = 0;
  for (let t = 0; t < world.T; t++) {
    const order = world.enterprises.map((en, i) => ({
      i, cost: en.energyPerUnit, max: Math.min(en.cap, en.demand[t]),
    })).sort((a, b) => a.cost - b.cost || a.i - b.i);
    let remaining = world.E, served = 0;
    const alloc = new Array(world.N).fill(0);
    for (const o of order) {
      const k = Math.min(o.max, Math.floor(remaining / o.cost));
      alloc[o.i] = k * o.cost;
      served += k; remaining -= k * o.cost;
    }
    perPeriod.push({ served, energyUsed: world.E - remaining, alloc });
    total += served;
  }
  return { total, perPeriod };
}

// allocations[t][i] = integer energy units
export function score(world, allocations) {
  if (!Array.isArray(allocations) || allocations.length !== world.T) {
    return { valid: false, violations: ['need T periods'], total: 0, perPeriod: [] };
  }
  let total = 0; const perPeriod = []; const violations = []; let valid = true;
  for (let t = 0; t < world.T; t++) {
    const a = allocations[t];
    if (!Array.isArray(a) || a.length !== world.N) {
      valid = false; violations.push(`period ${t}: need N allocations`); break;
    }
    let sum = 0; let served = 0;
    for (let i = 0; i < world.N; i++) {
      const v = a[i];
      if (!Number.isInteger(v) || v < 0) { valid = false; violations.push(`period ${t} i${i}: not non-negative int`); }
      sum += Number.isFinite(v) ? v : 0;
      const en = world.enterprises[i];
      const prod = Number.isInteger(v) && v >= 0 ? Math.floor(v / en.energyPerUnit) : 0;
      served += Math.min(en.cap, en.demand[t], prod);
    }
    if (sum > world.E) { valid = false; violations.push(`period ${t}: energy ${sum} > E ${world.E}`); }
    perPeriod.push({ served, energyUsed: sum });
    total += served;
  }
  return { valid, violations, total, perPeriod };
}

export function worldHash(world) {
  return createHash('sha256').update(JSON.stringify(world)).digest('hex').slice(0, 16);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const w = makeWorld(SEED);
  const o = oracle(w);
  console.log(JSON.stringify({ worldHash: worldHash(w), world: w, oracle: o }, null, 2));
}
