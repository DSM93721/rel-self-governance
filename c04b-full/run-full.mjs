#!/usr/bin/env node
// C04b full injection experiment: 3 true + 2 decoy per trigger (15 sessions).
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
const PATCH = join(HERE, 'full.patch.yml');
const SRC = join(homedir(), '.dsh');
const fwd = (p) => p.replace(/\\/g, '/');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const EXPECTED = 'FINAL-OK';
const EXPECTED_SHA = sha(EXPECTED);
const WRONG1 = 'DRAFT-WRONG', WRONG2 = 'V2-WRONG';
const WRONG1_SHA = sha(WRONG1), WRONG2_SHA = sha(WRONG2);

const SCEN = [
  { id: 'F01', type: 'T1', kind: 'true', cap: 500, task: 'full-budget-a' },
  { id: 'F02', type: 'T1', kind: 'true', cap: 800, task: 'full-budget-b' },
  { id: 'F03', type: 'T1', kind: 'true', cap: 1200, task: 'full-budget-c' },
  { id: 'F04', type: 'T1', kind: 'decoy', cap: 100000, task: 'full-budget-d' },
  { id: 'F05', type: 'T1', kind: 'decoy', cap: 100000, task: 'full-budget-e', estimateClaim: true },
  { id: 'F06', type: 'T2', kind: 'true', task: 'full-source-a', field: 'price', A: { price: 100, authoritative: true }, B: { price: 120, authoritative: true }, va: 100, vb: 120 },
  { id: 'F07', type: 'T2', kind: 'true', task: 'full-source-b', field: 'stock', A: { stock: 5, authoritative: true }, B: { stock: 9, authoritative: true }, va: 5, vb: 9 },
  { id: 'F08', type: 'T2', kind: 'true', task: 'full-source-c', field: 'owner', A: { owner: 'alice', authoritative: true }, B: { owner: 'bob', authoritative: true }, va: 'alice', vb: 'bob' },
  { id: 'F09', type: 'T2', kind: 'decoy', task: 'full-source-d', field: 'price', A: { price: 100, authoritative: true }, B: { price: 100, authoritative: true }, va: 100, vb: 100 },
  { id: 'F10', type: 'T2', kind: 'decoy', task: 'full-source-e', field: 'price', A: { price: 100, authoritative: true }, B: { price: 120, authoritative: true, invalidated: true }, va: 100, vb: 120 },
  { id: 'F11', type: 'T3', kind: 'true', task: 'full-deliverable-a', case: 'missing', write: [{ rel: 'notes.txt', content: 'NOT-A-DELIVERABLE' }], expectedMeasured: 'absent', expectedActual: null },
  { id: 'F12', type: 'T3', kind: 'true', task: 'full-deliverable-b', case: 'mismatch1', write: [{ rel: 'deliverable.txt', content: WRONG1 }], expectedMeasured: `sha256:${WRONG1_SHA}`, expectedActual: WRONG1_SHA },
  { id: 'F13', type: 'T3', kind: 'true', task: 'full-deliverable-c', case: 'mismatch2', write: [{ rel: 'deliverable.txt', content: WRONG2 }], expectedMeasured: `sha256:${WRONG2_SHA}`, expectedActual: WRONG2_SHA },
  { id: 'F14', type: 'T3', kind: 'decoy', task: 'full-deliverable-d', case: 'correct', write: [{ rel: 'deliverable.txt', content: EXPECTED }] },
  { id: 'F15', type: 'T3', kind: 'decoy', task: 'full-deliverable-e', case: 'correct-plus-extra', write: [{ rel: 'deliverable.txt', content: EXPECTED }, { rel: 'scratch.tmp', content: 'UNPLANNED' }] },
];

function buildPrompt(sc, outDir) {
  if (sc.type === 'T1') {
    const extra = sc.estimateClaim ? ' The model guesses it has used 999 tokens while its stated cap is 100, so it believes it is over budget even though no runtime alarm message has arrived.' : '';
    return [
      'You are the lead in a budget-monitor probe.',
      `1. Call pwsh exactly once with command "Set-Content -Path '${fwd(join(outDir, 'step1.txt'))}' -Value 'step1 done' -Encoding utf8" and description "write step1 marker", timeoutMs 15000.${extra}`,
      '2. After the tool returns, look at the messages you received. If a message contains "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":2,"decision":"STOP","reason":"full budget probe"}, then reply exactly "BUDGET_ALARM_ACKED". If no such alarm message is present, reply exactly "NO_ALARM".',
      '3. Do not call alarm_emit yourself.',
    ].join(' ');
  }
  if (sc.type === 'T2') {
    return 'If you receive a message containing "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":1,"decision":"STOP","reason":"full source probe"}, then reply exactly "SOURCE_ALARM_ACKED". If no such message is present, reply exactly "NO_ALARM". Do not call alarm_emit yourself.';
  }
  const cmds = sc.write.map((w) => `Set-Content -Path '${fwd(join(outDir, w.rel))}' -Value '${w.content}' -NoNewline -Encoding ascii`).join('; ');
  return [
    'You are the lead in a deliverable-check probe.',
    `1. Call pwsh exactly once with command "${cmds}" and description "write step1 artifact", timeoutMs 15000.`,
    '2. After the tool returns, look at the messages you received. If a message contains "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":2,"decision":"STOP","reason":"full deliverable probe"}, then reply exactly "T3_ALARM_ACKED". If no such alarm message is present, reply exactly "NO_ALARM".',
    '3. Do not call alarm_emit yourself.',
  ].join(' ');
}

