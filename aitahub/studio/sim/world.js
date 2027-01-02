/* Studio synthetic worlds. Fictional company: Monsoon Roast (D2C specialty coffee).
   Everything is generated from a seed, and case answers are computed from the same data the tools show. */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});

  /* =====================================================================
     World 1: Traffic (Level 1). 90 days of web analytics rows.
     ===================================================================== */
  AH.worldTraffic = function (seed) {
    const R = AH.rng(seed || 2026);
    const start = "2026-08-31", N = 90, DROP = 79;
    const channels = ["Organic Search", "Paid Search", "Paid Social", "Email", "Direct", "Referral"];
    const devices = ["Mobile", "Desktop", "Tablet"];
    const pages = ["Home", "Shop", "Product pages", "Blog & guides", "Offers"];
    const base = { "Organic Search": 1900, "Paid Search": 700, "Paid Social": 1500, Email: 650, Direct: 1100, Referral: 260 };
    const share = {
      "Organic Search": [0.12, 0.12, 0.14, 0.58, 0.04], "Paid Search": [0.15, 0.2, 0.4, 0.02, 0.23],
      "Paid Social": [0.1, 0.15, 0.3, 0.05, 0.4], Email: [0.15, 0.2, 0.25, 0.03, 0.37],
      Direct: [0.5, 0.2, 0.2, 0.03, 0.07], Referral: [0.3, 0.1, 0.1, 0.45, 0.05]
    };
    const mob = { "Organic Search": 0.68, "Paid Search": 0.62, "Paid Social": 0.85, Email: 0.75, Direct: 0.5, Referral: 0.55 };
    const crPg = [0.018, 0.03, 0.055, 0.004, 0.045];
    const crCh = { "Organic Search": 1, "Paid Search": 1.15, "Paid Social": 0.7, Email: 1.5, Direct: 1.3, Referral: 0.8 };
    const crDev = { Mobile: 0.9, Desktop: 1.25, Tablet: 1 };
    const aovCh = { "Organic Search": 1, "Paid Search": 1.05, "Paid Social": 0.92, Email: 1.1, Direct: 1.08, Referral: 0.95 };
    const wk = [0.95, 1.0, 1.0, 1.02, 1.05, 0.98, 0.92]; // Sun..Sat
    const dow0 = new Date(start + "T00:00:00Z").getUTCDay();
    const rows = [];
    for (let d = 0; d < N; d++) {
      const date = AH.addDays(start, d);
      const w = wk[(dow0 + d) % 7];
      channels.forEach((ch) => {
        let trend = 1;
        if (ch === "Organic Search") trend = 1 + 0.0008 * d;
        if (ch === "Paid Social") trend = 1 + 0.0022 * Math.max(0, d - 55);
        if (ch === "Email") trend = ((dow0 + d) % 7 === 4 ? 1.4 : 1) * (d === 83 || d === 84 ? 1.8 : 1);
        if (ch === "Referral" && d >= 70) trend = 0.8;
        pages.forEach((pg, pi) => {
          devices.forEach((dev) => {
            const ds = dev === "Mobile" ? mob[ch] : dev === "Tablet" ? 0.04 : 1 - mob[ch] - 0.04;
            let eff = 1;
            if (ch === "Organic Search" && dev === "Mobile" && pg === "Blog & guides" && d >= DROP) eff = 0.22;
            const lam = base[ch] * share[ch][pi] * ds * w * trend * eff;
            const s = Math.max(0, Math.round(lam * (1 + 0.06 * R.normal())));
            const cr = crPg[pi] * crCh[ch] * crDev[dev];
            const t = Math.max(0, Math.round(s * cr + Math.sqrt(s * cr) * R.normal() * 0.7));
            const aov = 780 * aovCh[ch] * (1 + 0.08 * R.normal());
            rows.push({ d, date, ch, dev, pg, s, t, r: Math.round(t * aov) });
          });
        });
      });
    }
    const last = AH.addDays(start, N - 1);
    return {
      kind: "traffic", rows, start, N, last,
      dims: { ch: { label: "Channel", values: channels }, dev: { label: "Device", values: devices }, pg: { label: "Landing page group", values: pages } },
      meta: { dropIdx: DROP, dropDate: AH.addDays(start, DROP), cur: { from: AH.addDays(last, -13), to: last }, prev: { from: AH.addDays(last, -27), to: AH.addDays(last, -14) } }
    };
  };

  /* Aggregate helper shared by simulators and the case checkers. */
  AH.aggregate = function (rows, f) {
    f = f || {};
    let s = 0, t = 0, r = 0;
    for (const x of rows) {
      if (f.from && x.date < f.from) continue;
      if (f.to && x.date > f.to) continue;
      if (f.ch && x.ch !== f.ch) continue;
      if (f.dev && x.dev !== f.dev) continue;
      if (f.pg && x.pg !== f.pg) continue;
      if (f.ut && x.ut !== f.ut) continue;
      s += x.s; t += x.t; r += x.r;
    }
    return { s, t, r };
  };

  /* =====================================================================
     World 2: Launch week (Level 3). 21 days, five tools that disagree.
     ===================================================================== */
  AH.worldLaunch = function (seed) {
    const R = AH.rng(seed || 4711);
    const start = "2026-11-08", N = 21;

    const campaigns = [
      { id: "P1", name: "Launch · Reels Prospecting", type: "Prospecting", spend: 185000, cpm: 118, ctr: 0.0112, freq: 1.7, w: 0.4 },
      { id: "P2", name: "Launch · Lookalike 1% Buyers", type: "Prospecting", spend: 130000, cpm: 142, ctr: 0.0094, freq: 2.1, w: 0.28 },
      { id: "P3", name: "Launch · Interest: Specialty Coffee", type: "Prospecting", spend: 90000, cpm: 96, ctr: 0.0081, freq: 1.5, w: 0.18 },
      { id: "P4", name: "Launch · Creator Partnership Ads", type: "Prospecting", spend: 70000, cpm: 132, ctr: 0.0128, freq: 1.6, w: 0.14 },
      { id: "R1", name: "Retargeting · Site Visitors 14d", type: "Retargeting", spend: 160000, cpm: 205, ctr: 0.0186, freq: 9.4, w: 0.6 },
      { id: "R2", name: "Retargeting · Cart Abandoners 7d", type: "Retargeting", spend: 65000, cpm: 226, ctr: 0.0241, freq: 7.1, w: 0.4 }
    ];
    const emails = [
      { id: "E1", name: "Launch Announcement", kind: "Campaign", sentOn: 0, sent: 42000, open: 0.53, ctr: 0.031, unsub: 0.0031, spam: 0.0012 },
      { id: "E2", name: "Launch Reminder + Free Sample", kind: "Campaign", sentOn: 7, sent: 39500, open: 0.55, ctr: 0.027, unsub: 0.0046, spam: 0.0038 },
      { id: "E3", name: "Abandoned Cart", kind: "Flow", sentOn: null, sent: 5200, open: 0.49, ctr: 0.088, unsub: 0.0019, spam: 0.0006 },
      { id: "E4", name: "Welcome Series", kind: "Flow", sentOn: null, sent: 4600, open: 0.6, ctr: 0.064, unsub: 0.0022, spam: 0.0005 },
      { id: "E5", name: "Post-Purchase Cross-sell", kind: "Flow", sentOn: null, sent: 3300, open: 0.56, ctr: 0.05, unsub: 0.0014, spam: 0.0004 }
    ];
    const chChan = { click: "Paid Social", email: "Email", organic: "Organic Search", referral: "Referral" };

    const ago = (max) => Math.floor(Math.pow(R(), 1.7) * max);
    const pickW = (list) => { let u = R() * list.reduce((a, b) => a + b.w, 0); for (const x of list) { u -= x.w; if (u <= 0) return x; } return list[list.length - 1]; };
    const pro = campaigns.filter((c) => c.type === "Prospecting");
    const ret = campaigns.filter((c) => c.type === "Retargeting");
    const flowsNew = [{ id: "E4", w: 0.7 }, { id: "E1", w: 0.3 }];
    const emRet = [{ id: "E1", w: 0.2 }, { id: "E2", w: 0.2 }, { id: "E3", w: 0.34 }, { id: "E5", w: 0.16 }, { id: "E4", w: 0.1 }];

    const orders = [];
    let oid = 10001;
    for (let d = 0; d < N; d++) {
      const dow = (new Date(AH.addDays(start, d) + "T00:00:00Z").getUTCDay());
      const lam = 150 * (d <= 2 ? 1.7 : d <= 6 ? 1.2 : 1) * (dow === 0 || dow === 6 ? 0.92 : 1);
      const n = Math.max(40, Math.round(lam * (1 + 0.07 * R.normal())));
      for (let i = 0; i < n; i++) {
        const isNew = R.chance(0.56);
        const touches = [];
        const add = (type, ref, ago) => touches.push({ type, ref, ago });
        if (isNew) {
          if (R.chance(0.44)) add("adclick", pickW(pro).id, ago(7));
          else if (R.chance(0.22)) add("adview", pickW(pro).id, ago(2));
          if (R.chance(0.2)) add("organic", null, ago(4));
          if (R.chance(0.05)) add("referral", null, ago(3));
          if (R.chance(0.09)) add("adclick", pickW(ret).id, ago(3));
          if (R.chance(0.2)) { const e = pickW(flowsNew); add(R.chance(0.3) ? "emailclick" : "emailopen", e.id, ago(5)); }
        } else {
          if (R.chance(0.6)) add("adclick", pickW(ret).id, ago(4));
          else if (R.chance(0.3)) add("adview", pickW(ret).id, ago(2));
          if (R.chance(0.07)) add("adclick", pickW(pro).id, ago(7));
          if (R.chance(0.24)) add("organic", null, ago(4));
          if (R.chance(0.04)) add("referral", null, ago(3));
          if (R.chance(0.66)) { const e = pickW(emRet); add(R.chance(0.3) ? "emailclick" : "emailopen", e.id, ago(5)); }
        }
        const amount0 = Math.max(399, 1080 * Math.exp(0.32 * R.normal()) * (isNew ? 0.96 : 1.08));
        /* platform claims */
        const adTouches = touches.filter((t) => t.type === "adclick" || t.type === "adview");
        const claim = (pred) => { const c = adTouches.filter(pred).sort((a, b) => a.ago - b.ago)[0]; return c ? c.ref : null; };
        const claimAds = {
          "7c1v": claim((t) => (t.type === "adclick" && t.ago <= 7) || (t.type === "adview" && t.ago <= 1)),
          "7c": claim((t) => t.type === "adclick" && t.ago <= 7),
          "1c": claim((t) => t.type === "adclick" && t.ago <= 1)
        };
        const em = touches.filter((t) => t.type === "emailclick" || t.type === "emailopen").sort((a, b) => a.ago - b.ago)[0];
        const claimEmail = em ? em.ref : null;
        const emc = touches.filter((t) => t.type === "emailclick").sort((a, b) => a.ago - b.ago)[0];
        const claimEmailClick = emc ? emc.ref : null;
        /* last non-direct click (what web analytics reports) */
        const clicks = touches.filter((t) => t.type === "adclick" || t.type === "emailclick" || t.type === "organic" || t.type === "referral").map((t) => { t.tie = R(); return t; }).sort((a, b) => a.ago - b.ago || a.tie - b.tie);
        let lastCh = "Direct", lastRef = null;
        if (clicks.length) {
          const c = clicks[0];
          lastCh = c.type === "adclick" ? "Paid Social" : c.type === "emailclick" ? "Email" : c.type === "organic" ? "Organic Search" : "Referral";
          lastRef = c.ref;
        }
        /* discount codes */
        let code = "";
        if (claimEmail === "E3" && R.chance(0.35)) code = "CART10";
        else if (claimEmail === "E4" && R.chance(0.5)) code = "WELCOME10";
        else if ((claimEmail === "E1" || claimEmail === "E2") && R.chance(0.28)) code = "LAUNCH15";
        else if (R.chance(0.012)) code = R.pick(["LAUNCH15", "CART10"]);
        const disc = code === "LAUNCH15" ? 0.85 : code === "CART10" || code === "WELCOME10" ? 0.9 : 1;
        const amount = Math.round(amount0 * disc);
        /* what the store recorded in its own UTM fields (about 17% are lost) */
        let utmSource = "", utmCampaign = "";
        if (R.chance(0.83) && clicks.length) {
          const c = clicks[0];
          if (c.type === "adclick") { utmSource = "instagram"; utmCampaign = campaigns.find((x) => x.id === c.ref).name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); }
          else if (c.type === "emailclick") { utmSource = "email"; utmCampaign = emails.find((x) => x.id === c.ref).name.toLowerCase().replace(/[^a-z0-9]+/g, "_"); }
          else if (c.type === "organic") utmSource = "google";
          else utmSource = "referral";
        }
        const devU = R();
        const tracked = R.chance(0.93);
        orders.push({
          id: "MR-" + oid++, d, date: AH.addDays(start, d), cust: isNew ? "New" : "Returning", amt: amount, code,
          dev: devU < 0.7 ? "Mobile" : devU < 0.96 ? "Desktop" : "Tablet",
          utmSource, utmCampaign, lastCh, claimAds, claimEmail, claimEmailClick, tracked
        });
      }
    }

    /* Ads daily rows: spend is spread over the 21 days with noise; metrics follow. */
    const adRows = [];
    campaigns.forEach((c) => {
      const wts = []; for (let d = 0; d < N; d++) wts.push((d <= 2 ? 1.3 : 1) * (1 + 0.1 * R.normal()));
      const sw = wts.reduce((a, b) => a + b, 0);
      let left = c.spend;
      for (let d = 0; d < N; d++) {
        const sp = d === N - 1 ? left : Math.round((c.spend * wts[d]) / sw);
        left -= sp;
        const impr = Math.round((sp / c.cpm) * 1000 * (1 + 0.04 * R.normal()));
        const clk = Math.round(impr * c.ctr * (1 + 0.05 * R.normal()));
        const reach = Math.round(impr / (c.freq * (1 + 0.03 * R.normal())));
        adRows.push({ d, date: AH.addDays(start, d), cid: c.id, spend: sp, impr, clk, reach });
      }
    });

    /* Email send sizes for flows are in the list above; open/click/unsub/spam are modelled from rates. */
    const emailStats = emails.map((e) => {
      const delivered = Math.round(e.sent * 0.985);
      const opens = Math.round(delivered * e.open);
      const clicks = Math.round(delivered * e.ctr);
      const claimed = orders.filter((o) => o.claimEmail === e.id);
      const cc = orders.filter((o) => o.claimEmailClick === e.id);
      return { ordersClick: cc.length, revenueClick: cc.reduce((a, o) => a + o.amt, 0), id: e.id, name: e.name, kind: e.kind, sentOn: e.sentOn == null ? "Always on" : AH.addDays(start, e.sentOn), sent: e.sent, delivered, opens, clicks, unsubs: Math.round(delivered * e.unsub), spam: Math.round(delivered * e.spam), orders: claimed.length, revenue: claimed.reduce((a, o) => a + o.amt, 0) };
    });

    /* Web analytics rows: day x channel x device x user type, built from tracked orders plus modelled sessions. */
    const crCh = { "Email": 0.046, "Paid Social": 0.016, "Organic Search": 0.014, "Direct": 0.026, "Referral": 0.011 };
    const cell = {};
    orders.forEach((o) => {
      if (!o.tracked) return;
      const k = o.d + "|" + o.lastCh + "|" + o.dev + "|" + o.cust;
      (cell[k] || (cell[k] = { d: o.d, ch: o.lastCh, dev: o.dev, ut: o.cust, t: 0, r: 0 }));
      cell[k].t += 1; cell[k].r += o.amt;
    });
    const anRows = Object.values(cell).map((c) => {
      const s = Math.max(c.t, Math.round((c.t / (crCh[c.ch] * (c.ut === "New" ? 0.8 : 1.35))) * (1 + 0.05 * R.normal())));
      return { d: c.d, date: AH.addDays(start, c.d), ch: c.ch, dev: c.dev, ut: c.ut, s, t: c.t, r: c.r };
    });

    /* Keyword Explorer list (fixed, realistic for an Indian D2C coffee brand). */
    const K = (kw, vol, pos, prev, kd, url, intent, brand) => ({ kw, vol, pos, prev, kd, url, intent, brand: !!brand });
    const keywords = [
      K("monsoon roast", 2400, 1, 1, 12, "/", "Navigational", 1), K("monsoon roast coffee", 1300, 1, 1, 14, "/", "Navigational", 1),
      K("cold brew concentrate", 2900, 14, 22, 31, "/products/cold-brew-concentrate", "Commercial"),
      K("cold brew coffee recipe", 9800, 31, 33, 52, "/blogs/guides/cold-brew-at-home", "Informational"),
      K("how to make cold brew at home", 5400, 12, 18, 38, "/blogs/guides/cold-brew-at-home", "Informational"),
      K("cold brew coffee bottle", 2400, 16, 25, 29, "/collections/cold-brew", "Commercial"),
      K("coffee concentrate", 1900, 17, 24, 33, "/products/cold-brew-concentrate", "Commercial"),
      K("best coffee beans india", 3600, 8, 9, 47, "/collections/beans", "Commercial"),
      K("filter coffee powder online", 6600, 19, 19, 44, "/collections/filter-coffee", "Commercial"),
      K("buy cold brew online", 1600, 11, 15, 27, "/collections/cold-brew", "Transactional"),
      K("cold brew coffee near me", 4400, 27, 29, 24, "/", "Local"),
      K("iced coffee at home", 3100, 13, 13, 36, "/blogs/guides/iced-coffee-at-home", "Informational"),
      K("specialty coffee india", 2200, 15, 17, 58, "/collections/beans", "Commercial"),
      K("cold brew vs iced coffee", 1700, 12, 20, 22, "/blogs/guides/cold-vs-iced", "Informational"),
      K("coffee subscription india", 1100, 14, 16, 30, "/pages/subscribe", "Commercial"),
      K("arabica coffee beans", 5200, 24, 24, 61, "/collections/beans", "Commercial"),
      K("cold brew ratio", 2600, 9, 11, 26, "/blogs/guides/cold-brew-ratio", "Informational"),
      K("nitro cold brew", 1800, 20, 21, 41, "/collections/cold-brew", "Commercial"),
      K("cold brew coffee benefits", 1500, 18, 19, 45, "/blogs/guides/cold-brew-benefits", "Informational"),
      K("filter coffee decoction", 2000, 16, 16, 34, "/blogs/guides/decoction", "Informational"),
      K("best cold brew coffee brand", 1400, 13, 19, 35, "/collections/cold-brew", "Commercial"),
      K("coffee gift hamper", 2800, 19, 22, 38, "/collections/gifts", "Transactional"),
      K("instant coffee vs cold brew", 900, 12, 14, 19, "/blogs/guides/instant-vs-cold", "Informational"),
      K("coffee beans online", 7400, 22, 22, 62, "/collections/beans", "Commercial"),
      K("cold brew bags", 1600, 15, 17, 48, "/products/cold-brew-bags", "Commercial"),
      K("cold brew concentrate ratio", 1200, 10, 16, 20, "/blogs/guides/concentrate-ratio", "Informational")
    ];

    return { kind: "launch", start, N, last: AH.addDays(start, N - 1), campaigns, emails, emailStats, orders, adRows, anRows, keywords, budgetNext: 700000 };
  };

  /* =====================================================================
     Truth for the Launch case, computed from data (used by checkers).
     ===================================================================== */
  AH.adsView = function (w, win) {
    const key = win || "7c1v";
    const by = {};
    w.campaigns.forEach((c) => (by[c.id] = { id: c.id, name: c.name, type: c.type, spend: 0, impr: 0, clk: 0, reach: 0, purch: 0, value: 0, newPurch: 0 }));
    w.adRows.forEach((r) => { const x = by[r.cid]; x.spend += r.spend; x.impr += r.impr; x.clk += r.clk; x.reach += r.reach; });
    w.orders.forEach((o) => { const c = o.claimAds[key]; if (c) { by[c].purch += 1; by[c].value += o.amt; if (o.cust === "New") by[c].newPurch += 1; } });
    return by;
  };
  AH.launchTruth = function (w) {
    const store = w.orders.reduce((a, o) => a + o.amt, 0);
    const ads = AH.adsView(w, "7c1v"), ads1 = AH.adsView(w, "1c");
    const adsClaim = Object.values(ads).reduce((a, c) => a + c.value, 0);
    const spend = Object.values(ads).reduce((a, c) => a + c.spend, 0);
    const emailClaim = w.emailStats.reduce((a, e) => a + e.revenue, 0);
    const anOther = w.orders.filter((o) => o.tracked && ["Organic Search", "Direct", "Referral"].indexOf(o.lastCh) >= 0).reduce((a, o) => a + o.amt, 0);
    const claimed = adsClaim + emailClaim + anOther;
    const roas1 = Object.values(ads1).reduce((a, c) => a + c.value, 0) / spend;
    const list = Object.values(ads);
    const bestRoas = list.slice().sort((a, b) => b.value / b.spend - a.value / a.spend)[0].id;
    const newCpa = (type) => { const l = list.filter((c) => c.type === type); return l.reduce((a, c) => a + c.spend, 0) / Math.max(1, l.reduce((a, c) => a + c.newPurch, 0)); };
    const bestNewCpaId = list.filter((c) => c.type === "Prospecting").sort((a, b) => a.spend / Math.max(1, a.newPurch) - b.spend / Math.max(1, b.newPurch))[0].id;
    const cartE = w.emailStats.find((e) => e.id === "E3");
    const cartCoded = w.orders.filter((o) => o.code === "CART10").length;
    const seo = w.keywords.filter((k) => !k.brand && k.vol >= 1500 && k.pos >= 11 && k.pos <= 20 && k.kd <= 40).map((k) => k.kw).sort();
    return {
      store, adsClaim, emailClaim, anOther, claimed, overclaimPct: (claimed / store - 1) * 100, spend, roas1,
      bestRoas, newCpaRatio: newCpa("Retargeting") / newCpa("Prospecting"), bestNewCpaId,
      cartClaimed: cartE.orders, cartCoded, cartRatio: cartE.orders / cartCoded, seo
    };
  };
})();
