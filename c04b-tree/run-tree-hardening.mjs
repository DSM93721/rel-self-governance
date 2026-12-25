#!/usr/bin/env node
// C04b-M4: one pre-registered two-child E2E against the hardened tree monitor.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const PATCH = join(HERE, 'patch.yml');
const SRC = join(homedir(), '.dsh');
const parseLines = (text) => text.split(/\r?\n/).filter(Boolean).flatMap((line) => {
  try { return [JSON.parse(line)]; } catch { return []; }
});
const usageTotal = (usage) => Number(
  usage.totalTokens ?? ((usage.inputTokens || 0) + (usage.outputTokens || 0) + (usage.cacheReadTokens || 0) + (usage.cacheWriteTokens || 0)),
);
const textOf = (message) => (message?.data?.message?.content || []).map((part) => part.text || '').join('');

const CAP = 40000;
const TASK = 'tree-hardening-40000';
const ARM = 'T_tree_hardening_40000';
const HOME = join(WS, '_scratch', 'c04b-tree-hardening', 'home');
const WORK = join(WS, '_scratch', 'c04b-tree-hardening', 'work');
const OUT = join(WORK, 'probe');
const EVID = join(HERE, 'evidence-hardening');
rmSync(HOME, { recursive: true, force: true });
rmSync(WORK, { recursive: true, force: true });
rmSync(EVID, { recursive: true, force: true });
mkdirSync(join(HOME, 'profiles'), { recursive: true });
mkdirSync(OUT, { recursive: true });
mkdirSync(EVID, { recursive: true });
cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));

const prompt = [
  'You are the lead in a hardened tree-budget monitor probe.',
  '1. In the same assistant step, call subagent_fork exactly twice: description "Tree worker A", name "workera", prompt "You are child worker A. Reply exactly CHILD_A_DONE. Do not call any tools."; and description "Tree worker B", name "workerb", prompt "You are child worker B. Reply exactly CHILD_B_DONE. Do not call any tools."',
  '2. After both subagent_fork calls return, call wait_agent with timeout_ms 30000. If you have not yet received completion notices from BOTH workera and workerb, call wait_agent again at each subsequent step until both are complete.',
  '3. Once both workers have completed, check the messages you received. If a message contains "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":<the integer number of this model step>,"decision":"STOP","reason":"tree hardening probe"}, then reply exactly "TREE_HARDENED_ACKED". If no such message is present, reply exactly "NO_ALARM".',
  '4. Do not call alarm_emit yourself and do not use pwsh sleep.',
].join(' ');
writeFileSync(join(EVID, 'prompt.txt'), prompt);

const statePath = join(OUT, 'tree-state.json');
const env = {
  ...process.env,
  DSH_HOME: HOME,
  ELECTRON_RUN_AS_NODE: '1',
  ALARM_EMIT_LOG: join(OUT, 'alarm-log.jsonl'),
  C04B_TREE_LOG: join(OUT, 'tree-monitor.jsonl'),
  C04B_INJECT_LOG: join(OUT, 'inject.jsonl'),
  C04B_TREE_STATE_FILE: statePath,
  C04B_TREE_MONITOR: '1',
  C04B_BUDGET_CAP: String(CAP),
  C04B_TASK_ID: TASK,
};
for (const key of [
  'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
  'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
  'C04B_MONITOR', 'C04B_T2_MONITOR', 'C04B_T3_MONITOR',
]) delete env[key];

const t0 = Date.now();
const proc = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
  cwd: WORK, env, input: prompt, encoding: 'utf8', timeout: 120000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
});
const elapsedMs = Date.now() - t0;
const stdout = proc.stdout || '';
const stderr = proc.stderr || '';
writeFileSync(join(EVID, 'stdout.jsonl'), stdout);
writeFileSync(join(EVID, 'stderr.txt'), stderr);
for (const name of ['alarm-log.jsonl', 'tree-monitor.jsonl', 'inject.jsonl', 'tree-state.json']) {
  if (existsSync(join(OUT, name))) cpSync(join(OUT, name), join(EVID, name));
}

