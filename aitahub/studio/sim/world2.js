/* Studio worlds 3 and 4: the checkout funnel, and customer cohorts. Truth for cases is computed from the same rows the tools show. */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});

  /* ---------- Funnel: sessions -> product view -> add to cart -> checkout -> order, by day, channel, device ---------- */
  AH.funnelStages = [["s", "Sessions"], ["pv", "Viewed a product"], ["atc", "Added to cart"], ["co", "Started checkout"], ["ord", "Placed an order"]];
  AH.worldFunnel = function (seed, inc) {
    const R = AH.rng(seed), start = "2026-09-01", N = 56;
    const chans = ["Organic Search", "Paid Search", "Paid Social", "Email", "Direct"], devs = ["Mobile", "Desktop"];
    const base = { "Organic Search": 1500, "Paid Search": 600, "Paid Social": 1300, Email: 500, Direct: 800 };
    const mob = { "Organic Search": 0.7, "Paid Search": 0.6, "Paid Social": 0.85, Email: 0.75, Direct: 0.5 };
    const atcCh = { "Organic Search": 1, "Paid Search": 1.15, "Paid Social": 0.75, Email: 1.5, Direct: 1.2 };
    const atcDev = { Mobile: 0.15, Desktop: 0.22 }, ordDev = { Mobile: 0.6, Desktop: 0.7 };
    const wk = [0.95, 1.0, 1.0, 1.02, 1.05, 0.98, 0.92];
    const dow0 = new Date(start + "T00:00:00Z").getUTCDay();
    const spendBase = { "Paid Search": 9000, "Paid Social": 14000 };
    const rows = [], spend = [];
    inc = inc || {};
    const hit = (step, d, ch, dev) => inc.step === step && d >= inc.from && (inc.to == null || d <= inc.to) && (!inc.ch || inc.ch === ch) && (!inc.dev || inc.dev === dev);
    for (let d = 0; d < N; d++) {
      const date = AH.addDays(start, d), w = wk[(dow0 + d) % 7];
      const aov = Math.round(1050 * (1 + 0.04 * R.normal()));
      chans.forEach((ch) => {
        devs.forEach((dev) => {
          const sh = dev === "Mobile" ? mob[ch] : 1 - mob[ch];
          const s = Math.max(5, Math.round(base[ch] * sh * w * (1 + 0.06 * R.normal())));
          const f = (step, v) => (hit(step, d, ch, dev) ? v * inc.factor : v);
          const pv = Math.round(s * f("pv", 0.62) * (1 + 0.02 * R.normal()));
          const atc = Math.round(pv * f("atc", atcDev[dev] * atcCh[ch]) * (1 + 0.04 * R.normal()));
          const co = Math.round(atc * f("co", 0.55) * (1 + 0.03 * R.normal()));
          const ord = Math.round(co * f("ord", ordDev[dev]) * (1 + 0.03 * R.normal()));
          rows.push({ d, date, ch, dev, s, pv, atc, co, ord, rev: ord * aov });
        });
        if (spendBase[ch]) spend.push({ d, date, ch, spend: Math.round(spendBase[ch] * (1 + 0.05 * R.normal())) });
      });
    }
    return { kind: "funnel", rows, spend, start, N, last: AH.addDays(start, N - 1), chans, devs, inc };
  };
  AH.funnelAgg = function (w, f) {
    f = f || {};
    const o = { s: 0, pv: 0, atc: 0, co: 0, ord: 0, rev: 0, spend: 0 };
    w.rows.forEach((r) => {
      if (f.from && r.date < f.from) return; if (f.to && r.date > f.to) return;
      if (f.ch && r.ch !== f.ch) return; if (f.dev && r.dev !== f.dev) return;
      for (const k in o) if (k !== "spend") o[k] += r[k];
    });
    w.spend.forEach((r) => { if (f.from && r.date < f.from) return; if (f.to && r.date > f.to) return; if (f.ch && r.ch !== f.ch) return; if (f.dev) return; o.spend += r.spend; });
    return o;
  };

  /* ---------- Cohorts: first-time buyers by month and source, with repeat buying and acquisition cost ---------- */
  AH.worldCohorts = function (seed) {
    const R = AH.rng(seed), months = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09"];
    const last = 11; /* data runs to Dec 2026, so January has 11 months after the first order */
    const src = [
      { id: "Paid Social", n: 1400, cac: 520, aov: 920, r1: 0.055, dec: 0.78 },
      { id: "Paid Search", n: 900, cac: 640, aov: 1080, r1: 0.13, dec: 0.88 },
      { id: "Organic Search", n: 1100, cac: 150, aov: 1010, r1: 0.12, dec: 0.87 },
      { id: "Influencer", n: 400, cac: 390, aov: 980, r1: 0.1, dec: 0.85 }
    ];
    const rows = [];
    months.forEach((mo, k) => {
      src.forEach((s) => {
        const n = Math.round(s.n * (1 + 0.1 * R.normal()));
        const obs = last - k, buyers = [n];
        for (let m = 1; m <= obs; m++) {
          const p = s.r1 * Math.pow(s.dec, m - 1);
          buyers.push(Math.max(0, Math.round(n * p + Math.sqrt(n * p * (1 - p)) * R.normal())));
        }
        rows.push({ coh: mo, src: s.id, n, cac: Math.round(s.cac * (1 + 0.04 * R.normal())), aov: Math.round(s.aov * (1 + 0.03 * R.normal())), repAov: Math.round(s.aov * 1.1), buyers });
      });
    });
    return { kind: "cohorts", rows, months, srcs: src.map((s) => s.id), margin: 0.55, maxM: last };
  };
  /* Per-customer economics over the first `m` months, using only cohorts old enough to have `m` months of history. */
  AH.cohortEcon = function (w, srcId, m) {
    const rs = w.rows.filter((r) => r.src === srcId && r.buyers.length - 1 >= m);
    const n = rs.reduce((a, r) => a + r.n, 0);
    const first = rs.reduce((a, r) => a + r.n * r.aov, 0) / n;
    const rep = rs.reduce((a, r) => a + r.buyers.slice(1, m + 1).reduce((x, y) => x + y, 0) * r.repAov, 0) / n;
    const ordersAfter = rs.reduce((a, r) => a + r.buyers.slice(1, m + 1).reduce((x, y) => x + y, 0), 0) / n;
    const cac = rs.reduce((a, r) => a + r.n * r.cac, 0) / n;
    const gp = (first + rep) * w.margin;
    return { n, cohorts: rs.length, first, rep, ordersAfter, cac, gp, ltvCac: gp / cac };
  };
})();
