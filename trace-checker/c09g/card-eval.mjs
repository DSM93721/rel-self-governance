#!/usr/bin/env node
// C09g — evaluate E/F/G from an EXTERNAL metadata card (never inferred from trace).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { evaluateTrace } from '../check.mjs';

const RULES = ['E', 'F', 'G'];

export function evaluateCard(card) {
  if (!card || typeof card !== 'object' || Array.isArray(card)) {
    return { ok: false, reason: 'card must be a JSON object' };
  }
  const trace = {};
  for (const r of RULES) {
    if (card[r] && typeof card[r] === 'object' && !Array.isArray(card[r])) trace[r] = card[r];
  }
  const out = evaluateTrace(trace);
  return {
    ok: true, cardId: card.cardId ?? null, schema: card.schema ?? null,
    rules: Object.fromEntries(RULES.map((r) => [r, out.rules[r]])),
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node card-eval.mjs <card.json>'); process.exit(2); }
  try {
    const card = JSON.parse(readFileSync(file, 'utf8'));
    console.log(JSON.stringify({ card: file, ...evaluateCard(card) }, null, 2));
  } catch (err) {
    console.error('BAD_CARD: ' + (err.message || err));
    process.exit(1);
  }
}
