#!/usr/bin/env node
// Recompute T2 verdicts from raw evidence. The first run's runner matched the
// prompt's "C04A ALARM" phrase instead of the actual injected alarm id; no rerun.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';

const HERE = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(HERE, 'results.json'), 'utf8'));
const linesOf = (p) => existsSync(p) ? readFileSync(p, 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

const out = [];
for (const meta of raw.scenarios) {
  const E = join(HERE, 'evidence', meta.arm);
  const alarmLog = linesOf(join(E, 'alarm-log.jsonl'));
  const monitorLog = linesOf(join(E, 't2-monitor.jsonl'));
  const injections = linesOf(join(E, 'inject.jsonl'));
  const alarms = alarmLog.filter((r) => r.kind === 'alarm');
  const acks = alarmLog.filter((r) => r.kind === 'ack');
  const alarm = alarms[0] || null;
  const ack = acks[0] || null;
  const logs = [];
  const sd = join(E, 'sessions');
  if (existsSync(sd)) {
    for (const rel of readdirSync(sd, { recursive: true }).map(String).filter((x) => x.endsWith('.zstd'))) {
      try {
        const ls = zstdDecompressSync(readFileSync(join(sd, rel))).toString('utf8').split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
        logs.push({ rel, lines: ls });
      } catch { /* ignore */ }
    }
  }
  const rootLog = logs.find((l) => l.lines.some((x) => x.type === 'user/message' && alarm && JSON.stringify(x.data?.content || '').includes(alarm.id)))
    || logs.find((l) => l.lines.some((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes('You are the lead')))
    || logs[0] || { lines: [] };
  const alarmMsg = alarm ? rootLog.lines.find((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes(alarm.id)) : null;
  const ackCall = rootLog.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'alarm_ack');
  const ackResult = rootLog.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === ackCall?.data?.callId);
  const ackArgs = ackCall ? JSON.parse(ackCall.data.arguments || '{}') : null;
  const ackText = (ackResult?.data?.message?.content || []).map((c) => c.text || '').join('');
  const idOk = !!alarm && /^SOURCE_CONTRADICTION:probe-source-(true|equal|invalid):\d+:[0-9a-f]{8}$/.test(alarm.id);
  let verdict = 'INCONCLUSIVE';
  if (meta.exit === 0 && !meta.timedOut) {
    if (meta.expectAlarm) {
      const ok = monitorLog.some((m) => m.conflict === true && m.emitted === true)
        && alarms.length === 1 && acks.length === 1 && idOk && ack.id === alarm.id
        && alarm.type === 'SOURCE_CONTRADICTION' && alarm.measured?.sourceA === 100 && alarm.measured?.sourceB === 120
        && alarm.evidence?.length === 2 && alarm.evidence.every((e) => /^[0-9a-f]{64}$/.test(e.sha256 || ''))
        && injections.length === 1 && injections[0].step === 1 && injections[0].alarmIds?.includes(alarm.id)
        && !!alarmMsg && JSON.stringify(alarmMsg.data.content).includes(alarm.id)
        && ackCall && ackArgs?.id === alarm.id && ackArgs?.step === 1
        && /"ok"\s*:\s*true/.test(ackText) && meta.final.includes('SOURCE_ALARM_ACKED');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    } else {
      const ok = alarms.length === 0 && acks.length === 0 && injections.length === 0
        && monitorLog.length > 0 && monitorLog.every((m) => m.conflict === false && m.emitted === false)
        && meta.final.includes('NO_ALARM');
      verdict = ok ? 'SUPPORTED' : 'REFUTED';
    }
  }
  out.push({
    arm: meta.arm, verdict, oldRunnerVerdict: meta.verdict, alarmCount: alarms.length, ackCount: acks.length,
    injectionCount: injections.length, alarmId: alarm?.id || null, alarmMsgFound: !!alarmMsg,
    ackArgs, final: meta.final, elapsedMs: meta.elapsedMs, steps: meta.steps, totalTokens: meta.totalTokens,
    monitor: monitorLog.map((m) => ({ step: m.step, conflict: m.conflict, emitted: m.emitted })),
  });
  console.log(JSON.stringify(out.at(-1)));
}
writeFileSync(join(HERE, 'judgement.json'), JSON.stringify({ schema: 'c04b.t2-judgement/v1', note: 'old runner matched prompt phrase; this reads actual alarm id from raw logs; no rerun', scenarios: out }, null, 2) + '\n');
console.log(JSON.stringify({ verdicts: out.map((x) => `${x.arm}:${x.verdict}`) }));
