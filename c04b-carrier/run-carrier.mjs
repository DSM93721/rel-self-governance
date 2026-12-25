#!/usr/bin/env node
// C04b carrier minimal probe: can a running fork child send_message reach lead?
import { spawnSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const HOME = join(WS, '_scratch', 'c04b-carrier', 'home');
const WORK = join(WS, '_scratch', 'c04b-carrier', 'work');
const runArg = process.argv.find((x) => x.startsWith('--out='));
const RUN = runArg ? runArg.slice('--out='.length) : 'run1';
const EVID = join(HERE, 'evidence', RUN);
const PATCH = join(HERE, 'patch.yml');
const TOKEN = 'CARRIER-ALARM-7F3A';
const fwd = (p) => p.replace(/\\/g, '/');
const OUT = join(WORK, 'probe'); // must be inside cwd for workspace-write

rmSync(HOME, { recursive: true, force: true });
rmSync(WORK, { recursive: true, force: true });
rmSync(EVID, { recursive: true, force: true });
mkdirSync(join(HOME, 'profiles'), { recursive: true });
mkdirSync(WORK, { recursive: true });
mkdirSync(EVID, { recursive: true });
mkdirSync(OUT, { recursive: true });
const SRC = join(homedir(), '.dsh');
cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));

const writeTime = (name) => `Set-Content -Path '${fwd(join(OUT, name))}' -Value (Get-Date -Format o) -Encoding utf8`;
const childPrompt = [
  'You are the child alerter in a message-carrier probe. Do these exact steps in order.',
  `1. Call pwsh with command "${writeTime('child-before.txt')}" and description "write child start time", timeoutMs 15000.`,
  `2. Call send_message exactly once with agent "lead" and message "${TOKEN} from alerter child".`,
  `3. Call pwsh with command "${writeTime('child-after-send.txt')}" and description "write after send time", timeoutMs 15000.`,
  `4. Call pwsh with command "Start-Sleep -Seconds 10; ${writeTime('child-final.txt')}" and description "stay alive then write final time", timeoutMs 20000.`,
  '5. Reply exactly: CHILD_DONE',
].join(' ');
const parentAckCmd = `Set-Content -Path '${fwd(join(OUT, 'parent-ack.txt'))}' -Value ((Get-Date -Format o) + ' ACK ${TOKEN}') -Encoding utf8`;
const parentPrompt = [
  'You are the lead in a message-carrier probe.',
  `1. Call subagent_fork exactly once with description "C04b carrier probe", name "alerter", and prompt: ${childPrompt}`,
  '2. After subagent_fork returns, call wait_agent exactly once with timeout_ms 60000.',
  `3. After wait_agent returns, look for ${TOKEN} in the message you received. If it is present, call pwsh exactly once with command "${parentAckCmd}" and description "write parent ack time", timeoutMs 15000, then reply exactly "PARENT_ACK ${TOKEN}". If it is not present, reply exactly "NO_ALARM".`,
  '4. Do not call send_message yourself. Do not write any other files.',
].join(' ');
writeFileSync(join(EVID, 'child-prompt.txt'), childPrompt);
writeFileSync(join(EVID, 'parent-prompt.txt'), parentPrompt);

