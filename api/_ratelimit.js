// Rate limiter en mémoire (par instance serverless).
// Imparfait sur Vercel multi-instance mais bloque l'abus basique sans dépendance externe.

const buckets = new Map();

export function rateLimit(req, opts = {}) {
  const windowMs = opts.windowMs || 60_000;
  const max      = opts.max      || 30;
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim()
          || req.headers["x-real-ip"]
          || req.socket?.remoteAddress
          || "unknown";
  const now = Date.now();
  const key = `${opts.key || "global"}:${ip}`;
  let bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
  }
  bucket.count++;
  buckets.set(key, bucket);
  if (bucket.count > max) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true };
}

// Cleanup périodique pour ne pas garder de buckets expirés en mémoire
const cleanupHandle = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k);
}, 60_000);
if (cleanupHandle.unref) cleanupHandle.unref();

// Helper qui retourne directement la réponse 429 si dépassé
export function checkRateLimit(req, res, opts) {
  const r = rateLimit(req, opts);
  if (!r.ok) {
    res.setHeader("Retry-After", String(r.retryAfter));
    res.status(429).json({ error: "Trop de requêtes, réessaie plus tard." });
    return false;
  }
  return true;
}
