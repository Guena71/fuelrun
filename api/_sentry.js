// Module interne — wrapper Sentry pour les API routes Vercel.
// Usage : export default withSentry(handler, { route: "stripe-webhook" })

import * as Sentry from "@sentry/node";

let initialized = false;
function ensureInit() {
  if (initialized) return;
  const dsn = process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV || "production",
    tracesSampleRate: 0,            // pas de perf tracing cote API (couteux)
    release: process.env.VERCEL_GIT_COMMIT_SHA || undefined,
  });
  initialized = true;
}

export function withSentry(handler, meta = {}) {
  return async function wrapped(req, res) {
    ensureInit();
    try {
      return await handler(req, res);
    } catch (err) {
      try {
        Sentry.withScope((scope) => {
          scope.setTag("route", meta.route || "unknown");
          scope.setTag("method", req.method || "GET");
          if (req.url) scope.setExtra("url", req.url);
          Sentry.captureException(err);
        });
        await Sentry.flush(2000);
      } catch (_) { /* ignore Sentry errors */ }
      console.error("[" + (meta.route || "api") + "]", err?.message || err);
      if (!res.headersSent) res.status(500).json({ error: "Erreur serveur" });
    }
  };
}

// Capture manuelle sans rethrow — pour logger un warning non-fatal.
export function captureMessage(message, meta = {}) {
  ensureInit();
  try {
    Sentry.withScope((scope) => {
      Object.entries(meta).forEach(([k, v]) => scope.setTag(k, String(v)));
      Sentry.captureMessage(message);
    });
  } catch (_) {}
}