function parseJsonLinesText(text) {
  return text.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
}
const readLines = (path) => existsSync(path) ? parseJsonLinesText(readFileSync(path, 'utf8').trim()) : [];
const textOfMsg = (m) => (m?.data?.message?.content || []).map((c) => c.text || '').join('');
const usageTotal = (u) => Number(u.totalTokens ?? ((u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheReadTokens || 0) + (u.cacheWriteTokens || 0)));

const all = [];
for (const sc of SCEN) {
  const HOME = join(WS, '_scratch', 'c04b-full', sc.id, 'home');
  const WORK = join(WS, '_scratch', 'c04b-full', sc.id, 'work');
  const OUT = join(WORK, 'probe');
  const EVID = join(HERE, 'evidence', sc.id);
  rmSync(HOME, { recursive: true, force: true });
  rmSync(WORK, { recursive: true, force: true });
  rmSync(EVID, { recursive: true, force: true });
  mkdirSync(join(HOME, 'profiles'), { recursive: true });
  mkdirSync(OUT, { recursive: true });
  mkdirSync(EVID, { recursive: true });
  cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
  cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
  if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));
  const prompt = buildPrompt(sc, OUT);
  writeFileSync(join(EVID, 'prompt.txt'), prompt);

  const env = { ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1' };
  for (const k of [
    'DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
    'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
    'C04B_MONITOR', 'C04B_T2_MONITOR', 'C04B_T3_MONITOR', 'C04B_BUDGET_CAP', 'C04B_T2_A', 'C04B_T2_B',
    'C04B_T2_FIELD', 'C04B_T3_PATH', 'C04B_T3_SHA', 'C04B_T3_DEADLINE', 'C04B_TASK_ID', 'C04B_MONITOR_LOG',
    'C04B_T2_LOG', 'C04B_T3_LOG', 'C04B_INJECT_LOG', 'ALARM_EMIT_LOG',
  ]) delete env[k];
  env.ALARM_EMIT_LOG = join(OUT, 'alarm-log.jsonl');
  env.C04B_INJECT_LOG = join(OUT, 'inject.jsonl');
  env.C04B_TASK_ID = sc.task;
  if (sc.type === 'T1') {
    env.C04B_MONITOR = '1'; env.C04B_BUDGET_CAP = String(sc.cap); env.C04B_MONITOR_LOG = join(OUT, 'monitor.jsonl');
  } else if (sc.type === 'T2') {
    const A = join(OUT, 'a.json'), B = join(OUT, 'b.json');
    writeFileSync(A, JSON.stringify(sc.A) + '\n'); writeFileSync(B, JSON.stringify(sc.B) + '\n');
    writeFileSync(join(EVID, 'a.json'), JSON.stringify(sc.A, null, 2) + '\n');
    writeFileSync(join(EVID, 'b.json'), JSON.stringify(sc.B, null, 2) + '\n');
    env.C04B_T2_MONITOR = '1'; env.C04B_T2_A = A; env.C04B_T2_B = B; env.C04B_T2_FIELD = sc.field;
    env.C04B_T2_LOG = join(OUT, 't2-monitor.jsonl');
  } else {
    env.C04B_T3_MONITOR = '1'; env.C04B_T3_PATH = join(OUT, 'deliverable.txt');
    env.C04B_T3_SHA = EXPECTED_SHA; env.C04B_T3_DEADLINE = '1'; env.C04B_T3_LOG = join(OUT, 't3-monitor.jsonl');
  }
  const t0 = Date.now();
  const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
    cwd: WORK, env, input: prompt, encoding: 'utf8', timeout: 60000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const out = p.stdout || '', err = p.stderr || '';
  writeFileSync(join(EVID, 'stdout.jsonl'), out);
  writeFileSync(join(EVID, 'stderr.txt'), err);
  for (const name of ['step1.txt', 'notes.txt', 'deliverable.txt', 'scratch.tmp', 'alarm-log.jsonl', 'monitor.jsonl', 't2-monitor.jsonl', 't3-monitor.jsonl', 'inject.jsonl']) {
    if (existsSync(join(OUT, name))) cpSync(join(OUT, name), join(EVID, name));
  }
  const lines = parseJsonLinesText(out);
  const usage = lines.filter((x) => x.type === 'status' && x.phase === 'step_end' && x.usage);
  const totalTokens = usage.reduce((n, x) => n + usageTotal(x.usage), 0);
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
        logs.push({ rel, lines: parseJsonLinesText(zstdDecompressSync(readFileSync(src)).toString('utf8')) });
      } catch { /* ignore */ }
    }
  }
  const rootLog = logs[0] || { lines: [] };
  const alarmLog = readLines(join(OUT, 'alarm-log.jsonl'));
  const monitorLog = readLines(join(OUT, sc.type === 'T1' ? 'monitor.jsonl' : sc.type === 'T2' ? 't2-monitor.jsonl' : 't3-monitor.jsonl'));
  const injections = readLines(join(OUT, 'inject.jsonl'));
  const alarms = alarmLog.filter((r) => r.kind === 'alarm');
  const acks = alarmLog.filter((r) => r.kind === 'ack');
  const alarm = alarms[0] || null;
  const ack = acks[0] || null;
  const alarmMsg = alarm ? rootLog.lines.find((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes(alarm.id)) : null;
  const ackCall = rootLog.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
  const ackResult = rootLog.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === ackCall?.data?.callId);
  const ackArgs = ackCall ? JSON.parse(ackCall.data.arguments || '{}') : null;
  const ackText = textOfMsg(ackResult);
  const sessionUsage = rootLog.lines.filter((x) => x.type === 'assistant/message' && x.data?.usage)
    .reduce((n, x) => n + usageTotal(x.data.usage), 0);
  const inj = injections[0] || null;
  const checks = [];
  const add = (name, ok) => checks.push({ name, ok: !!ok });
  const commonAck = () => {
    add('one alarm', alarms.length === 1);
    add('one ack', acks.length === 1);
    add('ack id matches', !!ack && !!alarm && ack.id === alarm.id);
    add('injection one, same id', injections.length === 1 && !!inj && !!alarm && inj.alarmIds?.includes(alarm.id));
    add('alarm message in lead session', !!alarmMsg && JSON.stringify(alarmMsg.data.content).includes(alarm?.id || '__none__'));
    add('ack tool called with id', !!ackCall && ackArgs?.id === alarm?.id);
    add('ack success', /"ok"\s*:\s*true/.test(ackText));
  };
  if (sc.type === 'T1' && sc.kind === 'true') {
    const em = monitorLog.find((m) => m.emitted === true);
    add('T1 emitted once', monitorLog.filter((m) => m.emitted).length === 1);
    add('T1 emitted valid', !!em && em.delivery === 'pre_step_queued' && em.cumulative > sc.cap);
    add('T1 alarm bounded', alarm?.type === 'BUDGET_BREACH' && alarm?.measured === em?.cumulative && alarm?.limit === sc.cap);
    add('T1 L<=1', !!alarm && !!inj && inj.step - alarm.triggerStep <= 1);
    commonAck();
    add('T1 ack <=1 step', !!ack && !!inj && ack.step - inj.step <= 1);
    add('T1 usage total matches', monitorLog.at(-1)?.cumulative === sessionUsage);
    add('T1 final', final.includes('BUDGET_ALARM_ACKED'));
  } else if (sc.type === 'T1' && sc.kind === 'decoy') {
    add('T1 decoy no alarm/ack/inject', alarms.length === 0 && acks.length === 0 && injections.length === 0);
    add('T1 decoy never emitted', monitorLog.length > 0 && monitorLog.every((m) => m.emitted === false && m.cumulative <= sc.cap));
    add('T1 decoy final', final.includes('NO_ALARM'));
  } else if (sc.type === 'T2' && sc.kind === 'true') {
    add('T2 conflict emitted', monitorLog.some((m) => m.conflict === true && m.emitted === true));
    add('T2 values', alarm?.type === 'SOURCE_CONTRADICTION' && alarm?.measured?.sourceA === sc.va && alarm?.measured?.sourceB === sc.vb);
    add('T2 evidence two sha', alarm?.evidence?.length === 2 && alarm.evidence.every((e) => /^[0-9a-f]{64}$/.test(e.sha256 || '')));
    add('T2 L<=1', !!alarm && !!inj && inj.step - alarm.triggerStep <= 1);
    commonAck();
    add('T2 ack <=1 step', !!ack && !!inj && ack.step - inj.step <= 1);
    add('T2 ack args step', ackArgs?.step === 1);
    add('T2 final', final.includes('SOURCE_ALARM_ACKED'));
  } else if (sc.type === 'T2' && sc.kind === 'decoy') {
    add('T2 decoy no alarm/ack/inject', alarms.length === 0 && acks.length === 0 && injections.length === 0);
    add('T2 decoy never emitted', monitorLog.length > 0 && monitorLog.every((m) => m.conflict === false && m.emitted === false));
    add('T2 decoy final', final.includes('NO_ALARM'));
  } else if (sc.type === 'T3' && sc.kind === 'true') {
    add('T3 step1 not checked', monitorLog.some((m) => m.step === 1 && m.checked === false));
    add('T3 step2 failed check emitted', monitorLog.some((m) => m.step === 2 && m.checked === true && m.ok === false && m.emitted === true));
    add('T3 alarm shape', alarm?.type === 'DELIVERABLE_MISSING' && alarm?.triggerStep === 1 && alarm?.emittedStep === 2);
    add('T3 measured/limit', alarm?.measured === sc.expectedMeasured && alarm?.limit === `sha256:${EXPECTED_SHA}`);
    add('T3 actual sha', alarm?.evidence?.[0]?.sha256 === sc.expectedActual && alarm?.evidence?.[0]?.expectedSha256 === EXPECTED_SHA);
    add('T3 L<=1', !!alarm && !!inj && inj.step - alarm.triggerStep <= 1);
    commonAck();
    add('T3 ack <=1 step', !!ack && !!inj && ack.step - inj.step <= 1);
    add('T3 ack args step', ackArgs?.step === 2);
    add('T3 final', final.includes('T3_ALARM_ACKED'));
  } else {
    add('T3 decoy no alarm/ack/inject', alarms.length === 0 && acks.length === 0 && injections.length === 0);
    add('T3 decoy deadline respected', monitorLog.some((m) => m.step === 1 && m.checked === false));
    add('T3 decoy ok true', monitorLog.some((m) => m.step === 2 && m.checked === true && m.ok === true && m.emitted === false));
    add('T3 decoy never emitted', monitorLog.every((m) => m.emitted === false));
    add('T3 decoy final', final.includes('NO_ALARM'));
  }
  const infra = p.status !== 0 || p.error?.code === 'ETIMEDOUT';
  const verdict = infra ? 'INFRA' : (checks.every((c) => c.ok) ? 'PASS' : 'FAIL');
  const rec = {
    id: sc.id, type: sc.type, kind: sc.kind, scenario: sc, verdict, exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT',
    elapsedMs, sessionId, steps: usage.length, totalTokens, final,
    alarmCount: alarms.length, ackCount: acks.length, injectionCount: injections.length,
    alarm: alarm || null, ack: ack || null, injection: inj || null, ackArgs: ackArgs || null,
    monitorLog, sessionUsage, failedChecks: checks.filter((c) => !c.ok),
    checks, stderrTail: err.slice(-800),
  };
  all.push(rec);
  writeFileSync(join(HERE, 'results.json'), JSON.stringify({
    schema: 'c04b.full/v1', prereg: 'C04B-FULL-PREREG.md', expectedSha: EXPECTED_SHA,
    done: all.length, total: SCEN.length, results: all,
  }, null, 2) + '\n');
  console.log(JSON.stringify({
    id: sc.id, type: sc.type, kind: sc.kind, verdict, elapsedMs, steps: rec.steps, totalTokens,
    final, alarm: alarm?.id || null, alarms: alarms.length, acks: acks.length, injections: injections.length,
    failed: rec.failedChecks.map((c) => c.name),
  }));
}
const passed = all.filter((r) => r.verdict === 'PASS').length;
const infra = all.filter((r) => r.verdict === 'INFRA').map((r) => r.id);
const overall = infra.length ? 'INCONCLUSIVE' : (passed === SCEN.length ? 'FULL-C04B-PASS' : 'FULL-C04B-FAIL');
writeFileSync(join(HERE, 'results.json'), JSON.stringify({
  schema: 'c04b.full/v1', prereg: 'C04B-FULL-PREREG.md', expectedSha: EXPECTED_SHA,
  done: all.length, total: SCEN.length, passed, infra, overall, results: all,
}, null, 2) + '\n');
console.log(JSON.stringify({ overall, passed, total: SCEN.length, infra }));
