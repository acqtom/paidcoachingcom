// ---- Config ---------------------------------------------------------------
// Paid vs organic results. Put screenshots in assets/compare/ (anything in [brackets] is a placeholder).
// Each stat row reads: inputs joined by "+"  →  outputs. Set `main: true` on the headline output.
const COMPARISONS = [
  {
    card: { photo: "/assets/clients/adriel.jpg", who: "Adriel", meta: "Real Estate Mentorship", metric: "0 Sales → $100K In 90 Days", blurb: "He recorded an entire course with incredible knowledge, but nobody understood why they needed it, so nobody bought. We helped him turn it into a mentorship, market it to his 41.7K-subscriber audience, ran ads, and he collected $100K in 90 days." },
    title: "0 Sales To $100K In 90 Days",
    tags: ["B2C Mentorship Offer", "Real Estate Niche", "$8K–$12K Ticket"],
    before: { label: "Before", img: "/assets/compare/2-before-courses.png", fit: "contain", bg: "#ffffff", caption: "Before: $997 courses", text: "This real estate educator was selling $997 courses on new construction, commercial flipping, wholesaling and small apartments. He had real knowledge and an audience that trusted him, but every sale was a one-off $997 purchase, so growing his income meant finding more and more buyers." },
    after: { label: "After", img: "/assets/compare/2-after-115k.png", fit: "contain", thin: true, bg: "#111111", caption: "After: $115,000 cash collected · 18 new customers", text: "This was his first time launching a mentorship. We built his high-ticket offer around what he already knew and managed everything from the marketing to the sales process. He went from $997 course sales to $100K in his first 90 days, with $115,000 cash collected from 18 new customers." },
    inputs: [["0", "Sales"]],
    outputs: [["$100K", "First 90 days", true]],
  },
  {
    card: { photo: "/assets/clients/alex.jpg", who: "Alex", meta: "YouTube Automation Mentorship", metric: "$12 Community → $200K In 1:1 Mentorships", blurb: "He was selling a 12-dollar Skool and answering DMs 24/7 from people asking for help. We showed him how to teach the same thing 1:1 as a mentorship, and now a handful of calls a week with serious students has collected him $200K." },
    title: "$12 Community To $200K In 1:1 Mentorships",
    tags: ["B2C Mentorship Offer", "YouTube Automation Niche", "$2K–$4K Ticket"],
    before: { label: "Before", img: "/assets/compare/3-before.png", fit: "contain", thin: true, bg: "#333333", caption: "Before: $12/month Skool · 101 members" },
    after: { label: "After", img: "/assets/compare/3-after.png", fit: "contain", thin: true, bg: "#0a0a0a", caption: "After: $202,889.01 cash collected · 91 new customers" },
    inputs: [["$12/mo", "Skool"]],
    outputs: [["$200K", "Cash collected", true]],
  },
  {
    card: { photo: "/assets/clients/brem.jpg", who: "Brem", meta: "High-ticket mentorship", metric: "$35 Community → $44K In 1:1 Mentorships", blurb: "He was selling a 35-dollar Whop community, and every sale took real work for a fraction of what his knowledge was worth. We built him a mentorship around the result his members actually wanted, plus the marketing and sales process to sell it, and he’s collected $44K since launching." },
    title: "$35 Community To $44K In 1:1 Mentorships",
    before: { label: "Before", img: "/assets/compare/4-before-brem.png", fit: "contain", thin: true, bg: "#111111", caption: "Before: $35 Whop", text: "Brem was selling a $35 Whop. Every sale took real work but paid a fraction of what his knowledge was worth, so growing meant selling to more and more people." },
    after: { label: "After", img: "/assets/compare/4-after-brem.png", fit: "contain", thin: true, bg: "#111111", caption: "After: $44,635 cash collected", text: "We built him a high-ticket mentorship around the result his members actually wanted, packaged and priced so it was worth it, then set up the marketing and sales process to sell it. Since launching, he’s collected $44,635." },
    inputs: [["$35", "Whop"]],
    outputs: [["$44K", "Cash collected", true]],
  },  // Placeholder cards: swap in the client's photo, name, numbers, screenshots and story
  {
    card: { photo: "/assets/clients/des.jpg", who: "Des", meta: "Sports Coaching", metric: "$20 Community → $38K In 1:1 Mentorships", blurb: "Des was selling a $20/month sports coaching community, always updating courses and material and running extra group calls just to stop people cancelling their subscriptions. We switched it up and introduced a $2K–$4K mentorship. A few months later, these were the results." },
    before: { label: "Before", img: "/assets/compare/5-before-2.png", fit: "contain", thin: true, bg: "#111111", caption: "Before: $5–$20 payments" },
    after: { label: "After", img: "/assets/compare/5-after-38k.png", fit: "contain", thin: true, bg: "#111111", caption: "After: $38,415.14 cash collected" },
  },
  {
    card: { photo: "/assets/clients/blake.jpg", who: "Blake Ryan", meta: "YouTube Mentorship + Software Access", metric: "Stuck At $73K/Month → $163K/Month", blurb: "He’d proven his mentorship sold, but he’d been stuck at the same revenue for months without understanding why he couldn’t scale. We built his sales engine from scratch: an AI DM system, sales operations to maximize every lead, and more content volume aimed at his best buyers. His monthly cash collected went from $73K/month to $163K/month, more than 2x." },
    before: { label: "Before", img: "/assets/compare/6-before-73k.png", fit: "contain", bg: "#ffffff", caption: "Before: $73,058.46 in a month" },
    after: { label: "After", img: "/assets/compare/6-after-163k.png", fit: "contain", bg: "#ffffff", caption: "After: $163,806.20 in a month" },
  },
];


