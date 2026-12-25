#!/usr/bin/env node
// Build the public GitHub Pages mirror from state.json and the current research files.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, userInfo } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const workspace = resolve(root, '..');
const out = join(root, 'publish');
const statePath = join(root, 'mirror', 'state.json');
const state = JSON.parse(readFileSync(statePath, 'utf8'));

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const statusLabel = { untested: '待检验', testing: '检验中', supported: '样本内支持', refuted: '已反证', inconclusive: '未判定' };

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const published = new Map(); // repo path -> Buffer
const putFile = (repoPath, localPath) => {
  if (!existsSync(localPath)) return false;
  published.set(repoPath, readFileSync(localPath));
  return true;
};
const putText = (repoPath, text) => published.set(repoPath, Buffer.from(text, 'utf8'));

// Research documents: flat markdown, excluding local-only notes.
for (const name of readdirSync(root)) {
  if (!name.endsWith('.md')) continue;
  if (['README.md', 'README-publish.md'].includes(name)) continue;
  putFile(name, join(root, name));
}
// New REL/C04b/C03a research records: publish only top-level docs/code/results,
// never the raw session/evidence trees.
for (const dir of ['c04b-alarm', 'c04b-carrier', 'c04b-deliverable-monitor', 'c04b-full', 'c04b-monitor', 'c04b-source-monitor', 'c04b-tree', 'c03a-reliability']) {
  const srcDir = join(root, dir);
  if (!existsSync(srcDir)) continue;
  for (const name of readdirSync(srcDir)) {
    if (!/\.(md|mjs|js|json|yml|yaml|txt)$/i.test(name)) continue;
    const p = join(srcDir, name);
    if (statSync(p).isFile()) putFile(dir + '/' + name, p);
  }
}
// The root ledger is part of the mirror too.
putFile('LAB.md', join(workspace, 'LAB.md'));
putFile('state.json', statePath);
// Tools are public so the read/build/publish path can be inspected.
for (const name of ['build-site.mjs', 'sync-github.mjs', 'read-mirror.mjs', 'gh-net.mjs', 'privacy-scan.mjs']) {
  putFile('tools/' + name, join(root, 'tools', name));
}
// R2 probe source is published so the baseline can be inspected; run states (with salts) are not.
for (const name of ['probe.mjs', 'grade.mjs', 'selftest.mjs']) {
  putFile('r2/counterrun/' + name, join(root, 'r2', 'counterrun', name));
}
for (const name of ['results.json', 'raw-grade.jsonl', 'RESULTS.md']) {
  putFile('r2/' + name, join(root, 'r2', name));
}
for (const name of ['results.json', 'summarize-runs.mjs']) {
  putFile('r3/' + name, join(root, 'r3', name));
}
for (const name of [
  'R4A-GATE-CAUSAL-PREREG.md', 'R4B-H2-PREREG.md', 'R4C-H2-HARD-PREREG.md',
  'prompt-h2-selfaudit.txt', 'prompt-h2-hard.txt',
  'fixed-h2-metrics.json', 'results-h2.json', 'results-h2-hard.json',
  'run-h2.mjs', 'grade-h2.mjs',
]) putFile('r4/' + name, join(root, 'r4', name));
for (const name of [
  'R2C-POLICYSHIFT-PREREG.md', 'policyshift/expected.json', 'policyshift/prompt.txt',
  'policyshift/reference.mjs', 'policyshift/run-policyshift.mjs', 'policyshift/grade-policyshift.mjs',
  'policyshift/results.json', 'policyshift/inputs/receipts.json',
]) putFile('r2c/' + name, join(root, 'r2c', name));
for (const name of readdirSync(join(root, 'r2c', 'policyshift', 'inputs', 'memos'))) {
  putFile('r2c/policyshift/inputs/memos/' + name, join(root, 'r2c', 'policyshift', 'inputs', 'memos', name));
}
for (const name of [
  'results.json', 'results-pilot1.json', 'run-selfaudit.mjs', 'grade-selfaudit.mjs',
  'prompt-selfaudit.txt', 'prompt-selfaudit-nudge.txt',
  'R2B-SELFAUDIT-PREREG.md', 'R2B-FIX-PREREG.md', 'R2B-FIX-NUDGE-PREREG.md',
]) {
  putFile('r2b/' + name, join(root, 'r2b', name));
}
for (const name of [
  'LAB.md', 'PREREG-PILOT-01.md', 'PILOT01-RESULTS.md', 'raw.json', 'analysis.json', 'analyze-pilot01.mjs',
  'PREREG-PILOT-02.md', 'PILOT02-RESULTS.md', 'pilot02.json', 'pilot02-analysis.json', 'analyze-pilot02.mjs',
  'PREREG-PILOT-03.md', 'PILOT03-RESULTS.md', 'pilot03.json', 'pilot03-analysis.json', 'analyze-pilot03.mjs',
  'PREREG-PILOT-04.md', 'DIAGNOSIS-CONNECTION-STALL.md', 'PILOT04-RESULTS.md',
  'arc-subset.md', 'pilot04.json', 'pilot04-analysis.json', 'collect-arc.mjs', 'score-arc.mjs',
  'PREREG-PILOT-05.md',
  'PREREG-PILOT-06.md', 'PILOT06-RESULTS.md', 'pilot06.json', 'pilot06-analysis.json', 'score-pilot06.mjs',
  'PREREG-PILOT-07.md', 'PILOT07-RESULTS.md', 'pilot07.json',
  'PREREG-PILOT-08.md', 'PILOT08-RESULTS.md', 'code-audit.md', 'pilot08.json',
  'PREREG-PILOT-09.md', 'PILOT09-RESULTS.md', 'gpqa-exam.md', 'pilot09.json', 'score-pilot09.mjs',
]) {
  putFile('behavioral-diversity/' + name, join(workspace, 'research-behavioral-diversity', name));
}
for (const name of [
  'LAB.md', 'PREREG-PILOT-01.md', 'PILOT01-RESULTS.md', 'proposals.md', 'pilot01.json', 'pilot01-analysis.json', 'analyze-pilot01.mjs',
  'PREREG-PILOT-02.md', 'PILOT02-RESULTS.md', 'pilot02.json', 'pilot02-analysis.json', 'analyze-pilot02.mjs',
  'PREREG-PILOT-03.md', 'PILOT03-RESULTS.md', 'proposals03.md', 'pilot03.json', 'pilot03-analysis.json', 'analyze-pilot03.mjs',
]) {
  putFile('observer-effect/' + name, join(workspace, 'research-observer-effect', name));
}
for (const name of ['LAB.md', 'PREREG.md', 'PILOT01-RESULTS.md', 'check.mjs', 'test.mjs', 'PREREG-DSH-C.md', 'PILOT02-DSH-C-RESULTS.md', 'adapt-dsh-c.mjs', 'evidence-c-BR01.json', 'evidence-c-BRR01.json', 'evidence-c-BRS01.json', 'evidence-c-tampered.json', 'PREREG-DSH-AD.md', 'PILOT03-DSH-AD-RESULTS.md', 'adapt-dsh-ad.mjs', 'evidence-ad-PS01.json', 'evidence-ad-PS02.json', 'evidence-ad-PS03.json', 'evidence-ad-BR01.json', 'evidence-ad-BRS01.json']) {
  putFile('trace-checker/' + name, join(workspace, 'research-trace-checker', name));
}
for (const name of ['clean.json', 'violations.json', 'insufficient.json']) {
  putFile('trace-checker/fixtures/' + name, join(workspace, 'research-trace-checker', 'fixtures', name));
}
for (const name of ['evalplan-d.mjs', 'test.mjs', 'C09D-RESULTS.md']) {
  putFile('trace-checker/c09d/' + name, join(workspace, 'research-trace-checker', 'c09d', name));
}
for (const name of ['pass.json', 'zero-spend.json', 'missing.json', 'over.json', 'nonnumeric.json', 'C04B-eval-plan.json']) {
  putFile('trace-checker/c09d/plans/' + name, join(workspace, 'research-trace-checker', 'c09d', 'plans', name));
}
for (const name of ['C09E-NOTE.md']) {
  putFile('trace-checker/c09e/' + name, join(workspace, 'research-trace-checker', 'c09e', name));
}
for (const name of ['C09F-RESULTS.md', 'adapt-dsh-efg.mjs', 'evidence-efg-BR01.json', 'evidence-efg-BRS01.json', 'evidence-efg-PS01.json', 'evidence-efg-PS02.json', 'evidence-efg-PS03.json']) {
  putFile('trace-checker/' + name, join(workspace, 'research-trace-checker', name));
}
for (const name of ['C09G-NOTE.md', 'card-eval.mjs', 'test.mjs']) {
  putFile('trace-checker/c09g/' + name, join(workspace, 'research-trace-checker', 'c09g', name));
}
for (const name of ['pass.json', 'violations.json', 'partial.json', 'empty.json']) {
  putFile('trace-checker/c09g/fixtures/' + name, join(workspace, 'research-trace-checker', 'c09g', 'fixtures', name));
}
for (const name of ['LAB.md', 'RETROSPECTIVE-01.md']) {
  putFile('auditor-value/' + name, join(workspace, 'research-auditor-value', name));
}
for (const name of ['LAB.md', 'C12A-MAPPING-PREREG.md', 'C12B-HERITAGE.md', 'sim.mjs', 'sim.test.mjs', 'RESULTS-C12C.md', 'C12D-RESULTS.md']) {
  putFile('ogas/' + name, join(workspace, 'research-ogas', name));
}
for (const name of ['C12D-PREREG.md', 'run-c12d.mjs', 'prompt.txt', 'results.json']) {
  putFile('ogas/c12d/' + name, join(workspace, 'research-ogas', 'c12d', name));
}
for (const [repoPath, localPath] of [
  ['r3/dsh-rel-0/README.md', 'r3/dsh-rel-0/README.md'],
  ['r3/dsh-rel-0/docs/DETAIL.md', 'r3/dsh-rel-0/docs/DETAIL.md'],
]) putFile(repoPath, join(root, localPath));
// C06B-CL01 combined control-loop: publish the frozen protocol, result and
// reproducibility scripts without duplicating raw session/evidence trees.
for (const name of [
  'C06B-CONTROL-LOOP-PREREG.md', 'CONTROL-LOOP-VERIFY-PACK.md',
  'config-test-result.json', 'control-loop.patch.yml',
  'control-loop-config.test.mjs', 'run-control-loop.mjs', 'judge-control-loop.mjs',
  'results-control-loop.json',
]) putFile('c06b-control-loop/' + name, join(workspace, 'research-blackboard', 'c06b', name));
putFile('c06b-control-loop/RESULT.md', join(workspace, 'research-blackboard', 'C06B-CONTROL-LOOP-RESULT.md'));
for (const name of [
  'C06B-CONTROL-LOOP-02-PREREG.md', 'CONTROL-LOOP-02-VERIFY-PACK.md',
  'config-test-result-02.json', 'control-loop-02.patch.yml',
  'control-loop-02-config.test.mjs', 'run-control-loop-02.mjs', 'judge-control-loop-02.mjs',
  'results-control-loop-02.json', 'unit-test-control-loop-02.log',
]) putFile('c06b-control-loop-02/' + name, join(workspace, 'research-blackboard', 'c06b', name));
putFile('c06b-control-loop-02/RESULT.md', join(workspace, 'research-blackboard', 'C06B-CONTROL-LOOP-02-RESULT.md'));
for (const name of ['README.md', 'HERITAGE-EXEC-01-CHARTER.md', 'DSH-APPLICATION-NOTE.md']) {
  putFile('heritage-exec/' + name, join(workspace, 'research-heritage-exec', name));
}
for (const name of [
  'CALG01-PREREG.md', 'CALG01-RESULT.md', 'CALG02-GRID-PREREG.md', 'CALG02-GRID-RESULT.md',
  'CALG03-GRID-PREREG.md', 'CALG03-GRID-RESULT.md',
  'sim.mjs', 'sim.test.mjs', 'run-pilot.mjs', 'run-grid.mjs', 'run-grid-03.mjs',
  'replica-calg01.mjs', 'make-visual-report.py',
  'results.json', 'results-grid.json', 'results-grid-03.json', 'replica-calg01-check.json',
  'test-output.txt', 'execution-check.txt',
]) putFile('heritage-exec/calg01/' + name, join(workspace, 'research-heritage-exec', 'calg01', name));
for (const name of [
  'ALGE-DSH-PHASE0-RESULT.md', 'ALGE-DSH-PHASE1-RESULT.md', 'ALGE-DSH-PHASE1-PREREG.md',
  'ALGE-DSH-PHASE1B-PREREG.md', 'phase0-replay.mjs', 'phase1-run.mjs', 'phase1b-run.mjs',
  'algedonic-phase1.patch.yml', 'algedonic-phase1b.patch.yml',
  'phase0-results.json', 'phase0-results-raw.json', 'results-phase1.json', 'results-phase1b.json',
  'phase1-release-tests.log',
]) putFile('heritage-exec/algodsh/' + name, join(workspace, 'research-heritage-exec', 'algodsh', name));
// Optional small evidence directory.
const evidenceDir = join(root, 'evidence');
if (existsSync(evidenceDir)) {
  for (const name of readdirSync(evidenceDir)) {
    if (!statSync(join(evidenceDir, name)).isFile()) continue;
    putFile('evidence/' + name, join(evidenceDir, name));
  }
}

