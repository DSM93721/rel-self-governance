#!/usr/bin/env node
// ALGE-DSH Phase 1: one-shot real headless smoke for default-off tool-algedonic.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';
import { canonicalJson } from '../../dsh-superop/lib/algedonic/rules.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const SRC = join(homedir(), '.dsh');
const PATCH = join(HERE, 'algedonic-phase1b.patch.yml');
const PREREG = join(HERE, 'ALGE-DSH-PHASE1B-PREREG.md');
const RUN = join(WS, '_scratch', 'algodsh-phase1b', 'run1');
const HOME = join(RUN, 'home'), WORK = join(RUN, 'work');
const EVID = join(HERE, 'evidence-phase1b');
const RESULT = join(HERE, 'results-phase1b.json');
const MARKER = join(HERE, 'phase1b-run1.attempted');
const parseLines = (t) => String(t).split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const sha256 = (p) => existsSync(p) ? createHash('sha256').update(readFileSync(p)).digest('hex') : null;
if (existsSync(MARKER) || existsSync(RESULT)) {
  console.error('REFUSING: Phase1B smoke already attempted or judged; frozen one-shot.');
  process.exit(2);
}
rmSync(RUN, { recursive: true, force: true }); rmSync(EVID, { recursive: true, force: true });
mkdirSync(join(HOME, 'profiles'), { recursive: true }); mkdirSync(WORK, { recursive: true }); mkdirSync(EVID, { recursive: true });
cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));
const prompt = [
  'You are the root in a pre-registered ALGE-DSH Phase 1 smoke of the experimental algedonic advisory channel.',
  '1. In your first assistant step, call the `sop` tool exactly twice with identical arguments: {"op":"math:eval","args":{"expr":"40+2","dp":0}}.',
  '2. After both tool results return, if any user message contains "[ALGEDONIC DIGEST", extract the exact id after "id=" up to the next space, call `algedonic_ack` exactly once with {"id":"<that exact id>","decision":"ACK","reason":"phase1 smoke"}.',
  '3. Then reply exactly ALGE_ACKED. If two sop calls returned and no digest message ever appeared, reply exactly NO_DIGEST instead.',
  'Do not call any other tools (no filesystem, shell, subagents, or alarm tools). Do not repeat the sop call more than twice.',
].join('\n');
writeFileSync(join(EVID, 'prompt.txt'), prompt + '\n');
const env = { ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1' };
for (const k of ['DSH_SESSION_ID', 'DSH_PROFILE', 'DSH_PROFILE_DIR', 'DSH_WEB_URL', 'DSH_SHELL', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT', 'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER', 'ALARM_EMIT_LOG', 'C04B_BUDGET_CAP', 'C04B_TASK_ID', 'C04B_TREE_MONITOR', 'C04B_MONITOR', 'C04B_TREE_LOG', 'C04B_INJECT_LOG', 'C04B_TREE_STATE_FILE', 'C06B_BOARD_DIR']) delete env[k];
writeFileSync(MARKER, JSON.stringify({ at: new Date().toISOString(), run: RUN }, null, 2) + '\n');
const t0 = Date.now();
const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
  cwd: WORK, env, input: prompt, encoding: 'utf8', timeout: 120000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
});
const elapsedMs = Date.now() - t0;
writeFileSync(join(EVID, 'stdout.jsonl'), p.stdout || '');
writeFileSync(join(EVID, 'stderr.txt'), p.stderr || '');
for (const name of ['algedonic-log.jsonl', 'algedonic-state.json']) if (existsSync(join(WORK, name))) cpSync(join(WORK, name), join(EVID, name));
if (existsSync(join(HOME, 'sessions'))) cpSync(join(HOME, 'sessions'), join(EVID, 'sessions'), { recursive: true });
const meta = {
  schema: 'algodsh.phase1b.run/v1', at: new Date().toISOString(), elapsedMs,
  exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT', spawnError: p.error ? String(p.error.message || p.error) : null,
  preregSha256: sha256(PREREG), patchSha256: sha256(PATCH),
};
writeFileSync(join(EVID, 'run-meta.json'), JSON.stringify(meta, null, 2) + '\n');

function walk(d) { return readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]); }
const stdout = parseLines(p.stdout || '');
const finalText = (stdout.filter((x) => x.type === 'final').at(-1) || {}).text || '';
const sessions = [];
if (existsSync(join(EVID, 'sessions'))) {
  for (const file of walk(join(EVID, 'sessions')).filter((f) => f.endsWith('.zstd')).sort()) {
    try {
      const lines = parseLines(zstdDecompressSync(readFileSync(file)).toString('utf8'));
      sessions.push({ file: relative(HERE, file).replace(/\\/g, '/'), header: lines.find((x) => x.type === 'session') || {}, lines });
    } catch { /* captured as missing */ }
  }
}
const root = sessions.find((s) => s.header.origin !== 'subagent') || null;
const rootLines = root?.lines || [];
const logFile = join(EVID, 'algedonic-log.jsonl');
const log = existsSync(logFile) ? parseLines(readFileSync(logFile, 'utf8')) : [];
const exceptions = log.filter((x) => x.kind === 'exception');
const digests = log.filter((x) => x.kind === 'digest');
const acks = log.filter((x) => x.kind === 'ack');
const exception = exceptions[0] || null;
const calls = rootLines.filter((x) => x.type === 'tool/call').map((x) => {
  let args = null; try { args = JSON.parse(x.data?.arguments || 'null'); } catch { args = x.data?.arguments ?? null; }
  return { name: x.data?.name, callId: x.data?.callId, args };
});
const sopCalls = calls.filter((c) => c.name === 'sop');
const sopArgs = sopCalls.map((c) => canonicalJson(c.args));
const expectedSop = sopCalls.length >= 2 && new Set(sopArgs).size === 1
  && sopCalls.every((c) => c.args?.op === 'math:eval' && c.args?.args?.expr === '40+2' && c.args?.args?.dp === 0);
