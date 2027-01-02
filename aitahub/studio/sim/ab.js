/* A/B test environment. The learner designs a test, runs it day by day, and reads the evidence.
   Data is generated from a seeded world: stopping earlier simply truncates the same series, so peeking is a real trap.
   Spec: {seed, days, daily, segs:[{id,share,props}], metrics:[{id,label,kind:"rate"|"mean",of,sd}], base, effect, novelty, srm, wd}. */
(function () {
  "use strict";
  const AH = window.AH, el = AH.el;
  const WD = [1.0, 1.03, 1.0, 0.97, 1.0, 1.1, 1.14];
  const WC = [1.0, 1.0, 1.0, 1.0, 1.03, 1.07, 0.94];
  const erf = (x) => { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; };
  const pTwo = (z) => 1 - erf(Math.abs(z) / Math.SQRT2);
  const val = (map, seg, def) => (map && (map[seg] !== undefined ? map[seg] : map._ !== undefined ? map._ : def));

  AH.abWorld = function (spec) {
    const R = AH.rng(spec.seed), rows = [];
    for (let d = 0; d < spec.days; d++) {
      const dayF = spec.wd === false ? 1 : WD[d % 7], o = { d, s: {} };
      spec.segs.forEach((s) => {
        const N = spec.daily && spec.daily[d] !== undefined ? Math.round(spec.daily[d] * s.share) : Math.round(spec.traffic * s.share * dayF * (0.94 + 0.12 * R()));
        const z = { A: {}, B: {} };
        spec.metrics.forEach((m) => { z.A[m.id] = R.normal(); z.B[m.id] = R.normal(); });
        o.s[s.id] = { N, z };
      });
      rows.push(o);
    }
    return { spec, rows };
  };

  /* Counts for one day, one segment, given the learner's split (share of traffic sent to B). */
  function dayCounts(w, row, seg, sb) {
    const sp = w.spec, c = { A: { n: 0, m: {} }, B: { n: 0, m: {} } };
    const N = row.s[seg.id].N, z = row.s[seg.id].z;
    const loss = sp.srm && sp.srm.seg === seg.id && row.d >= (sp.srm.from || 0) ? sp.srm.loss : 0;
    c.A.n = Math.round(N * (1 - sb)); c.B.n = Math.round(N * sb * (1 - loss));
    ["A", "B"].forEach((arm) => {
      const n = c[arm].n;
      sp.metrics.filter((m) => m.kind === "rate").forEach((m) => {
        const base = val(sp.base[m.id], seg.id, 0) * (m.wd === false ? 1 : WC[row.d % 7]);
        const nov = sp.novelty && sp.novelty[m.id] ? 1 + sp.novelty[m.id].amp * Math.exp(-row.d / sp.novelty[m.id].tau) : 1;
        const eff = arm === "B" ? val(sp.effect[m.id], seg.id, 0) * nov : 0;
        const p = Math.min(0.99, Math.max(0, base * (1 + eff)));
        c[arm].m[m.id] = Math.max(0, Math.min(n, Math.round(n * p + Math.sqrt(Math.max(0, n * p * (1 - p))) * z[arm][m.id])));
      });
      sp.metrics.filter((m) => m.kind === "mean").forEach((m) => {
        const orders = c[arm].m[m.of], base = val(sp.base[m.id], seg.id, 0) + (arm === "B" ? val(sp.effect[m.id], seg.id, 0) : 0);
        c[arm].m[m.id] = orders * (base + (m.sd / Math.sqrt(Math.max(orders, 1))) * z[arm][m.id]);
      });
    });
    return c;
  }

  /* Aggregate days [0, upTo) for the segments that match the filter {prop, value}. */
  AH.abAgg = function (w, sb, upTo, filter, from) {
    const sp = w.spec, A = { n: 0, m: {} }, B = { n: 0, m: {} };
    sp.metrics.forEach((m) => { A.m[m.id] = 0; B.m[m.id] = 0; });
    for (let d = from || 0; d < Math.min(upTo, w.rows.length); d++) {
      sp.segs.forEach((seg) => {
        if (filter && filter.prop && seg.props[filter.prop] !== filter.value) return;
        const c = dayCounts(w, w.rows[d], seg, sb);
        A.n += c.A.n; B.n += c.B.n;
        sp.metrics.forEach((m) => { A.m[m.id] += c.A.m[m.id]; B.m[m.id] += c.B.m[m.id]; });
      });
    }
    return { A, B };
  };

  /* Statistics for one metric on an aggregate. */
  AH.abStat = function (w, agg, mid) {
    const m = w.spec.metrics.find((q) => q.id === mid), { A, B } = agg;
    if (m.kind === "rate") {
      const pa = A.n ? A.m[mid] / A.n : 0, pb = B.n ? B.m[mid] / B.n : 0, se = Math.sqrt((pa * (1 - pa)) / Math.max(A.n, 1) + (pb * (1 - pb)) / Math.max(B.n, 1));
      const diff = pb - pa, z = se ? diff / se : 0;
      return { kind: "rate", a: pa, b: pb, diff, lift: pa ? diff / pa : 0, z, p: pTwo(z), ci: pa ? [(diff - 1.96 * se) / pa, (diff + 1.96 * se) / pa] : [0, 0], nA: A.n, nB: B.n, cA: A.m[mid], cB: B.m[mid] };
    }
    const oa = A.m[m.of], ob = B.m[m.of], ma = oa ? A.m[mid] / oa : 0, mb = ob ? B.m[mid] / ob : 0, se = m.sd * Math.sqrt(1 / Math.max(oa, 1) + 1 / Math.max(ob, 1)), diff = mb - ma, z = se ? diff / se : 0;
    return { kind: "mean", a: ma, b: mb, diff, lift: ma ? diff / ma : 0, z, p: pTwo(z), ci: [diff - 1.96 * se, diff + 1.96 * se], nA: oa, nB: ob };
  };

  /* Sample ratio check: are the arms the size the split says they should be? */
  AH.abSrm = function (w, sb, upTo, filter) {
    const a = AH.abAgg(w, sb, upTo, filter), n = a.A.n + a.B.n, exp = n * sb, chi = exp ? Math.pow(a.B.n - exp, 2) / (n * sb * (1 - sb)) : 0;
    return { nA: a.A.n, nB: a.B.n, shareB: n ? a.B.n / n : 0, expected: sb, chi2: chi, p: pTwo(Math.sqrt(chi)) };
  };

  /* Visitors per arm needed to detect a relative lift (two-sided 5%, 80% power). */
  AH.abNeeded = function (p, mde) { const d = p * mde; return Math.ceil((2 * 7.85 * p * (1 - p)) / (d * d)); };

  AH.abState = function (cid) { const cs = AH.caseState(cid); return cs.ab || (cs.ab = { design: null, day: 0, stopped: false, decision: null, note: "" }); };
  /* The result the learner actually obtained: the whole run, up to the day they stopped (or the planned end). */
  AH.abResult = function (w, cid, filter, mid) {
    const st = AH.abState(cid), d = st.design; if (!d) return null;
    const upTo = st.day, agg = AH.abAgg(w, d.splitB / 100, upTo, filter);
    return { day: upTo, agg, stat: AH.abStat(w, agg, mid || d.primary), srm: AH.abSrm(w, d.splitB / 100, upTo, filter) };
  };

  AH.Tools.abtest = function (panel, w, cfg) {
    const cid = cfg.cid, sp = w.spec, st = AH.abState(cid), root = el("div", { class: "ab" }); panel.append(root);
    const view = { metric: null, seg: "" };
    const fmt = (m, v) => (m.kind === "rate" ? (v * 100).toFixed(2) + "%" : AH.inr(v));
    const pct = (v, d) => (v >= 0 ? "+" : "") + (v * 100).toFixed(d === undefined ? 1 : d) + "%";
    const opt = (arr, cur, fn) => arr.map((v) => el("option", { value: v, selected: String(v) === String(cur) ? "selected" : null }, fn ? fn(v) : v));
    const save = () => AH.save();
    const segFilters = [["", "All visitors"]].concat((cfg.filters || []).map((f) => [f[0] + "=" + f[1], f[1]]));
    function draw() {
      root.innerHTML = "";
      root.append(el("div", { class: "ab-about", html: cfg.about }));
      /* 1 design */
      const D = st.design || st._d || (st._d = { primary: sp.metrics[0].id, guards: [], splitB: 50, days: 14, mde: 0.1 }), locked = !!st.design;
      const prim = sp.metrics.find((m) => m.id === D.primary);
      const baseRate = cfg.baseRate(D.primary);
      const need = baseRate ? AH.abNeeded(baseRate, D.mde) : 0, have = Math.round(cfg.dailyTraffic * (D.splitB / 100 < 0.5 ? D.splitB / 100 : 1 - D.splitB / 100) * D.days);
      const form = el("div", { class: "ab-card" }, el("h4", {}, "1 · Design the test"),
        el("div", { class: "ab-grid" },
          el("label", {}, el("span", {}, "Primary metric"), el("select", { "aria-label": "Primary metric", disabled: locked || null, onchange: (e) => { D.primary = e.target.value; st._d = D; draw(); } }, sp.metrics.map((m) => el("option", { value: m.id, selected: m.id === D.primary ? "selected" : null }, m.label)))),
          el("label", {}, el("span", {}, "Traffic to the new version"), el("select", { "aria-label": "Traffic to variant", disabled: locked || null, onchange: (e) => { D.splitB = +e.target.value; st._d = D; draw(); } }, opt([10, 20, 30, 40, 50, 60, 70, 80, 90], D.splitB, (v) => v + "%"))),
          el("label", {}, el("span", {}, "Planned duration"), el("select", { "aria-label": "Planned duration", disabled: locked || null, onchange: (e) => { D.days = +e.target.value; st._d = D; draw(); } }, opt([3, 7, 10, 14, 21, 28], D.days, (v) => v + " days"))),
          el("label", {}, el("span", {}, "Smallest lift worth detecting"), el("select", { "aria-label": "Minimum detectable effect", disabled: locked || null, onchange: (e) => { D.mde = +e.target.value; st._d = D; draw(); } }, opt([0.03, 0.05, 0.08, 0.1, 0.15, 0.2], D.mde, (v) => Math.round(v * 100) + "% relative")))),
        el("div", { class: "ab-guards" }, el("span", {}, "Guardrail metrics to watch: "), sp.metrics.filter((m) => m.id !== D.primary).map((m) => el("label", { class: "ab-chk" }, el("input", { type: "checkbox", disabled: locked || null, checked: D.guards.indexOf(m.id) >= 0 ? "checked" : null, onchange: (e) => { D.guards = e.target.checked ? D.guards.concat(m.id) : D.guards.filter((g) => g !== m.id); st._d = D; } }), m.label))),
        el("div", { class: "ab-power" + (!baseRate || have >= need ? " ok" : " no") }, baseRate ? "To detect a " + Math.round(D.mde * 100) + "% relative change in “" + prim.label + "” you need about " + AH.num(need) + " per arm. At this split and duration you'd get about " + AH.num(have) + " per arm. " + (have >= need ? "✓ Powered." : "✗ Underpowered.") : "The power helper covers rate metrics only. “" + prim.label + "” is an average, so size it from its spread."),
        locked ? el("div", { class: "ab-locked" }, "Design locked: " + prim.label + ", " + D.splitB + "% to variant, " + D.days + " days. ", el("button", { type: "button", class: "ah-btn ghost", onclick: () => { if (confirm("Reset the experiment and start again?")) { st.design = null; st.day = 0; st.stopped = false; st.decision = null; st.note = ""; view.metric = null; save(); draw(); } } }, "Reset experiment")) : el("button", { type: "button", class: "ah-btn primary", onclick: () => { st.design = JSON.parse(JSON.stringify(D)); st.day = 0; st.stopped = false; save(); draw(); } }, "Lock design and launch ▶"));
      root.append(form);
      if (!locked) return;
      /* 2 run */
      const d = st.design, end = Math.min(d.days, sp.days), done = st.stopped || st.day >= end;
      const step = (n) => () => { st.day = Math.min(end, st.day + n); if (st.day >= end) st.stopped = false; save(); draw(); };
      root.append(el("div", { class: "ab-card" }, el("h4", {}, "2 · Run the test"),
        el("div", { class: "ab-runrow" }, el("b", {}, "Day " + st.day + " of " + end), st.stopped ? el("span", { class: "ab-stopped" }, " · stopped early") : null,
          el("button", { type: "button", class: "ah-btn", disabled: done || null, onclick: step(1) }, "+1 day"),
          el("button", { type: "button", class: "ah-btn", disabled: done || null, onclick: step(7) }, "+7 days"),
          el("button", { type: "button", class: "ah-btn", disabled: done || null, onclick: step(end) }, "Run to planned end"),
          el("button", { type: "button", class: "ah-btn ghost", disabled: done || st.day < 1 || null, onclick: () => { st.stopped = true; save(); draw(); } }, "Stop now"))));
      if (st.day < 1) return;
      /* 3 evidence */
      const mid = view.metric || d.primary, filt = view.seg ? { prop: view.seg.split("=")[0], value: view.seg.split("=")[1] } : null;
      const agg = AH.abAgg(w, d.splitB / 100, st.day, filt), s = AH.abStat(w, agg, mid), m = sp.metrics.find((q) => q.id === mid);
      const ev = el("div", { class: "ab-card" }, el("h4", {}, "3 · Read the evidence"),
        el("div", { class: "ab-grid" },
          el("label", {}, el("span", {}, "Metric"), el("select", { "aria-label": "Metric", onchange: (e) => { view.metric = e.target.value; draw(); } }, sp.metrics.map((q) => el("option", { value: q.id, selected: q.id === mid ? "selected" : null }, q.label)))),
          el("label", {}, el("span", {}, "Segment"), el("select", { "aria-label": "Segment", onchange: (e) => { view.seg = e.target.value; draw(); } }, segFilters.map(([v, t]) => el("option", { value: v, selected: v === view.seg ? "selected" : null }, t))))),
        el("table", { class: "ah-table" }, el("thead", {}, el("tr", {}, ["", "Current version", "New version", "Difference"].map((h) => el("th", {}, h)))),
          el("tbody", {},
            el("tr", {}, el("td", {}, m.kind === "rate" ? "Visitors" : "Orders"), el("td", {}, AH.num(s.nA)), el("td", {}, AH.num(s.nB)), el("td", {}, "")),
            el("tr", {}, el("td", {}, m.label), el("td", {}, fmt(m, s.a)), el("td", {}, fmt(m, s.b)), el("td", {}, m.kind === "rate" ? pct(s.lift) + " relative" : (s.diff >= 0 ? "+" : "") + AH.inr(s.diff))),
            el("tr", {}, el("td", {}, "p-value (two-sided)"), el("td", { colspan: 3 }, s.p < 0.001 ? "< 0.001" : s.p.toFixed(3) + (s.p < 0.05 ? "  · significant at 5%" : "  · not significant"))),
            el("tr", {}, el("td", {}, "95% interval for the difference"), el("td", { colspan: 3 }, m.kind === "rate" ? pct(s.ci[0]) + " to " + pct(s.ci[1]) + " (relative)" : AH.inr(s.ci[0]) + " to " + AH.inr(s.ci[1]))))));
      root.append(ev);
      /* week by week */
      if (st.day >= 7) {
        const wk = []; for (let a = 0; a < st.day; a += 7) { const b = Math.min(a + 7, st.day); if (b - a < 7) break; const q = AH.abStat(w, AH.abAgg(w, d.splitB / 100, b, filt, a), mid); wk.push(["Week " + (a / 7 + 1), m.kind === "rate" ? pct(q.lift) : (q.diff >= 0 ? "+" : "") + AH.inr(q.diff), q.p < 0.001 ? "< 0.001" : q.p.toFixed(3)]); }
        ev.append(el("h4", { class: "ab-sub" }, "Week by week (each full week on its own, not cumulative)"), el("table", { class: "ah-table" }, el("thead", {}, el("tr", {}, ["Week", m.kind === "rate" ? "Relative lift" : "Difference", "p-value"].map((h) => el("th", {}, h)))), el("tbody", {}, wk.map((r) => el("tr", {}, r.map((c) => el("td", {}, c)))))));
      }
      /* trend chart */
      const pts = []; for (let k = 1; k <= st.day; k++) { const a = AH.abAgg(w, d.splitB / 100, k, filt), q = AH.abStat(w, a, mid); pts.push(q); }
      if (pts.length > 1 && m.kind === "rate") {
        const W = 560, H = 150, P = 28, all = pts.flatMap((q) => [q.ci[0], q.ci[1]]).concat([0]), lo = Math.min(...all), hi = Math.max(...all), X = (i) => P + (i / Math.max(pts.length - 1, 1)) * (W - 2 * P), Y = (v) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P);
        const band = pts.map((q, i) => X(i) + "," + Y(q.ci[1])).concat(pts.slice().reverse().map((q, i) => X(pts.length - 1 - i) + "," + Y(q.ci[0]))).join(" ");
        const line = pts.map((q, i) => X(i) + "," + Y(q.lift)).join(" ");
        const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Relative lift by day with 95% interval"><polygon points="${band}" fill="rgba(108,76,255,.15)"/><line x1="${P}" x2="${W - P}" y1="${Y(0)}" y2="${Y(0)}" stroke="#9aa" stroke-dasharray="4 4"/><polyline points="${line}" fill="none" stroke="#6c4cff" stroke-width="2"/><text x="${P}" y="14" font-size="11" fill="#667">Relative lift, cumulative by day (band = 95% interval)</text><text x="${W - P}" y="${H - 6}" font-size="11" text-anchor="end" fill="#667">day ${st.day}</text></svg>`;
        ev.append(el("div", { class: "ab-chart", html: svg }));
      }
      /* diagnostics */
      const diag = el("div", { class: "ab-diag" });
      ev.append(el("button", { type: "button", class: "ah-btn ghost", onclick: () => {
        const r = AH.abSrm(w, d.splitB / 100, st.day, filt); diag.innerHTML = "";
        diag.append(el("div", {}, "Sample ratio check: " + AH.num(r.nA) + " vs " + AH.num(r.nB) + " (" + (r.shareB * 100).toFixed(2) + "% in the new version; the split asked for " + d.splitB + "%). χ² = " + r.chi2.toFixed(1) + ", p " + (r.p < 0.001 ? "< 0.001" : "= " + r.p.toFixed(3)) + "."));
        if (cfg.filters) diag.append(el("table", { class: "ah-table" }, el("thead", {}, el("tr", {}, ["Segment", "Current", "New", "% new", "p"].map((h) => el("th", {}, h)))), el("tbody", {}, cfg.filters.map((f) => { const q = AH.abSrm(w, d.splitB / 100, st.day, { prop: f[0], value: f[1] }); return el("tr", {}, el("td", {}, f[1]), el("td", {}, AH.num(q.nA)), el("td", {}, AH.num(q.nB)), el("td", {}, (q.shareB * 100).toFixed(1) + "%"), el("td", {}, q.p < 0.001 ? "< 0.001" : q.p.toFixed(3))); }))));
      } }, "Run a sample-ratio check"), diag);
      /* 4 decision */
      if (done) {
        const dec = el("div", { class: "ab-card" }, el("h4", {}, "4 · Decide and record what you learned"),
          el("label", {}, el("span", {}, "Decision"), el("select", { "aria-label": "Decision", onchange: (e) => { st.decision = e.target.value; save(); } }, [["", "Choose…"], ["ship", "Ship the new version to everyone"], ["keep", "Keep the current version"], ["extend", "Keep running to learn more"], ["segment", "Ship to one segment only"], ["rerun", "Fix the setup and re-run"]].map(([v, t]) => el("option", { value: v, selected: v === (st.decision || "") ? "selected" : null }, t)))),
          el("textarea", { class: "ah-memo", rows: 3, placeholder: "What did this test teach you, in your own words?", oninput: (e) => { st.note = e.target.value; save(); } }, st.note || ""));
        root.append(dec);
      }
    }
    draw();
  };
})();
