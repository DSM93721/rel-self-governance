#!/usr/bin/env node
// Publish research-self-governance/publish to GitHub and verify the public mirror.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import https from 'node:https';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'publish');
const OWNER = 'DSM93721';
const REPO = 'rel-self-governance';
const BRANCH = 'main';
const PAGE_URL = `https://${OWNER.toLowerCase()}.github.io/${REPO}/`;
const messageArg = process.argv.find((a) => a.startsWith('--message='));
const COMMIT_MESSAGE = messageArg ? messageArg.slice('--message='.length) : 'mirror: update REL self-state and research page';
const API_IP = process.env.GH_API_IP || '';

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

// Optional direct-IP fallback for networks whose resolver temporarily drops api.github.com DNS.
function apiRequest(path, method, body) {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  const headers = {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'rel-self-mirror',
  };
  if (payload !== undefined) headers['content-length'] = Buffer.byteLength(payload);
  if (!API_IP) {
    return fetch('https://api.github.com' + path, {
      method, headers, body: payload, signal: AbortSignal.timeout(45000),
    }).then(async (res) => ({ status: res.status, text: await res.text() }));
  }
  return new Promise((resolvePromise, reject) => {
    const req = https.request({
      hostname: 'api.github.com', port: 443, path, method, headers,
      lookup: (hostname, options, callback) => {
        if (options && options.all) callback(null, [{ address: API_IP, family: 4 }]);
        else callback(null, API_IP, 4);
      },
      timeout: 45000,
    }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolvePromise({ status: res.statusCode || 0, text: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('timeout', () => req.destroy(new Error('api request timeout')));
    req.on('error', reject);
    if (payload !== undefined) req.write(payload);
    req.end();
  });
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
  if (!API_IP) {
    return fetch('https://api.github.com' + path, { headers, signal: AbortSignal.timeout(45000) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`API raw ${path}: HTTP ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
      });
  }
  return new Promise((resolvePromise, reject) => {
    const req = https.request({
      hostname: 'api.github.com', port: 443, path, method: 'GET', headers, timeout: 45000,
      lookup: (hostname, options, callback) => {
        if (options && options.all) callback(null, [{ address: API_IP, family: 4 }]);
        else callback(null, API_IP, 4);
      },
    }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => {
        if ((res.statusCode || 0) < 200 || (res.statusCode || 0) >= 300) reject(new Error(`API raw ${path}: HTTP ${res.statusCode}`));
        else resolvePromise(Buffer.concat(chunks));
      });
    });
    req.on('timeout', () => req.destroy(new Error('API raw request timeout')));
    req.on('error', reject);
    req.end();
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
const localState = localFiles.find((f) => f.path === 'state.json');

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
  console.error(`created repo ${OWNER}/${REPO}`);
} else {
  console.error(`repo exists ${OWNER}/${REPO}`);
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
for (let attempt = 1; attempt <= 3; attempt++) {
  ref = await api(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
  if (!ref.ok) {
    console.error('ref_failed', ref.status, ref.message || '');
    process.exit(1);
  }
  headSha = ref.json.object.sha;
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

// 5) Wait briefly for raw CDN and Pages build, then read back and verify.
let rawOk = false;
let rawStateSha = '';
let manifestOk = false;
for (let attempt = 1; attempt <= 14; attempt++) {
  const raw = await fetch(`https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/state.json?cache=${Date.now()}`, {
    headers: { 'user-agent': 'rel-self-mirror' }, signal: AbortSignal.timeout(20000),
  }).catch(() => null);
  if (raw && raw.ok) {
    const bytes = Buffer.from(await raw.arrayBuffer());
    rawStateSha = sha256(bytes);
    rawOk = rawStateSha === localState.sha;
    if (rawOk) {
      const mf = await fetch(`https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/manifest.json?cache=${Date.now()}`, {
        headers: { 'user-agent': 'rel-self-mirror' }, signal: AbortSignal.timeout(20000),
      }).catch(() => null);
      if (mf && mf.ok) {
        const manifest = await mf.json().catch(() => null);
        const row = manifest?.files?.find((f) => f.path === 'state.json');
        manifestOk = !!row && row.sha256 === rawStateSha;
      }
      break;
    }
  }
  await sleep(2500 + attempt * 400);
}

// Raw CDN can lag or the resolver can fail. The Contents API at the same commit is authoritative.
let apiFallbackOk = false;
let apiFallbackManifestOk = false;
if (!rawOk || !manifestOk) {
  try {
    const [apiState, apiManifest] = await Promise.all([
      apiRawRequest(`/repos/${OWNER}/${REPO}/contents/state.json?ref=${BRANCH}`),
      apiRawRequest(`/repos/${OWNER}/${REPO}/contents/manifest.json?ref=${BRANCH}`),
    ]);
    const actual = sha256(apiState);
    const parsedManifest = JSON.parse(apiManifest.toString('utf8'));
    const row = parsedManifest.files?.find((f) => f.path === 'state.json');
    apiFallbackOk = actual === localState.sha;
    apiFallbackManifestOk = !!row && row.sha256 === actual && parsedManifest.schema === 'rel.publish-manifest/v1';
  } catch (err) {
    console.error('api_fallback_failed', String(err.message || err));
  }
}

let pagesStatus = 'unknown';
let pageHttp = 0;
let pageHasRevision = false;
const deadline = Date.now() + 65000;
let lastBuild = null;
while (Date.now() < deadline) {
  const build = await api(`/repos/${OWNER}/${REPO}/pages/builds/latest`, 'GET', undefined, [404]);
  if (build.ok && build.status === 200) {
    lastBuild = { status: build.json.status, commit: build.json.commit || null, error: build.json.error || null };
    if (lastBuild.status === 'built') {
      pagesStatus = 'built';
      const url = `${PAGE_URL}?v=${commitSha.slice(0, 8)}`;
      const pageRes = await fetch(url, { headers: { 'user-agent': 'rel-self-mirror' }, signal: AbortSignal.timeout(25000) }).catch(() => null);
      if (pageRes) {
        pageHttp = pageRes.status;
        if (pageRes.ok) {
          const body = await pageRes.text();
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

const result = {
  ok: (rawOk || apiFallbackOk) && (manifestOk || apiFallbackManifestOk) && pageHttp === 200 && pageHasRevision,
  repo: `https://github.com/${OWNER}/${REPO}`,
  commit: commitSha,
  files: localFiles.length,
  state: {
    path: 'state.json', sha256: localState.sha, raw_match: rawOk,
    api_fallback_match: apiFallbackOk, manifest_match: manifestOk || apiFallbackManifestOk,
  },
  pages: { action: pagesAction, build: pagesStatus, http: pageHttp, contains_revision: pageHasRevision, url: PAGE_URL },
};
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exitCode = 2;
