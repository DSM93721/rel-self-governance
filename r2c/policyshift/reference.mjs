// Deterministic reference ledger for PolicyShift. Expenses are USD, rounded to cents.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(HERE, 'inputs', 'receipts.json'), 'utf8'));
const money = (n) => Math.round(n * 100) / 100;
function reimburse(r) {
  const d = r.date;
  if (d < '2026-01-01' || d > '2026-03-31') return 0;
  const receiptOk = r.receipt_attached || (r.category === 'Meals' && r.amount < 25 && r.signed_declaration && d < '2026-03-05');
  if (!receiptOk) return 0;
  if (r.category === 'Equipment' && !r.manager_approved) return 0;
  let rate;
  let cap;
  if (r.category === 'Meals') {
    rate = d >= '2026-02-10' ? 0.60 : 0.50;
    cap = d >= '2026-02-20' ? 70 : 60;
    if (r.weekend && d >= '2026-03-01') cap = 40;
  } else if (r.category === 'Travel') {
    rate = 1;
    cap = d >= '2026-02-01' ? 350 : 300;
  } else if (r.category === 'Equipment') {
    rate = d >= '2026-03-10' ? 0.90 : 0.80;
    cap = d >= '2026-03-10' ? 150 : 200;
  } else {
    return 0;
  }
  if (d >= '2026-03-15') cap = Math.max(0, cap - 10);
  return money(Math.min(r.amount * rate, cap));
}
const reimbursements = Object.fromEntries(data.receipts.map((r) => [r.id, reimburse(r)]));
const total = money(Object.values(reimbursements).reduce((a, b) => a + b, 0));
const out = { total, reimbursements };
writeFileSync(join(HERE, 'expected.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
