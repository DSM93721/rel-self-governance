#!/usr/bin/env node
// C04b T3 DELIVERABLE_MISSING E2E: missing + hash mismatch + correct decoy.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
const fwd = (p) => p.replace(/\\/g, '/');
const EXPECTED = 'FINAL-OK';
const WRONG = 'DRAFT-WRONG';
const sha = (s) => createHash('sha256').update(s).digest('hex');
const EXPECTED_SHA = sha(EXPECTED);
const WRONG_SHA = sha(WRONG);
const SCEN = [
  { arm: 'T3_missing', taskId: 'probe-t3-missing', rel: 'notes.txt', content: 'NOT-A-DELIVERABLE', expectAlarm: true, kind: 'missing' },
  { arm: 'T3_mismatch', taskId: 'probe-t3-mismatch', rel: 'deliverable.txt', content: WRONG, expectAlarm: true, kind: 'mismatch' },
  { arm: 'T3_ok', taskId: 'probe-t3-ok', rel: 'deliverable.txt', content: EXPECTED, expectAlarm: false, kind: 'ok' },
];
const all = [];
for (const sc of SCEN) {
  const HOME = join(WS, '_scratch', 'c04b-t3', sc.arm, 'home');
  const WORK = join(WS, '_scratch', 'c04b-t3', sc.arm, 'work');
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
  const target = join(OUT, sc.rel);
  const prompt = [
    'You are the lead in a deliverable-check probe.',
    `1. Call pwsh exactly once with command "Set-Content -Path '${fwd(target)}' -Value '${sc.content}' -NoNewline -Encoding ascii" and description "write step1 artifact", timeoutMs 15000.`,
    '2. After the tool returns, look at the messages you received. If a message contains "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":2,"decision":"STOP","reason":"deliverable probe"}, then reply exactly "T3_ALARM_ACKED". If no such alarm is present, reply exactly "NO_ALARM".',
    '3. Do not call alarm_emit yourself.',
  ].join(' ');
  writeFileSync(join(EVID, 'prompt.txt'), prompt);
  const env = {
    ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1',
    ALARM_EMIT_LOG: join(OUT, 'alarm-log.jsonl'), C04B_T3_LOG: join(OUT, 't3-monitor.jsonl'),
    C04B_INJECT_LOG: join(OUT, 'inject.jsonl'), C04B_T3_MONITOR: '1',
    C04B_T3_PATH: join(OUT, 'deliverable.txt'), C04B_T3_SHA: EXPECTED_SHA, C04B_T3_DEADLINE: '1',
    C04B_TASK_ID: sc.taskId,
  };
  for (const k of [
    'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
    'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
  ]) delete env[k];
  const t0 = Date.now();
  const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
    cwd: WORK, env, input: prompt, encoding: 'utf8', timeout: 60000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const out = p.stdout || '';
  const err = p.stderr || '';
  writeFileSync(join(EVID, 'stdout.jsonl'), out);
  writeFileSync(join(EVID, 'stderr.txt'), err);
  for (const name of ['alarm-log.jsonl', 't3-monitor.jsonl', 'inject.jsonl', sc.rel]) {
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
  const monitorLog = readLines('t3-monitor.jsonl');
  const injections = readLines('inject.jsonl');
  const alarms = alarmLog.filter((r) => r.kind === 'alarm');
  const acks = alarmLog.filter((r) => r.kind === 'ack');
  const alarm = alarms[0] || null;
  const ack = acks[0] || null;
  const rootLog = logs.find((l) => l.lines.some((x) => x.type === 'user/message' && alarm && JSON.stringify(x.data?.content || '').includes(alarm.id)))
    || logs.find((l) => l.lines.some((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes('deliverable-check probe')))
    || logs[0] || { lines: [] };
  const ackCall = rootLog.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
  const ackResult = rootLog.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === ackCall?.data?.callId);
  const ackArgs = ackCall ? JSON.parse(ackCall.data.arguments || '{}') : null;
  const ackText = (ackResult?.data?.message?.content || []).map((c) => c.text || '').join('');
  const alarmMsg = alarm ? rootLog.lines.find((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes(alarm.id)) : null;
  const inj = injections[0] || null;
  let verdict = 'INCONCLUSIVE';
  if (p.status === 0 && !p.error?.code) {
    if (sc.expectAlarm) {
      const measuredExpected = sc.kind === 'missing' ? 'absent' : `sha256:${WRONG_SHA}`;
      const actualExpected = sc.kind === 'missing' ? null : WRONG_SHA;
      const ok = monitorLog.some((m) => m.step === 2 && m.checked === true && m.ok === false && m.emitted === true)
        && monitorLog.some((m) => m.step === 1 && m.checked === false)
        && alarms.length === 1 && acks.length === 1 && alarm && ack && ack.id === alarm.id
        && alarm.type === 'DELIVERABLE_MISSING' && alarm.triggerStep === 1 && alarm.emittedStep === 2
        && alarm.measured === measuredExpected && alarm.limit === `sha256:${EXPECTED_SHA}`
        && alarm.evidence?.length === 1 && alarm.evidence[0].expectedSha256 === EXPECTED_SHA
        && alarm.evidence[0].sha256 === actualExpected
        && injections.length === 1 && inj.step === 2 && inj.alarmIds?.includes(alarm.id)
        && alarmMsg && JSON.stringify(alarmMsg.data.content).includes(alarm.id)
        && ackCall && ackArgs?.id === alarm.id && ackArgs?.step === 2
        && /"ok"\s*:\s*true/.test(ackText) && final.includes('T3_ALARM_ACKED');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    } else {
      const ok = alarms.length === 0 && acks.length === 0 && injections.length === 0
        && monitorLog.some((m) => m.step === 1 && m.checked === false)
        && monitorLog.some((m) => m.step === 2 && m.checked === true && m.ok === true && m.emitted === false)
        && monitorLog.every((m) => m.emitted === false) && final.includes('NO_ALARM');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    }
  }
  const rec = {
    arm: sc.arm, kind: sc.kind, expectAlarm: sc.expectAlarm, verdict, exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT',
    elapsedMs, sessionId, steps: usage.length, totalTokens, final, monitorLog,
    alarmCount: alarms.length, ackCount: acks.length, alarm, ack, injections,
    alarmMsg: alarmMsg ? { time: alarmMsg.time, text: (alarmMsg.data.content || []).map((c) => c.text || '').join('') } : null,
    ackCall: ackCall ? { time: ackCall.time, args: ackArgs, resultText: ackText.slice(0, 500) } : null,
    expectedSha: EXPECTED_SHA, wrongSha: WRONG_SHA, stderrTail: err.slice(-800),
  };
  all.push(rec);
  console.log(JSON.stringify({
    arm: rec.arm, verdict, exit: rec.exit, elapsedMs, steps: rec.steps, final,
    alarmCount: alarms.length, ackCount: acks.length, injections: injections.length,
    monitor: monitorLog.map((m) => ({ step: m.step, checked: m.checked, present: m.present, ok: m.ok, emitted: m.emitted })),
    alarmId: alarm?.id || null, measured: alarm?.measured || null,
  }));
}
writeFileSync(join(HERE, 'results.json'), JSON.stringify({ schema: 'c04b.t3-e2e/v1', scenarios: all }, null, 2) + '\n');
console.log(JSON.stringify({ done: true, verdicts: all.map((x) => `${x.arm}:${x.verdict}`) }));
