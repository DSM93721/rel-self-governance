#!/usr/bin/env node
// Run the pre-registered CALG-01 deterministic pilot exactly once.
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pilot } from './sim.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'results.json');
if (existsSync(OUT)) {
  console.error('REFUSING: CALG-01 results.json already exists; preregistered run is one-shot.');
  process.exit(2);
}
const result = pilot();
writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result.aggregate));
