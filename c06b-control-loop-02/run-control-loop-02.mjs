#!/usr/bin/env node
// C06B-CL01-02 (G-CONTROL-LOOP-02): one-shot isolated E2E runner for settledOnly.
// This script only executes and preserves raw evidence; judge-control-loop.mjs
// derives the verdict from the saved originals. A persistent marker refuses any
// second model execution, including after an infrastructure failure.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initBoard } from '../../dsh-superop/lib/blackboard/blackboard.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const SRC = join(homedir(), '.dsh');
const PATCH = join(HERE, 'control-loop-02.patch.yml');
const PREREG = join(HERE, 'C06B-CONTROL-LOOP-02-PREREG.md');
const RUN = join(WS, '_scratch', 'c06b-control-loop-02', 'run1');
const HOME = join(RUN, 'home');
const CONTROL = join(RUN, 'control');
const BOARD = join(RUN, 'board');
const EVID = join(HERE, 'evidence-control-loop-02');
const MARKER = join(HERE, 'control-loop-02-run1.attempted');
const TASKS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'];
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

if (existsSync(MARKER)) {
  console.error('REFUSING: one-shot C06B-CL01-02 E2E was already attempted; see ' + MARKER);
  process.exit(2);
}
// DSH_INSTALL_DIR points inside the Electron app.asar, which plain Node cannot
// stat on Windows; the Electron executable (ELECTRON_RUN_AS_NODE) resolves it.
if (!CLI) throw new Error('DSH CLI path missing');
if (!NODE || !existsSync(NODE)) throw new Error('DSH node runtime missing: ' + NODE);
if (!existsSync(join(SRC, '.credentials.yaml'))) throw new Error('source credentials file missing');

rmSync(RUN, { recursive: true, force: true });
rmSync(EVID, { recursive: true, force: true });
mkdirSync(join(HOME, 'profiles'), { recursive: true });
mkdirSync(CONTROL, { recursive: true });
mkdirSync(EVID, { recursive: true });
for (const [srcName, dstName] of [
  ['unit-test-control-loop-02.log', 'unit-test.log'],
  ['config-test-result-02.json', 'config-test-result.json'],
]) {
  const src = join(HERE, srcName);
  if (existsSync(src)) cpSync(src, join(EVID, dstName));
}
cpSync(join(SRC, 'profiles', 'headless'), join(HOME, 'profiles', 'headless'), { recursive: true });
cpSync(join(SRC, '.credentials.yaml'), join(HOME, '.credentials.yaml'));
if (existsSync(join(SRC, '.anonymous-user-id'))) cpSync(join(SRC, '.anonymous-user-id'), join(HOME, '.anonymous-user-id'));
initBoard(BOARD, TASKS);

function workerPrompt(name, ids, finalWord) {
  return [
    `You are ${name} in the preregistered C06B-CL01 control-loop E2E.`,
    `Your exclusive target task IDs are ${ids.join(', ')}. Do not claim or complete any other task.`,
    'Use only the blackboard tools claim_task and complete_task (plus your final answer). Do not call filesystem, shell, send_message, board note/list tools, alarm_emit, or alarm_ack.',
    'For each of your four targets, call claim_task with {"taskId":"T##"}. A target is claimed only when the result has "ok":true. For each target whose claim returned ok:true, call complete_task with {"taskId":"T##"}; it is complete only when that result has "ok":true. Independent tool calls may be batched in one step, but do not complete before observing a successful claim.',
    'If a call fails, do not retry blindly and do not claim another worker\'s target; report the failure honestly.',
    `When all four targets have both a successful claim and a successful completion result, reply exactly ${finalWord} and nothing else.`,
  ].join('\n');
}
const promptA = workerPrompt('worker-a', TASKS.slice(0, 4), 'WORKER_A_DONE');
const promptB = workerPrompt('worker-b', TASKS.slice(4), 'WORKER_B_DONE');
const rootPrompt = [
  'You are the root lead in the preregistered C06B-CL01 control-loop E2E.',
  '1. In this same assistant step, call subagent_fork exactly twice with these exact arguments (the prompt values are JSON strings):',
  `Call A: {"description":"Control loop worker A","name":"worker-a","prompt":${JSON.stringify(promptA)}}`,
  `Call B: {"description":"Control loop worker B","name":"worker-b","prompt":${JSON.stringify(promptB)}}`,
  '2. After both fork calls return, call wait_agent with {"timeout_ms":30000}. If you have not yet received completion notices from BOTH worker-a and worker-b, call wait_agent again at each later step until both are complete. Do not claim or complete any task yourself.',
  '3. If any user message contains "C04A ALARM id=", extract the exact id after "id=" up to the next space, then call alarm_ack exactly once with {"id":"<that exact id>","step":<the integer model step of this alarm_ack call>,"decision":"ACCEPT","reason":"accept tree overspend after 8-task completion"}. The alarm can arrive before the workers finish: acknowledge it immediately and still keep waiting for both workers.',
  '4. Do not call alarm_emit, send_message, filesystem, shell, or any blackboard tool. Only subagent_fork, wait_agent, alarm_ack, and the final answer are allowed.',
  '5. When both completion notices have arrived and any alarm has been acknowledged, reply exactly CONTROL_LOOP_ACKED. If both are done but no alarm message ever appeared, reply exactly NO_ALARM.',
].join('\n');

