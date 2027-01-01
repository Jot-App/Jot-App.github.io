/* Studio tool simulators: generic look-alike marketing tools driven by the seeded worlds.
   No vendor branding is used. Each tool mounts into a panel element. */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});
  const el = AH.el;
  const Tools = (AH.Tools = {});

  /* ---------- shared bits ---------- */
  function chartColors() { return ["#5F49E7", "#EB9439", "#EB4757", "#1F9D6B", "#8E2FB0", "#0A8FB0"]; }

  function lineChart(o) {
    const W = 760, H = o.height || 230, pad = { l: 58, r: 14, t: 14, b: 28 };
    const n = o.labels.length;
    const all = []; o.series.forEach((s) => s.data.forEach((v) => { if (v != null) all.push(v); }));
    let max = Math.max.apply(null, all.concat([1])), min = 0;
    const mag = Math.pow(10, Math.floor(Math.log10(max))); max = Math.ceil(max / (mag / 2)) * (mag / 2);
    const x = (i) => pad.l + (n === 1 ? 0 : (i * (W - pad.l - pad.r)) / (n - 1));
    const y = (v) => pad.t + (1 - (v - min) / (max - min || 1)) * (H - pad.t - pad.b);
    const fmt = o.yFmt || ((v) => AH.num(v));
    let g = "";
    for (let k = 0; k <= 4; k++) {
      const v = min + ((max - min) * k) / 4, yy = y(v);
      g += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + yy + '" y2="' + yy + '" stroke="currentColor" opacity=".12"/>';
      g += '<text x="' + (pad.l - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">' + AH.esc(o.yTick ? o.yTick(v) : fmt(v)) + "</text>";
    }
    const ticks = Math.min(7, n);
    for (let k = 0; k < ticks; k++) {
      const i = Math.round((k * (n - 1)) / Math.max(1, ticks - 1));
      g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">' + AH.esc(o.labels[i]) + "</text>";
    }
    o.series.forEach((s, si) => {
      let d = "", pen = false;
      s.data.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); pen = true; });
      g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.dash ? 1.6 : 2.4) + '"' + (s.dash ? ' stroke-dasharray="5 4"' : "") + ' stroke-linejoin="round" stroke-linecap="round"/>';
    });
    const wrap = el("div", { class: "sx-chart" });
    wrap.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + AH.esc(o.title || "Line chart") + '">' + g +
      '<line class="sx-cur" x1="0" x2="0" y1="' + pad.t + '" y2="' + (H - pad.b) + '" stroke="currentColor" opacity=".35" style="display:none"/>' +
      '<rect class="sx-hit" x="' + pad.l + '" y="' + pad.t + '" width="' + (W - pad.l - pad.r) + '" height="' + (H - pad.t - pad.b) + '" fill="transparent"/></svg><div class="sx-tip" hidden></div>';
    const svg = wrap.querySelector("svg"), hit = wrap.querySelector(".sx-hit"), cur = wrap.querySelector(".sx-cur"), tip = wrap.querySelector(".sx-tip");
    hit.addEventListener("mousemove", (ev) => {
      const r = svg.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1))));
      cur.setAttribute("x1", x(i)); cur.setAttribute("x2", x(i)); cur.style.display = "";
      tip.hidden = false;
      tip.innerHTML = "<b>" + AH.esc(o.labels[i]) + "</b>" + o.series.map((s) => (s.data[i] == null ? "" : '<div><i style="background:' + s.color + '"></i>' + AH.esc(s.name) + ": " + AH.esc(fmt(s.data[i])) + "</div>")).join("");
      const left = (x(i) / W) * r.width;
      tip.style.left = Math.min(left + 12, r.width - 170) + "px";
    });
    hit.addEventListener("mouseleave", () => { cur.style.display = "none"; tip.hidden = true; });
    return wrap;
  }

  function select(label, options, value, onchange) {
    const s = el("select", { class: "sx-sel", "aria-label": label, onchange: (e) => onchange(e.target.value) },
      options.map((o) => el("option", { value: o.v != null ? o.v : o }, o.t != null ? o.t : o)));
    s.value = value;
    return el("label", { class: "sx-field" }, el("span", {}, label), s);
  }
  function delta(cur, prev, d) {
    if (prev == null || prev === 0) return { txt: "–", cls: "" };
    const p = (cur / prev - 1) * 100;
    return { txt: (p >= 0 ? "+" : "−") + Math.abs(p).toFixed(d == null ? 1 : d) + "%", cls: p >= 0 ? "pos" : "neg" };
  }
  const dSpan = (x) => '<span class="' + x.cls + '">' + x.txt + "</span>";
  Tools._line = lineChart; Tools._select = select;

  /* =====================================================================
     Web Analytics
     ===================================================================== */
  Tools.analytics = function (panel, world, cfg) {
    cfg = cfg || {};
    const dims = world.dims, dimKeys = Object.keys(dims);
    const last = world.last;
    const st = {
      from: cfg.from || AH.addDays(last, -27), to: cfg.to || last, cmp: cfg.cmp !== false,
      metric: "s", dim: dimKeys[0], gran: "day", f: {}, sort: "s"
    };
    const root = el("div", { class: "sx-tool" });
    panel.append(root);
    const rowsAll = world.rows;

    function inRange(r, a, b) { return r.date >= a && r.date <= b; }
    function agg(a, b, f) {
      let s = 0, t = 0, rv = 0;
      for (const r of rowsAll) {
        if (r.date < a || r.date > b) continue;
        let ok = true;
        for (const k in f) if (f[k] && r[k] !== f[k]) { ok = false; break; }
        if (ok) { s += r.s; t += r.t; rv += r.r; }
      }
      return { s, t, r: rv, cr: s ? (t / s) * 100 : 0 };
    }
    function span() { return AH.daysBetween(st.from, st.to) + 1; }
    function prevRange() { const n = span(); return { from: AH.addDays(st.from, -n), to: AH.addDays(st.from, -1) }; }
    const M = { s: ["Sessions", (v) => AH.num(v)], t: ["Transactions", (v) => AH.num(v)], r: ["Revenue", (v) => AH.inr(v)], cr: ["Conv. rate", (v) => v.toFixed(2) + "%"] };

    function draw() {
      root.innerHTML = "";
      /* toolbar */
      const bar = el("div", { class: "sx-bar" });
      const presets = cfg.presets || [["Last 7 days", 7], ["Last 14 days", 14], ["Last 28 days", 28], ["All data", world.N || 90]];
      bar.append(el("div", { class: "sx-presets" }, presets.map(([t, n]) => el("button", { class: "sx-pill" + (span() === n && st.to === last ? " on" : ""), type: "button", onclick: () => { st.to = last; st.from = n >= (world.N || 90) ? world.start : AH.addDays(last, -(n - 1)); draw(); } }, t))));
      const fi = el("input", { type: "date", class: "ah-date", value: st.from, min: world.start, max: last, "aria-label": "Start date", onchange: (e) => { if (e.target.value && e.target.value <= st.to) { st.from = e.target.value; draw(); } } });
      const ti = el("input", { type: "date", class: "ah-date", value: st.to, min: world.start, max: last, "aria-label": "End date", onchange: (e) => { if (e.target.value && e.target.value >= st.from) { st.to = e.target.value; draw(); } } });
      bar.append(el("div", { class: "sx-range" }, fi, el("span", {}, "to"), ti));
      if (cfg.cmp !== false) bar.append(el("label", { class: "sx-check" }, el("input", { type: "checkbox", checked: st.cmp, onchange: (e) => { st.cmp = e.target.checked; draw(); } }), "Compare to previous period"));
      root.append(bar);
      /* filters */
      const fl = el("div", { class: "sx-bar" }, el("span", { class: "sx-lab" }, "Filters"),
        dimKeys.map((k) => select(dims[k].label, [{ v: "", t: "All" }].concat(dims[k].values.map((v) => ({ v, t: v }))), st.f[k] || "", (v) => { st.f[k] = v; draw(); })));
      fl.append(el("button", { class: "ah-btn ghost", type: "button", onclick: () => { st.f = {}; draw(); } }, "Clear"));
      root.append(fl);
      /* KPIs */
      const cur = agg(st.from, st.to, st.f), pr = prevRange(), prev = st.cmp ? agg(pr.from, pr.to, st.f) : null;
      const canCmp = st.cmp && pr.from >= world.start;
      root.append(el("div", { class: "sx-kpis" }, ["s", "t", "cr", "r"].map((k) => {
        const d = canCmp ? delta(cur[k], prev[k]) : { txt: "", cls: "" };
        return el("button", { class: "sx-kpi" + (st.metric === k ? " on" : ""), type: "button", onclick: () => { st.metric = k; draw(); } },
          el("span", { class: "sx-kpi-l" }, M[k][0]), el("span", { class: "sx-kpi-v" }, M[k][1](cur[k])),
          canCmp ? el("span", { class: "sx-kpi-d", html: dSpan(d) + ' <em>vs ' + AH.fmtDate(pr.from) + "–" + AH.fmtDate(pr.to) + "</em>" }) : el("span", { class: "sx-kpi-d" }, ""));
      })));
      if (st.cmp && !canCmp) root.append(el("p", { class: "ah-note" }, "There is not enough earlier data to compare this range."));
      /* chart */
      const days = []; for (let i = 0; i < span(); i++) days.push(AH.addDays(st.from, i));
      const series = (fromD, count) => {
        const out = [];
        const step = st.gran === "week" ? 7 : 1;
        for (let i = 0; i < count; i += step) {
          let s = 0, t = 0, r = 0;
          for (let j = i; j < Math.min(count, i + step); j++) { const a = agg(AH.addDays(fromD, j), AH.addDays(fromD, j), st.f); s += a.s; t += a.t; r += a.r; }
          out.push(st.metric === "s" ? s : st.metric === "t" ? t : st.metric === "r" ? r : s ? (t / s) * 100 : 0);
        }
        return out;
      };
      const step = st.gran === "week" ? 7 : 1;
      const labels = []; for (let i = 0; i < days.length; i += step) labels.push(AH.fmtDate(days[i]));
      const sers = [{ name: "This period", color: chartColors()[0], data: series(st.from, days.length) }];
      if (canCmp) sers.push({ name: "Previous period", color: "#9a98a8", dash: true, data: series(pr.from, days.length) });
      const top = el("div", { class: "sx-charthead" }, el("b", {}, M[st.metric][0] + " over time"),
        select("Group by", [{ v: "day", t: "Day" }, { v: "week", t: "Week" }], st.gran, (v) => { st.gran = v; draw(); }));
      root.append(top, lineChart({ labels, series: sers, yFmt: M[st.metric][1], title: M[st.metric][0] + " over time" }));
      /* table */
      const tb = el("div", { class: "sx-charthead" }, el("b", {}, "Breakdown"),
        select("By", dimKeys.map((k) => ({ v: k, t: dims[k].label })), st.dim, (v) => { st.dim = v; draw(); }),
        el("button", { class: "ah-btn ghost", type: "button", onclick: () => exportCsv() }, "Export CSV"));
      root.append(tb);
      const rowsT = dims[st.dim].values.map((v) => {
        const f2 = Object.assign({}, st.f); f2[st.dim] = v;
        const c = agg(st.from, st.to, f2), p = canCmp ? agg(pr.from, pr.to, f2) : null;
        return { name: v, s: c.s, ps: p ? p.s : null, ds: p ? c.s - p.s : null, dsp: p ? delta(c.s, p.s) : null, t: c.t, pt: p ? p.t : null, cr: c.cr, r: c.r, pr: p ? p.r : null };
      }).filter((r) => r.s > 0 || (r.ps || 0) > 0);
      const cols = [{ key: "name", label: dims[st.dim].label, align: "l" }, { key: "s", label: "Sessions", fmt: (v) => AH.num(v) }];
      if (canCmp) cols.push({ key: "ps", label: "Prev. sessions", fmt: (v) => AH.num(v) }, { key: "ds", label: "Δ sessions", fmt: (v) => '<span class="' + (v < 0 ? "neg" : "pos") + '">' + (v > 0 ? "+" : v < 0 ? "−" : "") + AH.num(Math.abs(v)) + "</span>" }, { key: "dsp", label: "Δ %", fmt: (v) => dSpan(v), sortVal: (r) => (r.ps ? r.s / r.ps : 0) });
      cols.push({ key: "t", label: "Transactions", fmt: (v) => AH.num(v) }, { key: "cr", label: "Conv. rate", fmt: (v) => v.toFixed(2) + "%" }, { key: "r", label: "Revenue", fmt: (v) => AH.inr(v) });
      if (canCmp) cols.push({ key: "pr", label: "Prev. revenue", fmt: (v) => AH.inr(v) });
      const totals = { name: "Total", s: cur.s, ps: prev ? prev.s : null, ds: prev ? cur.s - prev.s : null, dsp: prev ? delta(cur.s, prev.s) : null, t: cur.t, cr: cur.cr, r: cur.r, pr: prev ? prev.r : null, _cls: "total" };
      const tbl = AH.ui.table(cols, rowsT.concat([totals]), { sortKey: "s" });
      root.append(tbl);
      function exportCsv() {
        AH.ui.csv("analytics-" + st.dim + "-" + st.from + "_" + st.to + ".csv", rowsT.map((r) => ({ [dims[st.dim].label]: r.name, sessions: r.s, transactions: r.t, revenue: r.r })));
      }
    }
    draw();
  };

  /* =====================================================================
     Ads Manager
     ===================================================================== */
  Tools.ads = function (panel, w) {
    const st = { from: w.start, to: w.last, win: "7c1v", brk: "none" };
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    function build() {
      const by = {};
      w.campaigns.forEach((c) => (by[c.id] = { id: c.id, name: c.name, type: c.type, spend: 0, impr: 0, clk: 0, reach: 0, p: 0, v: 0, pn: 0, vn: 0, pe: 0, ve: 0 }));
      w.adRows.forEach((r) => { if (r.date < st.from || r.date > st.to) return; const x = by[r.cid]; x.spend += r.spend; x.impr += r.impr; x.clk += r.clk; x.reach += r.reach; });
      w.orders.forEach((o) => { if (o.date < st.from || o.date > st.to) return; const c = o.claimAds[st.win]; if (!c) return; const x = by[c]; x.p += 1; x.v += o.amt; if (o.cust === "New") { x.pn += 1; x.vn += o.amt; } else { x.pe += 1; x.ve += o.amt; } });
      return Object.values(by);
    }
    function draw() {
      root.innerHTML = "";
      root.append(el("div", { class: "sx-bar" },
        el("div", { class: "sx-range" }, el("input", { type: "date", class: "ah-date", value: st.from, min: w.start, max: w.last, "aria-label": "Start date", onchange: (e) => { if (e.target.value && e.target.value <= st.to) { st.from = e.target.value; draw(); } } }), el("span", {}, "to"),
          el("input", { type: "date", class: "ah-date", value: st.to, min: w.start, max: w.last, "aria-label": "End date", onchange: (e) => { if (e.target.value && e.target.value >= st.from) { st.to = e.target.value; draw(); } } })),
        select("Attribution setting", [{ v: "7c1v", t: "7-day click + 1-day view" }, { v: "7c", t: "7-day click" }, { v: "1c", t: "1-day click" }], st.win, (v) => { st.win = v; draw(); }),
        select("Breakdown", [{ v: "none", t: "None" }, { v: "cust", t: "By customer type (new vs existing)" }], st.brk, (v) => { st.brk = v; draw(); })));
      const list = build();
      const tot = list.reduce((a, c) => { ["spend", "impr", "clk", "p", "v", "pn", "vn", "pe", "ve"].forEach((k) => (a[k] += c[k])); return a; }, { spend: 0, impr: 0, clk: 0, p: 0, v: 0, pn: 0, vn: 0, pe: 0, ve: 0 });
      const rows = list.map((c) => ({ name: c.name, type: c.type, spend: c.spend, impr: c.impr, reach: c.reach, freq: c.reach ? c.impr / c.reach : 0, clk: c.clk, ctr: c.impr ? (c.clk / c.impr) * 100 : 0, p: c.p, v: c.v, roas: c.spend ? c.v / c.spend : 0, cpa: c.p ? c.spend / c.p : 0, pn: c.pn, vn: c.vn, pe: c.pe, ve: c.ve, pctn: c.p ? (c.pn / c.p) * 100 : 0 }));
      rows.push({ name: "All campaigns", type: "", spend: tot.spend, impr: tot.impr, reach: null, freq: null, clk: tot.clk, ctr: tot.impr ? (tot.clk / tot.impr) * 100 : 0, p: tot.p, v: tot.v, roas: tot.spend ? tot.v / tot.spend : 0, cpa: tot.p ? tot.spend / tot.p : 0, pn: tot.pn, vn: tot.vn, pe: tot.pe, ve: tot.ve, pctn: tot.p ? (tot.pn / tot.p) * 100 : 0, _cls: "total" });
      const cols = [
        { key: "name", label: "Campaign", align: "l" }, { key: "type", label: "Objective", align: "l" },
        { key: "spend", label: "Amount spent", fmt: (v) => AH.inr(v) }, { key: "impr", label: "Impressions", fmt: (v) => AH.num(v) },
        { key: "reach", label: "Reach", fmt: (v) => (v == null ? "–" : AH.num(v)) }, { key: "freq", label: "Frequency", fmt: (v) => (v == null ? "–" : v.toFixed(1)) },
        { key: "clk", label: "Link clicks", fmt: (v) => AH.num(v) }, { key: "ctr", label: "CTR", fmt: (v) => v.toFixed(2) + "%" },
        { key: "p", label: "Purchases", fmt: (v) => AH.num(v) }, { key: "v", label: "Purchase value", fmt: (v) => AH.inr(v) },
        { key: "roas", label: "ROAS", fmt: (v) => v.toFixed(2) }, { key: "cpa", label: "Cost / purchase", fmt: (v) => AH.inr(v) }
      ];
      if (st.brk === "cust") cols.push({ key: "pn", label: "New-cust. purchases", fmt: (v) => AH.num(v) }, { key: "vn", label: "New-cust. value", fmt: (v) => AH.inr(v) }, { key: "pe", label: "Existing-cust. purchases", fmt: (v) => AH.num(v) }, { key: "ve", label: "Existing-cust. value", fmt: (v) => AH.inr(v) }, { key: "pctn", label: "% new", fmt: (v) => v.toFixed(0) + "%" });
      root.append(AH.ui.table(cols, rows, { sortKey: "spend" }));
      root.append(el("p", { class: "ah-note" }, "Purchases and value are reported by the ads platform using the attribution setting above. Customer type comes from a customer-list exclusion, so it is only shown when you choose that breakdown."));
      root.append(el("button", { class: "ah-btn ghost", type: "button", onclick: () => AH.ui.csv("ads-campaigns.csv", rows.filter((r) => !r._cls).map((r) => ({ campaign: r.name, objective: r.type, spend: r.spend, impressions: r.impr, clicks: r.clk, purchases: r.p, purchase_value: r.v, new_customer_purchases: r.pn }))) }, "Export CSV"));
    }
    draw();
  };

  /* =====================================================================
     Email Studio
     ===================================================================== */
  Tools.email = function (panel, w) {
    const st = { attr: "oc" };
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    function draw() {
      root.innerHTML = "";
      root.append(el("div", { class: "sx-bar" }, select("Revenue attribution", [{ v: "oc", t: "Opened or clicked within 5 days" }, { v: "c", t: "Clicked within 5 days" }], st.attr, (v) => { st.attr = v; draw(); })));
      const rows = w.emailStats.map((e) => {
        const o = st.attr === "oc" ? e.orders : e.ordersClick, rv = st.attr === "oc" ? e.revenue : e.revenueClick;
        return { name: e.name, kind: e.kind, when: e.sentOn, sent: e.sent, delivered: e.delivered, open: (e.opens / e.delivered) * 100, click: (e.clicks / e.delivered) * 100, unsub: (e.unsubs / e.delivered) * 100, spam: (e.spam / e.delivered) * 100, orders: o, rev: rv, rpd: rv / e.delivered };
      });
      const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
      rows.push({ name: "All sends", kind: "", when: "", sent: sum("sent"), delivered: sum("delivered"), open: null, click: null, unsub: null, spam: null, orders: sum("orders"), rev: sum("rev"), rpd: sum("rev") / sum("delivered"), _cls: "total" });
      root.append(AH.ui.table([
        { key: "name", label: "Message", align: "l" }, { key: "kind", label: "Type", align: "l" },
        { key: "when", label: "Sent", align: "l", fmt: (v) => (v && v !== "Always on" ? AH.fmtDate(v) : v) },
        { key: "sent", label: "Sent to", fmt: (v) => AH.num(v) }, { key: "delivered", label: "Delivered", fmt: (v) => AH.num(v) },
        { key: "open", label: "Open rate", fmt: (v) => (v == null ? "" : v.toFixed(1) + "%") }, { key: "click", label: "Click rate", fmt: (v) => (v == null ? "" : v.toFixed(2) + "%") },
        { key: "unsub", label: "Unsub. rate", fmt: (v) => (v == null ? "" : v.toFixed(2) + "%") },
        { key: "spam", label: "Spam complaints", fmt: (v) => (v == null ? "" : '<span class="' + (v >= 0.3 ? "neg" : "") + '">' + v.toFixed(2) + "%</span>") },
        { key: "orders", label: "Attributed orders", fmt: (v) => AH.num(v) }, { key: "rev", label: "Attributed revenue", fmt: (v) => AH.inr(v) }, { key: "rpd", label: "Revenue / delivered", fmt: (v) => AH.inr(v, 2) }
      ], rows, { sortKey: "rev" }));
      root.append(el("p", { class: "ah-note" }, "Open rates include machine opens from mail-privacy features, so they run high. Mailbox providers expect spam complaints to stay under 0.3%. Attributed revenue counts any order placed within 5 days after a customer opened (or clicked) the message, whatever else they saw in between."));
    }
    draw();
  };

  /* =====================================================================
     Keyword Explorer
     ===================================================================== */
  Tools.keywords = function (panel, w) {
    const st = { minVol: 0, maxKd: 100, pmin: 1, pmax: 100, intent: "", brand: true, q: "" };
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    const num = (label, key, ph) => el("label", { class: "sx-field" }, el("span", {}, label), el("input", { type: "number", class: "ah-num sx-small", value: st[key], placeholder: ph || "", onchange: (e) => { st[key] = Number(e.target.value) || 0; draw(); } }));
    const holder = el("div", {});
    function draw() {
      holder.innerHTML = "";
      const rows = w.keywords.filter((k) => k.vol >= st.minVol && k.kd <= st.maxKd && k.pos >= st.pmin && k.pos <= st.pmax && (!st.intent || k.intent === st.intent) && (st.brand || !k.brand) && (!st.q || k.kw.indexOf(st.q.toLowerCase()) >= 0))
        .map((k) => Object.assign({}, k, { chg: k.prev - k.pos }));
      holder.append(el("p", { class: "ah-note" }, rows.length + " of " + w.keywords.length + " tracked keywords"));
      holder.append(AH.ui.table([
        { key: "kw", label: "Keyword", align: "l" }, { key: "vol", label: "Monthly volume", fmt: (v) => AH.num(v) },
        { key: "pos", label: "Our position", fmt: (v) => v }, { key: "chg", label: "Change (30d)", fmt: (v) => '<span class="' + (v > 0 ? "pos" : v < 0 ? "neg" : "") + '">' + (v > 0 ? "▲ " + v : v < 0 ? "▼ " + -v : "–") + "</span>" },
        { key: "kd", label: "Difficulty (0-100)", fmt: (v) => v }, { key: "intent", label: "Intent", align: "l" }, { key: "url", label: "Ranking page", align: "l" },
        { key: "brand", label: "Branded", align: "l", fmt: (v) => (v ? "Yes" : "") }
      ], rows, { sortKey: "vol" }));
    }
    const intents = ["Informational", "Commercial", "Transactional", "Navigational", "Local"];
    root.append(el("div", { class: "sx-bar" },
      num("Min volume", "minVol"), num("Max difficulty", "maxKd"), num("Position from", "pmin"), num("Position to", "pmax"),
      select("Intent", [{ v: "", t: "Any" }].concat(intents.map((i) => ({ v: i, t: i }))), st.intent, (v) => { st.intent = v; draw(); }),
      el("label", { class: "sx-check" }, el("input", { type: "checkbox", checked: st.brand, onchange: (e) => { st.brand = e.target.checked; draw(); } }), "Include branded"),
      el("label", { class: "sx-field" }, el("span", {}, "Search"), el("input", { type: "search", class: "ah-num", oninput: (e) => { st.q = e.target.value; draw(); } })),
      el("button", { class: "ah-btn ghost", type: "button", onclick: () => AH.ui.csv("keywords.csv", w.keywords.map((k) => ({ keyword: k.kw, volume: k.vol, position: k.pos, difficulty: k.kd, intent: k.intent, url: k.url, branded: k.brand ? "yes" : "no" }))) }, "Export CSV")), holder);
    draw();
  };

  /* =====================================================================
     Store Orders (the source of truth for revenue)
     ===================================================================== */
  Tools.orders = function (panel, w) {
    const st = { from: w.start, to: w.last, cust: "", code: "", src: "", group: "none", q: "" };
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    const out = el("div", {});
    const codes = ["", "LAUNCH15", "CART10", "WELCOME10"], srcs = ["", "instagram", "email", "google", "referral"];
    function filtered() {
      return w.orders.filter((o) => o.date >= st.from && o.date <= st.to && (!st.cust || o.cust === st.cust) && (!st.code || (st.code === "none" ? !o.code : o.code === st.code)) && (!st.src || (st.src === "none" ? !o.utmSource : o.utmSource === st.src)) && (!st.q || o.id.toLowerCase().indexOf(st.q.toLowerCase()) >= 0));
    }
    function draw() {
      out.innerHTML = "";
      const list = filtered();
      const rev = list.reduce((a, o) => a + o.amt, 0), nw = list.filter((o) => o.cust === "New").length;
      out.append(el("div", { class: "sx-kpis" },
        [["Orders", AH.num(list.length)], ["Revenue (paid, after discounts)", AH.inr(rev)], ["Average order value", list.length ? AH.inr(rev / list.length) : "–"], ["New customers", list.length ? Math.round((nw / list.length) * 100) + "%" : "–"]]
          .map(([l, v]) => el("div", { class: "sx-kpi static" }, el("span", { class: "sx-kpi-l" }, l), el("span", { class: "sx-kpi-v" }, v)))));
      if (st.group === "none") {
        out.append(el("p", { class: "ah-note" }, "Showing the first 100 of " + AH.num(list.length) + " orders. Use Export CSV for all of them."));
        out.append(AH.ui.table([
          { key: "id", label: "Order", align: "l" }, { key: "date", label: "Date", align: "l", fmt: (v) => AH.fmtDate(v) }, { key: "cust", label: "Customer", align: "l" }, { key: "amt", label: "Total", fmt: (v) => AH.inr(v) },
          { key: "code", label: "Discount code", align: "l" }, { key: "dev", label: "Device", align: "l" }, { key: "utmSource", label: "utm_source", align: "l" }, { key: "utmCampaign", label: "utm_campaign", align: "l" }
        ], list.slice(0, 100), { sortKey: null }));
      } else {
        const key = { cust: (o) => o.cust, code: (o) => o.code || "(none)", src: (o) => o.utmSource || "(blank)", camp: (o) => o.utmCampaign || "(blank)", dev: (o) => o.dev, day: (o) => o.date }[st.group];
        const g = {};
        list.forEach((o) => { const k = key(o); const x = g[k] || (g[k] = { k, n: 0, rev: 0, nw: 0 }); x.n++; x.rev += o.amt; if (o.cust === "New") x.nw++; });
        const rows = Object.values(g).map((x) => ({ k: x.k, n: x.n, rev: x.rev, aov: x.rev / x.n, pn: (x.nw / x.n) * 100 }));
        out.append(AH.ui.table([{ key: "k", label: "Group", align: "l" }, { key: "n", label: "Orders", fmt: (v) => AH.num(v) }, { key: "rev", label: "Revenue", fmt: (v) => AH.inr(v) }, { key: "aov", label: "AOV", fmt: (v) => AH.inr(v) }, { key: "pn", label: "% new customers", fmt: (v) => v.toFixed(0) + "%" }], rows, { sortKey: "rev" }));
      }
    }
    root.append(el("div", { class: "sx-bar" },
      el("div", { class: "sx-range" }, el("input", { type: "date", class: "ah-date", value: st.from, min: w.start, max: w.last, "aria-label": "Start date", onchange: (e) => { if (e.target.value && e.target.value <= st.to) { st.from = e.target.value; draw(); } } }), el("span", {}, "to"),
        el("input", { type: "date", class: "ah-date", value: st.to, min: w.start, max: w.last, "aria-label": "End date", onchange: (e) => { if (e.target.value && e.target.value >= st.from) { st.to = e.target.value; draw(); } } })),
      select("Customer", [{ v: "", t: "All" }, "New", "Returning"], "", (v) => { st.cust = v; draw(); }),
      select("Discount code", [{ v: "", t: "Any" }, { v: "none", t: "No code" }].concat(codes.filter(Boolean).map((c) => ({ v: c, t: c }))), "", (v) => { st.code = v; draw(); }),
      select("utm_source", [{ v: "", t: "Any" }, { v: "none", t: "Blank" }].concat(srcs.filter(Boolean).map((c) => ({ v: c, t: c }))), "", (v) => { st.src = v; draw(); }),
      select("Group by", [{ v: "none", t: "No grouping (orders)" }, { v: "cust", t: "Customer type" }, { v: "code", t: "Discount code" }, { v: "src", t: "utm_source" }, { v: "camp", t: "utm_campaign" }, { v: "dev", t: "Device" }, { v: "day", t: "Day" }], "none", (v) => { st.group = v; draw(); }),
      el("button", { class: "ah-btn ghost", type: "button", onclick: () => AH.ui.csv("orders.csv", filtered().map((o) => ({ order_id: o.id, date: o.date, customer: o.cust, total: o.amt, discount_code: o.code, device: o.dev, utm_source: o.utmSource, utm_campaign: o.utmCampaign }))) }, "Export CSV")), out);
    draw();
  };
})();
