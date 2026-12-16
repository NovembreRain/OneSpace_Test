/* OneSpace admin panel mock. Pre-populated sample leads, no database.
   New enquiries and site visits made on the site (stored in this browser) show up at the top, marked New. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const P = OS.PROJECTS;
  const inr = (n) => n >= 1e7 ? `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr` : `₹${Math.round(n / 1e5)} L`;
  // seeded random so the mock is the same every time
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const pick = (a) => a[Math.floor(rnd() * a.length)];
  const FIRST = ["Priya", "Rohan", "Sneha", "Amit", "Kavya", "Siddharth", "Neha", "Vikram", "Anjali", "Rahul", "Pooja", "Arjun", "Meera", "Karan", "Ishita", "Nikhil", "Tanvi", "Aditya", "Shruti", "Manish", "Divya", "Harsh"];
  const LAST = ["Patil", "Shah", "Nair", "Deshmukh", "Iyer", "Kulkarni", "Mehta", "Pawar", "Joshi", "Menon", "Gupta", "Shinde", "Rao", "Kadam"];
  const AGENTS = ["Mohit S.", "Rina K.", "Sameer P.", "Farah A."];
  const SRC = ["Website search", "Project page", "Google", "AI answer (ChatGPT)", "Instagram", "WhatsApp", "Walk-in referral"];
  const STATUS = ["New", "Contacted", "Visit booked", "Visited", "Negotiating", "Booked unit", "Closed lost"];
  const SLOTS = ["10:30 am", "12:00 pm", "3:00 pm", "5:30 pm"];
  const WHEN = ["This month", "1-3 months", "3-6 months", "Just exploring"];
  const LEADS = [];
  for (let i = 0; i < 34; i++) {
    const p = pick(P), u = pick(p.units), day = 1 + Math.floor(rnd() * 15), visit = rnd() < .62;
    const st = i < 4 ? "New" : pick(STATUS.slice(1));
    LEADS.push({ ref: `OS-2612-${4100 + i * 37}`, who: `${pick(FIRST)} ${pick(LAST)}`, ph: `9${String(Math.floor(rnd() * 1e9)).padStart(9, "0")}`, kind: visit ? "Site visit" : "Enquiry", id: p.id, name: p.name, node: p.nodeName, unit: u.label, price: u.price, visit: visit ? `${Math.min(31, day + 2)} Dec, ${pick(SLOTS)}` : "", day, at: `${day} Dec 2026, ${pick(["9:12 am", "11:40 am", "2:05 pm", "6:48 pm", "8:30 pm"])}`, src: pick(SRC), agent: pick(AGENTS), status: st, when: pick(WHEN), budget: inr(u.price * (0.9 + rnd() * 0.3)), score: 40 + Math.floor(rnd() * 58) });
  }
  LEADS.sort((a, b) => b.day - a.day);
  const VIEWS = P.map((p) => ({ p, v: 200 + Math.floor(rnd() * 2400), e: Math.floor(rnd() * 40), s: Math.floor(rnd() * 90) })).sort((a, b) => b.v - a.v);
  const SEARCHES = [["2 BHK Kharghar under 1.2 Cr", 412], ["Ulwe near airport", 366], ["ready to move Vashi", 241], ["1 BHK Panvel under 60 L", 228], ["3 BHK Nerul sea view", 131], ["office space Belapur", 97]];

  const live = () => { let l = []; try { l = JSON.parse(localStorage.getItem("os-enq")) || []; } catch {} return l.map((q) => { const p = q.id ? OS.PROJECT[q.id] : null; return { ...q, who: q.who || "Website visitor", ph: q.ph || "", kind: q.kind || (q.visit ? "Site visit" : "Enquiry"), node: p?.nodeName || q.unit, price: p?.units.find((x) => x.label === q.unit)?.price || 0, src: "Website (just now)", agent: "Unassigned", status: "New", isNew: true, score: 88, budget: p ? inr(p.units[0].price) : "-" }; }); };
  const all = () => [...live(), ...LEADS];

  let tab = "overview", filter = "all", open = null;
  const badge = () => { const n = live().length + 4; const b = $("#nAdm"); if (b) { b.textContent = n; b.hidden = !n; } };
  badge(); addEventListener("storage", badge);

  const pill = (s) => `<span class="ad-st st-${s.toLowerCase().replace(/\s+/g, "-")}">${esc(s)}</span>`;
  const kpis = () => { const L = all(); const v = L.filter((l) => l.kind === "Site visit").length; return [["New leads this month", L.length, "+18% on November"], ["Site visits booked", v, `${Math.round(v / L.length * 100)}% of leads`], ["Visits this week", L.filter((l) => l.kind === "Site visit" && l.day > 9).length, "Mon to Sun"], ["Median first call", "11 min", "Target under 15"]]; };
  const table = (rows) => `<div class="ad-table"><div class="ad-tr ad-th"><span>Lead</span><span>Project</span><span>Type</span><span>Visit</span><span>Status</span><span>Owner</span></div>${rows.map((l) => `<button class="ad-tr${l.isNew ? " is-new" : ""}" data-ref="${esc(l.ref)}"><span><b>${esc(l.who)}</b><small>${esc(l.ref)} · ${esc(l.at)}</small></span><span>${esc(l.name)}<small>${esc(l.unit)}${l.node ? ` · ${esc(l.node)}` : ""}</small></span><span>${l.kind === "Site visit" ? '<span class="ad-kind v">Site visit</span>' : '<span class="ad-kind">Enquiry</span>'}</span><span>${esc(l.visit || "Not yet")}</span><span>${pill(l.status)}</span><span>${esc(l.agent)}</span></button>`).join("")}</div>`;
  const bars = (rows, max) => rows.map(([l, v, sub]) => `<div class="ad-bar"><div class="ad-bar-t"><span>${l}</span><b>${v.toLocaleString("en-IN")}</b></div><div class="ad-bar-r"><i style="width:${Math.max(4, v / max * 100)}%"></i></div>${sub ? `<small>${sub}</small>` : ""}</div>`).join("");
  const spark = () => { const d = Array.from({ length: 16 }, (_, i) => all().filter((l) => (l.day || 16) === i + 1).length + (i === 15 ? live().length : 0)); const mx = Math.max(...d, 1); return `<svg viewBox="0 0 320 90" class="ad-spark" preserveAspectRatio="none"><path d="M0 90 ${d.map((v, i) => `L${i * 320 / 15} ${86 - v / mx * 74}`).join(" ")} L320 90Z" fill="color-mix(in srgb, var(--accent) 16%, transparent)"/><path d="M0 ${86 - d[0] / mx * 74} ${d.map((v, i) => `L${i * 320 / 15} ${86 - v / mx * 74}`).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };

  const VIEWS_HTML = {
    overview: () => { const L = all(); const nw = live(); return `
      ${nw.length ? `<div class="ad-alert"><span class="ad-ping"></span><div><b>${nw.length} new ${nw.length > 1 ? "requests" : "request"} from the website</b><small>${esc(nw[0].who)} · ${esc(nw[0].kind)} · ${esc(nw[0].name)}${nw[0].visit ? ` · ${esc(nw[0].visit)}` : ""}</small></div><button class="ad-btn pri" data-ref="${esc(nw[0].ref)}">Open lead</button></div>` : `<div class="ad-alert soft"><span class="ad-ping"></span><div><b>Try it:</b> book a site visit or send an enquiry on any project page, then come back here. It lands at the top of Bookings.</div></div>`}
      <div class="ad-kpis">${kpis().map(([l, v, s]) => `<div class="ad-kpi"><span>${l}</span><b>${v}</b><small>${s}</small></div>`).join("")}</div>
      <div class="ad-two"><section class="ad-card"><div class="ad-card-h"><h3>Leads per day, December</h3><span class="ad-muted">1 to 16 Dec</span></div>${spark()}</section>
      <section class="ad-card"><div class="ad-card-h"><h3>Where leads come from</h3></div>${bars(SRC.map((s) => [s, L.filter((l) => l.src === s).length]).sort((a, b) => b[1] - a[1]).slice(0, 5), L.length / 3)}</section></div>
      <div class="ad-two"><section class="ad-card"><div class="ad-card-h"><h3>Most viewed projects</h3><button class="ad-link" data-tab="listings">All listings</button></div>${bars(VIEWS.slice(0, 5).map((x) => [x.p.name, x.v, `${x.p.nodeName} · ${x.e} enquiries · ${x.s} shortlists`]), VIEWS[0].v)}</section>
      <section class="ad-card"><div class="ad-card-h"><h3>Today's site visits</h3><button class="ad-link" data-tab="bookings">Calendar</button></div>${L.filter((l) => l.kind === "Site visit").slice(0, 4).map((l) => `<button class="ad-mini" data-ref="${esc(l.ref)}"><span class="ad-time">${esc((l.visit.split(", ")[1]) || "")}</span><span><b>${esc(l.who)}</b><small>${esc(l.name)} · ${esc(l.unit)}</small></span>${pill(l.status)}</button>`).join("")}</section></div>`; },
    bookings: () => { const L = all().filter((l) => filter === "all" || (filter === "visits" ? l.kind === "Site visit" : filter === "enq" ? l.kind === "Enquiry" : l.status === "New")); return `
      <div class="ad-toolbar"><div class="ad-seg">${[["all", "All"], ["visits", "Site visits"], ["enq", "Enquiries"], ["new", "New"]].map(([k, l]) => `<button class="${filter === k ? "on" : ""}" data-filter="${k}">${l}</button>`).join("")}</div><span class="ad-muted">December 2026 · ${L.length} leads</span><button class="ad-btn" data-act-ad="export"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="3" y="2.5" width="14" height="15" rx="3" fill="#1f7a4a"/><path d="M7 7l6 6M13 7l-6 6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>Export to Excel</button></div>
      ${table(L)}`; },
    listings: () => `<div class="ad-toolbar"><span class="ad-muted">${P.length} live listings · views in the last 30 days</span><button class="ad-btn pri">Add a listing</button></div>
      <div class="ad-table ad-list"><div class="ad-tr ad-th"><span>Project</span><span>Views</span><span>Enquiries</span><span>Shortlists</span><span>RERA</span><span>Health</span></div>${VIEWS.map((x, i) => `<div class="ad-tr"><span><b>${esc(x.p.name)}</b><small>${esc(x.p.nodeName)} · from ${inr(x.p.units[0].price)}</small></span><span>${x.v.toLocaleString("en-IN")}${i < 3 ? ' <span class="ad-hot">Trending</span>' : ""}</span><span>${x.e}</span><span>${x.s}</span><span class="ad-muted">${esc(x.p.rera)}</span><span>${i % 5 === 3 ? '<span class="ad-st st-negotiating">Add photos</span>' : '<span class="ad-st st-booked-unit">Complete</span>'}</span></div>`).join("")}</div>`,
    insights: () => `<div class="ad-two"><section class="ad-card"><div class="ad-card-h"><h3>What buyers search for</h3></div>${bars(SEARCHES, SEARCHES[0][1])}</section>
      <section class="ad-card"><div class="ad-card-h"><h3>Budget mix of leads</h3></div>${bars([["Under 75 L", 9], ["75 L to 1.2 Cr", 14], ["1.2 to 2 Cr", 8], ["Above 2 Cr", 3]], 14)}</section></div>
      <div class="ad-two"><section class="ad-card"><div class="ad-card-h"><h3>Funnel this month</h3></div>${bars([["Visitors", 18420], ["Searched", 9310], ["Opened a project", 5120], ["Enquired or booked", all().length * 9], ["Visited", 61], ["Booked a unit", 7]], 18420)}</section>
      <section class="ad-card"><div class="ad-card-h"><h3>Team this month</h3></div>${AGENTS.map((a) => { const n = LEADS.filter((l) => l.agent === a); return `<div class="ad-mini static"><span class="ad-av">${a[0]}</span><span><b>${a}</b><small>${n.length} leads · ${n.filter((l) => l.status === "Visited").length} visits done · ${n.filter((l) => l.status === "Booked unit").length} units booked</small></span></div>`; }).join("")}</section></div>`,
    settings: () => `<section class="ad-card"><div class="ad-card-h"><h3>Who can see what</h3></div>${[["Owner", "Everything, including exports and team"], ["Sales manager", "All leads, assign and reassign, export"], ["Advisor", "Only their own leads and today's visits"], ["Content editor", "Listings, photos and locality guides, no leads"]].map(([r, d]) => `<div class="ad-mini static"><span class="ad-av">${r[0]}</span><span><b>${r}</b><small>${d}</small></span></div>`).join("")}</section>
      <section class="ad-card" style="margin-top:16px"><div class="ad-card-h"><h3>Alerts</h3></div><p class="ad-muted" style="margin:0">New lead: WhatsApp to the assigned advisor within 1 minute, email digest to the owner at 8 pm. Consent records (DPDP) kept with every lead.</p></section>`,
  };
  const TABS = [["overview", "Overview"], ["bookings", "Bookings and leads"], ["listings", "Listings"], ["insights", "Insights"], ["settings", "Team and access"]];

  function detail(l) {
    const p = OS.PROJECT[l.id];
    return `<div class="ad-scrim" data-close-d></div><aside class="ad-drawer" role="dialog" aria-label="Lead details">
      <div class="ad-dh"><div><span class="ad-muted">${esc(l.ref)}</span><h2>${esc(l.who)}</h2>${pill(l.status)} ${l.isNew ? '<span class="ad-hot">Just came in</span>' : ""}</div><button class="ad-x" data-close-d aria-label="Close">×</button></div>
      <div class="ad-db">
        <div class="ad-grid2">${[["Phone", l.ph ? `+91 ${l.ph.slice(0, 5)} ${l.ph.slice(5)}` : "-"], ["Request", l.kind], ["Project", l.name], ["Home", l.unit], ["Site visit", l.visit || "Not booked yet"], ["Plans to buy", l.when || "-"], ["Budget", l.budget], ["Source", l.src], ["Owner", l.agent], ["Lead score", `${l.score} / 100`]].map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>
        ${p ? `<div class="ad-prop"><div><b>${esc(p.name)}</b><small>Sector ${esc(p.sector)}, ${esc(p.nodeName)} · MahaRERA ${esc(p.rera)}</small></div><a class="ad-link" href="#${esc(p.id)}">View listing</a></div>` : ""}
        <h4>Timeline</h4><ol class="ad-tl"><li><b>${esc(l.at)}</b> ${esc(l.kind)} sent from ${esc(l.src.toLowerCase())}. Mobile verified by OTP, consent logged.</li>${l.isNew ? "<li><b>Now</b> Waiting to be assigned. WhatsApp alert sent to the sales manager.</li>" : `<li><b>Same day</b> First call by ${esc(l.agent)}, 9 minutes after the request.</li><li><b>Next</b> ${l.visit ? `Pick-up confirmed for ${esc(l.visit)}.` : "Cost sheet and floor plan shared on WhatsApp."}</li>`}</ol>
        <h4>Note</h4><textarea class="ad-note" placeholder="Add a note for the team">${l.isNew ? "" : "Prefers higher floors, east facing. Home loan pre-approved."}</textarea>
      </div>
      <div class="ad-df"><button class="ad-btn" data-toast-ad="Assigned to Mohit S.">Assign</button><button class="ad-btn" data-toast-ad="Opening WhatsApp (demo)">WhatsApp</button><button class="ad-btn pri" data-toast-ad="${l.visit ? "Visit confirmed, buyer notified (demo)" : "Visit slot offered (demo)"}">${l.visit ? "Confirm visit" : "Offer a visit"}</button></div>
    </aside>`;
  }

  let root;
  function render() {
    if (!root) { root = document.createElement("div"); root.className = "ad"; document.body.append(root); }
    const L = all();
    root.innerHTML = `<div class="ad-shell"><aside class="ad-side"><a class="ad-logo" href="#home"><span class="mark"></span><span>OneSpace<small>Admin</small></span></a>
      <nav>${TABS.map(([k, l]) => `<button class="${tab === k ? "on" : ""}" data-tab="${k}">${l}${k === "bookings" ? `<b>${live().length + 4}</b>` : ""}</button>`).join("")}</nav>
      <div class="ad-me"><span class="ad-av">M</span><span><b>Mohit</b><small>Owner</small></span></div>
      <a class="ad-back" href="#home">Back to the website</a></aside>
      <main class="ad-main"><header class="ad-head"><div><span class="ad-muted">Tuesday, 16 December 2026</span><h1>${tab === "overview" ? "Good evening, Mohit" : TABS.find((t) => t[0] === tab)[1]}</h1></div><div class="ad-search">Search leads, phone numbers, projects</div></header>
      ${VIEWS_HTML[tab]()}<p class="ad-muted ad-foot">Admin mock · sample leads and figures · nothing here is stored on a server</p></main></div>
      ${open ? detail(L.find((l) => l.ref === open)) : ""}<div class="ad-toast"></div>`;
  }
  function toast(m) { const t = $(".ad-toast", root); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2400); }
  function exportCsv() {
    const rows = [["Reference", "Name", "Phone", "Type", "Project", "Home", "Site visit", "Status", "Owner", "Source", "Received"], ...all().map((l) => [l.ref, l.who, l.ph, l.kind, l.name, l.unit, l.visit, l.status, l.agent, l.src, l.at])];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = "OneSpace_bookings_December_2026.csv"; a.click();
    toast("Exported December bookings for Excel");
  }
  document.addEventListener("click", (e) => {
    if (!root || !root.contains(e.target)) return;
    const t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; open = null; render(); root.scrollTo?.(0, 0); return; }
    const f = e.target.closest("[data-filter]"); if (f) { filter = f.dataset.filter; render(); return; }
    const r = e.target.closest("[data-ref]"); if (r) { open = r.dataset.ref; render(); return; }
    if (e.target.closest("[data-close-d]")) { open = null; render(); return; }
    if (e.target.closest("[data-act-ad=export]")) return exportCsv();
    const ta = e.target.closest("[data-toast-ad]"); if (ta) toast(ta.dataset.toastAd);
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { open = null; render(); } });
  function sync() {
    const on = location.hash === "#admin";
    document.documentElement.classList.toggle("in-admin", on);
    if (on) { tab = live().length ? "overview" : tab; render(); window.scrollTo(0, 0); } else if (root) { root.remove(); root = null; open = null; }
    badge();
  }
  addEventListener("hashchange", sync); sync();
})();
