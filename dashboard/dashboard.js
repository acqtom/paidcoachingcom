// Same ids and order as APPLY_QUESTIONS in /apply-form.js
const QUESTIONS = [["situation", "Which one sounds like you"], ["monthly_revenue", "Monthly revenue"], ["niche", "What they teach"], ["holding_back", "Biggest blocker"], ["capital", "Could invest"], ["first_name", "First name"], ["phone", "Phone"], ["email", "Email + Submit"]];
const BUTTONS = [["click_proof", "Under the proof cards"]];
const $ = (id) => document.getElementById(id);
const el = (tag, cls, ...kids) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids.filter((k) => k != null).map((k) => (typeof k === "number" ? String(k) : k)));
  return n;
};
const pct = (a, b) => (b ? (Math.round(Math.min(1, a / b) * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%" : "–");
const pct2 = (a, b) => (b ? (Math.min(1, a / b) * 100).toFixed(2) + "%" : "–"); // small rates need two decimals
// Period → query string. Dates are New York days, like the rest of the dashboard.
const nyDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - offset * 864e5));
function period() {
  const v = $("f-days").value;
  if (v === "yesterday") return "from=" + nyDay(1) + "&to=" + nyDay(1);
  if (v === "custom") return "from=" + $("f-from").value + "&to=" + ($("f-to").value || $("f-from").value);
  return "days=" + v;
}
let data = null, leads = [], leadTotal = 0, meta = { state: "loading" };

const fail = (msg) => { $("app-err").textContent = msg; $("app-err").hidden = !msg; };
function show(inside) {
  $("login").hidden = inside; $("app").hidden = !inside;
  if (!inside) $("pw").focus();
}
async function api(path, opt) {
  const r = await fetch(path, { cache: "no-store", ...opt });
  if (r.status === 401 && path !== "/api/login") { show(false); throw new Error("logged out"); }
  return r;
}

// ---- Tooltip
const tip = el("div", "tip");
tip.hidden = true;
document.body.append(tip);
function hint(node, text) {
  node.tabIndex = 0;
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", text);
  const place = (x, y) => {
    tip.textContent = text; tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(x + 14, innerWidth - tip.offsetWidth - 10)) + "px";
    tip.style.top = Math.max(8, y - tip.offsetHeight - 10) + "px";
  };
  node.addEventListener("pointermove", (e) => place(e.clientX, e.clientY));
  node.addEventListener("focus", () => { const b = node.getBoundingClientRect(); place(b.left, b.top); });
  ["pointerleave", "blur"].forEach((ev) => node.addEventListener(ev, () => { tip.hidden = true; }));
  return node;
}
function table(head, rows) {
  const t = el("table"), tr = el("tr"), b = el("tbody");
  head.forEach((h, i) => tr.append(el("th", i ? "n" : "", h)));
  rows.forEach((r) => {
    const x = el("tr");
    r.forEach((c, i) => x.append(el("td", i ? "n" : "", c)));
    b.append(x);
  });
  t.append(el("thead", "", tr), b);
  return el("div", "wrap", t);
}

