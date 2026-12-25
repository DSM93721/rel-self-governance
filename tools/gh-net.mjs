#!/usr/bin/env node
// Shared GitHub network helper: per-process IP pinning (TLS hostname stays api.github.com).
// Background: the resolver's api.github.com address (20.205.243.168) intermittently times out;
// 140.82.112.5 / 140.82.114.5 / 140.82.116.5 were reachable. Hosts edits need admin (not available),
// so pin per process via a custom lookup instead. Override with GH_API_IPS (comma list).
import https from 'node:https';

const envList = (process.env.GH_API_IPS || process.env.GH_API_IP || '').split(',').map((s) => s.trim()).filter(Boolean);
export const API_IPS = envList.length ? envList : ['140.82.112.5', '140.82.114.5', '140.82.116.5', '140.82.113.5', '20.205.243.168'];
export const RAW_IPS = ['185.199.108.133', '185.199.109.133', '185.199.110.133', '185.199.111.133'];
export const PAGES_IPS = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];

function lookupFor(ip) {
  return (hostname, options, callback) => {
    if (options && options.all) callback(null, [{ address: ip, family: 4 }]);
    else callback(null, ip, 4);
  };
}

export function requestViaIp({ hostname, ip, path, method = 'GET', headers = {}, payload, timeoutMs = 20000 }) {
  return new Promise((resolve, reject) => {
    const h = { 'user-agent': 'rel-self-mirror', ...headers };
    if (payload !== undefined) h['content-length'] = Buffer.byteLength(payload);
    const req = https.request({
      hostname, port: 443, path, method, headers: h,
      lookup: lookupFor(ip), timeout: timeoutMs,
    }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks), ip }));
    });
    req.on('timeout', () => req.destroy(new Error(`timeout ${hostname} via ${ip}`)));
    req.on('error', reject);
    if (payload !== undefined) req.write(payload);
    req.end();
  });
}

export async function pinnedRequest({ hostname, ips, path, method = 'GET', headers = {}, payload, timeoutMs = 20000 }) {
  let lastErr = null;
  for (const ip of ips) {
    try {
      const r = await requestViaIp({ hostname, ip, path, method, headers, payload, timeoutMs });
      if (r.status >= 500) { lastErr = new Error(`HTTP ${r.status} via ${ip}`); continue; }
      return r;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('all IPs failed for ' + hostname);
}

export function ipsForHost(hostname) {
  if (hostname === 'api.github.com') return API_IPS;
  if (hostname === 'raw.githubusercontent.com') return RAW_IPS;
  if (hostname.endsWith('.github.io')) return PAGES_IPS;
  return null;
}

export async function publicGet(hostname, path, headers = {}, timeoutMs = 20000) {
  const ips = ipsForHost(hostname);
  if (!ips) return null;
  try {
    return await pinnedRequest({ hostname, ips, path, method: 'GET', headers, timeoutMs });
  } catch {
    return null;
  }
}
