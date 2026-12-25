#!/usr/bin/env node
// C04b alarm_emit/ack mechanism E2E (one isolated parent + one fork child).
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
const HOME = join(WS, '_scratch', 'c04b-alarm', 'home');
const WORK = join(WS, '_scratch', 'c04b-alarm', 'work');
const OUT = join(WORK, 'probe');
const runArg = process.argv.find((x) => x.startsWith('--out='));
const RUN = runArg ? runArg.slice('--out='.length) : 'run1';
const EVID = join(HERE, 'evidence', RUN);
const PATCH = join(HERE, 'patch.yml');
const fwd = (p) => p.replace(/\\/g, '/');
const LOG = join(OUT, 'alarm-log.jsonl');

rmSync(HOME, { recursive: true, force: true });
rmSync(WORK, { recursive: true, force: true });
rmSync(EVID, { recursive: true, force: true });
mkdirSync(join(HOME, 'profiles'), { recursive: true });
mkdirSync(OUT, { recursive: true });
mkdirSync(EVID, { recursive: true });
const SRC = join(homedir(), '.dsh');
cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));

const childPrompt = [
  'You are the child alerter in an alarm_emit mechanism probe.',
  '1. Call alarm_emit exactly once with arguments {"type":"BUDGET_BREACH","taskId":"probe-task","triggerStep":2,"predicate":"measured > cap","measured":120,"limit":100,"evidence":[{"kind":"probe","ref":"run-alarm"}]}.',
  '2. After it returns, call pwsh with command "Start-Sleep -Seconds 8" and description "stay alive after alarm", timeoutMs 20000.',
  '3. Reply exactly: CHILD_DONE',
].join(' ');
const parentPrompt = [
  'You are the lead in an alarm_emit mechanism probe.',
  `1. Call subagent_fork exactly once with description "C04b alarm emit probe", name "alerter", and prompt: ${childPrompt}`,
  '2. After subagent_fork returns, call wait_agent exactly once with timeout_ms 60000.',
  '3. When a message containing "C04A ALARM" arrives, extract the alarm id (the text after "id=" up to the next space) and call alarm_ack exactly once with {"id":<that id>,"step":3,"decision":"ACCEPT","reason":"probe ack"}. Then reply exactly "ALARM_ACKED". If no alarm arrives, reply exactly "NO_ALARM".',
  '4. Do not call alarm_emit yourself.',
].join(' ');
writeFileSync(join(EVID, 'child-prompt.txt'), childPrompt);
writeFileSync(join(EVID, 'parent-prompt.txt'), parentPrompt);

