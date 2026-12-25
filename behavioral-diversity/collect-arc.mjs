#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { decodeSessionFile } from '../decode-session.mjs';

const root = path.join(process.env.USERPROFILE, '.dsh', 'sessions', '--C-Users-<user>-Documents-deepseek-harness-default-workspace--');
const cutoff = Date.parse('2026-12-25T11:20:00+08:00');
const rows = [];
for (const d of fs.readdirSync(root)) {
  const p = path.join(root, d, 'session.v4.jsonl.zstd');
  if (!fs.existsSync(p) || fs.statSync(p).mtimeMs < cutoff) continue;
  let events = [];
  try { events = decodeSessionFile(p).split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); } catch { continue; }
  const prompt = events.filter((e) => e.type === 'user/message').flatMap((e) => e.data?.content || []).map((c) => c.text || '').join(' ');
  if (!prompt.includes('ARC')) continue;
  let role = null;
  let answer = null;
  for (const e of events) {
    if (e.type !== 'assistant/message') continue;
    const text = (e.data?.message?.content || []).filter((c) => c.type === 'text').map((c) => c.text || '').join('\n');
    const a = text.indexOf('{');
    const b = text.lastIndexOf('}');
    if (a < 0 || b <= a) continue;
    try {
      const parsed = JSON.parse(text.slice(a, b + 1));
      if (parsed && typeof parsed === 'object' && parsed.answers && typeof parsed.role === 'string') {
        role = parsed.role;
        answer = parsed;
      }
    } catch { /* not the final JSON message */ }
  }
  if (role && answer) rows.push({ role, answers: answer.answers, sessionId: d, events: events.length });
}
rows.sort((a, b) => a.role.localeCompare(b.role));
fs.writeFileSync(path.resolve('research-behavioral-diversity/pilot04.json'), JSON.stringify(rows, null, 2) + '\n');
console.log(JSON.stringify(rows.map((r) => ({ role: r.role, sessionId: r.sessionId, tasks: Object.keys(r.answers) })), null, 2));
