// Sends every finished application to Close CRM. Needs CLOSE_API_KEY in Vercel (Close → Settings → API Keys).
// Qualified applicants get the "Potential" status, not-qualified ones "Bad Fit"; answers fill the matching custom fields
// and the full set of answers goes in a note. Without the key this does nothing.
const API = "https://api.close.com/api/v1/";
const STATUS = { qualified: "stat_RczhITKBUymhanvxjxTU7wyrmYbpU0fMffiV9ICTaCO", notQualified: "stat_Jiz5upuuu7D3LtieBbckIXrnEwSBxHV1qfebGHbcPtw" }; // Potential / Bad Fit
const FIELD = { situation: "cf_t82egFB14A2tkJi02cBO2xwvksNfcNAz8QQXo6lgb7x", holding_back: "cf_FBcbPcJYMq9Nklhyuww08SbEH7REzlHb8n0eeRwzwJ9", capital: "cf_ny2LEPoVSaVaf1jDTJSSVJRJE9oxrk9lOJ4UzV0flTN" }; // Current Situation / Current Bottleneck / Budget

async function close(path, body) {
  const key = process.env.CLOSE_API_KEY;
  if (!key) return null;
  const res = await fetch(API + path, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(key + ":").toString("base64"), "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(6000),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error("Close HTTP " + res.status + " " + JSON.stringify(j).slice(0, 300));
  return j;
}

// Returns the Close lead id, or null when Close isn't set up. Never throws (the form must not break because of Close).
async function createLead(l, isQualified, sc) {
  try {
    const lead = {
      name: l.first_name,
      status_id: isQualified ? STATUS.qualified : STATUS.notQualified,
      description: (isQualified ? "Qualified" : "Not qualified") + " · Applied on paidcoaching.com",
      contacts: [{ name: l.first_name, emails: l.email ? [{ email: l.email, type: "office" }] : [], phones: l.phone ? [{ phone: l.phone, type: "mobile" }] : [] }],
    };
    for (const [k, id] of Object.entries(FIELD)) if (l[k]) lead["custom." + id] = l[k];
    const made = await close("lead/", lead);
    if (!made) return null;
    const src = [l.utm_source && "Source: " + l.utm_source, l.utm_campaign && "Campaign: " + l.utm_campaign, l.utm_content && "Ad: " + l.utm_content].filter(Boolean).join(" · ") || "No UTM tags";
    const note = [
      `Application — ${isQualified ? "QUALIFIED (saw the calendar)" : "NOT QUALIFIED (no calendar shown)"} · Lead score ${sc.score}/10 (${sc.label.replace(/^\S+\s/, "")})`,
      "",
      `Which one sounds most like you? ${l.situation || "-"}`,
      `Monthly revenue right now: ${l.monthly_revenue || "-"}`,
      `What they teach, and who to: ${l.niche || "-"}`,
      `Biggest thing holding them back: ${l.holding_back || "-"}`,
      `How much they could invest: ${l.capital || "-"}`,
      `SMS consent: ${l.sms_consent ? "Yes" : "No"}`,
      "",
      src,
    ].join("\n");
    await close("activity/note/", { lead_id: made.id, note });
    return made.id;
  } catch (e) { console.error("close", e.message); return null; }
}

async function noteBooked(leadId) {
  try { if (leadId) await close("activity/note/", { lead_id: leadId, note: "Booked a call in Calendly (call time is in Calendly)." }); }
  catch (e) { console.error("close", e.message); }
}

module.exports = { createLead, noteBooked };