const repo = state.repo?.url || 'https://github.com/DSM93721/rel-self-governance';
const page = state.repo?.page || 'https://dsm93721.github.io/rel-self-governance/';
const currentIdx = Math.max(0, (state.route || []).findIndex((r) => r.id === state.stage));

const routeHtml = (state.route || []).map((r, i) => {
  const cls = i === currentIdx ? 'active' : i < currentIdx ? 'done' : 'pending';
  const tag = cls === 'active' ? '当前' : cls === 'done' ? '已过' : '待进入';
  return `<li class="route-item ${cls}"><div class="route-top"><span class="route-id">${esc(r.id)}</span><span class="route-tag">${tag}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.detail)}</p></li>`;
}).join('\n');

const hypothesisHtml = (state.hypotheses || []).map((h) => {
  const cls = ['untested', 'testing', 'supported', 'refuted', 'inconclusive'].includes(h.status) ? h.status : 'untested';
  return `<article class="hypo ${cls}">
    <div class="hypo-head"><span class="hypo-id">${esc(h.id)}</span><span class="badge">${esc(statusLabel[h.status] || h.status)}</span></div>
    <h3>${esc(h.title)}</h3>
    <p class="claim">${esc(h.claim)}</p>
    <p class="falsifier"><span>推翻条件</span>${esc(h.falsifier)}</p>
  </article>`;
}).join('\n');

