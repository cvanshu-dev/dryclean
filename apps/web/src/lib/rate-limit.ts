import { NextRequest, NextResponse } from 'next/server';

// Process-local protection only. Use a shared store (e.g. Redis) before horizontal/serverless production.
const buckets = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_KEYS = 10_000;

export function rateLimit(req: NextRequest, scope: string, limit: number) {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.headers.get('x-real-ip') || 'unknown';
  const key = `${scope}:${ip}`;
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_KEYS) {
      for (const [k, value] of buckets) if (value.resetAt <= now) buckets.delete(k);
      if (buckets.size >= MAX_KEYS) buckets.clear();
    }
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }
  bucket.count++;
  if (bucket.count <= limit) return null;
  return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, {
    status: 429,
    headers: { 'Retry-After': String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))) },
  });
}
