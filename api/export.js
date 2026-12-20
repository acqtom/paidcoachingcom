// Read-only data export for other tools (Zapier, Make, a developer, an AI agent).
// Auth: send the secret from the EXPORT_API_KEY env var (set in Vercel, at least 24 characters) as
//   Authorization: Bearer <key>      or      X-API-Key: <key>
// GET /api/export                 → leads + daily stats (last 30 days)
// GET /api/export?type=leads      → leads only.  ?page=0,1,2… (500 per page, newest first), ?since=2026-12-01 (only leads on/after that day)
// GET /api/export?type=stats      → daily page/VSL/click/form stats only. ?days=N or ?from=YYYY-MM-DD&to=YYYY-MM-DD
const { redis, range, send, same, ipKey, TZ } = require("./_lib");
const { qualified, score } = require("./_slack");

const SIZE = 500;
const parse = (r) => (typeof r === "string" ? JSON.parse(r) : r);
const flat = (r) => { const f = {}; if (Array.isArray(r)) for (let j = 0; j < r.length; j += 2) f[r[j]] = Number(r[j + 1]); else for (const k in r || {}) f[k] = Number(r[k]); return f; };

function keyFrom(req) {
  const h = String(req.headers.authorization || "");
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, "").trim();
  return String(req.headers["x-api-key"] || "").trim();
}

async function leads(q) {
  const page = Math.max(0, parseInt(q.page, 10) || 0);
  const min = /^\d{4}-\d{2}-\d{2}$/.test(q.since || "") ? Date.parse(q.since + "T00:00:00Z") : null;
  const cmd = min !== null
    ? ["ZREVRANGEBYSCORE", "leads", "+inf", min, "LIMIT", page * SIZE, SIZE]
    : ["ZREVRANGE", "leads", page * SIZE, (page + 1) * SIZE - 1];
  const [ids, total] = await redis([cmd, ["ZCARD", "leads"]]);
  if (!ids.length) return { total, page, size: SIZE, has_more: false, leads: [] };
  const [rows, booked] = await redis([["MGET", ...ids.map((i) => "lead:" + i)], ["HMGET", "leads:booked", ...ids]]);
  const bk = (i) => (Array.isArray(booked) ? booked[i] : booked && booked[ids[i]]) || null;
  const out = rows.map((r, i) => {
    if (!r) return null;
    const l = parse(r), s = score(l);
    return {
      ...l,
      status: l.partial ? "partial" : "submitted",
      booked_at: bk(i),
      qualified: !l.partial && qualified(l),
      lead_score: l.partial ? null : s.score,
      lead_label: l.partial ? null : s.label.replace(/^\S+\s/, ""),
    };
  }).filter(Boolean);
  return { total, page, size: SIZE, has_more: ids.length === SIZE, leads: out };
}

async function stats(q) {
  const { dates, since, until } = range(q, 30);
  const rows = await redis([...dates.map((d) => ["HGETALL", "d:" + d]), ...dates.map((d) => ["HGETALL", "v:" + d]), ["GET", "vsl:dur"]]);
  return {
    since, until,
    vsl_duration_seconds: Number(rows[rows.length - 1]) || 0,
    days: dates.map((d, i) => ({ day: d, events: flat(rows[i]), vsl_watch: flat(rows[dates.length + i]) })),
  };
}

module.exports = async (req, res) => {
  if (req.method !== "GET") return send(res, 405);
  const secret = process.env.EXPORT_API_KEY || "";
  if (secret.length < 24) return send(res, 503, { error: "Export API isn’t set up (EXPORT_API_KEY missing or shorter than 24 characters)." });
  try {
    const rl = "rl:export:" + ipKey(req);
    const [n] = await redis([["INCR", rl], ["EXPIRE", rl, 3600, "NX"]]);
    if (n > 300) return send(res, 429, { error: "Too many requests, try again within the hour." });
    if (!same(keyFrom(req), secret)) return send(res, 401, { error: "Missing or wrong API key." });
    const type = String(req.query.type || "all");
    const out = { generated_at: new Date().toISOString(), timezone: TZ };
    if (type === "all" || type === "leads") Object.assign(out, await leads(req.query));
    if (type === "all" || type === "stats") out.stats = await stats(req.query);
    if (!["all", "leads", "stats"].includes(type)) return send(res, 400, { error: "type must be all, leads or stats" });
    return send(res, 200, out);
  } catch (e) { console.error(e); return send(res, 503, { error: "Storage isn’t reachable." }); }
};