// ---- CTAs: open the application form popup --------------------------------
(function applyPopup() {
  const modal = document.getElementById("apply-modal");
  if (!modal) return; // pages without the Typeform popup (e.g. /audit)
  const open = (e) => {
    if (e) e.preventDefault();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };
  const close = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (location.hash === "#apply") history.replaceState(null, "", location.pathname + location.search);
  };
  // Pages with the on-page form scroll to it instead (apply-form.js); the popup is only its fallback
  const onPageForm = document.getElementById("apply-form");
  window.openApplyPopup = open;
  document.addEventListener("click", (e) => {
    if (onPageForm || !e.target.closest(".js-cta")) return;
    // Meta Pixel conversion: every click on a button that opens the application form
    if (typeof fbq === "function") fbq("track", "Lead");
    open(e);
  });
  modal.querySelector(".tf-modal__close").addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) close(); });
  // Links straight to the form (e.g. from an ad) can use paidcoaching.com/#apply
  if (!onPageForm && location.hash === "#apply") open();
})();
document.getElementById("year").textContent = new Date().getFullYear();

// ---- Star field -----------------------------------------------------------
(function stars() {
  const layer = document.querySelector(".stars");
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 90; i++) {
    const s = document.createElement("span");
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 100 + "%";
    s.style.opacity = (0.25 + Math.random() * 0.6).toFixed(2);
    if (Math.random() < 0.2) s.style.width = s.style.height = "1px";
    frag.appendChild(s);
  }
  layer.appendChild(frag);
})();