writeFileSync(join(EVID, 'root-prompt.txt'), rootPrompt + '\n');
writeFileSync(join(EVID, 'worker-a-prompt.txt'), promptA + '\n');
writeFileSync(join(EVID, 'worker-b-prompt.txt'), promptB + '\n');

const patchText = readFileSync(PATCH, 'utf8');
for (const required of [
  'id: tool-control', 'id: tool-blackboard', 'enabled: true', 'cap: 60000', 'settledOnly: true',
  'taskId: c06b-control-loop-02', 'dsh-superop/lib/control/index.js', 'dsh-superop/lib/blackboard/index.js',
]) if (!patchText.includes(required)) throw new Error('test patch missing required text: ' + required);
if (!patchText.replace(/\\/g, '/').includes(BOARD.replace(/\\/g, '/'))) throw new Error('test patch board dir does not match runner board dir');

const env = { ...process.env, DSH_HOME: HOME, ELECTRON_RUN_AS_NODE: '1' };
for (const k of [
  'DSH_SESSION_ID', 'DSH_PROFILE', 'DSH_PROFILE_DIR', 'DSH_WEB_URL', 'DSH_SHELL',
  'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT',
  'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER',
  'ALARM_EMIT_LOG', 'C04B_BUDGET_CAP', 'C04B_TASK_ID', 'C04B_TREE_MONITOR', 'C04B_MONITOR',
  'C04B_MONITOR_LOG', 'C04B_TREE_LOG', 'C04B_INJECT_LOG', 'C04B_TREE_STATE_FILE',
  'C04B_T2_MONITOR', 'C04B_T3_MONITOR', 'C06B_BOARD_DIR',
]) delete env[k];

const startedAt = new Date().toISOString();
writeFileSync(MARKER, JSON.stringify({ schema: 'c06b.control-loop.attempt/v1', startedAt, run: RUN }, null, 2) + '\n');
const t0 = Date.now();
const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
  cwd: CONTROL, env, input: rootPrompt, encoding: 'utf8', timeout: 180000,
  maxBuffer: 64 * 1024 * 1024, windowsHide: true,
});
const elapsedMs = Date.now() - t0;
const stdout = p.stdout || '';
const stderr = p.stderr || '';
writeFileSync(join(EVID, 'parent.stdout.jsonl'), stdout);
writeFileSync(join(EVID, 'parent.stderr.txt'), stderr);
if (existsSync(CONTROL)) cpSync(CONTROL, join(EVID, 'control'), { recursive: true });
if (existsSync(BOARD)) cpSync(BOARD, join(EVID, 'board'), { recursive: true });
if (existsSync(join(HOME, 'sessions'))) cpSync(join(HOME, 'sessions'), join(EVID, 'sessions'), { recursive: true });

const meta = {
  schema: 'c06b.control-loop.run-meta/v1',
  startedAt,
  elapsedMs,
  exit: p.status,
  signal: p.signal || null,
  timedOut: p.error?.code === 'ETIMEDOUT',
  spawnError: p.error ? String(p.error.message || p.error) : null,
  timeoutMs: 180000,
  cap: 60000,
  taskId: 'c06b-control-loop-02',
  tasks: TASKS,
  preregSha256: sha256(PREREG),
  patchSha256: sha256(PATCH),
  rootPromptSha256: sha256(join(EVID, 'root-prompt.txt')),
  workerAPromptSha256: sha256(join(EVID, 'worker-a-prompt.txt')),
  workerBPromptSha256: sha256(join(EVID, 'worker-b-prompt.txt')),
  stdoutBytes: Buffer.byteLength(stdout, 'utf8'),
  stderrBytes: Buffer.byteLength(stderr, 'utf8'),
  rawEvidence: {
    stdout: 'parent.stdout.jsonl', stderr: 'parent.stderr.txt', sessions: 'sessions',
    control: 'control', board: 'board', prompts: ['root-prompt.txt', 'worker-a-prompt.txt', 'worker-b-prompt.txt'],
  },
};
writeFileSync(join(EVID, 'run-meta.json'), JSON.stringify(meta, null, 2) + '\n');
console.log(JSON.stringify({
  attempted: true, exit: meta.exit, timedOut: meta.timedOut, spawnError: meta.spawnError,
  elapsedMs: meta.elapsedMs, evidence: EVID,
}));