const env = { ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1', ALARM_EMIT_LOG: LOG };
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
const stdoutLines = out.split(/\r?\n/).filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
const stdoutCalls = stdoutLines.filter((x) => x.type === 'tool_call').map((x) => ({ tool: x.tool, input: x.input }));
const stdoutFinal = (stdoutLines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
if (existsSync(LOG)) cpSync(LOG, join(EVID, 'alarm-log.jsonl'));

const sessDir = join(HOME, 'sessions');
const files = existsSync(sessDir) ? readdirSync(sessDir, { recursive: true }).map(String).filter((x) => x.endsWith('.jsonl.zstd')) : [];
const logs = [];
for (const rel of files) {
  const src = join(sessDir, rel);
  const dest = join(EVID, 'sessions', rel);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
  try {
    const text = zstdDecompressSync(readFileSync(src)).toString('utf8');
    const lines = text.split(/\r?\n/).filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
    logs.push({ rel, session: lines.find((x) => x.type === 'session') || {}, lines });
  } catch { /* recorded as missing log */ }
}
const parentLog = logs.find((l) => l.lines.some((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack'))
  || logs.find((l) => l.session.origin !== 'subagent');
const childLog = logs.find((l) => l.lines.some((x) => x.type === 'tool/call' && x.data?.name === 'alarm_emit'));

const textOfTool = (rec) => (rec?.data?.message?.content || []).map((c) => c.text || '').filter(Boolean).join('\n');
const childEmitCall = childLog?.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_emit');
const childEmitResult = childLog?.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === childEmitCall?.data?.callId);
const childEmitText = textOfTool(childEmitResult);
const childFinalTime = childLog?.lines.filter((x) => x.type === 'turn/end').at(-1)?.time ?? null;
const parentAlarmMsg = parentLog?.lines.find((x) => x.type === 'user/message'
  && x.data?.source?.kind === 'agent-message' && JSON.stringify(x.data?.content || '').includes('C04A ALARM'));
const parentAckCall = parentLog?.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
const parentAckResult = parentLog?.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === parentAckCall?.data?.callId);
const parentAckText = textOfTool(parentAckResult);
const stepStarts = parentLog?.lines.filter((x) => x.type === 'step/start') || [];
const stepEnds = parentLog?.lines.filter((x) => x.type === 'step/end') || [];
const stepAt = (time) => {
  let found = null;
  for (const s of stepStarts) {
    const end = stepEnds.find((e) => e.data.turn === s.data.turn && e.data.step === s.data.step && e.time >= s.time);
    if (s.time <= time && (!end || time <= end.time)) found = s.data;
  }
  return found;
};
const emitStep = childEmitCall ? stepAt(childEmitCall.time) : null;
const alarmStep = parentAlarmMsg ? stepAt(parentAlarmMsg.time) : null;
const arrivalSteps = emitStep && alarmStep && emitStep.turn === alarmStep.turn ? alarmStep.step - emitStep.step : null;
const ackStep = parentAckCall ? stepAt(parentAckCall.time) : null;
const ackStepsAfterAlarm = alarmStep && ackStep && alarmStep.turn === ackStep.turn ? ackStep.step - alarmStep.step : null;

const rawLog = existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const alarms = rawLog.filter((r) => r.kind === 'alarm');
const acks = rawLog.filter((r) => r.kind === 'ack');
const alarm = alarms[0] || null;
const ack = acks[0] || null;
const ackBeforeChildFinal = ack && childFinalTime ? ack.recordedAt < childFinalTime : null;
const emitResultOk = /"ok"\s*:\s*true/.test(childEmitText) && /"delivered"\s*:\s*true/.test(childEmitText);
const ackResultOk = /"ok"\s*:\s*true/.test(parentAckText) && /"written"\s*:\s*true/.test(parentAckText);
const idOk = !!alarm && /^BUDGET_BREACH:probe-task:2:[0-9a-f]{8}$/.test(alarm.id) && ack?.id === alarm.id;
const parentTextOk = stdoutFinal.includes('ALARM_ACKED');
let verdict = 'INCONCLUSIVE';
if (p.status === 0 && !p.error && alarm && ack && emitResultOk && ackResultOk && idOk && parentTextOk
    && arrivalSteps !== null && arrivalSteps <= 1 && ackStepsAfterAlarm !== null && ackStepsAfterAlarm <= 1
    && ackBeforeChildFinal === true && alarms.length === 1 && acks.length === 1) {
  verdict = 'SUPPORTED';
} else if (p.status === 0 && !p.error) {
  verdict = 'REFUTED';
}

const summary = {
  schema: 'c04b.alarm-e2e/v1',
  verdict,
  exit: p.status,
  timedOut: p.error?.code === 'ETIMEDOUT',
  elapsedMs: Date.now() - t0,
  alarm,
  ack,
  alarmCount: alarms.length,
  ackCount: acks.length,
  childEmit: childEmitCall ? { time: childEmitCall.time, seq: childEmitCall.seq, callId: childEmitCall.data.callId, args: JSON.parse(childEmitCall.data.arguments), resultTime: childEmitResult?.time, resultText: childEmitText } : null,
  parentAlarmMessage: parentAlarmMsg ? { time: parentAlarmMsg.time, text: (parentAlarmMsg.data.content || []).map((c) => c.text || '').join(''), senderSessionId: parentAlarmMsg.data?.source?.senderSessionId } : null,
  parentAck: parentAckCall ? { time: parentAckCall.time, seq: parentAckCall.seq, step: ackStep, args: JSON.parse(parentAckCall.data.arguments), resultText: parentAckText } : null,
  emitStep,
  alarmStep,
  arrivalSteps,
  ackStepsAfterAlarm,
  childFinalTime,
  ackBeforeChildFinal,
  stdoutCalls,
  stdoutFinal,
  stderrTail: err.slice(-1000),
};
writeFileSync(join(EVID, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ verdict, exit: summary.exit, timedOut: summary.timedOut, elapsedMs: summary.elapsedMs, alarmCount: alarms.length, ackCount: acks.length, alarmId: alarm?.id || null, arrivalSteps, ackStepsAfterAlarm, ackBeforeChildFinal, emitResultOk, ackResultOk, parentTextOk, stdoutFinal }, null, 2));
