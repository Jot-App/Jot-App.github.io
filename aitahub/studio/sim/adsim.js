/* Live ad-account simulation: eight weekly rounds on Monsoon Roast. The platforms report what they claim;
   the store reports what happened. Hidden truth: incrementality, saturation, creative fit, fatigue, seasonality. */
(function () {
  "use strict";
  const AH = window.AH, el = AH.el;
  const WEEKS = 8, SEED = 8842;
  const ANGLES = [["origin", "Farm origin story"], ["proof", "Reviews and social proof"], ["urgency", "Limited-time urgency"], ["sub", "Subscribe and save"]];
  const LINES = [
    { id: "soc_enth", label: "Paid Social · coffee enthusiasts", K: 420, S: 90000, inc: 0.75, aov: 1050, fat: true, aff: { origin: 1.25, proof: 1.0, urgency: 0.8, sub: 1.05 } },
    { id: "soc_gift", label: "Paid Social · gift buyers", K: 260, S: 60000, inc: 0.7, aov: 1500, fat: true, aff: { origin: 0.9, proof: 1.3, urgency: 1.0, sub: 0.75 } },
    { id: "srch_brand", label: "Search · brand terms", K: 160, S: 12000, inc: 0.2, aov: 1000, fat: false, aff: { origin: 1, proof: 1, urgency: 1, sub: 1 } },
    { id: "srch_non", label: "Search · non-brand terms", K: 300, S: 80000, inc: 0.85, aov: 1050, fat: false, aff: { origin: 1.1, proof: 1.05, urgency: 0.9, sub: 1.1 } },
    { id: "retarget", label: "Retargeting", K: 240, S: 30000, inc: 0.15, aov: 1100, fat: true, aff: { origin: 0.9, proof: 1.05, urgency: 1.2, sub: 1.0 } }
  ];
  const CAP = (w) => (w < 6 ? 160000 : 100000);
  const NEWS = [
    [0, "Welcome to the account. Eight weekly rounds. The finance cap is ₹1,60,000 a week. Platforms report what they claim; the store reports what arrived."],
    [2, "A competitor started a big coffee sale this week. Paid social auctions are more crowded."],
    [3, "Marketing calendar: the gifting season starts next week and runs two weeks."],
    [4, "Gifting season is on. Gift searches and gift buyers are active."],
    [5, "Finance notice: from week 7 the weekly cap drops to ₹1,00,000."],
    [6, "Gifting season is over. The cap is now ₹1,00,000 a week."]
  ];
  const CM = 0.45, FEE = 0.02, SHIP = 70;
  const noiseT = (function () { const R = AH.rng(SEED), t = []; for (let w = 0; w < WEEKS; w++) { const o = { org: 1 + 0.025 * R.normal(), rep: 1 + 0.025 * R.normal() }; LINES.forEach((l) => (o[l.id] = 1 + 0.025 * R.normal())); t.push(o); } return t; })();
  const weekF = (l, w) => (l === "soc_enth" ? (w === 2 ? 0.85 : 1) : l === "soc_gift" ? (w === 2 ? 0.85 : w === 4 || w === 5 ? 1.9 : w >= 6 ? 0.6 : 1) : l === "retarget" ? (w === 4 || w === 5 ? 1.2 : 1) : 1);
  const orgF = (w) => (w === 4 || w === 5 ? 1.3 : w >= 6 ? 0.9 : 1);
  const defaultDec = (w) => { const s = {}, a = {}; LINES.forEach((l) => { s[l.id] = w < 6 ? 32000 : 20000; a[l.id] = "origin"; }); return { spend: s, angle: a, disc: 0 }; };
  AH.adsim = { WEEKS, LINES, ANGLES, NEWS, CAP, defaultDec };

  /* Runs the decisions for weeks 0..n-1 and returns one result per week. Deterministic. */
  AH.adsimRun = function (decs) {
    const out = [], newHist = [], run = {};
    decs.forEach((d, w) => {
      const disc = d.disc || 0, rows = [];
      let spend = 0, newO = 0, rev = 0, contrib = 0, claimedTot = 0;
      const c1 = (aov) => aov * (1 - CM - FEE - disc / 100) - SHIP;
      LINES.forEach((l) => {
        const s = Math.max(0, d.spend[l.id] || 0), a = d.angle[l.id];
        run[l.id] = w > 0 && decs[w - 1].angle[l.id] === a ? (run[l.id] || 1) + 1 : 1;
        const fat = l.fat ? Math.max(0.7, 1 - 0.07 * (run[l.id] - 1)) : 1;
        const claimed = s > 0 ? l.K * (1 - Math.exp(-s / l.S)) * l.aff[a] * fat * (1 + 0.006 * disc) * weekF(l.id, w) * noiseT[w][l.id] : 0;
        const inc = claimed * l.inc;
        rows.push({ id: l.id, spend: s, angle: a, claimed, inc, claimedRev: claimed * l.aov, roas: s ? (claimed * l.aov) / s : 0, run: run[l.id] });
        spend += s; claimedTot += claimed; newO += inc; rev += inc * l.aov; contrib += inc * c1(l.aov);
      });
      const org = 120 * orgF(w) * (1 + 0.003 * disc) * noiseT[w].org;
      newO += org; rev += org * 1000; contrib += org * c1(1000);
      let rep = 0; for (let k = 1; k <= 6; k++) if (newHist[w - k] !== undefined) rep += 0.05 * newHist[w - k];
      rep *= noiseT[w].rep; rev += rep * 900; contrib += rep * c1(900);
      newHist[w] = newO;
      out.push({ week: w + 1, disc, rows, spend, claimed: claimedTot, newOrders: newO, repeat: rep, orders: newO + rep, revenue: rev, contribution: contrib, profit: contrib - spend, organic: org });
    });
    return out;
  };
  AH.adsimTotal = (res) => res.reduce((a, r) => a + r.profit, 0);
  /* The policy a careless manager would leave on autopilot, used as the benchmark. */
  AH.adsimNaive = () => Array.from({ length: WEEKS }, (_, w) => defaultDec(w));

  AH.adsimState = function (cid) {
    const cs = AH.caseState(cid); if (!cs.sim) cs.sim = { decs: [], draft: null, note: "" };
    return cs.sim;
  };

  AH.Tools.adsim = function (panel, w, cfg) {
    const cid = cfg.cid, root = el("div", { class: "ads" }); panel.append(root);
    const st = AH.adsimState(cid), view = { show: "spend" };
    const fmt = (v) => AH.inr(Math.round(v));
    function draw() {
      root.innerHTML = "";
      const wk = st.decs.length, done = wk >= WEEKS, res = AH.adsimRun(st.decs);
      const draft = st.draft && !done ? st.draft : (st.draft = wk ? JSON.parse(JSON.stringify(st.decs[wk - 1])) : defaultDec(0));
      const cap = CAP(Math.min(wk, WEEKS - 1));
      root.append(el("div", { class: "ab-about", html: "<b>Ad Account.</b> " + (done ? "All eight weeks are played." : "Week " + (wk + 1) + " of " + WEEKS + ". Set the spend, the creative angle and the offer for each line, then run the week. Each decision is final once the week has run.") }));
      NEWS.filter((n) => n[0] <= wk).slice(-3).forEach((n) => root.append(el("div", { class: "ads-news" }, n[1])));
      if (!done) {
        const total = () => LINES.reduce((a, l) => a + (+draft.spend[l.id] || 0), 0);
        const tot = el("div", { class: "ads-tot" }), btn = el("button", { type: "button", class: "ah-btn primary" }, "Run week " + (wk + 1) + " ▶");
        const upd = () => { const t = total(); tot.innerHTML = "Total spend this week: <b>" + fmt(t) + "</b> of the " + fmt(cap) + " cap" + (t > cap ? ' <span class="ads-warn">· over the cap</span>' : ""); btn.disabled = t > cap; st.draft = draft; AH.save(); };
        const last = wk ? res[wk - 1] : null;
        const tbl = el("table", { class: "ah-table ads-row" }, el("thead", {}, el("tr", {}, ["Line", "Spend (₹)", "Creative angle", wk ? "Last week: spend" : "", wk ? "Last week: platform orders" : "", wk ? "Platform ROAS" : ""].map((h) => el("th", {}, h)))));
        const tb = el("tbody", {});
        LINES.forEach((l) => {
          const r = last ? last.rows.find((q) => q.id === l.id) : null;
          tb.append(el("tr", {}, el("td", {}, l.label),
            el("td", {}, el("input", { type: "number", min: "0", step: "1000", value: draft.spend[l.id], "aria-label": "Spend " + l.label, onchange: (e) => { draft.spend[l.id] = Math.max(0, +e.target.value || 0); upd(); } })),
            el("td", {}, el("select", { "aria-label": "Angle " + l.label, onchange: (e) => { draft.angle[l.id] = e.target.value; upd(); } }, ANGLES.map(([v, t]) => el("option", { value: v, selected: draft.angle[l.id] === v ? "selected" : null }, t)))),
            el("td", {}, r ? fmt(r.spend) : ""), el("td", {}, r ? AH.num(Math.round(r.claimed)) : ""), el("td", {}, r ? r.roas.toFixed(2) + "×" : "")));
        });
        tbl.append(tb); root.append(el("div", { class: "sx-scroll" }, tbl));
        root.append(el("div", { class: "ab-grid" }, el("label", {}, el("span", {}, "Sitewide discount this week"), el("select", { "aria-label": "Discount", onchange: (e) => { draft.disc = +e.target.value; upd(); } }, [0, 10, 20].map((v) => el("option", { value: v, selected: draft.disc === v ? "selected" : null }, v ? v + "% off everything" : "No discount")))), el("div", {}, tot, btn)));
        btn.onclick = () => { st.decs.push(JSON.parse(JSON.stringify(draft))); st.draft = null; AH.save(); draw(); };
        upd();
      }
      if (wk) {
        root.append(el("h4", { class: "sx-h" }, "Store results (what actually happened)"));
        let cum = 0;
        const rows = res.map((r) => { cum += r.profit; return { w: "Week " + r.week, spend: r.spend, claimed: r.claimed, nw: r.newOrders, rp: r.repeat, rev: r.revenue, pr: r.profit, cum }; });
        root.append(el("div", { class: "sx-scroll" }, AH.ui.table([{ key: "w", label: "Week", align: "l" }, { key: "spend", label: "Ad spend", fmt: fmt }, { key: "claimed", label: "Orders platforms claim", fmt: (v) => AH.num(Math.round(v)) }, { key: "nw", label: "New-customer orders (store)", fmt: (v) => AH.num(Math.round(v)) }, { key: "rp", label: "Repeat orders (store)", fmt: (v) => AH.num(Math.round(v)) }, { key: "rev", label: "Store revenue", fmt: fmt }, { key: "pr", label: "Profit after ads", fmt: fmt }, { key: "cum", label: "Cumulative profit", fmt: fmt }], rows)));
        root.append(el("h4", { class: "sx-h" }, "By line"), el("label", { class: "sx-field" }, el("span", {}, "Show "), el("select", { "aria-label": "Show", onchange: (e) => { view.show = e.target.value; draw(); } }, [["spend", "Your spend"], ["claimed", "Orders the platform claims"], ["roas", "Platform ROAS"], ["angle", "Creative angle"]].map(([v, t]) => el("option", { value: v, selected: view.show === v ? "selected" : null }, t)))));
        const cell = (r) => (view.show === "spend" ? fmt(r.spend) : view.show === "claimed" ? AH.num(Math.round(r.claimed)) : view.show === "roas" ? r.roas.toFixed(2) + "×" : (ANGLES.find((a) => a[0] === r.angle) || [])[1]);
        root.append(el("div", { class: "sx-scroll" }, el("table", { class: "ah-table ads-row" }, el("thead", {}, el("tr", {}, ["Line"].concat(res.map((r) => "W" + r.week)).map((h) => el("th", {}, h)))), el("tbody", {}, LINES.map((l) => el("tr", {}, [el("td", {}, l.label)].concat(res.map((r) => el("td", {}, cell(r.rows.find((q) => q.id === l.id)))))))), el("tfoot", {}, el("tr", {}, [el("td", {}, "Discount")].concat(res.map((r) => el("td", {}, r.disc ? r.disc + "%" : "none"))))))));
        root.append(el("button", { type: "button", class: "ah-btn ghost", onclick: () => { if (confirm("Restart the eight weeks from the beginning?")) { st.decs = []; st.draft = null; AH.save(); draw(); } } }, "Restart the simulation"));
      }
      root.append(el("h4", { class: "sx-h" }, "Lab notebook"), el("textarea", { class: "ah-memo", rows: 3, "aria-label": "Lab notebook", placeholder: "Write what you tried and what you saw. It stays with you across weeks.", oninput: (e) => { st.note = e.target.value; AH.save(); } }, st.note || ""));
    }
    draw();
  };
})();