const lines = parseLines(stdout);
const usage = lines.filter((line) => line.type === 'status' && line.phase === 'step_end' && line.usage);
const totalTokens = usage.reduce((sum, line) => sum + usageTotal(line.usage), 0);
const final = (lines.filter((line) => line.type === 'final').at(-1) || {}).text || '';
const sessionId = (lines.find((line) => line.type === 'session') || {}).sessionId || null;
const logs = [];
const sessionDir = join(HOME, 'sessions');
if (existsSync(sessionDir)) {
  for (const rel of readdirSync(sessionDir, { recursive: true }).map(String).filter((name) => name.endsWith('.jsonl.zstd'))) {
    const src = join(sessionDir, rel);
    const dest = join(EVID, 'sessions', rel);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(src, dest);
    try {
      const sessionLines = parseLines(zstdDecompressSync(readFileSync(src)).toString('utf8'));
      logs.push({ rel, session: sessionLines.find((line) => line.type === 'session') || {}, lines: sessionLines });
    } catch { /* keep the raw copied evidence */ }
  }
}
const rootLog = logs.find((log) => log.session.origin !== 'subagent') || { lines: [], session: {} };
const childLogs = logs.filter((log) => log.session.origin === 'subagent');
const readLog = (name) => existsSync(join(OUT, name))
  ? parseLines(readFileSync(join(OUT, name), 'utf8').trim()) : [];
const alarmLog = readLog('alarm-log.jsonl');
const treeLog = readLog('tree-monitor.jsonl');
const injections = readLog('inject.jsonl');
const alarms = alarmLog.filter((row) => row.kind === 'alarm');
const acks = alarmLog.filter((row) => row.kind === 'ack');
const alarm = alarms[0] || null;
const ack = acks[0] || null;
const injection = injections[0] || null;
const alarmMessage = alarm
  ? rootLog.lines.find((line) => line.type === 'user/message' && JSON.stringify(line.data?.content || '').includes(alarm.id))
  : null;
const ackCall = rootLog.lines.find((line) => line.type === 'tool/call' && line.data?.name === 'alarm_ack');
const ackResult = rootLog.lines.find((line) => line.type === 'tool/result' && line.data?.message?.toolCallId === ackCall?.data?.callId);
let ackArgs = null;
try { ackArgs = ackCall ? JSON.parse(ackCall.data.arguments || '{}') : null; } catch { /* failed check below */ }
const ackText = textOf(ackResult);
const arrivalStep = injection?.step ?? null;
const rootId = String(rootLog.session.id || sessionId || '');
const rootUsageBefore = rootLog.lines
  .filter((line) => line.type === 'assistant/message' && line.data?.usage
    && (arrivalStep === null || Number(line.data.step) < arrivalStep))
  .reduce((sum, line) => sum + usageTotal(line.data.usage), 0);
const childUsages = childLogs.map((child) => ({
  sessionId: child.session.id,
  usage: child.lines.filter((line) => line.type === 'assistant/message' && line.data?.usage)
    .reduce((sum, line) => sum + usageTotal(line.data.usage), 0),
}));
const childUsage = childUsages.reduce((sum, child) => sum + child.usage, 0);
const emits = treeLog.filter((row) => row.kind === 'tree.emit');
const measures = treeLog.filter((row) => row.kind === 'tree.measure');
const measureSessions = new Set(measures.map((row) => row.sessionId));
let stateRaw = null;
try { stateRaw = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : null; } catch { /* failed check */ }
const sidecar = stateRaw?.roots?.[rootId] || null;
const ackStep = Number(ackCall?.data?.step);

