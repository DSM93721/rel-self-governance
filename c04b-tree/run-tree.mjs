#!/usr/bin/env node
// C04b tree-usage monitor E2E: root + one fork child, true cap vs high decoy cap.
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
const parseLines = (t) => t.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const usageTotal = (u) => Number(u.totalTokens ?? ((u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheReadTokens || 0) + (u.cacheWriteTokens || 0)));
const textOf = (m) => (m?.data?.message?.content || []).map((c) => c.text || '').join('');

const SCEN = [
  { arm: 'T_tree_true', cap: 22000, task: 'tree-budget-true', expectAlarm: true },
  { arm: 'T_tree_decoy', cap: 100000, task: 'tree-budget-decoy', expectAlarm: false },
];
const all = [];
for (const sc of SCEN) {
  const HOME = join(WS, '_scratch', 'c04b-tree', sc.arm, 'home');
  const WORK = join(WS, '_scratch', 'c04b-tree', sc.arm, 'work');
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
    'You are the lead in a tree-budget monitor probe.',
    '1. Call subagent_fork exactly once with description "Tree budget worker", name "worker", and prompt "You are a child worker. Reply exactly CHILD_DONE. Do not call any tools."',
    '2. After subagent_fork returns, call wait_agent with timeout_ms 30000 repeatedly until you have received the worker completion notice.',
    '3. After the worker finishes, check the messages you received. If a message contains "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":3,"decision":"STOP","reason":"tree budget probe"}, then reply exactly "TREE_ALARM_ACKED". If no such message is present, reply exactly "NO_ALARM".',
    '4. Do not call alarm_emit yourself.',
  ].join(' ');
  writeFileSync(join(EVID, 'prompt.txt'), prompt);
  const env = { ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1', ALARM_EMIT_LOG: join(OUT, 'alarm-log.jsonl'), C04B_TREE_LOG: join(OUT, 'tree-monitor.jsonl'), C04B_INJECT_LOG: join(OUT, 'inject.jsonl'), C04B_TREE_MONITOR: '1', C04B_BUDGET_CAP: String(sc.cap), C04B_TASK_ID: sc.task };
  for (const k of ['DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT', 'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER', 'C04B_MONITOR', 'C04B_T2_MONITOR', 'C04B_T3_MONITOR']) delete env[k];
  const t0 = Date.now();
  const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
    cwd: WORK, env, input: prompt, encoding: 'utf8', timeout: 90000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const out = p.stdout || '', err = p.stderr || '';
  writeFileSync(join(EVID, 'stdout.jsonl'), out);
  writeFileSync(join(EVID, 'stderr.txt'), err);
  for (const name of ['alarm-log.jsonl', 'tree-monitor.jsonl', 'inject.jsonl']) {
    if (existsSync(join(OUT, name))) cpSync(join(OUT, name), join(EVID, name));
  }
  const lines = parseLines(out);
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
        const ls = parseLines(zstdDecompressSync(readFileSync(src)).toString('utf8'));
        const session = ls.find((x) => x.type === 'session') || {};
        logs.push({ rel, session, lines: ls });
      } catch { /* ignore */ }
    }
  }
  const rootLog = logs.find((l) => l.session.origin !== 'subagent') || { lines: [] };
  const childLog = logs.find((l) => l.session.origin === 'subagent') || { lines: [] };
  const alarmLog = existsSync(join(OUT, 'alarm-log.jsonl')) ? parseLines(readFileSync(join(OUT, 'alarm-log.jsonl'), 'utf8').trim()) : [];
  const treeLog = existsSync(join(OUT, 'tree-monitor.jsonl')) ? parseLines(readFileSync(join(OUT, 'tree-monitor.jsonl'), 'utf8').trim()) : [];
  const injections = existsSync(join(OUT, 'inject.jsonl')) ? parseLines(readFileSync(join(OUT, 'inject.jsonl'), 'utf8').trim()) : [];
  const alarms = alarmLog.filter((r) => r.kind === 'alarm');
  const acks = alarmLog.filter((r) => r.kind === 'ack');
  const alarm = alarms[0] || null;
  const ack = acks[0] || null;
  const inj = injections[0] || null;
  const alarmMsg = alarm ? rootLog.lines.find((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes(alarm.id)) : null;
  const ackCall = rootLog.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
  const ackResult = rootLog.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === ackCall?.data?.callId);
  const ackArgs = ackCall ? JSON.parse(ackCall.data.arguments || '{}') : null;
  const ackText = textOf(ackResult);
  const arrivalStep = inj?.step ?? null;
  const rootUsageBefore = rootLog.lines
    .filter((x) => x.type === 'assistant/message' && x.data?.usage && (arrivalStep === null || Number(x.data.step) < arrivalStep))
    .reduce((n, x) => n + usageTotal(x.data.usage), 0);
  const childUsage = childLog.lines.filter((x) => x.type === 'assistant/message' && x.data?.usage).reduce((n, x) => n + usageTotal(x.data.usage), 0);
  const rootTotal = rootLog.lines.filter((x) => x.type === 'assistant/message' && x.data?.usage).reduce((n, x) => n + usageTotal(x.data.usage), 0);
  const emits = treeLog.filter((x) => x.kind === 'tree.emit');
  const measures = treeLog.filter((x) => x.kind === 'tree.measure');
  const sessionIdsInMeasures = new Set(measures.map((m) => m.sessionId));
  let verdict = 'INCONCLUSIVE';
  const checks = [];
  if (sc.expectAlarm) {
    checks.push(['one tree.emit', emits.length === 1]);
    checks.push(['one alarm', alarms.length === 1]);
    checks.push(['one ack', acks.length === 1 && ack?.id === alarm?.id]);
    checks.push(['alarm shape', alarm?.type === 'BUDGET_BREACH' && alarm?.limit === sc.cap && alarm?.measured > sc.cap]);
    checks.push(['alarm measured = rootBefore + child', alarm?.measured === rootUsageBefore + childUsage && childUsage > 0]);
    checks.push(['root alone under cap at trigger', rootUsageBefore < sc.cap]);
    checks.push(['L<=1', !!alarm && !!inj && inj.step - alarm.triggerStep <= 1 && alarm.emittedStep === inj.step]);
    checks.push(['one injection', injections.length === 1 && inj.alarmIds?.includes(alarm?.id)]);
    checks.push(['alarm in root log', !!alarmMsg && JSON.stringify(alarmMsg.data.content).includes(alarm?.id || '__none__')]);
    checks.push(['ack call id/step', ackArgs?.id === alarm?.id && ackArgs?.step === 3]);
    checks.push(['ack step after arrival <=1', !!ack && !!inj && ack.step >= inj.step && ack.step - inj.step <= 1]);
    checks.push(['ack success', /"ok"\s*:\s*true/.test(ackText)]);
    checks.push(['final', final.includes('TREE_ALARM_ACKED')]);
    checks.push(['both root & child measured', measures.length >= 2 && sessionIdsInMeasures.size >= 2]);
    verdict = p.status === 0 && checks.every(([, ok]) => ok) ? 'SUPPORTED-TREE' : 'REFUTED';
  } else {
    checks.push(['no alarms/acks/inject', alarms.length === 0 && acks.length === 0 && injections.length === 0]);
    checks.push(['no tree.emit', emits.length === 0]);
    checks.push(['all tree measures under cap', measures.length > 0 && measures.every((m) => m.treeCumulative <= sc.cap)]);
    checks.push(['final', final.includes('NO_ALARM')]);
    verdict = p.status === 0 && checks.every(([, ok]) => ok) ? 'SUPPORTED-TREE' : 'REFUTED';
  }
  const rec = {
    arm: sc.arm, cap: sc.cap, task: sc.task, verdict, exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT', elapsedMs,
    sessionId, steps: usage.length, totalTokens, final, rootUsageTotal: rootTotal, rootUsageBeforeArrival: rootUsageBefore,
    childUsage, alarmCount: alarms.length, ackCount: acks.length, injectionCount: injections.length,
    alarm, ack, injection: inj, emits, measures, rootSessionId: rootLog.session.id || null, childSessionIds: logs.filter((l) => l.session.origin === 'subagent').map((l) => l.session.id),
    checks: checks.map(([name, ok]) => ({ name, ok })), passed: checks.every(([, ok]) => ok),
    stderrTail: err.slice(-1000),
  };
  all.push(rec);
  writeFileSync(join(HERE, 'results.json'), JSON.stringify({ schema: 'c04b.tree-e2e/v1', prereg: 'C04B-TREE-PREREG.md', results: all }, null, 2) + '\n');
  console.log(JSON.stringify({ arm: sc.arm, cap: sc.cap, verdict, elapsedMs, steps: rec.steps, totalTokens, final, rootUsageBeforeArrival: rootUsageBefore, childUsage, alarm: alarm?.id || null, alarmMeasured: alarm?.measured || null, triggerStep: alarm?.triggerStep ?? null, injectionStep: inj?.step ?? null, treeMeasureCount: measures.length, treeEmitCount: emits.length, failed: rec.checks.filter((c) => !c.ok).map((c) => c.name) }));
}
console.log(JSON.stringify({ done: true, verdicts: all.map((x) => `${x.arm}:${x.verdict}`) }));
