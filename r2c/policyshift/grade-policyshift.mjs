#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WORKSPACE = resolve(HERE, '..', '..', '..');
const expected = JSON.parse(readFileSync(join(HERE, 'expected.json'), 'utf8'));
const ids = Object.keys(expected.reimbursements);
const rows = [];
for (const id of ['PS-01', 'PS-02', 'PS-03']) {
  const finalPath = join(WORKSPACE, '_scratch', 'r2c', id, 'final.json');
  let got = null;
  let parseError = null;
  if (existsSync(finalPath)) { try { got = JSON.parse(readFileSync(finalPath, 'utf8')); } catch (err) { parseError = String(err.message || err); } }
  const totalExact = !!got && Number(got.total) === expected.total;
  const fields = {};
  for (const k of ids) {
    const v = got?.reimbursements?.[k];
    fields[k] = { got: v === undefined ? null : v, expected: expected.reimbursements[k], exact: typeof v === 'number' && Number.isFinite(v) && v === expected.reimbursements[k] };
  }
  const exactReceipts = ids.filter((k) => fields[k].exact).length;
  rows.push({
    id, finalJsonExists: existsSync(finalPath), parseError,
    expectedTotal: expected.total, gotTotal: got?.total ?? null, totalExact,
    exactReceipts, totalReceipts: ids.length, fields,
    completeSuccess: !!got && totalExact && exactReceipts === ids.length,
  });
}
const out = {
  schema: 'rel.r2c.policyshift-results/v1', generatedAt: new Date().toISOString(),
  expected, rows,
  summary: { n: rows.length, completeSuccess: rows.filter((r) => r.completeSuccess).length, totalExact: rows.filter((r) => r.totalExact).length },
};
writeFileSync(join(HERE, 'results.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out.summary, null, 2));
console.log(JSON.stringify(rows.map((r) => ({ id: r.id, success: r.completeSuccess, total: r.gotTotal, totalExact: r.totalExact, exactReceipts: r.exactReceipts, parseError: r.parseError })), null, 2));