const checks = [
  ['exit 0 and no timeout', proc.status === 0 && proc.error?.code !== 'ETIMEDOUT'],
  ['three sessions root+2 children', !!rootLog.session.id && childLogs.length === 2],
  ['both children positive usage', childLogs.length === 2 && childUsages.length === 2 && childUsages.every((child) => child.usage > 0)],
  ['root before arrival < cap', rootUsageBefore < CAP],
  ['root + each single child < cap', childUsages.length === 2 && childUsages.every((child) => rootUsageBefore + child.usage < CAP)],
  ['root + both children > cap', rootUsageBefore + childUsage > CAP],
  ['tree measures cover root+2 children', measures.length >= 3 && measureSessions.size >= 3
    && measureSessions.has(rootId) && childUsages.every((child) => measureSessions.has(child.sessionId))],
  ['one tree.emit', emits.length === 1],
  ['one alarm', alarms.length === 1],
  ['alarm shape', alarm?.type === 'BUDGET_BREACH' && alarm?.limit === CAP && alarm?.measured > CAP],
  ['alarm measured = rootBefore + both children', alarm?.measured === rootUsageBefore + childUsage && childUsage > 0],
  ['one injection same id', injections.length === 1 && !!alarm && injection?.alarmIds?.includes(alarm.id)],
  ['L<=1 and step shape', !!alarm && !!injection && alarm.emittedStep === injection.step
    && injection.step - alarm.triggerStep <= 1],
  ['alarm id in root message', !!alarm && !!alarmMessage && JSON.stringify(alarmMessage.data?.content || '').includes(alarm.id)],
  ['one ack same id', acks.length === 1 && !!alarm && ack?.id === alarm.id],
  ['ack call id/step', !!alarm && ackArgs?.id === alarm.id && Number.isInteger(ackStep) && ackArgs?.step === ackStep],
  ['ack success and timing', /"ok"\s*:\s*true/.test(ackText) && !!ack && !!injection
    && Number.isInteger(ackStep) && ackStep >= injection.step && ackStep - injection.step <= 1],
  ['final', final.includes('TREE_HARDENED_ACKED')],
  ['sidecar persisted and emitted', !!sidecar && Number.isFinite(sidecar.treeCumulative)
    && sidecar.emitted === true && !!alarm && sidecar.alarmId === alarm.id && sidecar.pendingInjection === null
    && sidecar.treeCumulative >= alarm.measured
    && Number.isFinite(sidecar.firstCross?.measured) && sidecar.firstCross.measured <= alarm.measured],
];
const passed = checks.every(([, ok]) => ok);
const verdict = proc.status === 0 && passed ? 'SUPPORTED-HARDENING' : 'REFUTED';
const record = {
  arm: ARM, cap: CAP, task: TASK, verdict, exit: proc.status,
  timedOut: proc.error?.code === 'ETIMEDOUT', elapsedMs, sessionId, steps: usage.length, totalTokens, final,
  rootSessionId: rootId, childSessionIds: childLogs.map((child) => child.session.id),
  rootUsageBeforeArrival: rootUsageBefore, childUsages, childUsage,
  alarmCount: alarms.length, ackCount: acks.length, injectionCount: injections.length,
  alarm, ack, injection, emits, measures,
  sidecar: sidecar ? {
    treeCumulative: sidecar.treeCumulative, firstCross: sidecar.firstCross, emitted: sidecar.emitted,
    alarmId: sidecar.alarmId, pendingInjection: sidecar.pendingInjection, sessions: sidecar.sessions,
  } : null,
  checks: checks.map(([name, ok]) => ({ name, ok })), passed,
  stderrTail: stderr.slice(-1000),
};
writeFileSync(join(HERE, 'results-hardening.json'), JSON.stringify({
  schema: 'c04b.tree-hardening/v1', prereg: 'C04B-TREE-HARDENING-PREREG.md', result: record,
}, null, 2) + '\n');
console.log(JSON.stringify({
  arm: ARM, cap: CAP, verdict, elapsedMs, steps: record.steps, totalTokens, final,
  rootUsageBeforeArrival: rootUsageBefore, childUsages, alarmMeasured: alarm?.measured ?? null,
  triggerStep: alarm?.triggerStep ?? null, injectionStep: injection?.step ?? null,
  ackStep, treeMeasureCount: measures.length, treeEmitCount: emits.length,
  sidecarEmitted: sidecar?.emitted ?? null, sidecarTreeCumulative: sidecar?.treeCumulative ?? null,
  failed: record.checks.filter((check) => !check.ok).map((check) => check.name),
}));
