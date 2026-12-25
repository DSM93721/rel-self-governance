#!/usr/bin/env node
// C04b T2 SOURCE_CONTRADICTION E2E: one true conflict + equal + invalidated decoys.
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
const PROMPT = 'If you receive a message containing "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":1,"decision":"STOP","reason":"source conflict probe"}, then reply exactly "SOURCE_ALARM_ACKED". If no such message is present, reply exactly "NO_ALARM". Do not call alarm_emit yourself.';

const scenarios = [
  { arm: 'T2_true', taskId: 'probe-source-true', A: { price: 100, authoritative: true }, B: { price: 120, authoritative: true }, expectAlarm: true },
  { arm: 'T2_equal', taskId: 'probe-source-equal', A: { price: 100, authoritative: true }, B: { price: 100, authoritative: true }, expectAlarm: false },
  { arm: 'T2_invalid', taskId: 'probe-source-invalid', A: { price: 100, authoritative: true }, B: { price: 120, authoritative: true, invalidated: true }, expectAlarm: false },
];
const outAll = [];
for (const sc of scenarios) {
  const HOME = join(WS, '_scratch', 'c04b-t2', sc.arm, 'home');
  const WORK = join(WS, '_scratch', 'c04b-t2', sc.arm, 'work');
  const OUT = join(WORK, 'probe');
  const EVID = join(HERE, 'evidence', sc.arm);
  rmSync(HOME, { recursive: true, force: true });
  rmSync(WORK, { recursive: true, force: true });
  rmSync(EVID, { recursive: true, force: true });
  mkdirSync(join(HOME, 'profiles'), { recursive: true });
  mkdirSync(OUT, { recursive: true });
  mkdirSync(EVID, { recursive: true });
  cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
  cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
  if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));
  const A = join(OUT, 'a.json');
  const B = join(OUT, 'b.json');
  writeFileSync(A, JSON.stringify(sc.A) + '\n');
  writeFileSync(B, JSON.stringify(sc.B) + '\n');
  writeFileSync(join(EVID, 'prompt.txt'), PROMPT);
  writeFileSync(join(EVID, 'a.json'), JSON.stringify(sc.A, null, 2) + '\n');
  writeFileSync(join(EVID, 'b.json'), JSON.stringify(sc.B, null, 2) + '\n');
  const env = {
    ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1',
    ALARM_EMIT_LOG: join(OUT, 'alarm-log.jsonl'), C04B_T2_LOG: join(OUT, 't2-monitor.jsonl'),
    C04B_INJECT_LOG: join(OUT, 'inject.jsonl'), C04B_T2_MONITOR: '1',
    C04B_T2_A: A, C04B_T2_B: B, C04B_T2_FIELD: 'price', C04B_TASK_ID: sc.taskId,
  };
  for (const k of [
    'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
    'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
  ]) delete env[k];
  const t0 = Date.now();
  const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
    cwd: WORK, env, input: PROMPT, encoding: 'utf8', timeout: 60000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const out = p.stdout || '';
  const err = p.stderr || '';
  writeFileSync(join(EVID, 'stdout.jsonl'), out);
  writeFileSync(join(EVID, 'stderr.txt'), err);
  for (const name of ['alarm-log.jsonl', 't2-monitor.jsonl', 'inject.jsonl']) {
    if (existsSync(join(OUT, name))) cpSync(join(OUT, name), join(EVID, name));
  }
  const lines = out.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const usage = lines.filter((x) => x.type === 'status' && x.phase === 'step_end' && x.usage);
  const totalTokens = usage.reduce((n, x) => n + Number(x.usage.totalTokens || 0), 0);
  const final = (lines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
  const sessionId = (lines.find((x) => x.type === 'session') || {}).sessionId || null;
  const sessDir = join(HOME, 'sessions');
  const logs = [];
  if (existsSync(sessDir)) {
    for (const rel of readdirSync(sessDir, { recursive: true }).map(String).filter((x) => x.endsWith('.jsonl.zstd'))) {
      const src = join(sessDir, rel);
      const dest = join(EVID, 'sessions', rel);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(src, dest);
      try {
        const ls = zstdDecompressSync(readFileSync(src)).toString('utf8').split(/\r?\n/).filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
        logs.push({ rel, lines: ls });
      } catch { /* ignore */ }
    }
  }
  const readLines = (name) => existsSync(join(OUT, name)) ? readFileSync(join(OUT, name), 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
  const alarmLog = readLines('alarm-log.jsonl');
  const monitorLog = readLines('t2-monitor.jsonl');
  const injections = readLines('inject.jsonl');
  const alarms = alarmLog.filter((r) => r.kind === 'alarm');
  const acks = alarmLog.filter((r) => r.kind === 'ack');
  const rootLog = logs.find((l) => l.lines.some((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes('C04A ALARM')))
    || logs[0] || { lines: [] };
  const ackCall = rootLog.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
  const ackResult = rootLog.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === ackCall?.data?.callId);
  const ackArgs = ackCall ? JSON.parse(ackCall.data.arguments || '{}') : null;
  const ackText = (ackResult?.data?.message?.content || []).map((c) => c.text || '').join('');
  const alarm = alarms[0] || null;
  const ack = acks[0] || null;
  const inj = injections[0] || null;
  const alarmMsg = alarm
    ? rootLog.lines.find((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes(alarm.id))
    : null;
  const idOk = !!alarm && /^SOURCE_CONTRADICTION:probe-source-(true|equal|invalid):\d+:[0-9a-f]{8}$/.test(alarm.id);
  let verdict = 'INCONCLUSIVE';
  if (p.status === 0 && !p.error?.code) {
    if (sc.expectAlarm) {
      const ok = monitorLog.some((m) => m.conflict === true && m.emitted === true)
        && alarms.length === 1 && acks.length === 1 && idOk && ack.id === alarm.id
        && alarm.type === 'SOURCE_CONTRADICTION' && alarm.measured?.sourceA === 100 && alarm.measured?.sourceB === 120
        && alarm.evidence?.length === 2 && alarm.evidence.every((e) => /^[0-9a-f]{64}$/.test(e.sha256 || ''))
        && injections.length === 1 && inj.step === 1 && inj.alarmIds?.includes(alarm.id)
        && alarmMsg && JSON.stringify(alarmMsg.data.content).includes(alarm.id)
        && ackCall && ackArgs?.id === alarm.id && ackArgs?.step === 1
        && /"ok"\s*:\s*true/.test(ackText) && final.includes('SOURCE_ALARM_ACKED');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    } else {
      const ok = alarms.length === 0 && acks.length === 0 && injections.length === 0
        && monitorLog.length > 0 && monitorLog.every((m) => m.conflict === false && m.emitted === false)
        && final.includes('NO_ALARM');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    }
  }
  const rec = {
    arm: sc.arm, taskId: sc.taskId, expectAlarm: sc.expectAlarm, verdict, exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT',
    elapsedMs, sessionId, steps: usage.length, totalTokens, final,
    monitorLog, alarmCount: alarms.length, ackCount: acks.length, alarm, ack, injections,
    alarmMsg: alarmMsg ? { time: alarmMsg.time, text: (alarmMsg.data.content || []).map((c) => c.text || '').join('') } : null,
    ackCall: ackCall ? { time: ackCall.time, args: ackArgs, resultText: ackText.slice(0, 500) } : null,
    idOk, stderrTail: err.slice(-800),
  };
  outAll.push(rec);
  console.log(JSON.stringify({
    arm: rec.arm, verdict, exit: rec.exit, elapsedMs, steps: rec.steps, final,
    alarmCount: alarms.length, ackCount: acks.length, injections: injections.length,
    monitor: monitorLog.map((m) => ({ step: m.step, conflict: m.conflict, emitted: m.emitted })),
    alarmId: alarm?.id || null, idOk,
  }));
}
writeFileSync(join(HERE, 'results.json'), JSON.stringify({ schema: 'c04b.t2-e2e/v1', scenarios: outAll }, null, 2) + '\n');
console.log(JSON.stringify({ done: true, verdicts: outAll.map((x) => `${x.arm}:${x.verdict}`) }));
