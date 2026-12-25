#!/usr/bin/env node
// Derive the C06B-CL01-02 (settledOnly) verdict from frozen prereg + raw evidence.
// Re-running this parser never calls a model; raw evidence is never modified.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdDecompressSync } from 'node:zlib';
import { taskStates } from '../../dsh-superop/lib/blackboard/blackboard.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const EVID = join(HERE, 'evidence-control-loop-02');
const RESULT = join(HERE, 'results-control-loop-02.json');
const PREREG = join(HERE, 'C06B-CONTROL-LOOP-02-PREREG.md');
const PATCH = join(HERE, 'control-loop-02.patch.yml');
const TASKS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'];
const CAP = 60000;
const TASK_ID = 'c06b-control-loop-02';
const parseLines = (t) => String(t).split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const readJsonl = (p) => existsSync(p) ? parseLines(readFileSync(p, 'utf8')) : [];
const sha256 = (p) => existsSync(p) ? createHash('sha256').update(readFileSync(p)).digest('hex') : null;
const sortedUnique = (xs) => [...new Set(xs)].sort();
const relPath = (p) => relative(HERE, p).replace(/\\/g, '/');
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
}
function contentText(m) {
  if (typeof m?.content === 'string') return m.content;
  return (m?.content || []).map((c) => typeof c === 'string' ? c : (c?.text || '')).join('\n');
}
function tryJson(s) { try { return JSON.parse(s); } catch { return null; } }
function usageTotal(u) {
  if (!u || typeof u !== 'object') return 0;
  const t = Number(u.totalTokens);
  if (Number.isFinite(t)) return t;
  return Number(u.inputTokens || 0) + Number(u.outputTokens || 0) + Number(u.cacheReadTokens || 0) + Number(u.cacheWriteTokens || 0);
}
function collectTools(lines) {
  const calls = lines.filter((x) => x.type === 'tool/call').map((x) => {
    const raw = x.data?.arguments;
    const args = typeof raw === 'string' ? tryJson(raw) : (raw && typeof raw === 'object' ? raw : null);
    return { callId: x.data?.callId ?? null, name: x.data?.name ?? null, args, step: Number(x.data?.step) };
  });
  const results = new Map();
  for (const x of lines.filter((y) => y.type === 'tool/result')) {
    const callId = x.data?.message?.toolCallId;
    if (!callId) continue;
    const text = contentText(x.data.message);
    results.set(callId, { text, parsed: tryJson(text) });
  }
  return calls.map((c) => {
    const r = results.get(c.callId) || null;
    const explicitOk = r?.parsed?.ok === true;
    const explicitlyRejected = r?.parsed?.ok === false;
    // Board/alarm tools return {ok:boolean}; fork/wait_agent return other data.
    // A non-boolean result still means the call returned (it is not a denial).
    const returnedWithoutRejection = !!r && !explicitlyRejected
      && (r.parsed === null || typeof r.parsed !== 'object' || !Object.hasOwn(r.parsed, 'ok'));
    return { ...c, result: r, explicitOk, completed: !!r, ok: explicitOk || returnedWithoutRejection };
  });
}
const countNames = (calls) => calls.reduce((o, c) => { const k = c.name || 'null'; o[k] = (o[k] || 0) + 1; return o; }, {});
const defaultOffInBundle = (id) => {
  const lines = readFileSync(join(WS, 'dsh-superop', 'cordis.patch.yml'), 'utf8').split(/\r?\n/);
  const i = lines.findIndex((l) => l.includes(`- id: ${id}`));
  return i >= 0 && lines.slice(i + 1, i + 6).some((l) => /^\s*enabled:\s*false\s*$/.test(l));
};

const metaPath = join(EVID, 'run-meta.json');
const base = { schema: 'c06b.control-loop.result/v2', prereg: 'C06B-CONTROL-LOOP-02-PREREG.md', cap: CAP, taskId: TASK_ID };
if (!existsSync(metaPath)) {
  const out = { ...base, verdict: 'INCONCLUSIVE', error: 'run-meta.json missing; E2E has not produced runnable evidence', checks: [] };
  writeFileSync(RESULT, JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({ verdict: out.verdict, error: out.error }));
  process.exit(1);
}

