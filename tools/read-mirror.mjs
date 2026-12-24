#!/usr/bin/env node
// Read the published self-mirror, verify its manifest, and print a compact resume view.
import { createHash } from 'node:crypto';

const BASE = 'https://raw.githubusercontent.com/DSM93721/rel-self-governance/main';
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const get = async (path) => {
  const res = await fetch(`${BASE}/${path}?cache=${Date.now()}`, {
    headers: { 'user-agent': 'rel-mirror-reader' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
};

try {
  const manifest = JSON.parse((await get('manifest.json')).toString('utf8'));
  const stateBytes = await get('state.json');
  const state = JSON.parse(stateBytes.toString('utf8'));
  const actual = sha256(stateBytes);
  const expected = manifest.files?.find((f) => f.path === 'state.json')?.sha256;
  const verified = manifest.schema === 'rel.publish-manifest/v1' && actual === expected && state.schema === 'rel.self-mirror/v1';
  console.log(JSON.stringify({
    verified,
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
    manifest_match: actual === expected,
  }, null, 2));
  if (!verified) process.exitCode = 2;
} catch (err) {
  console.error('mirror_read_failed:', String(err.message || err));
  process.exitCode = 1;
}
