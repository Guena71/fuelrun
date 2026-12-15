// Cron quotidien — 9h Paris (7h UTC) · envoie :
//  - raceCountdown      : J-7 et J-1 avant la course
//  - onboardingReminder : J+1 apres signup si pas de race configuree
//  - reactivation       : inactif >= 3 jours (max 1 fois tous les 14 j)
//  - trialEnding        : J-3 avant fin du trial Stripe
// Deduplication via users/{uid}.emailsSent.{type}

import { sendEmail, templates } from "./_email.js";
import { getAdminToken, listUsers, parseUser, markEmailSent } from "./_firestore.js";
import { withSentry } from "./_sentry.js";

const DAY_MS = 86400000;
const REACTIVATION_COOLDOWN_DAYS = 14;

async function _handler(req, res) {
  if (req.headers.authorization !== "Bearer " + process.env.CRON_SECRET) {
    return res.status(401).end("Unauthorized");
  }

  const adminToken = await getAdminToken();
  if (!adminToken) return res.status(500).json({ error: "FIREBASE_SERVICE_ACCOUNT manquant" });

  const docs = await listUsers(adminToken);
  const now = Date.now();
  const nowSec = Math.floor(now / 1000);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const results = { raceCountdown: 0, onboarding: 0, reactivation: 0, trialEnding: 0, skipped: 0, errors: 0 };

  async function send(user, type, subject, html) {
    try {
      await sendEmail({ to: user.email, subject, html });
      await markEmailSent(user.uid, type, adminToken);
      results[type]++;
    } catch (e) {
      console.error("cron-daily", type, user.email, e.message);
      results.errors++;
    }
  }

  await Promise.allSettled(docs.map(async (doc) => {
    const u = parseUser(doc);
    if (!u.email) { results.skipped++; return; }
    const es = u.emailsSent || {};

    // ── 1. Race countdown J-7 / J-1 ─────────────────────────────
    if (u.raceDate) {
      const raceDay = new Date(u.raceDate); raceDay.setHours(0, 0, 0, 0);
      const daysLeft = Math.round((raceDay - today) / DAY_MS);
      if (daysLeft === 7 || daysLeft === 1) {
        const subject = daysLeft === 1
          ? `Demain c'est le grand jour ! 🏁 ${u.raceName}`
          : `J-7 : Plus qu'une semaine avant ${u.raceName} ! 📅`;
        return send(u, "raceCountdown", subject, templates.raceCountdown({ ...u, daysLeft }));
      }
    }

    // ── 2. Onboarding J+1 si profil incomplet (pas de race) ─────
    if (!u.raceDate && !es.onboarding) {
      const ageDays = Math.floor((now - u.createdAtMs) / DAY_MS);
      if (ageDays >= 1 && ageDays <= 7) {
        return send(u, "onboarding",
          `${u.name}, configure ta 1ère course en 2 min 🏃`,
          templates.onboardingReminder({ name: u.name, sex: u.sex }));
      }
    }

    // ── 3. Trial ending J-3 avant fin de l'essai (plan payant) ──
    if (u.trialEnd && !es.trialEnding && (u.plan === "essential" || u.plan === "pro")) {
      const secUntilEnd = u.trialEnd - nowSec;
      const daysUntilEnd = Math.round(secUntilEnd / 86400);
      if (daysUntilEnd === 3) {
        return send(u, "trialEnding",
          `Ton essai FuelRun se termine dans 3 jours ⏳`,
          templates.trialEnding({ name: u.name, plan: u.plan, daysLeft: daysUntilEnd, sex: u.sex }));
      }
    }

    // ── 4. Reactivation si inactif >= 3 j (cooldown 14 j) ──────
    if (u.updatedAtMs) {
      const inactiveDays = Math.floor((now - u.updatedAtMs) / DAY_MS);
      const lastReact = es.reactivation || 0;
      const sinceLastReactDays = lastReact ? Math.floor((nowSec - lastReact) / 86400) : 999;
      if (inactiveDays >= 3 && inactiveDays <= 30 && sinceLastReactDays >= REACTIVATION_COOLDOWN_DAYS) {
        return send(u, "reactivation",
          `${u.name}, ton plan t'attend 🏃`,
          templates.reactivation({ name: u.name, sex: u.sex, daysInactive: inactiveDays }));
      }
    }

    results.skipped++;
  }));

  res.status(200).json(results);
}


export default withSentry(_handler, { route: "cron-daily" });