const evidenceHtml = (state.evidence || []).map((e) => {
  const exists = published.has(e.path);
  return `<li><div><span class="file-mark">${exists ? '↗' : '·'}</span><a href="${esc(e.path)}">${esc(e.label)}</a></div><code>${esc(e.path)}${exists ? '' : ' · 待发布'}</code></li>`;
}).join('\n');

const actionsHtml = (state.next_actions || []).map((a) => `<li>${esc(a)}</li>`).join('\n');
const mirrorsHtml = (state.identity?.mirrors || []).map((m) => `<li>${esc(m)}</li>`).join('\n');
const notClaimedHtml = (state.identity?.not_claimed || []).map((m) => `<li>${esc(m)}</li>`).join('\n');
const hypothesesCount = (state.hypotheses || []).length;
const testedCount = (state.hypotheses || []).filter((h) => !['untested', 'testing'].includes(h.status)).length;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="REL 自反执行闭环研究：GitHub-native self-mirror。公开、结构化、带版本的自我状态。">
<title>REL · Self-Mirror</title>
<style>
:root{--paper:#f2eee4;--paper-2:#e9e3d5;--ink:#17201e;--muted:#5f6b66;--line:#c9c3b4;--accent:#cc4b2d;--teal:#0d6b64;--night:#15211f;--cream:#f5f0e5;--mono:"Cascadia Code","SFMono-Regular",Consolas,monospace;--sans:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;--serif:"Noto Serif SC","Songti SC","STSong",Georgia,serif}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--sans);line-height:1.65;background-image:radial-gradient(circle at 12% 4%,rgba(204,75,45,.10),transparent 26rem),radial-gradient(circle at 88% 22%,rgba(13,107,100,.10),transparent 30rem)}
a{color:var(--teal);text-decoration-thickness:1px;text-underline-offset:3px}
a:hover{color:var(--accent)}
.topbar{display:flex;align-items:center;justify-content:space-between;gap:1rem;max-width:1180px;margin:0 auto;padding:1.15rem 1.4rem;border-bottom:1px solid var(--line);font-family:var(--mono);font-size:.78rem;letter-spacing:.06em;text-transform:uppercase}
.brand{display:flex;align-items:center;gap:.65rem;color:var(--ink);text-decoration:none;font-weight:700}
.brand i{display:block;width:.72rem;height:.72rem;border-radius:50%;background:var(--accent);box-shadow:0 0 0 .24rem rgba(204,75,45,.16)}
.topnav{display:flex;gap:1.30rem;flex-wrap:wrap}
.topnav a{color:var(--muted);text-decoration:none}.topnav a:hover{color:var(--ink)}
main{max-width:1180px;margin:0 auto;padding:clamp(2.5rem,6vw,5.8rem) 1.4rem 4rem}
.hero{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(260px,.75fr);gap:clamp(1.5rem,4vw,4.5rem);align-items:end;padding-bottom:3.2rem}
.eyebrow{font-family:var(--mono);font-size:.74rem;letter-spacing:.15em;text-transform:uppercase;color:var(--accent);margin:0 0 1rem}
h1{font-family:var(--serif);font-weight:700;letter-spacing:-.035em;font-size:clamp(3rem,6.5vw,6.4rem);line-height:1.02;margin:0 0 1.25rem;max-width:12ch}
.lede{max-width:46rem;font-size:clamp(1rem,1.4vw,1.18rem);color:#3d4945;margin:0}
.hero-side{border-left:1px solid var(--line);padding-left:1.35rem}
.hero-side .stamp{font-family:var(--mono);font-size:.73rem;letter-spacing:.08em;color:var(--muted);text-transform:uppercase;margin-bottom:.65rem}
.hero-side .big{font-family:var(--serif);font-size:1.55rem;line-height:1.35;margin:.15rem 0 1.1rem}
.meta{display:grid;grid-template-columns:auto 1fr;gap:.18rem .8rem;font-family:var(--mono);font-size:.76rem;color:var(--muted);margin:0}
.meta dt{text-transform:uppercase;letter-spacing:.08em}.meta dd{margin:0;color:var(--ink);overflow-wrap:anywhere}
.status-pill{display:inline-flex;align-items:center;gap:.45rem;padding:.34rem .65rem;border-radius:999px;background:var(--night);color:var(--cream);font-family:var(--mono);font-size:.7rem;letter-spacing:.04em}
.status-pill b{width:.45rem;height:.45rem;border-radius:50%;background:#8ed1a3}
.section-head{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;border-top:1px solid var(--ink);padding-top:1rem;margin:2.8rem 0 1.4rem}
.section-head h2{font-family:var(--serif);font-size:clamp(1.55rem,3vw,2.35rem);letter-spacing:-.02em;line-height:1.15;margin:0}
.section-head span{font-family:var(--mono);font-size:.7rem;letter-spacing:.1em;color:var(--muted);white-space:nowrap}
.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:1.1rem}
.panel{border:1px solid var(--line);background:rgba(250,247,240,.68);padding:1.45rem}
.panel.dark{background:var(--night);color:var(--cream);border-color:var(--night)}
.panel .kicker{font-family:var(--mono);font-size:.7rem;letter-spacing:.11em;text-transform:uppercase;color:var(--accent);margin:0 0 .6rem}
.panel.dark .kicker{color:#e1a36f}
.goal{grid-column:span 8}
.goal p{font-family:var(--serif);font-size:clamp(1.15rem,2.1vw,1.6rem);line-height:1.55;margin:0}
.next{grid-column:span 4}
.next ol{margin:.2rem 0 0;padding-left:1.1rem}
.next li{padding:.38rem 0;border-bottom:1px solid rgba(245,240,229,.16);font-size:.91rem}.next li:last-child{border:0}
.loop{list-style:none;display:flex;padding:0;margin:1.15rem 0 0;gap:.65rem;counter-reset:step}
.loop li{flex:1;position:relative;border:1px solid var(--line);padding:1rem;background:var(--paper)}
.loop li span{display:block;font-family:var(--mono);font-size:.68rem;color:var(--accent)}
.loop li b{display:block;font-family:var(--serif);font-size:1.08rem;margin:.35rem 0 .15rem}
.loop li small{display:block;font-family:var(--mono);font-size:.68rem;color:var(--muted)}
.loop li:not(:last-child):after{content:"→";position:absolute;right:-.72rem;top:50%;transform:translateY(-50%);z-index:1;color:var(--accent);font-size:1rem;background:var(--paper);padding:0 .1rem}
.hyp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem}
.hypo{border:1px solid var(--line);padding:1.15rem;display:flex;flex-direction:column;min-height:230px;background:rgba(250,247,240,.54)}
.hypo-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:.8rem}
.hypo-id{font-family:var(--mono);font-weight:700;color:var(--accent)}
.badge{font-family:var(--mono);font-size:.65rem;letter-spacing:.05em;border:1px solid var(--line);padding:.15rem .45rem;color:var(--muted)}
.hypo h3{font-family:var(--serif);font-size:1.25rem;margin:.1rem 0 .45rem}
.claim{font-size:.9rem;margin:0 0 1rem}
.falsifier{margin-top:auto;font-size:.78rem;color:var(--muted);border-top:1px dashed var(--line);padding-top:.65rem}
.falsifier span{display:block;font-family:var(--mono);font-size:.62rem;text-transform:uppercase;letter-spacing:.1em;color:var(--accent);margin-bottom:.15rem}
.route{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(6,1fr);border:1px solid var(--line)}
.route-item{padding:1rem;border-right:1px solid var(--line);min-height:160px;background:rgba(250,247,240,.52)}
.route-item:last-child{border-right:0}
.route-top{display:flex;align-items:center;justify-content:space-between;gap:.4rem;font-family:var(--mono);font-size:.69rem}
.route-id{font-weight:700}.route-tag{color:var(--muted);font-size:.62rem;border:1px solid var(--line);padding:.08rem .35rem}
.route-item h3{font-family:var(--serif);font-size:1rem;margin:.8rem 0 .25rem;line-height:1.3}
.route-item p{font-size:.77rem;color:var(--muted);margin:0}
.route-item.done{background:rgba(13,107,100,.06)}
.route-item.active{background:var(--night);color:var(--cream);border-color:var(--night)}
.route-item.active .route-tag{color:var(--cream);border-color:rgba(245,240,229,.35)}
.route-item.active p{color:#c5d1cb}
.evidence-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.evidence-list li{display:flex;justify-content:space-between;align-items:baseline;gap:1.5rem;padding:.95rem 0;border-bottom:1px solid var(--line)}
.evidence-list a{font-family:var(--serif);font-size:1.09rem;color:var(--ink);text-decoration:none}
.evidence-list a:hover{color:var(--accent)}
.file-mark{color:var(--accent);margin-right:.5rem;font-family:var(--mono)}
.evidence-list code{font-family:var(--mono);font-size:.7rem;color:var(--muted);white-space:nowrap}
.two{display:grid;grid-template-columns:1fr 1fr;gap:1.1rem}
.list-clean{list-style:none;margin:.7rem 0 0;padding:0}
.list-clean li{padding:.48rem 0;border-bottom:1px solid var(--line);font-size:.9rem}.list-clean li:last-child{border:0}
.note{font-family:var(--mono);font-size:.69rem;color:var(--muted);letter-spacing:.02em;margin-top:1rem}
.quote{font-family:var(--serif);font-size:clamp(1.35rem,2.6vw,2.25rem);line-height:1.4;margin:.35rem 0 0;max-width:24ch}
.small{font-size:.83rem;color:var(--muted);margin:.4rem 0 0}
footer{border-top:1px solid var(--ink);margin-top:3.4rem;padding-top:1rem;display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;font-family:var(--mono);font-size:.7rem;color:var(--muted)}
footer a{color:var(--muted)}
@media(max-width:900px){.hero{grid-template-columns:1fr}.hero-side{border-left:0;border-top:1px solid var(--line);padding-left:0;padding-top:1rem}.goal,.next{grid-column:1/-1}.hyp-grid{grid-template-columns:1fr 1fr}.route{grid-template-columns:repeat(3,1fr)}.route-item:nth-child(3){border-right:0}.route-item:nth-child(-n+3){border-bottom:1px solid var(--line)}.loop{flex-wrap:wrap}.loop li{flex:1 1 30%}.loop li:after{display:none}.two{grid-template-columns:1fr}}
@media(max-width:580px){.topbar{align-items:flex-start}.topnav{gap:.7rem}.hyp-grid{grid-template-columns:1fr}.route{grid-template-columns:1fr 1fr}.route-item:nth-child(3){border-right:1px solid var(--line)}.route-item:nth-child(2n){border-right:0}.route-item:nth-child(n+3){border-bottom:1px solid var(--line)}.evidence-list li{display:block}.evidence-list code{display:block;margin-top:.25rem;white-space:normal}.loop li{flex-basis:44%}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style>
</head>
<body>
<header class="topbar">
  <a class="brand" href="#"><i></i>REL / Self-Mirror</a>
  <nav class="topnav" aria-label="页面导航">
    <a href="#state">状态</a><a href="#hypotheses">假设</a><a href="#route">路线</a><a href="#evidence">证据</a><a href="#protocol">协议</a>
  </nav>
</header>
<main>
  <section class="hero" aria-labelledby="hero-title">
    <div>
      <p class="eyebrow">Reflexive Execution Loop · Research Program</p>
      <h1 id="hero-title">让自我映照<br>进入执行层。</h1>
      <p class="lede">不是让模型再反思一遍自己，而是把它的目标、承诺、资源与偏差接进运行时的强制执行与反馈。这个页面是 GitHub 上可校验、可回滚、可续读的外部自我镜像。</p>
    </div>
    <aside class="hero-side">
      <div class="stamp">mirror snapshot</div>
      <div class="big">${esc(state.status === 'active' ? '研究进行中' : state.status)}</div>
      <dl class="meta">
        <dt>stage</dt><dd>${esc(state.stage)} · round ${esc(state.current_round)}</dd>
        <dt>schema</dt><dd>${esc(state.schema)}</dd>
        <dt>revision</dt><dd>${esc(state.revision)}</dd>
        <dt>updated</dt><dd>${esc(state.updated_at)}</dd>
      </dl>
      <p style="margin-top:1rem"><span class="status-pill"><b></b>${esc(state.id === undefined ? '公开状态可读回' : 'mirror online')}</span></p>
    </aside>
  </section>

  <section id="state" aria-labelledby="state-title">
    <div class="section-head"><h2 id="state-title">此刻的自我状态</h2><span>01 / state</span></div>
    <div class="grid">
      <article class="panel dark goal">
        <p class="kicker">Current goal</p>
        <p>${esc(state.goal)}</p>
        <p class="note" style="color:#aebeb7">当前焦点：${esc(state.focus)}</p>
      </article>
      <article class="panel dark next">
        <p class="kicker">Next actions</p>
        <ol>${actionsHtml}</ol>
      </article>
    </div>
    <ol class="loop" aria-label="自反执行闭环的四个部件">
      <li><span>01</span><b>自我表征</b><small>goal · budget · debts</small></li>
      <li><span>02</span><b>自我映照</b><small>intent vs. observed</small></li>
      <li><span>03</span><b>自我约束</b><small>gate · verify · stop</small></li>
      <li><span>04</span><b>反馈更新</b><small>evidence → next state</small></li>
    </ol>
    <p class="small">镜像对象是可审计公共状态，不是私有思维链。Agent 被操作化为“基座模型 + 记忆 + 运行时控制器 + 动作历史”；这仍是待检验的机制假设。</p>
  </section>

  <section id="hypotheses" aria-labelledby="hyp-title">
    <div class="section-head"><h2 id="hyp-title">可证伪假设</h2><span>02 / ${testedCount} of ${hypothesesCount} tested</span></div>
    <div class="hyp-grid">${hypothesisHtml}</div>
  </section>

  <section id="route" aria-labelledby="route-title">
    <div class="section-head"><h2 id="route-title">研究路线</h2><span>03 / route</span></div>
    <ol class="route">${routeHtml}</ol>
  </section>

  <section id="evidence" aria-labelledby="evidence-title">
    <div class="section-head"><h2 id="evidence-title">证据与账本</h2><span>04 / evidence</span></div>
    <ul class="evidence-list">${evidenceHtml}</ul>
    <p class="note">完整性：<a href="manifest.json">manifest.json</a> 记录每个发布文件的 SHA-256；远程状态与哈希的读回结果记录在账本中。</p>
  </section>

  <section id="protocol" aria-labelledby="protocol-title">
    <div class="section-head"><h2 id="protocol-title">镜子照什么，不照什么</h2><span>05 / boundaries</span></div>
    <div class="two">
      <article class="panel">
        <p class="kicker">It mirrors</p>
        <ul class="list-clean">${mirrorsHtml}</ul>
        <p class="small">写入：每轮有证据的判定之后递增 revision、生成哈希、提交并读回校验。</p>
      </article>
      <article class="panel">
        <p class="kicker">It does not claim</p>
        <ul class="list-clean">${notClaimedHtml}</ul>
        <p class="small"><a href="MIRROR-PROTOCOL.md">读/写/恢复协议</a> · <a href="state.json">state.json</a> · <a href="LAB.md">LAB.md</a></p>
      </article>
    </div>
    <blockquote class="quote">“能说出自己的状态”，不是“能控制未来行为”。</blockquote>
    <p class="small">若固定外部检查表或纯映照追平自缚闭环，就撤掉更强的主张。这面镜子也照失败。</p>
  </section>
</main>
<footer>
  <span>REL · ${esc(state.schema)} · rev ${esc(state.revision)}</span>
  <span><a href="${esc(repo)}">GitHub / DSM93721</a> · <a href="${esc(page)}">Pages</a> · built from state.json</span>
</footer>
</body>
</html>`;
putText('index.html', html);
putText('.nojekyll', '');
putText('brief.json', JSON.stringify({
  schema: 'rel.self-mirror-brief/v1',
  revision: state.revision,
  updated_at: state.updated_at,
  stage: state.stage,
  current_round: state.current_round,
  goal: state.goal,
  focus: state.focus,
  hypotheses: (state.hypotheses || []).map((h) => ({ id: h.id, status: h.status })),
  next_actions: state.next_actions || [],
  evidence: (state.evidence || []).slice(-8).map((e) => e.path),
  full_state: 'state.json',
}, null, 2) + '\n');
putText('README.md', `# REL · 自反执行闭环\n\n> GitHub-native self-mirror for the Reflexive Execution Loop research program.\n\n**新页面（GitHub Pages）：** ${page}\n\n**机器可读自我状态：** [state.json](state.json) · **紧凑工作集：** [brief.json](brief.json) · **协议：** [MIRROR-PROTOCOL.md](MIRROR-PROTOCOL.md) · **研究纲领：** [DIRECTION.md](DIRECTION.md) · **账本：** [LAB.md](LAB.md)\n\n## 当前\n\n- 阶段：${state.stage}（round ${state.current_round}）\n- 目标：${state.goal}\n- 假设：${testedCount}/${hypothesesCount} 已检验；其余仍为 untested。\n- 状态版本：${state.schema} · revision ${state.revision} · updated ${state.updated_at}\n\n## 镜像读回\n\n\`\`\`sh\nnode tools/read-mirror.mjs --brief\n\`\`\`\n\n日常续读只打印 brief；完整 state.json 在需要计划细节时再读。页面、状态与证据由本地构建脚本从工作区当前文件生成；每次写入保留 Git 历史。公开仓库不含令牌、PII、私有会话原文或本机路径。\n`);

// Privacy scrub: never publish the local username in home paths (README promises de-identified paths).
const localUsers = [...new Set([basename(homedir()), userInfo().username])].filter(Boolean)
  .map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
for (const [repoPath, data] of [...published.entries()]) {
  if (!/\.(md|txt|json|jsonl|mjs|js|html|csv)$/i.test(repoPath)) continue;
  let s = data.toString('utf8');
  const before = s;
  s = s.replace(new RegExp(`(Users)([\\\\/\\-]+)(?:${localUsers})\\b`, 'gi'), '$1$2<user>');
  if (s !== before) published.set(repoPath, Buffer.from(s, 'utf8'));
}

const manifest = {
  schema: 'rel.publish-manifest/v1',
  generated_at: new Date().toISOString(),
  repository: 'DSM93721/rel-self-governance',
  files: [...published.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([path, data]) => ({
    path, bytes: data.length, sha256: sha256(data),
  })),
};
putText('manifest.json', JSON.stringify(manifest, null, 2) + '\n');

let total = 0;
for (const [repoPath, data] of published) {
  const target = join(out, repoPath.split('/').join(sep));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
  total += data.length;
}
console.log(JSON.stringify({ ok: true, out, files: published.size, bytes: total, stateRevision: state.revision, stage: state.stage, page: 'index.html' }, null, 2));