// ---- Paid vs organic results ---------------------------------------------
(function results() {
  const media = (side, cls) => `
    <figure class="result__img${side.thin ? " result__img--thin" : ""}"${side.bg ? ` style="background:${side.bg}"` : ""}>
      <span class="result__label ${cls}">${side.label}</span>
      ${side.img ? `<img src="${side.img}" alt="${side.label} results: ${side.caption}" loading="lazy"${side.fit ? ` style="object-fit:${side.fit}"` : ""} onerror="this.remove()" />` : `<span class="result__soon">Screenshot coming soon</span>`}
      <figcaption>${side.caption}</figcaption>
    </figure>`;
  const side = (s, cls) => `
    <div class="result__side">
      ${media(s, cls)}
    </div>`;
  const tile = ([value, label, main], cls) =>
    `<div class="stat ${cls}${main ? " stat--main" : ""}"><strong>${value}</strong><span>${label}</span></div>`;

  // vturb player in its own frame (scripts added through innerHTML wouldn't run), with Smart Autoplay and the resume prompt (both in Portuguese) off so it's click-to-play
  const VTURB_ACCOUNT = "3b9d5e0c-cdfa-409b-9c8d-b0d07c3dcb14";
  const videoFrame = ({ vturb, ratio }, who) => {
    const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;background:#000;overflow:hidden}vturb-smartplayer{max-width:none!important}</style></head><body>` +
      `<vturb-smartplayer id="vid-${vturb}" style="display: block; margin: 0 auto; width: 100%; "><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: ${ratio}% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer>` +
      `<script>(function(){var el=document.getElementById("vid-${vturb}"),fn;Object.defineProperty(el,"start",{configurable:true,get:function(){return fn},set:function(f){fn=function(n){try{n.smartAutoPlay={active:false,items:[]};n.resume.active=false}catch(e){}return f.call(this,n)}}});})();<\/script>` +
      `<script>var s=document.createElement("script");s.src="https://scripts.converteai.net/${VTURB_ACCOUNT}/players/${vturb}/v4/player.js";s.async=true;document.head.appendChild(s);<\/script></body></html>`;
    const attr = doc.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<div class="result__video" style="aspect-ratio: 100 / ${ratio}"><iframe title="${who} video testimonial" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen srcdoc="${attr}"></iframe></div>`;
  };

  const full = (c) => `
    <article class="result">
      <h3 class="result__pill">${c.title}</h3>
      ${c.tags ? `<ul class="result__tags">${c.tags.map((t) => `<li>${t}</li>`).join("")}</ul>` : ""}
      ${c.video ? videoFrame(c.video, c.card.who) : ""}
      <div class="result__pair">${side(c.before, "result__label--organic")}${side(c.after, "result__label--paid")}</div>
      <div class="equation">
        ${c.inputs.map((i) => tile(i, "stat--in")).join('<span class="equation__op">+</span>')}
        <span class="equation__op equation__arrow">→</span>
        ${c.outputs.map((o) => tile(o, "stat--out")).join("")}
      </div>
      <a class="cta js-cta" href="#apply">Start Building My Mentorship Program <span class="cta__arrow">→</span></a>
    </article>`;

  // Summary cards
  // Each card: title, then the before/after screenshots, then the short breakdown (no popup)
  document.getElementById("results").innerHTML = COMPARISONS.map((c) => `
    <div class="story story--static">${cardInner(c)}
    </div>`).join("");
  function cardShots(c) {
    const shots = [c.before, c.after].filter((x) => x && (x.img || x.ph));
    if (!shots.length) return "";
    return `<span class="story__shots">${shots.map((x) => x.ph ? `
        <span class="story__shot story__shot--ph">
          <span class="story__shot-label">${x.label}</span>
          <span class="story__ph-text">${x.label} screenshot coming soon</span>
        </span>` : `
        <span class="story__shot"${x.bg ? ` style="background:${x.bg}"` : ""}>
          <span class="story__shot-label">${x.label}</span>
          <img src="${x.img}" alt="${c.card.who} ${x.label.toLowerCase()}: ${x.caption}" loading="lazy" />
        </span>`).join("")}</span>`;
  }
  function cardInner(c) { return `
      <span class="story__head">
        <span class="story__pfp">${c.card.photo ? `<img src="${c.card.photo}" alt="" loading="lazy" onerror="this.remove()" />` : ""}${c.card.who[0]}</span>
        <span class="story__who"><strong>${c.card.who}</strong><br />${c.card.meta}</span>
      </span>
      <span class="story__metric">${c.card.metric}</span>
      ${c.card.sub ? `<span class="story__sub">${c.card.sub}</span>` : ""}
      ${cardShots(c)}
      ${c.card.blurb ? `<span class="story__blurb">${c.card.blurb}</span>` : ""}`; }

  // Full story popup
  const modal = document.getElementById("story-modal");
  const body = document.getElementById("story-body");
  const applyModal = document.getElementById("apply-modal");
  const open = (i) => {
    body.innerHTML = full(COMPARISONS[i]);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modal.querySelector(".story-modal__panel").scrollTop = 0;
  };
  const close = () => {
    body.querySelectorAll("iframe").forEach((f) => f.remove()); // stops any video still playing
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!applyModal || !applyModal.classList.contains("is-open")) document.body.style.overflow = "";
  };
  document.getElementById("results").addEventListener("click", (e) => {
    const card = e.target.closest("button.story");
    if (card) open(+card.dataset.story);
  });
  modal.querySelector(".story-modal__close").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
    if (e.target.closest(".js-cta")) close(); // the apply popup opens on top
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) close(); });
})();


// Proof board: place each screenshot in the shortest column, in page order,
// so the highest-$ screenshots fill the top row and the columns end level.
// Phones: short wide screenshots (alerts, one-liners) stay full width so they're readable;
// everything taller goes 2 across, so people can scan all the results quickly.
(() => {
  const wall = document.querySelector(".wall--more");
  if (!wall) return;
  const items = [...wall.querySelectorAll(".wall__item")];
  const gap = 0.04; // gap as a fraction of column width
  const ratioOf = (item) => { const img = item.querySelector("img"); return (+img.getAttribute("height") || 1) / (+img.getAttribute("width") || 1); };
  const row = () => { const r = document.createElement("div"); r.className = "wall__row"; wall.appendChild(r); return r; };
  const masonry = (list, n) => {
    const r = row(), cols = [], heights = [];
    for (let i = 0; i < n; i++) { const c = document.createElement("div"); c.className = "wall__col"; r.appendChild(c); cols.push(c); heights.push(0); }
    list.forEach((item) => {
      let k = 0;
      for (let i = 1; i < n; i++) if (heights[i] < heights[k] - 0.001) k = i;
      cols[k].appendChild(item);
      heights[k] += ratioOf(item) + gap;
    });
  };
  let current = "";
  const layout = () => {
    const mode = innerWidth <= 760 ? "phone" : "desk";
    if (mode === current) return;
    current = mode;
    wall.classList.add("wall--js");
    wall.textContent = "";
    if (mode === "desk") return masonry(items, 3);
    // Pair up tall ones; if the two columns would end uneven, carry the overhang into the next group
    const pairs = (list) => {
      const h = [0, 0], cols = [[], []];
      list.forEach((item) => { const k = h[1] < h[0] - 0.001 ? 1 : 0; cols[k].push(item); h[k] += ratioOf(item) + gap; });
      const carry = [];
      while (Math.abs(h[0] - h[1]) > 0.25) {
        const k = h[0] > h[1] ? 0 : 1;
        if (cols[k].length < 2) break;
        const it = cols[k].pop(); h[k] -= ratioOf(it) + gap; carry.unshift(it);
      }
      masonry(cols[0].concat(cols[1]).sort((a, b) => items.indexOf(a) - items.indexOf(b)), 2);
      return carry;
    };
    let buf = [];
    items.forEach((item) => {
      if (ratioOf(item) >= 0.42) return buf.push(item);
      if (buf.length >= 2) buf = pairs(buf);
      row().appendChild(item); // a lone tall one waits for a partner instead of sitting half-empty
    });
    while (buf.length >= 2) { const before = buf.length; buf = pairs(buf); if (buf.length >= before) { masonry(buf, 2); buf = []; } }
    if (buf.length === 1) row().appendChild(buf[0]);
  };
  layout();
  addEventListener("resize", layout);
})();
