import fs from 'node:fs/promises';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || 'data');

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ngày hiện tại theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD
export function today() {
  if (process.env.CRAWL_DATE) return process.env.CRAWL_DATE;
  return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400e3);
}

export async function readJSON(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, file), 'utf8'));
  } catch {
    return fallback;
  }
}

export async function writeJSON(file, data) {
  const full = path.join(DATA_DIR, file);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, JSON.stringify(data));
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export async function fetchText(url, opts = {}, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        ...opts,
        headers: { 'user-agent': UA, ...(opts.headers || {}) },
        signal: AbortSignal.timeout(opts.timeout || 30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.text();
    } catch (e) {
      lastErr = e;
      await sleep(1000 * (i + 1) ** 2);
    }
  }
  throw lastErr;
}

export async function fetchJSON(url, opts, tries) {
  return JSON.parse(await fetchText(url, opts, tries));
}

// Chạy fn trên từng phần tử với số luồng giới hạn
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      try {
        out[i] = await fn(items[i], i);
      } catch (e) {
        out[i] = { error: e.message };
      }
    }
  });
  await Promise.all(workers);
  return out;
}

export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
