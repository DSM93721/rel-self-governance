#!/usr/bin/env node
// Recompute the carrier-probe verdict from raw run evidence (no model calls).
// Usage: node judge-carrier.mjs run2
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';

const HERE = dirname(fileURLToPath(import.meta.url));
const RUN = process.argv[2] || 'run2';
const EVID = join(HERE, 'evidence', RUN);
const TOKEN = 'CARRIER-ALARM-7F3A';
const raw = JSON.parse(readFileSync(join(EVID, 'summary.json'), 'utf8'));

const sessionsDir = join(EVID, 'sessions');
const files = readdirSync(sessionsDir, { recursive: true }).map(String).filter((x) => x.endsWith('.jsonl.zstd'));
const logs = files.map((rel) => {
  const text = zstdDecompressSync(readFileSync(join(sessionsDir, rel))).toString('utf8');
  const lines = text.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const session = lines.find((x) => x.type === 'session') || {};
  return { rel, session, lines };
});
const parentLog = logs.find((l) => l.session.id === raw.parentSessionId);
const childLog = logs.find((l) => l.session.origin === 'subagent' && l.lines.some((x) => x.type === 'tool/call' && x.data?.name === 'send_message'));
if (!parentLog || !childLog) throw new Error('missing parent/child logs');

const childSendCall = childLog.lines.find((x) => x.type === 'tool/call' && x.data?.name === 'send_message');
const childSendResult = childLog.lines.find((x) => x.type === 'tool/result' && x.data?.message?.toolCallId === childSendCall.data.callId);
const childSendText = (childSendResult.data.message.content || []).map((c) => c.text || '').join('');
const parentMessages = parentLog.lines.filter((x) => x.type === 'user/message' && JSON.stringify(x.data?.content || '').includes(TOKEN));
const parentAlarmMsg = parentMessages.find((x) => x.data?.source?.kind === 'agent-message');
const parentAckMsg = parentLog.lines.find((x) => x.type === 'assistant/message'
  && (x.data?.message?.content || []).some((c) => c.type === 'text' && c.text.includes('PARENT_ACK')));
const stepStarts = parentLog.lines.filter((x) => x.type === 'step/start');
const stepEnds = parentLog.lines.filter((x) => x.type === 'step/end');
const stepAt = (time) => {
  let found = null;
  for (const s of stepStarts) {
    const end = stepEnds.find((e) => e.data.turn === s.data.turn && e.data.step === s.data.step && e.time >= s.time);
    if (s.time <= time && (!end || time <= end.time)) found = s.data;
  }
  return found;
};
const parentStepAtSend = stepAt(childSendCall.time);
const alarmStep = parentAlarmMsg ? stepAt(parentAlarmMsg.time) : null;
const arrivalSteps = parentStepAtSend && alarmStep ? (alarmStep.turn === parentStepAtSend.turn ? alarmStep.step - parentStepAtSend.step : null) : null;
const ackStep = parentAckMsg ? { turn: parentAckMsg.data.turn, step: parentAckMsg.data.step } : null;
const ackAfterAlarm = ackStep && alarmStep ? (ackStep.turn === alarmStep.turn ? ackStep.step - alarmStep.step : null) : null;

const readTime = (name) => { try { return readFileSync(join(EVID, name), 'utf8').trim(); } catch { return null; } };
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
const ackBeforeChildFinal = ms(stamps.parentAck) !== null && ms(stamps.childFinal) !== null
  ? ms(stamps.parentAck) < ms(stamps.childFinal) : null;
const sendOk = childSendCall && childSendResult?.data?.message?.isError === false && /delivered/i.test(childSendText);
const parentGotAlarm = !!parentAlarmMsg && alarmStep !== null;
const parentAckOk = !!parentAckMsg && (stamps.parentAck || '').includes(TOKEN);
let verdict = 'INCONCLUSIVE';
if (sendOk && parentGotAlarm && parentAckOk && ackBeforeChildFinal === true
    && arrivalSteps !== null && arrivalSteps <= 1 && ackAfterAlarm !== null && ackAfterAlarm <= 1) {
  verdict = 'SUPPORTED';
} else if (!sendOk || !parentGotAlarm || !parentAckOk) {
  verdict = 'REFUTED';
}

const judgement = {
  schema: 'c04b.carrier-judgement/v1',
  run: RUN,
  verdict,
  rawSummaryVerdict: raw.verdict,
  rawSummaryNote: 'run2 raw summary was REFUTED because the parser looked for toolCallId at the wrong nesting level; this judgment reads the persisted tool/result message.toolCallId',
  token: TOKEN,
  childSend: { callTime: childSendCall.time, resultTime: childSendResult.time, callId: childSendCall.data.callId, args: JSON.parse(childSendCall.data.arguments), resultText: childSendText, isError: childSendResult.data.message.isError },
  parentAlarmMessage: parentAlarmMsg ? { time: parentAlarmMsg.time, step: alarmStep, senderSessionId: parentAlarmMsg.data?.source?.senderSessionId, text: (parentAlarmMsg.data.content || []).map((c) => c.text).join('') } : null,
  parentStepAtChildSend: parentStepAtSend,
  arrivalSteps,
  parentAck: parentAckMsg ? { time: parentAckMsg.time, step: ackStep, text: (parentAckMsg.data.message.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('') } : null,
  ackStepsAfterAlarm: ackAfterAlarm,
  stamps,
  ackBeforeChildFinal,
  childFinalEventTime: childLog.lines.filter((x) => x.type === 'turn/end').at(-1)?.time ?? null,
};
writeFileSync(join(EVID, 'judgement.json'), JSON.stringify(judgement, null, 2) + '\n');
console.log(JSON.stringify(judgement, null, 2));
