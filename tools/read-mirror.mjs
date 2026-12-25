#!/usr/bin/env node
// Read the published self-mirror, verify its manifest, and print a compact resume view.
// Primary path is raw.githubusercontent.com. If the raw CDN lags times out, fall back to the
// authoritative GitHub Contents API (optionally via GH_API_IP for a flaky resolver).
import { createHash } from 'node:crypto';
import https from 'node:https';
import { spawnSync } from 'node:child_process';

const OWNER = 'DSM93721';
const REPO = 'rel-self-governance';
const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/main`;
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

function tokenFromGit() {
  if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN) return process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  const cred = spawnSync('git', ['credential', 'fill'], {
    encoding: 'utf8', input: 'protocol=https\nhost=github.com\n\n', timeout: 20000, shell: false,
  });
  return (/^password=(.+)$/m.exec(cred.stdout || '') || [])[1] || '';
}

async function getRaw(path) {
  const res = await fetch(`${RAW}/${path}?cache=${Date.now()}`, {
    headers: { 'user-agent': 'rel-mirror-reader' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function getApiRaw(path) {
  const token = tokenFromGit();
  const ip = process.env.GH_API_IP || '';
  const headers = {
    accept: 'application/vnd.github.raw+json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'rel-mirror-reader',
  };
  if (token) headers.authorization = 'Bearer ' + token;
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.github.com',
      port: 443,
      path: `/repos/${OWNER}/${REPO}/contents/${path}?ref=main`,
      method: 'GET',
      headers,
      timeout: 30000,
    };
    if (ip) {
      options.lookup = (hostname, lookupOptions, callback) => {
        if (lookupOptions && lookupOptions.all) callback(null, [{ address: ip, family: 4 }]);
        else callback(null, ip, 4);
      };
    }
    const req = https.request(options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        if ((res.statusCode || 0) < 200 || (res.statusCode || 0) >= 300) {
          reject(new Error(`${path}: API HTTP ${res.statusCode}`));
        } else {
          resolve(Buffer.concat(chunks));
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error(`${path}: API timeout`)));
    req.on('error', reject);
    req.end();
  });
}

function decodePair(manifestBytes, stateBytes) {
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  const state = JSON.parse(stateBytes.toString('utf8'));
  const actual = sha256(stateBytes);
  const expected = manifest.files?.find((f) => f.path === 'state.json')?.sha256;
  const verified = manifest.schema === 'rel.publish-manifest/v1' && actual === expected && state.schema === 'rel.self-mirror/v1';
  return { manifest, state, actual, verified };
}

try {
  let decoded = null;
  let source = 'raw';
  let rawError = null;
  try {
    decoded = decodePair(await getRaw('manifest.json'), await getRaw('state.json'));
    if (!decoded.verified) rawError = 'raw_manifest_mismatch_or_stale';
  } catch (err) {
    rawError = String(err.message || err);
  }
  if (!decoded || !decoded.verified) {
    source = 'api-fallback';
    decoded = decodePair(await getApiRaw('manifest.json'), await getApiRaw('state.json'));
  }
  const { state, actual, verified } = decoded;
  const briefMode = process.argv.includes('--brief');
  if (briefMode) {
    console.log(JSON.stringify({
      verified,
      source,
      revision: state.revision,
      updated_at: state.updated_at,
      stage: state.stage,
      current_round: state.current_round,
      goal: state.goal,
      focus: state.focus,
      hypotheses: state.hypotheses.map((h) => `${h.id}:${h.status}`).join(' '),
      next_actions: state.next_actions,
      evidence: state.evidence.map((e) => e.path),
      state_sha256: actual,
    }, null, 2));
    if (!verified) process.exitCode = 2;
    process.exit(0);
  }
  console.log(JSON.stringify({
    verified,
    source,
    raw_error: rawError,
    schema: state.schema,
    revision: state.revision,
    updated_at: state.updated_at,
    stage: state.stage,
    current_round: state.current_round,
    goal: state.goal,
    focus: state.focus,
    hypotheses: state.hypotheses.map((h) => ({ id: h.id, status: h.status, claim: h.claim })),
    next_actions: state.next_actions,
    evidence: state.evidence.map((e) => e.path),
    state_sha256: actual,
    manifest_match: actual === decoded.manifest.files?.find((f) => f.path === 'state.json')?.sha256,
  }, null, 2));
  if (!verified) process.exitCode = 2;
} catch (err) {
  console.error('mirror_read_failed:', String(err.message || err));
  process.exitCode = 1;
}