// ---- Dashboard
function sum(filter) {
  const t = {};
  data.days.forEach((d) => Object.entries(d.f).forEach(([k, v]) => {
    const [dev, src, m] = k.split("|");
    if (filter(dev, src)) t[m] = (t[m] || 0) + v;
  }));
  const h = {}; // VSL: how many visits got furthest to each second
  data.days.forEach((d) => Object.entries(d.v || {}).forEach(([k, v]) => {
    const [dev, src, sec] = k.split("|");
    if (filter(dev, src)) h[sec] = (h[sec] || 0) + v;
  }));
  t.__h = h;
  return new Proxy(t, { get: (o, k) => o[k] || 0 });
}
const sources = () => [...new Set(data.days.flatMap((d) => Object.keys(d.f).map((k) => k.split("|")[1])))].sort();
// Second-by-second watch data: retention[s] = viewers who got to second s or further
function watch(t) {
  const h = t.__h, counts = Object.entries(h).map(([s, n]) => [Number(s), Math.max(0, n)]).filter(([, n]) => n);
  const total = counts.reduce((a, [, n]) => a + n, 0);
  const far = counts.reduce((a, [s]) => Math.max(a, s), 0);
  const len = Math.max(data.vslDuration || 0, far + 1);
  const at = new Array(len + 1).fill(0);
  counts.forEach(([s, n]) => { at[Math.min(s, len)] += n; });
  for (let i = len - 1; i >= 0; i--) at[i] += at[i + 1];
  const avg = total ? counts.reduce((a, [s, n]) => a + s * n, 0) / total : 0;
  return { total, len, at, avg };
}
const engagement = (t) => {
  const w = watch(t);
  if (w.total && data.vslDuration) return pct(w.avg, data.vslDuration);
  let x = 0; // older visits: tenths of the video
  for (let i = 0; i < 10; i++) x += t["w" + i];
  return pct(x, t.play * 10);
};
const clock = (sec) => Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
function retentionChart(w) {
  const NS = "http://www.w3.org/2000/svg", W = 1000, H = 260, L = 44, B = 26, T = 10, R = 12;
  const svg = document.createElementNS(NS, "svg"), mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("class", "line");
  const x = (sec) => L + (sec / w.len) * (W - L - R), y = (share) => T + (1 - share) * (H - T - B);
  [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
    svg.append(mk("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v ? "line__grid" : "line__axis" }));
    const lab = mk("text", { x: L - 8, y: y(v) + 4, class: "line__lab", "text-anchor": "end" }); lab.textContent = v * 100 + "%"; svg.append(lab);
  });
  const step = [5, 10, 15, 30, 60, 120, 300, 600, 900].find((s) => w.len / s <= 10) || 1800;
  for (let s = 0; s <= w.len; s += step) { const lab = mk("text", { x: x(s), y: H - 6, class: "line__lab", "text-anchor": "middle" }); lab.textContent = clock(s); svg.append(lab); }
  let d = "";
  for (let s = 0; s <= w.len; s++) d += (s ? "L" : "M") + x(s).toFixed(1) + " " + y(w.at[s] / w.total).toFixed(1);
  svg.append(mk("path", { d: d + `L${x(w.len)} ${y(0)}L${x(0)} ${y(0)}Z`, class: "line__area" }), mk("path", { d, class: "line__stroke" }));
  const guide = mk("line", { y1: T, y2: H - B, class: "line__guide", visibility: "hidden" }), dot = mk("circle", { r: 6, class: "line__dot", visibility: "hidden" });
  const hit = mk("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent", tabindex: 0, role: "img", "aria-label": "Viewers still watching each second of the VSL. Use left and right arrow keys to move." });
  svg.append(guide, dot, hit);
  let cur = 0;
  const showAt = (sec, cx, cy) => {
    cur = Math.max(0, Math.min(w.len, Math.round(sec)));
    const px = x(cur), py = y(w.at[cur] / w.total);
    [["x1", px], ["x2", px]].forEach(([k, v]) => guide.setAttribute(k, v)); guide.setAttribute("visibility", "visible");
    dot.setAttribute("cx", px); dot.setAttribute("cy", py); dot.setAttribute("visibility", "visible");
    tip.textContent = `${clock(cur)}: ${pct(w.at[cur], w.total)} still watching (${w.at[cur]} of ${w.total})`; tip.hidden = false;
    const box = svg.getBoundingClientRect(), sx = cx ?? box.left + (px / W) * box.width, sy = cy ?? box.top + (py / H) * box.height;
    tip.style.left = Math.max(8, Math.min(sx + 14, innerWidth - tip.offsetWidth - 10)) + "px"; tip.style.top = Math.max(8, sy - tip.offsetHeight - 12) + "px";
  };
  const fromPointer = (e) => { const box = svg.getBoundingClientRect(); showAt((((e.clientX - box.left) / box.width) * W - L) / (W - L - R) * w.len, e.clientX, e.clientY); };
  hit.addEventListener("pointermove", fromPointer); hit.addEventListener("pointerdown", fromPointer);
  hit.addEventListener("focus", () => showAt(cur));
  hit.addEventListener("keydown", (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); showAt(cur + k * (e.shiftKey ? 30 : 5)); } });
  const hide = () => { tip.hidden = true; guide.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); };
  hit.addEventListener("pointerleave", hide); hit.addEventListener("blur", hide);
  return svg;
}
// ---- Ad metrics (Meta)
const keyTile = (n) => (n.classList.add("tile--key", "tile--key-1"), n);
function adSection(tile) {
  const box = el("section", "group", el("h2", "group__h", "Ad metrics"));
  const m = meta;
  if (m.state === "loading") { box.append(el("div", "card empty", "Loading Meta ads…")); return box; }
  if (!m.connected) { box.append(el("div", "card empty", "Meta isn’t connected yet. Add META_ACCESS_TOKEN and META_AD_ACCOUNT_ID in Vercel, then tell Claude to update the site.")); return box; }
  if (m.error) { box.append(el("div", "card empty", m.error)); return box; }
  const money = (v, dp = 2) => (v == null || !isFinite(v) ? "–" : new Intl.NumberFormat("en-US", { style: "currency", currency: m.currency, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(v));
  const per = (spend, n) => (n ? money(spend / n) : "–");
  const a = m.total, s = m.site;
  box.append(el("div", "tiles",
    tile("Ad spend", money(a.spend, 0), a.impressions.toLocaleString() + " impressions"),
    tile("Cost per click", per(a.spend, a.clicks), a.clicks.toLocaleString() + " link clicks"),
    tile("Ad CTR", pct(a.clicks, a.impressions), "Link clicks ÷ impressions"),
    tile("Ad hook rate", pct(a.views3s, a.impressions), "3-second views ÷ impressions"),
    tile("Ad retention rate", pct(a.thruplays, a.views3s), "ThruPlays ÷ 3-second views"),
    tile("Cost per lead", per(a.spend, s.sub), s.sub + " form submits"),
    tile("Cost per call", per(a.spend, s.book), s.book + " calls booked"),
    keyTile(tile("Cost per qualified call", per(a.spend, s.qualified), s.qualified + " booked with $1k+ capital"))));
  if (m.ads.length) {
    box.append(el("div", "card", el("h2", "", "By ad"), el("p", "", "Leads and calls are matched to an ad by its name in utm_content."),
      table(["Ad", "Spend", "CTR", "CPC", "Hook", "Retention", "Leads", "Cost / lead", "Calls", "Cost / call", "Qualified", "Cost / qualified"],
        m.ads.map((x) => [x.name, money(x.spend, 0), pct(x.clicks, x.impressions), per(x.spend, x.clicks), pct(x.views3s, x.impressions), pct(x.thruplays, x.views3s), x.site.sub, per(x.spend, x.site.sub), x.site.book, per(x.spend, x.site.book), x.site.qualified, per(x.spend, x.site.qualified)]))));
  }
  box.append(el("p", "note", "Ad metrics cover every device and source for " + m.since + " to " + m.until + " (Meta uses the ad account’s time zone" + (m.accountTz ? ", " + m.accountTz : "") + "). The device and ad filters above apply to funnel metrics only. Meta numbers refresh every 10 minutes."));
  return box;
}
async function loadMeta() {
  meta = { state: "loading" };
  try {
    const r = await api("/api/meta?" + period());
    meta = r.ok ? await r.json() : { connected: true, error: "Couldn’t load Meta ads." };
  } catch (e) { if (e.message === "logged out") return; meta = { connected: true, error: "Couldn’t reach the server." }; }
  if (data) renderStats();
}
function renderStats() {
  const dev = $("f-dev").value, src = $("f-src").value;
  const t = sum((d, s) => (!dev || d === dev) && (!src || s === src));
  const out = $("stats");
  out.replaceChildren();
  const tile = (k, v, d, goal) => {
    const n = el("div", "tile", el("p", "tile__k", k), el("p", "tile__v", v), el("p", "tile__d", d));
    if (goal) n.append(el("span", "tile__goal", "🎯 " + goal)), n.querySelector(".tile__goal").setAttribute("aria-label", "Target: " + goal);
    return n;
  };
  out.append(adSection(tile));
  out.append(el("h2", "group__h", "Funnel metrics"));
  const started = t["a_" + QUESTIONS[0][0]];
  const key = tile("Page visit → booked call", pct2(t.book, t.view), t.book + " of " + t.view + " visits booked a call", "3–5%");
  key.classList.add("tile--key");
  out.append(el("div", "tiles", key,
    tile("Page visits", t.view.toLocaleString(), "One per browser visit"),
    tile("VSL play rate", pct(t.play, t.view), t.play + " of " + t.view + " pressed play", "50%"),
    tile("VSL engagement", engagement(t), "Average share watched by players", "50%"),
    tile("Button click rate", pct(t.click, t.view), t.click + " of " + t.view + " clicked a button"),
    tile("Form completion", pct(t.sub, started), t.sub + " of " + started + " who started it"),
    tile("Calls booked", t.book.toLocaleString(), pct(t.book, t.sub) + " of submits booked", "84%")));
  if (!t.view) out.append(el("div", "card empty", "No visits recorded for this selection yet."));

  // Question drop-off
  const card = el("div", "card", el("h2", "", "Where people leave the form"), el("p", "", "How many reached each question and went no further."));
  const steps = [];
  let reached = t.seen;
  QUESTIONS.forEach(([id, label], i) => {
    const done = t["a_" + id];
    steps.push({ label: (i + 1) + ". " + label, reached, left: Math.max(0, reached - done) });
    reached = done;
  });
  steps.push({ label: "Calendar: submitted but didn’t book", reached: t.sub, left: Math.max(0, t.sub - t.book) });
  const max = Math.max(1, ...steps.map((s) => s.left)), drop = el("div", "drop");
  steps.forEach((s) => {
    const fill = el("i"), share = pct(s.left, s.reached);
    fill.style.width = (s.left / max) * 100 + "%";
    const row = el("div", "drop__row", el("div", "drop__q", s.label, el("small", "", s.reached + " reached it")), el("div", "bar", fill), el("div", "drop__n", el("b", "", s.left), " left (" + share + ")"));
    drop.append(hint(row, s.label + ": " + s.reached + " reached it, " + s.left + " left here (" + share + ")"));
  });
  card.append(drop);
  out.append(card);

  // VSL second-by-second retention
  const w = watch(t);
  const vsl = el("div", "card", el("h2", "", "How much of the VSL gets watched"),
    el("p", "", w.total ? `Of the ${w.total} visits that pressed play, the share still watching at each second.${data.vslDuration ? " Video length " + clock(data.vslDuration) + "." : ""} Average watched: ${clock(w.avg)}.` : "Of everyone who pressed play, the share still watching at each second."));
  if (w.total) vsl.append(el("div", "line-wrap", retentionChart(w)));
  else vsl.append(el("div", "empty", "No plays with second-by-second tracking in this period yet. It started on Nov 27, 2026."));
  out.append(vsl);
  out.append(el("div", "card", el("h2", "", "Button clicks"), el("p", "", "Visits that clicked each button. One visit can click more than one."), table(["Button", "Visits", "Rate"], BUTTONS.map(([id, l]) => [l, t[id], pct(t[id], t.view)]))));

  // By ad / source
  const rows = sources().map((s) => [s, sum((d, x) => x === s && (!dev || d === dev))]).filter((r) => r[1].view || r[1].sub).sort((a, b) => b[1].view - a[1].view).slice(0, 50);
  if (rows.length) {
    out.append(el("div", "card", el("h2", "", "By ad / source"), el("p", "", "From utm_content, else utm_campaign, else utm_source."),
      table(["Ad / source", "Visits", "Play rate", "Engagement", "Click rate", "Submits", "Booked", "Visit → booked"], rows.map(([s, x]) => [s, x.view, pct(x.play, x.view), engagement(x), pct(x.click, x.view), x.sub, x.book, pct2(x.book, x.view)]))));
  }
  out.append(el("p", "note", "Days start at midnight " + data.tz.split("/").pop().replace("_", " ") + " time. Coming back in a new tab counts as a new visit. A visit that’s still open can show as having left."));
}
async function loadStats() {
  fail("");
  loadMeta();
  try {
    const r = await api("/api/stats?" + period());
    if (!r.ok) throw new Error((await r.json()).error);
    data = await r.json();
    const keep = $("f-src").value, all = sources();
    $("f-src").replaceChildren(new Option("All", ""), ...all.map((s) => new Option(s, s)));
    if (all.includes(keep)) $("f-src").value = keep;
    renderStats();
  } catch (e) { if (e.message !== "logged out") fail("Couldn’t load the numbers. " + (e.message || "")); }
}

// ---- Form answers
const STEP_NAMES = Object.fromEntries(QUESTIONS.map(([id], i) => [id, "Q" + (i + 1)]));
const COLS = [["at", "Last activity"], ["status", "Status"], ["first_name", "Name"], ["email", "Email"], ["phone", "Phone"], ["booked_at", "Booked"], ["monthly_revenue", "Revenue"], ["qualified", "Qualified"], ["capital", "Could invest"], ["situation", "Situation"], ["holding_back", "Blocker"], ["niche", "Teaches"], ["sms_consent", "SMS consent"], ["utm_source", "Source"], ["utm_campaign", "Campaign"], ["utm_content", "Ad"]];
const when = (s) => (s ? new Date(s).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "");
function found() {
  const q = $("search").value.trim().toLowerCase();
  const st = $("f-status").value;
  const list = st ? leads.filter((l) => (st === "partial") === !!l.partial) : leads;
  return q ? list.filter((l) => Object.values(l).join(" ").toLowerCase().includes(q)) : list;
}
async function remove(l) {
  if (!confirm("Permanently delete " + (l.first_name || "this partial fill") + "’s answers?")) return;
  try {
    const r = await api("/api/leads", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: l.id }) });
    if (!r.ok) throw new Error();
    leads = leads.filter((x) => x !== l); leadTotal--;
    renderLeads();
  } catch (e) { fail("Couldn’t delete that entry."); }
}
function renderLeads() {
  const rows = found(), out = $("leads");
  out.replaceChildren();
  if (!rows.length) { out.append(el("div", "card empty", leads.length ? "No answers match that search." : "No one has submitted the form yet.")); return; }
  const t = el("table"), hr = el("tr"), b = el("tbody");
  COLS.forEach(([, h]) => hr.append(el("th", "", h)));
  hr.append(el("th", "", ""));
  t.append(el("thead", "", hr), b);
  rows.forEach((l) => {
    const tr = el("tr");
    COLS.forEach(([k]) => {
      const cls = ["at", "phone", "first_name", "monthly_revenue", "capital"].includes(k) ? "nw" : ["niche", "situation"].includes(k) ? "long" : "";
      let v = l[k] || "";
      if (k === "at") v = when(v);
      else if (k === "status") v = el("span", l.partial ? "tag tag--part" : "tag tag--yes", l.partial ? "Partial: stopped at " + (STEP_NAMES[l.stopped_at] || "?") : "Submitted");
      else if (k === "booked_at" && l.partial) v = "";
      else if (k === "booked_at") v = el("span", v ? "tag tag--yes" : "tag", v ? "✓ Booked" : "Not booked");
      else if (k === "sms_consent") v = v ? "Yes" : "No";
      else if (k === "qualified") v = l.partial || v === undefined ? "" : v ? "Yes" : "No";
      else if (k === "email" || k === "phone") {
        const a = el("a", "", v);
        a.href = k === "email" ? "mailto:" + encodeURIComponent(v).replace("%40", "@") : "tel:" + v.replace(/[^\d+]/g, "");
        v = a;
      }
      tr.append(el("td", cls, v));
    });
    const del = el("button", "", "Delete");
    del.type = "button";
    del.addEventListener("click", () => remove(l));
    tr.append(el("td", "", del));
    b.append(tr);
  });
  out.append(el("div", "wrap", t), el("p", "note", rows.length + " of " + leadTotal + " shown."));
  if (leads.length < leadTotal) {
    const more = el("button", "", "Load more");
    more.type = "button";
    more.addEventListener("click", () => loadLeads(true));
    out.append(more);
  }
}
async function loadLeads(more) {
  fail("");
  try {
    const r = await api("/api/leads?page=" + (more ? Math.floor(leads.length / 200) : 0));
    if (!r.ok) throw new Error((await r.json()).error);
    const j = await r.json(), known = new Set(more ? leads.map((l) => l.id) : []);
    leads = (more ? leads : []).concat(j.leads.filter((l) => !known.has(l.id)));
    leadTotal = j.total;
    renderLeads();
  } catch (e) { if (e.message !== "logged out") fail("Couldn’t load the answers. " + (e.message || "")); }
}
$("csv").addEventListener("click", () => {
  const cell = (v) => {
    v = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; // stops spreadsheets running text as a formula
    return '"' + v.replace(/"/g, '""') + '"';
  };
  const lines = [COLS.map((c) => cell(c[1]))].concat(found().map((l) => COLS.map(([k]) => cell(k === "sms_consent" ? (l[k] ? "Yes" : "No") : k === "qualified" ? (l.partial || l[k] === undefined ? "" : l[k] ? "Yes" : "No") : k === "status" ? (l.partial ? "Partial: stopped at " + (STEP_NAMES[l.stopped_at] || "?") : "Submitted") : l[k]))));
  const a = el("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + lines.map((r) => r.join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = "form-answers.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
$("search").addEventListener("input", renderLeads);
$("f-status").addEventListener("change", renderLeads);

// ---- Tabs and login
function tab() {
  const t = location.hash === "#answers" ? "answers" : "dashboard";
  ["dashboard", "answers"].forEach((x) => { $("tab-" + x).hidden = x !== t; });
  document.querySelectorAll(".side nav a").forEach((a) => (a.dataset.tab === t ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (t === "answers") loadLeads(); else loadStats();
}
addEventListener("hashchange", () => { if (!$("app").hidden) tab(); });
$("f-days").addEventListener("change", () => {
  const custom = $("f-days").value === "custom";
  $("custom").hidden = !custom;
  if (!custom) return loadStats();
  if (!$("f-from").value) { $("f-from").value = nyDay(6); $("f-to").value = nyDay(); }
  $("f-from").max = $("f-to").max = nyDay();
  $("f-from").focus();
});
$("f-apply").addEventListener("click", () => {
  if (!$("f-from").value) { $("f-from").focus(); return; }
  if (!$("f-to").value) $("f-to").value = $("f-from").value;
  if ($("f-to").value < $("f-from").value) [$("f-from").value, $("f-to").value] = [$("f-to").value, $("f-from").value];
  loadStats();
});
$("reset").addEventListener("click", async (e) => {
  const typed = prompt("This permanently deletes ALL dashboard numbers (visits, VSL, buttons, form steps, bookings) for every date. Saved form answers are kept.\n\nType RESET to confirm.");
  if (typed === null) return;
  if (typed.trim() !== "RESET") { alert("Nothing was deleted. You need to type RESET exactly."); return; }
  e.target.disabled = true;
  try {
    const r = await api("/api/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: "RESET" }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "");
    await loadStats();
    alert("Done. The dashboard numbers have been reset to zero.");
  } catch (err) { if (err.message !== "logged out") fail("Couldn’t reset the data. " + err.message); }
  e.target.disabled = false;
});
["f-dev", "f-src"].forEach((i) => $(i).addEventListener("change", () => data && renderStats()));
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-err").hidden = true;
  let msg = "Couldn’t reach the server.";
  try {
    const r = await api("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: $("pw").value }) });
    if (r.ok) { $("pw").value = ""; show(true); return tab(); }
    msg = (await r.json()).error;
  } catch (err) {}
  $("login-err").textContent = msg;
  $("login-err").hidden = false;
});
$("logout").addEventListener("click", async () => {
  try { await fetch("/api/login", { method: "DELETE" }); } catch (e) {}
  data = null; leads = [];
  $("leads").replaceChildren(); $("stats").replaceChildren();
  show(false);
});
async function action(btn, path, done) {
  btn.disabled = true;
  try {
    const r = await api(path, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    alert(r.ok ? done(j) : "That didn’t work. " + (j.error || ""));
  } catch (e) { if (e.message !== "logged out") alert("Couldn’t reach the server."); }
  btn.disabled = false;
}
$("slack-test").addEventListener("click", (e) => action(e.target, "/api/slack-test", (j) => Object.entries(j).map(([k, v]) => k + ": " + v).join("\n")));
$("daily-now").addEventListener("click", (e) => action(e.target, "/api/daily", (j) => (j.sent ? "Sent to the daily metrics channel." : "Not sent. Is SLACK_METRICS_WEBHOOK_URL set in Vercel?")));
try { $("ignore").checked = localStorage.getItem("pc_ignore") === "1"; } catch (e) {}
$("ignore").addEventListener("change", (e) => {
  try { if (e.target.checked) localStorage.setItem("pc_ignore", "1"); else localStorage.removeItem("pc_ignore"); } catch (err) {}
});
fetch("/api/login", { cache: "no-store" }).then((r) => r.json()).then((j) => { show(j.ok); if (j.ok) tab(); }).catch(() => show(false));