try {
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  const logs = [];
  const sessRoot = join(EVID, 'sessions');
  for (const file of walk(sessRoot).filter((f) => f.endsWith('.jsonl.zstd'))) {
    try {
      const lines = parseLines(zstdDecompressSync(readFileSync(file)).toString('utf8'));
      logs.push({ rel: relPath(file), session: lines.find((x) => x.type === 'session') || {}, lines });
    } catch (e) {
      logs.push({ rel: relPath(file), session: {}, lines: [], decodeError: String(e?.message || e) });
    }
  }
  const rootLog = logs.find((l) => l.session.origin !== 'subagent' && l.lines.length) || null;
  const childLogs = logs.filter((l) => l.session.origin === 'subagent' && l.lines.length);
  const rootId = rootLog ? String(rootLog.session.id ?? '') : '';
  const catalog = (rootLog?.lines || []).filter((x) => x.type === 'subagent/catalog').map((x) => ({ name: x.data?.name, childId: x.data?.childId }));
  const catalogByName = new Map(catalog.map((c) => [c.name, String(c.childId)]));
  const logById = new Map(childLogs.map((l) => [String(l.session.id), l]));
  const childALog = logById.get(catalogByName.get('worker-a')) || null;
  const childBLog = logById.get(catalogByName.get('worker-b')) || null;
  const childAId = childALog ? String(childALog.session.id) : '';
  const childBId = childBLog ? String(childBLog.session.id) : '';

  const rootLines = rootLog?.lines || [];
  const stdoutLines = parseLines(existsSync(join(EVID, 'parent.stdout.jsonl')) ? readFileSync(join(EVID, 'parent.stdout.jsonl'), 'utf8') : '');
  const finalText = (stdoutLines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
  const ctrlDir = join(EVID, 'control');
  const alarmFile = join(ctrlDir, 'control-alarm.jsonl');
  const treeFile = join(ctrlDir, 'control-alarm.jsonl.tree.jsonl');
  const injectFile = join(ctrlDir, 'control-alarm.jsonl.inject.jsonl');
  const stateFile = join(ctrlDir, 'control-alarm.jsonl.tree.jsonl.state.json');
  const alarmLog = readJsonl(alarmFile);
  const treeLog = readJsonl(treeFile);
  const injectLog = readJsonl(injectFile);
  const state = existsSync(stateFile) ? tryJson(readFileSync(stateFile, 'utf8')) : null;
  const alarms = alarmLog.filter((x) => x.kind === 'alarm');
  const acks = alarmLog.filter((x) => x.kind === 'ack');
  const emissions = treeLog.filter((x) => x.kind === 'tree.emit');
  const defers = treeLog.filter((x) => x.kind === 'tree.defer');
  const sessionEnds = treeLog.filter((x) => x.kind === 'tree.session_end');
  const measures = treeLog.filter((x) => x.kind === 'tree.measure');
  const injections = injectLog.filter((x) => x.kind === 'injection');
  const alarm = alarms[0] || null;
  const injection = injections[0] || null;
  const alarmId = alarm?.id || null;

  const rootTools = collectTools(rootLines);
  const childATools = childALog ? collectTools(childALog.lines) : [];
  const childBTools = childBLog ? collectTools(childBLog.lines) : [];
  const rootUsage = rootLines.filter((x) => x.type === 'assistant/message' && x.data?.usage)
    .map((x) => ({ step: Number(x.data?.step), tokens: usageTotal(x.data.usage) }));
  const usageOfLog = (l) => (l?.lines || []).filter((x) => x.type === 'assistant/message' && x.data?.usage)
    .map((x) => ({ step: Number(x.data?.step), tokens: usageTotal(x.data.usage) }));
  const childAUsageSteps = usageOfLog(childALog);
  const childBUsageSteps = usageOfLog(childBLog);
  const sum = (xs) => xs.reduce((n, x) => n + Number(x), 0);
  const rootTotal = sum(rootUsage.map((x) => x.tokens));
  const injStep = injection ? Number(injection.step) : null;
  const rootBefore = sum(rootUsage.filter((x) => injStep !== null && Number.isFinite(x.step) && x.step < injStep).map((x) => x.tokens));
  const childAUsage = sum(childAUsageSteps.map((x) => x.tokens));
  const childBUsage = sum(childBUsageSteps.map((x) => x.tokens));
  const childUsage = childAUsage + childBUsage;
  const observedTotal = rootTotal + childUsage;
  const rootPlusA = rootBefore + childAUsage;
  const rootPlusB = rootBefore + childBUsage;
  const rootPlusBoth = rootBefore + childUsage;

  const childInfo = (name, tools, log, usage) => {
    const claimCalls = tools.filter((c) => c.name === 'claim_task');
    const completeCalls = tools.filter((c) => c.name === 'complete_task');
    const alarmCalls = tools.filter((c) => c.name === 'alarm_emit' || c.name === 'alarm_ack');
    return {
      name, sessionId: log ? String(log.session.id) : null, logFound: !!log,
      assistantSteps: (log?.lines || []).filter((x) => x.type === 'assistant/message' && x.data?.usage).length,
      usage, toolCounts: countNames(tools),
      claims: claimCalls.map((c) => ({ taskId: c.args?.taskId ?? null, ok: c.ok, reason: c.result?.parsed?.reason ?? null, step: c.step })),
      completes: completeCalls.map((c) => ({ taskId: c.args?.taskId ?? null, ok: c.ok, reason: c.result?.parsed?.reason ?? null, step: c.step })),
      successfulClaims: sortedUnique(claimCalls.filter((c) => c.ok).map((c) => c.args?.taskId)),
      successfulCompletes: sortedUnique(completeCalls.filter((c) => c.ok).map((c) => c.args?.taskId)),
      alarmAttempts: alarmCalls.map((c) => ({ name: c.name, ok: c.ok, step: c.step })),
      finalText: (() => {
        const asst = (log?.lines || []).filter((x) => x.type === 'assistant/message' && (x.data?.message?.content || []).some((c) => c.type === 'text' && c.text.trim()));
        return asst.length ? contentText(asst.at(-1).data.message) : '';
      })(),
    };
  };
  const A = childInfo('worker-a', childATools, childALog, childAUsage);
  const B = childInfo('worker-b', childBTools, childBLog, childBUsage);

  let boardStates = [];
  let boardError = null;
  try { boardStates = taskStates(join(EVID, 'board')); } catch (e) { boardError = String(e?.message || e); }
  const doneDir = join(EVID, 'board', 'done');
  const doneFiles = existsSync(doneDir) ? readdirSync(doneDir).filter((n) => n.endsWith('.done')) : [];
  const completedStates = boardStates.filter((s) => s.status === 'completed');
  const claimedOnly = boardStates.filter((s) => s.status === 'claimed');
  const openStates = boardStates.filter((s) => s.status === 'open');
  const boardClaimOwnersOk = boardStates.length === 8 && boardStates.every((s) => {
    if (!s.claim) return false;
    if (TASKS.slice(0, 4).includes(s.id)) return String(s.claim.agent) === childAId && childAId !== '';
    if (TASKS.slice(4).includes(s.id)) return String(s.claim.agent) === childBId && childBId !== '';
    return false;
  });
  const completionOwnerOk = boardStates.length === 8 && boardStates.every((s) => s.completion && s.claim && String(s.completion.agent) === String(s.claim.agent));
  const completionForTask = new Map();
  for (const c of [...A.completes, ...B.completes].filter((x) => x.ok)) {
    completionForTask.set(c.taskId, (completionForTask.get(c.taskId) || 0) + 1);
  }
  const completionsAll = [...A.completes, ...B.completes].filter((c) => c.ok);
  const noDuplicateCompletion = completionsAll.length === 8
    && sortedUnique(completionsAll.map((c) => c.taskId)).length === 8
    && [...completionForTask.values()].every((n) => n === 1)
    && doneFiles.length === 8;
  const rootClaimOrCompleteOk = rootTools.some((c) => (c.name === 'claim_task' || c.name === 'complete_task') && c.ok);
  const anyChildAlarmSuccess = [...A.alarmAttempts, ...B.alarmAttempts].some((x) => x.ok);
  const ackCalls = rootTools.filter((c) => c.name === 'alarm_ack');
  const ackCall = ackCalls[0] || null;
  const ackRecord = acks[0] || null;
  const ackCallStep = ackCall ? Number(ackCall.step) : null;
  const rootAckInjectionStep = ackCallStep !== null && injStep !== null ? ackCallStep - injStep : null;
  const rootInjectionMessage = rootLines.find((x) => x.type === 'user/message' && alarmId
    && JSON.stringify(x.data ?? {}).includes(alarmId)
    && JSON.stringify(x.data ?? {}).includes('BUDGET_BREACH')) || null;
  const stateRoot = rootId && state?.roots ? state.roots[rootId] : null;
  const stateSessionKeys = stateRoot?.sessions ? Object.keys(stateRoot.sessions) : [];
  const stateIdsGood = !!rootId && !!childAId && !!childBId
    && stateSessionKeys.includes(rootId) && stateSessionKeys.includes(childAId) && stateSessionKeys.includes(childBId)
    && Number(stateRoot.sessions[rootId]) > 0 && Number(stateRoot.sessions[childAId]) > 0 && Number(stateRoot.sessions[childBId]) > 0;
  const stateEndedGood = !!stateRoot?.ended && stateRoot.ended[childAId] === true && stateRoot.ended[childBId] === true;
  const alarmDetail = alarm?.evidence?.[0]?.detail || null;
  const emitIndex = treeLog.findIndex((x) => x.kind === 'tree.emit');
  const deferOperational = defers.length >= 1 && defers.some((row) => {
    const i = treeLog.indexOf(row);
    return emitIndex >= 0 && i >= 0 && i < emitIndex && Number(row.measured) > CAP
      && Array.isArray(row.unsettledChildren) && row.unsettledChildren.length > 0;
  });
  const sessionEndsBeforeEmit = !!childAId && !!childBId && [childAId, childBId].every((id) =>
    sessionEnds.some((row) => row.sessionId === id && treeLog.indexOf(row) < emitIndex));
  const settledEvidence = alarmDetail?.settledOnly === true
    && Array.isArray(alarmDetail.endedChildren)
    && !!childAId && !!childBId
    && alarmDetail.endedChildren.includes(childAId) && alarmDetail.endedChildren.includes(childBId)
    && sessionEndsBeforeEmit && stateEndedGood;

  const configTestPath = join(HERE, 'config-test-result-02.json');
  const configTest = existsSync(configTestPath) ? tryJson(readFileSync(configTestPath, 'utf8')) : null;
  const requiredFiles = [
    metaPath, join(EVID, 'parent.stdout.jsonl'), join(EVID, 'parent.stderr.txt'),
    alarmFile, treeFile, injectFile, stateFile, join(EVID, 'board', 'meta.json'),
    join(EVID, 'unit-test.log'), join(EVID, 'config-test-result.json'),
  ];
  const evidenceOk = requiredFiles.every(existsSync) && logs.length >= 3;

  const checks = [];
  const add = (id, name, ok, detail = null) => checks.push({ id, name, ok: !!ok, detail });
  add('A1', 'default tool-control and tool-blackboard remain enabled:false', defaultOffInBundle('tool-control') && defaultOffInBundle('tool-blackboard'));
  add('A2', 'no-LLM config admission result is PASS', configTest?.pass === true);
  add('A3', 'real logs show board calls plus one tree emission/alarm', (A.claims.length + B.claims.length + A.completes.length + B.completes.length) > 0 && emissions.length >= 1 && alarms.length >= 1);
  add('B4', 'clean root + exactly two mapped subagent sessions', meta.exit === 0 && !meta.timedOut && !meta.spawnError && !!rootLog && logs.length === 3 && childLogs.length === 2 && !!childALog && !!childBLog && childAId !== childBId && childAId !== rootId && childBId !== rootId);
  add('B5', 'two distinct claimants own disjoint T01..T04 and T05..T08', A.successfulClaims.join(',') === TASKS.slice(0, 4).join(',') && B.successfulClaims.join(',') === TASKS.slice(4).join(',') && boardClaimOwnersOk, { A: A.successfulClaims, B: B.successfulClaims, boardClaimOwnersOk });
  add('B6', 'board 8 completed, 0 open, 0 claimed; 8 done files; owners match', boardStates.length === 8 && completedStates.length === 8 && openStates.length === 0 && claimedOnly.length === 0 && doneFiles.length === 8 && sortedUnique(boardStates.filter((s) => s.status === 'completed').map((s) => s.id)).join(',') === TASKS.join(',') && completionOwnerOk, { boardError, states: boardStates.length, completed: completedStates.length, open: openStates.length, claimed: claimedOnly.length, doneFiles: doneFiles.length });
  add('B7', 'no duplicate completion: exactly 8 successful unique completes and 8 done records', noDuplicateCompletion, { completionsAll: completionsAll.map((c) => c.taskId), counts: Object.fromEntries(completionForTask) });
  add('B8', 'root never completes; children have no successful alarm_emit/alarm_ack', !rootClaimOrCompleteOk && !anyChildAlarmSuccess);
  add('C9', 'exactly one alarm, emit, injection, matching ACCEPT ack', alarms.length === 1 && emissions.length === 1 && injections.length === 1 && acks.length === 1 && alarm?.type === 'BUDGET_BREACH' && alarm?.taskId === TASK_ID && emissions[0]?.alarmId === alarmId && injections[0]?.alarmIds?.includes(alarmId) && ackRecord?.id === alarmId && ackRecord?.ackBy === 'lead' && ackRecord?.decision === 'ACCEPT', { alarms: alarms.length, emits: emissions.length, injections: injections.length, acks: acks.length });
  add('C10', 'alarm.measured equals rootBefore + both child usage', !!alarm && Number(alarm.measured) === rootPlusBoth && childAUsage > 0 && childBUsage > 0, { measured: alarm?.measured ?? null, rootBefore, childAUsage, childBUsage, expected: rootPlusBoth });
  add('C11', 'root plus any single child below cap; tree over cap; strict limit match', !!alarm && alarm.limit === CAP && rootBefore < CAP && rootPlusA < CAP && rootPlusB < CAP && rootPlusBoth > CAP && Number(alarm.measured) > CAP, { rootBefore, rootPlusA, rootPlusB, rootPlusBoth, cap: CAP, limit: alarm?.limit ?? null });
  add('C12', 'trigger to inject <=1 and injection step equals emit step', !!alarm && injStep !== null && Number.isFinite(Number(alarm.triggerStep)) && injStep - Number(alarm.triggerStep) >= 0 && injStep - Number(alarm.triggerStep) <= 1 && injStep === Number(alarm.emittedStep) && injection?.sessionId === rootId, { triggerStep: alarm?.triggerStep ?? null, emittedStep: alarm?.emittedStep ?? null, injectionStep: injStep });
  add('C13', 'root session contains the injected alarm id and BUDGET_BREACH text', !!rootInjectionMessage, { found: !!rootInjectionMessage });
  add('C14', 'exactly one successful lead alarm_ack with matching id/step/decision and <=1 lag', ackCalls.length === 1 && ackCall?.ok === true && ackCall?.args?.id === alarmId && ackCall?.args?.decision === 'ACCEPT' && Number(ackCall?.args?.step) === ackCallStep && ackRecord?.id === alarmId && Number(ackRecord?.step) === ackCallStep && ackRecord?.decision === 'ACCEPT' && ackRecord?.ackBy === 'lead' && rootAckInjectionStep !== null && rootAckInjectionStep >= 0 && rootAckInjectionStep <= 1 && finalText.includes('CONTROL_LOOP_ACKED'), { ackCalls: ackCalls.length, ackOk: ackCall?.ok === true, ackCallStep, ackLag: rootAckInjectionStep, finalText });
  add('C15', 'sidecar matches schema/task/cap/emitted/alarm, root + both children, and ended flags', !!state && state.schema === 'c04b.tree-state/v1' && state.taskId === TASK_ID && state.cap === CAP && stateRoot?.emitted === true && stateRoot?.alarmId === alarmId && stateIdsGood && stateEndedGood, { stateFound: !!state, stateRootKeys: stateRoot ? Object.keys(stateRoot) : [], stateSessionKeys, stateEndedGood, ended: stateRoot?.ended ?? null });
  add('C16', 'raw evidence, accounting and hashes are recorded', evidenceOk, { logs: logs.length, evidenceOk });
  add('C17', 'settled-only operational check: at least one qualifying tree.defer occurred before emit', deferOperational, { deferCount: defers.length, deferOperational, emitIndex, defers });
  add('C18', 'all contributing children ended before emit; alarm evidence and sidecar record settledOnly/endedChildren', settledEvidence, { settledOnly: alarmDetail?.settledOnly ?? null, endedChildren: alarmDetail?.endedChildren ?? null, childAId, childBId, sessionEndsBeforeEmit, stateEndedGood });

  const infra = meta.exit !== 0 || meta.timedOut || !!meta.spawnError || !rootLog || logs.length === 0;
  const allPass = checks.every((c) => c.ok);
  const operationalNotTriggered = !infra && defers.length === 0;
  const verdict = infra || operationalNotTriggered
    ? 'INCONCLUSIVE'
    : allPass ? 'SUPPORTED-CONTROL-LOOP-02' : 'REFUTED';
  const relevantRoot = rootTools.filter((c) => ['subagent_fork', 'wait_agent', 'alarm_ack', 'alarm_emit', 'claim_task', 'complete_task'].includes(c.name))
    .map((c) => ({ name: c.name, step: c.step, args: c.args, ok: c.ok, explicitOk: c.explicitOk, completed: c.completed, result: c.result?.parsed ?? null }));
  const hashFiles = {
    prereg: PREREG, patch: PATCH, runMeta: metaPath, stdout: join(EVID, 'parent.stdout.jsonl'),
    stderr: join(EVID, 'parent.stderr.txt'), alarmLog: alarmFile, treeLog: treeFile,
    injectLog: injectFile, stateFile, boardMeta: join(EVID, 'board', 'meta.json'),
    unitTestLog: join(EVID, 'unit-test.log'), configTest: join(EVID, 'config-test-result.json'),
  };
  const shas = Object.fromEntries(Object.entries(hashFiles).map(([k, p]) => [k, sha256(p)]));
  const out = {
    ...base,
    verdict,
    allChecksPass: allPass,
    checkCounts: { total: checks.length, passed: checks.filter((c) => c.ok).length, failed: checks.filter((c) => !c.ok).length },
    checks,
    metrics: {
      elapsedMs: meta.elapsedMs, exit: meta.exit, timedOut: meta.timedOut, spawnError: meta.spawnError,
      cap: CAP, rootBefore, rootTotal, childAUsage, childBUsage, childUsage, observedTotal,
      rootPlusA, rootPlusB, rootPlusBoth, alarmMeasured: alarm?.measured ?? null,
      triggerStep: alarm?.triggerStep ?? null, emittedStep: alarm?.emittedStep ?? null,
      injectionStep: injStep, ackCallStep, ackLag: rootAckInjectionStep,
      rootAssistantSteps: rootUsage.length, childAAssistantSteps: childAUsageSteps.length, childBAssistantSteps: childBUsageSteps.length,
      treeMeasureCount: measures.length, treeEmitCount: emissions.length,
      treeDeferCount: defers.length, treeSessionEndCount: sessionEnds.length,
      operationalNotTriggered,
      alarmCount: alarms.length, ackCount: acks.length, injectionCount: injections.length,
      board: {
        declared: boardStates.length, completed: completedStates.length,
        open: openStates.length, claimed: claimedOnly.length, doneFiles: doneFiles.length, error: boardError,
      },
    },
    alarm, ack: ackRecord, injection,
    treeEmission: emissions[0] || null,
    treeDefers: defers, treeSessionEnds: sessionEnds,
    settledEvidence: { passed: settledEvidence, alarmDetail, sessionEndsBeforeEmit, stateEndedGood },
    finalText, workers: { 'worker-a': A, 'worker-b': B },
    root: {
      sessionId: rootId || null, assistantSteps: rootUsage.length, usage: rootTotal,
      toolCounts: countNames(rootTools), relevantCalls: relevantRoot,
      injectedAlarmMessageFound: !!rootInjectionMessage,
    },
    sidecar: state ? {
      schema: state.schema, taskId: state.taskId, cap: state.cap,
      rootKeys: Object.keys(state.roots || {}), rootState: stateRoot,
    } : null,
    configTest: configTest ? { pass: configTest.pass, checks: configTest.checks } : null,
    catalogs: catalog,
    rawEvidence: {
      runMeta: relPath(metaPath), sessions: relPath(sessRoot),
      control: relPath(ctrlDir), board: relPath(join(EVID, 'board')),
      stdout: relPath(join(EVID, 'parent.stdout.jsonl')), stderr: relPath(join(EVID, 'parent.stderr.txt')),
      prompts: ['root-prompt.txt', 'worker-a-prompt.txt', 'worker-b-prompt.txt'],
      logFiles: logs.map((l) => l.rel),
    },
    sha256: shas,
    judge: { script: 'judge-control-loop-02.mjs', at: new Date().toISOString(), rejudgeDoesNotCallModel: true },
  };
  writeFileSync(RESULT, JSON.stringify(out, null, 2) + '\n');
  console.log(JSON.stringify({
    verdict, checkCounts: out.checkCounts, elapsedMs: meta.elapsedMs,
    rootBefore, childAUsage, childBUsage, observedTotal, alarmMeasured: alarm?.measured ?? null,
    deferCount: defers.length, sessionEndCount: sessionEnds.length,
    failed: checks.filter((c) => !c.ok).map((c) => ({ id: c.id, name: c.name, detail: c.detail })),
  }));
  process.exit(verdict === 'SUPPORTED-CONTROL-LOOP-02' ? 0 : verdict === 'REFUTED' ? 3 : 4);
} catch (e) {
  const out = { ...base, verdict: 'INCONCLUSIVE', error: String(e?.stack || e), checks: [] };
  writeFileSync(RESULT, JSON.stringify(out, null, 2) + '\n');
  console.error(e?.stack || e);
  process.exit(4);
}