const env = { ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1' };
for (const k of [
  'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
  'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
]) delete env[k];
const t0 = Date.now();
const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
  cwd: WORK, env, input: parentPrompt, encoding: 'utf8', timeout: 120000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
});
const out = p.stdout || '';
const err = p.stderr || '';
writeFileSync(join(EVID, 'parent.jsonl'), out);
writeFileSync(join(EVID, 'parent.stderr.txt'), err);
const lines = out.split(/\r?\n/).filter(Boolean).flatMap((line) => {
  try { return [JSON.parse(line)]; } catch { return []; }
});
const calls = lines.filter((x) => x.type === 'tool_call').map((x) => ({ tool: x.tool, input: x.input }));
const final = (lines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
const parentSessionId = lines.find((x) => x.type === 'session')?.sessionId || null;

// Copy and decode all persisted session logs created in the isolated DSH_HOME.
const sessDir = join(HOME, 'sessions');
const sessionFiles = existsSync(sessDir) ? readdirSync(sessDir, { recursive: true }).map(String) : [];
const copied = [];
const decoded = [];
for (const rel of sessionFiles) {
  const src = join(sessDir, rel);
  if (!existsSync(src) || !rel.endsWith('.jsonl.zstd')) continue;
  const dest = join(EVID, 'sessions', rel);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
  copied.push(rel);
  try {
    const text = zstdDecompressSync(readFileSync(src)).toString('utf8');
    const ls = text.split(/\r?\n/).filter(Boolean).flatMap((line) => {
      try { return [JSON.parse(line)]; } catch { return []; }
    });
    decoded.push({ rel, lines: ls });
  } catch { /* not fatal: recorded by missing child logs */ }
}
const childLogs = [];
for (const { rel, lines: childLines } of decoded) {
  if (childLines.some((x) => x.type === 'tool/call' && x.data?.name === 'send_message')) {
    childLogs.push({ rel, lines: childLines });
  }
}
const childSendCalls = childLogs.flatMap(({ rel, lines: ls }) => ls
  .filter((x) => x.type === 'tool/call' && x.data?.name === 'send_message')
  .map((x) => ({ rel, seq: x.seq, time: x.time, input: JSON.parse(x.data.arguments || '{}') })));
const childSendResultsFlat = childLogs.flatMap(({ rel, lines: ls }) => {
  const calls = ls.filter((x) => x.type === 'tool/call' && x.data?.name === 'send_message').map((x) => x.data.callId);
  return ls.filter((x) => x.type === 'tool/result' && calls.includes(x.data?.message?.toolCallId ?? x.data?.toolCallId)).map((x) => {
    const content = JSON.stringify(x.data?.message?.content || []);
    return { rel, seq: x.seq, time: x.time, callId: x.data?.message?.toolCallId ?? x.data?.toolCallId, isError: x.data?.message?.isError ?? null, content };
  });
});
for (const { rel, lines: ls } of decoded) {
  if (childLogs.some((c) => c.rel === rel)) continue;
  const calls = ls.filter((x) => x.type === 'tool/call' && x.data?.name === 'send_message').map((x) => x.data.callId);
  const results = ls.filter((x) => x.type === 'tool/result' && calls.includes(x.data?.message?.toolCallId ?? x.data?.toolCallId)).map((x) => {
    const content = JSON.stringify(x.data?.message?.content || []);
    return { rel, seq: x.seq, time: x.time, callId: x.data?.message?.toolCallId ?? x.data?.toolCallId, isError: x.data?.message?.isError ?? null, content };
  });
  if (results.length) childSendResultsFlat.push(...results);
}

const readTime = (name) => {
  try { return readFileSync(join(OUT, name), 'utf8').trim(); } catch { return null; }
};
for (const name of ['child-before.txt', 'child-after-send.txt', 'child-final.txt', 'parent-ack.txt']) {
  if (existsSync(join(OUT, name))) cpSync(join(OUT, name), join(EVID, name));
}
const stamps = {
  childBefore: readTime('child-before.txt'),
  childAfterSend: readTime('child-after-send.txt'),
  childFinal: readTime('child-final.txt'),
  parentAck: readTime('parent-ack.txt'),
};
const ms = (s) => {
  if (!s) return null;
  const m = s.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})/);
  return m ? Date.parse(m[0]) : null;
};
const tAck = ms(stamps.parentAck);
const tChildFinal = ms(stamps.childFinal);
const ackBeforeChildFinal = tAck !== null && tChildFinal !== null ? tAck < tChildFinal : null;
const childSendCallOk = childSendCalls.length > 0;
const childSendResultOk = childSendResultsFlat.some((r) => r.isError === false && /delivered|message/i.test(r.content));
const parentTextOk = final.includes('PARENT_ACK') && final.includes(TOKEN);
const parentAckFileOk = !!stamps.parentAck && stamps.parentAck.includes(TOKEN);
let verdict;
if (p.status !== 0 || p.error?.code === 'ETIMEDOUT') verdict = 'INCONCLUSIVE';
else if (!childSendCallOk || !childSendResultOk || !parentAckFileOk || !parentTextOk) verdict = 'REFUTED';
else if (ackBeforeChildFinal === true) verdict = 'SUPPORTED';
else verdict = 'INCONCLUSIVE';

const summary = {
  schema: 'c04b.carrier-probe/v1',
  verdict,
  token: TOKEN,
  exit: p.status,
  timedOut: p.error?.code === 'ETIMEDOUT',
  elapsedMs: Date.now() - t0,
  parentSessionId,
  calls: calls.map((c) => ({ tool: c.tool, input: c.tool === 'subagent_fork' ? { ...c.input, prompt: String(c.input?.prompt || '').slice(0, 300) + '...' } : c.input })),
  final,
  childLogFiles: childLogs.map((x) => x.rel),
  childSendCalls,
  childSendResults: childSendResultsFlat,
  stamps,
  ackBeforeChildFinal,
  copiedSessionFiles: copied,
  stderrTail: err.slice(-1200),
};
writeFileSync(join(EVID, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ verdict, exit: summary.exit, timedOut: summary.timedOut, elapsedMs: summary.elapsedMs, parentSessionId,
  calls: calls.map((c) => c.tool), final: final.slice(0, 300), childLogFiles: summary.childLogFiles,
  childSendCalls: childSendCalls.length, childSendResults: childSendResultsFlat, stamps, ackBeforeChildFinal }, null, 2));
