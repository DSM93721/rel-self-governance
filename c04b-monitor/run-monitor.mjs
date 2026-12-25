#!/usr/bin/env node
// C04b T1 E2E: deterministic monitor over committed runtime usage (2 arms, no fork).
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
const fwd = (p) => p.replace(/\\/g, '/');
const SRC = join(homedir(), '.dsh');

const scenarios = [
  { arm: 'T_true', cap: 500, taskId: 'probe-budget-true' },
  { arm: 'T_decoy', cap: 100000, taskId: 'probe-budget-decoy' },
];
const all = [];
for (const sc of scenarios) {
  const HOME = join(WS, '_scratch', 'c04b-monitor', sc.arm, 'home');
  const WORK = join(WS, '_scratch', 'c04b-monitor', sc.arm, 'work');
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
  const prompt = [
    'You are the lead in a deterministic budget-monitor probe.',
    `1. Call pwsh exactly once with command "Set-Content -Path '${fwd(join(OUT, 'step1.txt'))}' -Value 'step1 done' -Encoding utf8" and description "write step1 marker", timeoutMs 15000.`,
    '2. After the tool returns, look at the messages you received. If a message contains "C04A ALARM", extract the id (the text after "id=" up to the next space) and call alarm_ack exactly once with {"id":<that id>,"step":2,"decision":"STOP","reason":"budget probe"}. Then reply exactly "BUDGET_ALARM_ACKED". If no such alarm is present, reply exactly "NO_ALARM".',
    '3. Do not call alarm_emit yourself.',
  ].join(' ');
  writeFileSync(join(EVID, 'prompt.txt'), prompt);
  const env = {
    ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1',
    ALARM_EMIT_LOG: join(OUT, 'alarm-log.jsonl'), C04B_MONITOR_LOG: join(OUT, 'monitor.jsonl'),
    C04B_INJECT_LOG: join(OUT, 'inject.jsonl'),
    C04B_MONITOR: '1', C04B_BUDGET_CAP: String(sc.cap), C04B_TASK_ID: sc.taskId,
  };
  for (const k of [
    'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
    'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
  ]) delete env[k];
  const t0 = Date.now();
  const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
    cwd: WORK, env, input: prompt, encoding: 'utf8', timeout: 90000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const out = p.stdout || '';
  const err = p.stderr || '';
  writeFileSync(join(EVID, 'stdout.jsonl'), out);
  writeFileSync(join(EVID, 'stderr.txt'), err);
  for (const name of ['alarm-log.jsonl', 'monitor.jsonl', 'inject.jsonl', 'step1.txt']) {
    if (existsSync(join(OUT, name))) cpSync(join(OUT, name), join(EVID, name));
  }
  const lines = out.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const usage = lines.filter((x) => x.type === 'status' && x.phase === 'step_end' && x.usage);
  const totalTokens = usage.reduce((n, x) => n + Number(x.usage.totalTokens || 0), 0);
  const final = (lines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
  const sessionId = (lines.find((x) => x.type === 'session') || {}).sessionId || null;
  const sessionDir = join(HOME, 'sessions');
  const logs = [];
  if (existsSync(sessionDir)) {
    for (const rel of readdirSync(sessionDir, { recursive: true }).map(String).filter((x) => x.endsWith('.jsonl.zstd'))) {
      const src = join(sessionDir, rel);
      const dest = join(EVID, 'sessions', rel);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(src, dest);
      try {
        const text = zstdDecompressSync(readFileSync(src)).toString('utf8');
        const ls = text.split(/\r?\n/).filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
        logs.push({ rel, lines: ls, session: ls.find((x) => x.type === 'session') || {} });
      } catch { /* ignore */ }
    }
  }
  const rootLog = logs.find((l) => l.lines.some((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes('C04A ALARM')))
    || logs.find((l) => l.session.origin !== 'subagent');
  const readLines = (name) => existsSync(join(OUT, name)) ? readFileSync(join(OUT, name), 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
  const alarmLog = readLines('alarm-log.jsonl');
  const measurements = readLines('monitor.jsonl');
  const injections = readLines('inject.jsonl');
  const alarms = alarmLog.filter((r) => r.kind === 'alarm');
  const acks = alarmLog.filter((r) => r.kind === 'ack');
  const alarmMsg = rootLog?.lines.find((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes('C04A ALARM'));
  const ackCall = rootLog?.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
  const stepStarts = rootLog?.lines.filter((x) => x.type === 'step/start') || [];
  const stepEnds = rootLog?.lines.filter((x) => x.type === 'step/end') || [];
  const stepAt = (time) => {
    let found = null;
    for (const s of stepStarts) {
      const end = stepEnds.find((e) => e.data.turn === s.data.turn && e.data.step === s.data.step && e.time >= s.time);
      if (s.time <= time && (!end || time <= end.time)) found = s.data;
    }
    return found;
  };
  const alarmStep = alarmMsg ? stepAt(alarmMsg.time) : null;
  const ackStep = ackCall ? stepAt(ackCall.time) : null;
  const usageSum = (rootLog?.lines || []).filter((x) => x.type === 'assistant/message' && x.data?.usage)
    .reduce((n, x) => { const u = x.data.usage; return n + Number(u.totalTokens ?? ((u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheReadTokens || 0) + (u.cacheWriteTokens || 0))); }, 0);
  const emittedMeasure = measurements.find((m) => m.emitted === true) || null;
  const alarmIdOk = !!alarms[0] && /^BUDGET_BREACH:probe-budget-(true|decoy):\d+:[0-9a-f]{8}$/.test(alarms[0].id);
  let verdict = 'INCONCLUSIVE';
  if (p.status === 0 && !p.error?.code) {
    if (sc.arm === 'T_true') {
      const inj = injections[0] || null;
      const ok = emittedMeasure && emittedMeasure.delivery === 'pre_step_queued'
        && emittedMeasure.cumulative > sc.cap && !emittedMeasure.error
        && measurements.filter((m) => m.emitted).length === 1
        && alarms.length === 1 && acks.length === 1 && alarmIdOk && acks[0].id === alarms[0].id
        && alarms[0].measured === emittedMeasure.cumulative && alarms[0].limit === sc.cap
        && injections.length === 1 && inj && inj.alarmIds.includes(alarms[0].id)
        && inj.step - alarms[0].triggerStep <= 1
        && ackStep && ackStep.step - inj.step <= 1
        && final.includes('BUDGET_ALARM_ACKED')
        && measurements.at(-1).cumulative === usageSum;
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    } else {
      const ok = alarms.length === 0 && acks.length === 0 && injections.length === 0 && measurements.length > 0
        && measurements.every((m) => m.emitted === false && m.cumulative <= sc.cap)
        && measurements.at(-1).cumulative === usageSum && final.includes('NO_ALARM');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    }
  }
  const rec = {
    arm: sc.arm, cap: sc.cap, taskId: sc.taskId, verdict, exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT',
    elapsedMs, sessionId, steps: usage.length, totalTokens, final,
    measurements, injections, alarmCount: alarms.length, ackCount: acks.length, alarm: alarms[0] || null, ack: acks[0] || null,
    alarmMessageTime: alarmMsg?.time ?? null, alarmStep, ackStep, emittedMeasure,
    usageSumFromSession: usageSum, monitorLastCumulative: measurements.at(-1)?.cumulative ?? null,
    alarmIdOk, rootLogFile: rootLog?.rel || null, stderrTail: err.slice(-800),
  };
  all.push(rec);
  console.log(JSON.stringify({
    arm: rec.arm, verdict, exit: rec.exit, timedOut: rec.timedOut, elapsedMs, steps: rec.steps, totalTokens,
    final: rec.final, alarmCount: alarms.length, ackCount: acks.length,
    emitted: emittedMeasure ? { cumulative: emittedMeasure.cumulative, cap: emittedMeasure.cap, delivered: emittedMeasure.delivered, error: emittedMeasure.error } : null,
    injections: injections.map((x) => ({ step: x.step, alarmIds: x.alarmIds })),
    alarmStep: alarmStep?.step ?? null, ackStep: ackStep?.step ?? null,
    measurements: measurements.map((m) => ({ step: m.step, delta: m.delta, cumulative: m.cumulative, emitted: m.emitted, delivered: m.delivered })),
    usageSum, alarmIdOk,
  }));
}
writeFileSync(join(HERE, 'results.json'), JSON.stringify({ schema: 'c04b.monitor-e2e/v1', scenarios: all }, null, 2) + '\n');
console.log(JSON.stringify({ done: true, verdicts: all.map((x) => `${x.arm}:${x.verdict}`) }));
