#!/usr/bin/env node
// Publish research-self-governance/publish to GitHub and verify the public mirror.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import https from 'node:https';
import { API_IPS, pinnedRequest, publicGet } from './gh-net.mjs';
import { scanDir } from './privacy-scan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'publish');
const OWNER = 'DSM93721';
const REPO = 'rel-self-governance';
const BRANCH = 'main';
const PAGE_URL = `https://${OWNER.toLowerCase()}.github.io/${REPO}/`;
const messageArg = process.argv.find((a) => a.startsWith('--message='));
const COMMIT_MESSAGE = messageArg ? messageArg.slice('--message='.length) : 'mirror: update REL self-state and research page';
const T0 = Date.now();
const tick = (label) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1)}s] ${label}`);

function tokenFromGit() {
  const cred = spawnSync('git', ['credential', 'fill'], {
    encoding: 'utf8', input: 'protocol=https\nhost=github.com\n\n', timeout: 20000, shell: false,
  });
  return (/^password=(.+)$/m.exec(cred.stdout || '') || [])[1] || '';
}
const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || tokenFromGit();
if (!token) {
  console.error('NO_GITHUB_TOKEN');
  process.exit(1);
}

// Per-process IP pinning (see gh-net.mjs): api.github.com hostname is kept for SNI/cert.
async function apiRequest(path, method, body) {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  const headers = {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'rel-self-mirror',
  };
  const r = await pinnedRequest({
    hostname: 'api.github.com', ips: API_IPS, path, method, headers, payload, timeoutMs: 30000,
  });
  return { status: r.status, text: r.body.toString('utf8') };
}

const api = async (path, method = 'GET', body, allow = []) => {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await apiRequest(path, method, body);
      const text = res.text;
      let json = {};
      try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text.slice(0, 200) }; }
      if (res.status >= 500 && attempt < 4) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
        continue;
      }
      if ((res.status < 200 || res.status >= 300) && !allow.includes(res.status)) {
        return { ok: false, status: res.status, json, message: (json.message || '').slice(0, 240) };
      }
      return { ok: true, status: res.status, json };
    } catch (err) {
      if (attempt === 4) return { ok: false, status: 0, error: String(err.message || err) };
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
};

function apiRawRequest(path) {
  const headers = {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github.raw+json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'rel-self-mirror',
  };
  return pinnedRequest({
    hostname: 'api.github.com', ips: API_IPS, path, method: 'GET', headers, timeoutMs: 30000,
  }).then((r) => {
    if (r.status < 200 || r.status >= 300) throw new Error(`API raw ${path}: HTTP ${r.status}`);
    return r.body;
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

function walk(dir) {
  const rows = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) rows.push(...walk(p));
    else if (st.isFile()) rows.push(p);
  }
  return rows;
}

const localFiles = walk(out).sort().map((abs) => {
  const data = readFileSync(abs);
  return { abs, path: relative(out, abs).split(sep).join('/'), data, sha: sha256(data) };
});
if (!localFiles.some((f) => f.path === 'state.json') || !localFiles.some((f) => f.path === 'index.html')) {
  console.error('publish directory must contain state.json and index.html');
  process.exit(1);
}
const privacy = scanDir(out);
if (!privacy.ok) {
  console.error('PRIVACY_SCAN_FAILED', JSON.stringify(privacy.hits.slice(0, 20)));
  process.exit(3);
}
console.log(`privacy_scan ok (${privacy.scanned} text files)`);
const localState = localFiles.find((f) => f.path === 'state.json');
tick('local files + privacy scan');

// 1) Ensure repo exists.
const existing = await api(`/repos/${OWNER}/${REPO}`, 'GET', undefined, [404]);
if (!existing.ok) {
  console.error('repo_check_failed', existing.status, existing.message || existing.error || '');
  process.exit(1);
}
if (existing.status === 404) {
  const created = await api('/user/repos', 'POST', {
    name: REPO,
    description: 'REL — Reflexive Execution Loop: can an LLM agent bind its own commitments to runtime gates and reflect itself through a versioned, verifiable GitHub mirror?',
    homepage: PAGE_URL,
    private: false,
    has_issues: true,
    has_wiki: false,
    auto_init: false,
  });
  if (!created.ok) {
    console.error('create_repo_failed', created.status, created.message || created.error || '');
    process.exit(1);
  }
  console.log(`created repo ${OWNER}/${REPO}`);
} else {
  console.log(`repo exists ${OWNER}/${REPO}`);
}

// 2) Make sure the empty repo has a main ref. GitHub's Contents API bootstraps it.
let ref = await api(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`, 'GET', undefined, [404, 409]);
if (!ref.ok || ref.status === 404 || ref.status === 409) {
  const boot = localFiles.find((f) => f.path === 'README.md') || localFiles.find((f) => f.path === 'index.html');
  const res = await api(`/repos/${OWNER}/${REPO}/contents/${boot.path}`, 'PUT', {
    message: 'bootstrap: REL self-mirror',
    content: boot.data.toString('base64'),
    branch: BRANCH,
  });
  if (!res.ok) {
    console.error('bootstrap_failed', res.status, res.message || res.error || '');
    process.exit(1);
  }
  ref = await api(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
  if (!ref.ok) {
    console.error('ref_after_bootstrap_failed', ref.status, ref.message || '');
    process.exit(1);
  }
}

// 3) Build tree and commit on latest head. Retry if the ref moved during creation.
let commitSha = '';
let headSha = '';
let noop = false;
tick('repo/ref ready');
for (let attempt = 1; attempt <= 3; attempt++) {
  ref = await api(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
  if (!ref.ok) {
    console.error('ref_failed', ref.status, ref.message || '');
    process.exit(1);
  }
  headSha = ref.json.object.sha;
  if (!commitSha) {
    try {
      const rmBuf = await apiRawRequest(`/repos/${OWNER}/${REPO}/contents/manifest.json?ref=${BRANCH}`);
      const rm = JSON.parse(rmBuf.toString('utf8'));
      const comparable = localFiles.filter((f) => f.path !== 'manifest.json'); // manifest never lists itself
      const same = Array.isArray(rm.files) && rm.files.length === comparable.length
        && comparable.every((f) => { const r = rm.files.find((x) => x.path === f.path); return r && r.sha256 === f.sha; });
      if (same) { commitSha = headSha; noop = true; break; }
    } catch { /* no remote manifest yet: proceed with commit */ }
  }
  const tree = await api(`/repos/${OWNER}/${REPO}/git/trees`, 'POST', {
    tree: localFiles.map((f) => ({
      path: f.path,
      mode: '100644',
      type: 'blob',
      content: f.data.toString('utf8'),
    })),
  });
  if (!tree.ok) {
    console.error('tree_failed', tree.status, tree.message || tree.error || '');
    process.exit(1);
  }
  const commit = await api(`/repos/${OWNER}/${REPO}/git/commits`, 'POST', {
    message: COMMIT_MESSAGE,
    tree: tree.json.sha,
    parents: [headSha],
  });
  if (!commit.ok) {
    console.error('commit_failed', commit.status, commit.message || commit.error || '');
    process.exit(1);
  }
  const update = await api(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, 'PATCH', {
    sha: commit.json.sha,
    force: false,
  });
  if (update.ok) {
    commitSha = commit.json.sha;
    break;
  }
  if (attempt < 3 && (update.status === 422 || update.status === 409)) {
    await sleep(900 * attempt);
    continue;
  }
  console.error('ref_update_failed', update.status, update.message || update.error || '');
  process.exit(1);
}
if (!commitSha) {
  console.error('no_commit_sha');
  process.exit(1);
}
tick(noop ? 'no changes: skip tree + commit' : 'tree + commit pushed');

// 4) Enable GitHub Pages from main:/ if needed.
let pages = await api(`/repos/${OWNER}/${REPO}/pages`, 'GET', undefined, [404]);
let pagesAction = 'already-enabled';
if (pages.status === 404) {
  const createPages = await api(`/repos/${OWNER}/${REPO}/pages`, 'POST', {
    source: { branch: BRANCH, path: '/' },
  }, [409]);
  pagesAction = createPages.ok && (createPages.status === 201 || createPages.status === 409) ? 'enable-requested' : 'enable-failed';
  if (!createPages.ok) {
    console.error('pages_enable_failed', createPages.status, createPages.message || createPages.error || '');
  }
} else if (!pages.ok) {
  pagesAction = 'lookup-failed';
  console.error('pages_lookup_failed', pages.status, pages.message || pages.error || '');
} else if (pages.json.source?.branch !== BRANCH || pages.json.source?.path !== '/') {
  const updatePages = await api(`/repos/${OWNER}/${REPO}/pages`, 'PUT', {
    source: { branch: BRANCH, path: '/' },
  });
  pagesAction = updatePages.ok ? 'source-updated' : 'source-update-failed';
}

// 5) Immediate authoritative readback via the Contents API (fast, no CDN/Pages wait).
let rawOk = false;        // raw.githubusercontent.com (CDN) match, only with --wait-pages
let manifestOk = false;
let apiReadOk = false;
let apiReadManifestOk = false;
try {
  const [apiState, apiManifest] = await Promise.all([
    apiRawRequest(`/repos/${OWNER}/${REPO}/contents/state.json?ref=${BRANCH}`),
    apiRawRequest(`/repos/${OWNER}/${REPO}/contents/manifest.json?ref=${BRANCH}`),
  ]);
  const actual = sha256(apiState);
  const parsedManifest = JSON.parse(apiManifest.toString('utf8'));
  const row = parsedManifest.files?.find((f) => f.path === 'state.json');
  apiReadOk = actual === localState.sha;
  apiReadManifestOk = !!row && row.sha256 === actual && parsedManifest.schema === 'rel.publish-manifest/v1';
} catch (err) {
  console.error('api_readback_failed', String(err.message || err));
}
tick(`api readback state=${apiReadOk} manifest=${apiReadManifestOk}`);

// Optional slow path: wait for raw CDN and the GitHub Pages build to catch up.
const WAIT_PAGES = process.argv.includes('--wait-pages');
let pagesStatus = 'not-waited';
let pageHttp = 0;
let pageHasRevision = false;
if (WAIT_PAGES) {
  for (let attempt = 1; attempt <= 14; attempt++) {
    const raw = await publicGet('raw.githubusercontent.com', `/${OWNER}/${REPO}/${BRANCH}/state.json?cache=${Date.now()}`);
    if (raw && raw.status === 200) {
      rawOk = sha256(raw.body) === localState.sha;
      if (rawOk) {
        const mf = await publicGet('raw.githubusercontent.com', `/${OWNER}/${REPO}/${BRANCH}/manifest.json?cache=${Date.now()}`);
        if (mf && mf.status === 200) {
          let manifest = null;
          try { manifest = JSON.parse(mf.body.toString('utf8')); } catch { /* keep null */ }
          const row = manifest?.files?.find((f) => f.path === 'state.json');
          manifestOk = !!row && row.sha256 === sha256(raw.body);
        }
        break;
      }
    }
    await sleep(2500 + attempt * 400);
  }
  pagesStatus = 'unknown';
  const deadline = Date.now() + 65000;
  let lastBuild = null;
  while (Date.now() < deadline) {
    const build = await api(`/repos/${OWNER}/${REPO}/pages/builds/latest`, 'GET', undefined, [404]);
    if (build.ok && build.status === 200) {
      lastBuild = { status: build.json.status, commit: build.json.commit || null, error: build.json.error || null };
      if (lastBuild.status === 'built') {
        pagesStatus = 'built';
        const pageRes = await publicGet('dsm93721.github.io', `/${REPO}/?v=${commitSha.slice(0, 8)}`);
        if (pageRes) {
          pageHttp = pageRes.status;
          if (pageHttp === 200) {
            const body = pageRes.body.toString('utf8');
            pageHasRevision = body.includes(`rev ${JSON.parse(localState.data.toString('utf8')).revision}`);
          }
        }
        if (pageHttp === 200 && pageHasRevision) break;
      } else if (lastBuild.status === 'errored') {
        pagesStatus = 'errored';
        break;
      } else {
        pagesStatus = lastBuild.status || 'building';
      }
    }
    await sleep(3000);
  }
  if (pagesStatus !== 'built' && pagesStatus !== 'errored') {
    if (lastBuild?.status) pagesStatus = lastBuild.status;
  }
  tick(`wait-pages readback raw=${rawOk} manifest=${manifestOk} page=${pageHttp} rev=${pageHasRevision}`);
}

const result = {
  ok: apiReadOk && apiReadManifestOk && (!WAIT_PAGES || (pageHttp === 200 && pageHasRevision)),
  repo: `https://github.com/${OWNER}/${REPO}`,
  commit: commitSha,
  files: localFiles.length,
  state: {
    path: 'state.json', sha256: localState.sha, raw_match: rawOk,
    api_fallback_match: apiReadOk, manifest_match: manifestOk || apiReadManifestOk,
  },
  pages: { action: pagesAction, build: pagesStatus, http: pageHttp, contains_revision: pageHasRevision, url: PAGE_URL, waited: WAIT_PAGES },
  noop,
  elapsedSec: Number(((Date.now() - T0) / 1000).toFixed(1)),
};
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exitCode = 2;
