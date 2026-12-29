// Server only. Counts live in Upstash Redis, reached over its REST API.
import buttons from "./buttons";

const TOTAL = "definr:searches";
const MISSES = "definr:misses";
const WORDS = "definr:words";
const VISITS = "definr:visits";
const CLICKS = "definr:clicks";
const TOP = 100;

const url = process.env.KV_REST_API_URL;
const token = process.env.KV_REST_API_TOKEN;

// Only production is connected, so nothing done in development counts.
export const connected = Boolean(url && token);

async function redis(...commands) {
  const res = await fetch(`${url}/multi-exec`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(5000),
  });
  const replies = await res.json();
  const error = replies.error || replies.find?.((r) => r.error)?.error;
  if (!res.ok || error) throw new Error(`Redis: ${error || res.status}`);
  return replies.map((r) => r.result);
}

// Searches that found nothing are only tallied. What people typed isn't kept,
// since it could be anything.
export async function recordSearch(entry) {
  if (!connected) return;
  await redis(
    ["INCR", TOTAL],
    entry.found ? ["ZINCRBY", WORDS, 1, entry.word] : ["INCR", MISSES]
  );
}

export async function recordVisit() {
  if (!connected) return;
  await redis(["INCR", VISITS]);
}

export async function recordClick(button) {
  if (!connected) return;
  await redis(["HINCRBY", CLICKS, button, 1]);
}

export async function readStats() {
  if (!connected) return null;
  const [total, misses, different, flat, clicks, visits] = await redis(
    ["GET", TOTAL],
    ["GET", MISSES],
    ["ZCARD", WORDS],
    ["ZRANGE", WORDS, 0, TOP - 1, "REV", "WITHSCORES"],
    ["HMGET", CLICKS, ...Object.keys(buttons)],
    ["GET", VISITS]
  );
  const top = [];
  for (let i = 0; i < flat.length; i += 2) {
    top.push({ word: flat[i], count: Number(flat[i + 1]) });
  }
  return {
    visits: Number(visits),
    total: Number(total),
    misses: Number(misses),
    different,
    top,
    clicks: Object.values(buttons)
      .map((label, i) => ({ label, count: Number(clicks[i]) }))
      .sort((a, b) => b.count - a.count),
  };
}
