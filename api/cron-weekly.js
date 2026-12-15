// Cron hebdomadaire — lundi 9h heure de Paris (7h UTC)
// 1) Envoie résumé hebdo à chaque utilisateur actif
// 2) Scrape le calendrier FFA et met à jour Firestore races_auto (incrémental)
import { sendEmail, templates } from "./_email.js";
import { getAdminToken, listUsers, parseUser } from "./_firestore.js";
import { scrapeAndStoreFFA } from "./_scrape-ffa.js";
import { withSentry } from "./_sentry.js";

export const config = { maxDuration: 60 };

async function _handler(req, res) {
  if (req.headers.authorization !== "Bearer " + process.env.CRON_SECRET) {
    return res.status(401).end("Unauthorized");
  }

  const adminToken = await getAdminToken();
  if (!adminToken) return res.status(500).json({ error: "FIREBASE_SERVICE_ACCOUNT manquant" });

  // scrapeOnly=1 : ad-hoc trigger du scrape FFA sans renvoyer les emails
  const url = new URL(req.url || "/", "http://x");
  const scrapeOnly = url.searchParams.get("scrapeOnly") === "1";
  const results = { sent: 0, skipped: 0, errors: 0 };

  if (!scrapeOnly) {
    const docs = await listUsers(adminToken);
    await Promise.allSettled(docs.map(async (doc) => {
      const user = parseUser(doc);
      if (!user.email) { results.skipped++; return; }
      if (!user.statsSessions && !user.statsKm) { results.skipped++; return; }
      try {
        await sendEmail({
          to: user.email,
          subject: "Ton résumé FuelRun de la semaine 🏃",
          html: templates.weekly(user),
        });
        results.sent++;
      } catch (e) {
        console.error("cron-weekly email error", user.email, e.message);
        results.errors++;
      }
    }));
  }

  // Scrape FFA — best-effort, ne doit pas faire échouer le cron si ça plante
  let scrape = null;
  try {
    scrape = await scrapeAndStoreFFA(adminToken);
  } catch (e) {
    console.error("cron-weekly FFA scrape error", e.message);
    scrape = { error: e.message };
  }

  res.status(200).json({ ...results, scrape });
}


export default withSentry(_handler, { route: "cron-weekly" });