const ackCalls = calls.filter((c) => c.name === 'algedonic_ack');
const ackCall = ackCalls[0] || null;
const ackResult = rootLines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === ackCall?.callId);
const ackText = (ackResult?.data?.message?.content || []).map((c) => c.text || '').join('\n');
let ackParsed = null; try { ackParsed = JSON.parse(ackText); } catch {}
const digestMessage = rootLines.find((x) => x.type === 'user/message' && exception && JSON.stringify(x.data ?? {}).includes(exception.id) && JSON.stringify(x.data ?? {}).includes('ALGEDONIC DIGEST')) || null;
const bundleLines = readFileSync(join(WS, 'dsh-superop', 'cordis.patch.yml'), 'utf8').split(/\r?\n/);
const ai = bundleLines.findIndex((l) => l.includes('- id: tool-algedonic'));
const defaultOff = ai >= 0 && bundleLines.slice(ai + 1, ai + 5).some((l) => /^\s*enabled:\s*false\s*$/.test(l));
const checks = [
  ['run exits zero without timeout/spawn error', meta.exit === 0 && !meta.timedOut && !meta.spawnError],
  ['exactly one root session and parsed logs', sessions.length === 1 && !!root],
  ['at least two successful sop calls with identical expected math:eval args', expectedSop && sopCalls.every((c) => rootLines.some((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === c.callId))],
  ['exactly one REPEATED_TOOL_CALL exception, target root', exceptions.length === 1 && exception?.type === 'REPEATED_TOOL_CALL' && exception?.target === String(root?.header?.id || '') && exception?.evidence?.threshold === 2],
  ['exactly one digest containing that exception id', digests.length === 1 && Array.isArray(digests[0].ids) && digests[0].ids.includes(exception?.id) && String(digests[0].text).includes('ALGEDONIC DIGEST')],
  ['root raw log contains injected digest with exact id', !!digestMessage],
  ['exactly one algedonic_ack call with matching id/ACK and successful result', ackCalls.length === 1 && ackCall?.args?.id === exception?.id && ackCall?.args?.decision === 'ACK' && ackParsed?.ok === true],
  ['exactly one matching ACK log record', acks.length === 1 && acks[0].id === exception?.id && acks[0].decision === 'ACK'],
  ['final contains ALGE_ACKED', finalText.includes('ALGE_ACKED')],
  ['bundle default keeps tool-algedonic enabled:false', defaultOff],
].map(([name, ok]) => ({ name, ok: !!ok }));
const infra = meta.exit !== 0 || meta.timedOut || !!meta.spawnError || !root || sessions.length === 0;
const allPass = checks.every((c) => c.ok);
const verdict = infra ? 'INCONCLUSIVE' : allPass ? 'SUPPORTED-PHASE1-MECH' : 'REFUTED';
const out = {
  schema: 'algodsh.phase1b.result/v1', verdict, allPass, checks, meta,
  finalText, exception, digests, acks, sopCallCount: sopCalls.length,
  ackCall: ackCall ? { name: ackCall.name, args: ackCall.args } : null, ackResult: ackParsed,
  hasDigestMessage: !!digestMessage, defaultOff,
  paths: { evidence: relative(WS, EVID).replace(/\\/g, '/'), log: existsSync(logFile) ? relative(HERE, logFile).replace(/\\/g, '/') : null },
  sha256: { prereg: sha256(PREREG), patch: sha256(PATCH), log: sha256(logFile), state: sha256(join(EVID, 'algedonic-state.json')) },
};
writeFileSync(RESULT, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ verdict, elapsedMs, sopCalls: sopCalls.length, exceptions: exceptions.length, digests: digests.length, acks: acks.length, finalText, failed: checks.filter((c) => !c.ok).map((c) => c.name) }));
process.exit(verdict === 'SUPPORTED-PHASE1-MECH' ? 0 : verdict === 'REFUTED' ? 3 : 4);
