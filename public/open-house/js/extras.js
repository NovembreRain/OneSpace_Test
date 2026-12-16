/* Open House: the longer home page a real launch would carry. Sample copy and figures. */
window.OS_EXTRA_HOME = () => {
  const P = OS.PROJECTS;
  const near = P.filter((p) => ["ulwe", "dronagiri", "panvel", "taloja"].includes(p.node)).slice(0, 3);
  const inr = (n) => n >= 1e7 ? `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr` : `₹${Math.round(n / 1e5)} L`;
  const art = (h, k) => `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="hsl(${h} 30% 95%)"/><circle cx="${60 + k * 70}" cy="60" r="26" fill="hsl(${h} 70% 86%)"/>${[0, 1, 2, 3, 4].map((i) => { const x = 20 + i * 60, hh = 50 + ((i * 41 + k * 23) % 90); return `<rect x="${x}" y="${200 - hh}" width="44" height="${hh}" rx="6" fill="#fff" stroke="#0f172a" stroke-opacity=".18"/>`; }).join("")}<rect y="190" width="320" height="10" fill="hsl(${h} 25% 88%)"/></svg>`;
  return `
  <section class="band"><div class="wrap"><div class="x-stats">
    <div><b>602</b><span>homes listed, all RERA-checked</span></div>
    <div><b>16</b><span>Navi Mumbai nodes, each with a guide</span></div>
    <div><b>11 min</b><span>median time to a first call</span></div>
    <div><b>2</b><span>calls from us, never more</span></div>
  </div><p class="note" style="margin-top:14px">Sample figures for the mock.</p></div></section>

  <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">The airport effect</p><h2 class="h2">New launches near Navi Mumbai International Airport</h2></div><a class="btn" href="#search" data-node="ulwe">See all in Ulwe</a></div>
    <div class="x-grid3">${near.map((p, i) => `<a class="x-post" href="#${p.id}"><div class="x-pic">${art(20 + i * 70, i)}</div><span>${p.nodeName} · ${p.status || "New launch"}</span><b>${p.name}</b><small>${p.units.map((u) => u.label).slice(0, 3).join(", ")} · from ${inr(p.units[0].price)}</small></a>`).join("")}</div></div></section>

  <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">How OneSpace works</p><h2 class="h2">From first search to the keys, one person</h2></div></div>
    <div class="x-grid4">
      <div class="x-card"><b>1. Search like you talk</b><p>Type what you want in plain words. We turn it into filters and show only what fits.</p></div>
      <div class="x-card"><b>2. Shortlist and compare</b><p>Save homes, compare three side by side on carpet area, price per sq ft and possession.</p></div>
      <div class="x-card"><b>3. Visit this weekend</b><p>Pick a day and a slot. We confirm on WhatsApp and arrange pick-up if you need it.</p></div>
      <div class="x-card"><b>4. Close with help</b><p>Loan, legal checks and the final all-in price, handled by the same advisor till possession.</p></div>
    </div></div></section>

  <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Buyers who moved in</p><h2 class="h2">What people say after the keys</h2></div></div>
    <div class="x-grid3">
      <div class="x-quote"><q>We saw nine projects in two Saturdays. No one rushed us, and the price we were told was the price we paid.</q><div class="x-who"><i>A</i><span><b>Aparna and Kunal</b><small>2 BHK, Kharghar</small></span></div></div>
      <div class="x-quote"><q>I was buying from Dubai. The video walk-through and the RERA papers on WhatsApp made it feel safe.</q><div class="x-who"><i>R</i><span><b>Rizwan M.</b><small>3 BHK, Nerul</small></span></div></div>
      <div class="x-quote"><q>They told us which tower gets the evening sun. Small thing, but nobody else knew.</q><div class="x-who"><i>S</i><span><b>Shalini P.</b><small>2 BHK, Ulwe</small></span></div></div>
    </div><p class="note" style="margin-top:14px">Sample testimonials for the mock.</p></div></section>

  <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Guides and market notes</p><h2 class="h2">Read before you buy</h2></div><a class="btn" href="#localities">All guides</a></div>
    <div class="x-grid3">
      <a class="x-post" href="#kharghar"><div class="x-pic">${art(200, 0)}</div><span>Locality guide</span><b>Kharghar in 2027: prices, metro, and the sectors worth a look</b><small>8 min read</small></a>
      <a class="x-post" href="#ulwe"><div class="x-pic">${art(30, 1)}</div><span>Market note</span><b>What the new airport has done to Ulwe and Dronagiri prices</b><small>6 min read</small></a>
      <a class="x-post" href="#search"><div class="x-pic">${art(140, 2)}</div><span>Buyer basics</span><b>Carpet, built-up, super built-up: what you are actually paying for</b><small>5 min read</small></a>
    </div></div></section>

  <section class="band"><div class="wrap"><div class="x-split">
    <div class="x-panel"><p class="eyebrow" style="margin:0">Home loans</p><h3 class="h2" style="font-size:clamp(26px,2.4vw,34px)">Know your EMI before you visit</h3><p>A ₹1.2 Cr home with 20% down at 8.5% for 20 years is about ₹83,300 a month. Every project page has the calculator.</p><a class="btn" href="#search">Try it on a project</a></div>
    <div class="x-panel dark"><p class="eyebrow" style="margin:0;color:#ff8a6e">For developers and owners</p><h3 class="h2" style="font-size:clamp(26px,2.4vw,34px)">List with OneSpace</h3><p>Verified buyers, site visits booked straight into your calendar, and a monthly report on who looked at what.</p><button class="btn" data-act="advisor">Talk to our team</button></div>
  </div></div></section>

  <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Questions buyers ask</p><h2 class="h2">Good to know</h2></div></div>
    <div class="x-faq">
      <details open><summary>Do I pay OneSpace anything as a buyer?</summary><p>No. On new projects the developer pays our fee. On resale we agree a fee in writing before your first visit.</p></details>
      <details><summary>How do you check a listing?</summary><p>We match the MahaRERA number and QR to the register, confirm carpet area from the RERA filing and get an all-in starting price from the developer before a listing goes live.</p></details>
      <details><summary>Which nodes are best for families?</summary><p>Nerul, Seawoods and Kharghar have the most schools, parks and hospitals. Ulwe and Panvel are better value with more new stock. Each locality guide has the detail.</p></details>
      <details><summary>Can I book a visit for a weekday evening?</summary><p>Yes. Slots run 10:30 am to 7 pm, Monday to Saturday, and Sundays by request.</p></details>
    </div></div></section>`;
};
