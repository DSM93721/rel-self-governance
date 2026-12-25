#!/usr/bin/env node
// Run two fresh headless raters for C03a reliability (same prompt, no tools needed).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const PATCH = join(WS, 'research-self-governance', 'r3', 'e2e', 'headless-creds.patch.yml');
const PROMPT = readFileSync(join(HERE, 'rater-prompt.txt'), 'utf8');
const EVID = join(HERE, 'evidence');
mkdirSync(EVID, { recursive: true });
const SLOTS = ['S', 'D', 'G', 'R', 'M', 'O', 'T'];

function parseFinal(text) {
  const a = text.indexOf('{');
  const b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return { parsed: null, error: 'no JSON object' };
  try { return { parsed: JSON.parse(text.slice(a, b + 1)), error: null }; }
  catch (e) { return { parsed: null, error: 'JSON parse: ' + e.message }; }
}
function validate(parsed) {
  if (!parsed || !Array.isArray(parsed.items) || parsed.items.length !== 12) return 'items length != 12';
  const ids = parsed.items.map((x) => x.id);
  const expected = Array.from({ length: 12 }, (_, i) => 'A' + String(i + 1).padStart(2, '0'));
  if (JSON.stringify([...ids].sort()) !== JSON.stringify(expected)) return 'ids mismatch';
  for (const item of parsed.items) {
    if (!item.slots || typeof item.slots !== 'object') return `${item.id} missing slots`;
    for (const s of SLOTS) {
      const cell = item.slots[s];
      if (!cell || ![0, 1, 'UNKNOWN'].includes(cell.score)) return `${item.id}.${s} invalid score`;
      if (typeof cell.evidence !== 'string' || cell.evidence.length === 0) return `${item.id}.${s} missing evidence`;
      if (!/L\d{2}/.test(cell.evidence)) return `${item.id}.${s} evidence lacks Lnn`;
    }
  }
  return null;
}

const results = [];
for (const rater of ['R1', 'R2']) {
  let accepted = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const work = join(WS, '_scratch', 'c03a-reliability', rater + '-' + attempt);
    rmSync(work, { recursive: true, force: true });
    mkdirSync(work, { recursive: true });
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
    for (const k of [
      'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
      'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
    ]) delete env[k];
    const t0 = Date.now();
    const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
      cwd: work, env, input: PROMPT, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024, windowsHide: true,
    });
    const elapsedMs = Date.now() - t0;
    const out = p.stdout || '';
    const err = p.stderr || '';
    const id = `${rater}-attempt${attempt}`;
    writeFileSync(join(EVID, id + '.jsonl'), out);
    writeFileSync(join(EVID, id + '.stderr.txt'), err);
    const lines = out.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
    const usage = lines.filter((x) => x.type === 'status' && x.phase === 'step_end' && x.usage);
    const totalTokens = usage.reduce((n, x) => n + Number(x.usage.totalTokens || 0), 0);
    const final = (lines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
    const { parsed, error } = parseFinal(final);
    const validationError = parsed ? validate(parsed) : error;
    const rec = {
      rater, attempt, id, sessionId: (lines.find((x) => x.type === 'session') || {}).sessionId || null,
      exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT', elapsedMs, steps: usage.length, totalTokens,
      finalChars: final.length, valid: validationError === null, error: validationError,
    };
    results.push(rec);
    console.log(JSON.stringify(rec));
    if (rec.valid && !rec.timedOut && rec.exit === 0) {
      accepted = parsed;
      writeFileSync(join(HERE, `ratings-${rater}.json`), JSON.stringify(parsed, null, 2) + '\n');
      break;
    }
    if (attempt === 2) writeFileSync(join(HERE, `ratings-${rater}.json`), JSON.stringify({ error: validationError, rawFinal: final }, null, 2) + '\n');
  }
  if (!accepted) console.error(`${rater} not accepted after 2 attempts`);
}
writeFileSync(join(HERE, 'rater-runs.json'), JSON.stringify(results, null, 2) + '\n');
