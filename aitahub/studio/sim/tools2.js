/* Studio tools for the funnel and cohort worlds, plus a small finance sheet. */
(function () {
  "use strict";
  const AH = window.AH, el = AH.el, T = AH.Tools;

  T.funnel = function (panel, w, cfg) {
    cfg = cfg || {};
    const st = { from: w.start, to: w.last, ch: "", dev: "", metric: "ord" };
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    const out = el("div", {});
    const M = { ord: ["Orders", (v) => AH.num(v)], s: ["Sessions", (v) => AH.num(v)], cr: ["Order rate (per 100 sessions)", (v) => v.toFixed(2)], pv: ["Viewed product (% of sessions)", (v) => v.toFixed(1) + "%"], atc: ["Add to cart (% of product views)", (v) => v.toFixed(1) + "%"], co: ["Checkout start (% of carts)", (v) => v.toFixed(1) + "%"], pay: ["Order (% of checkouts)", (v) => v.toFixed(1) + "%"] };
    function val(a, m) {
      if (m === "ord") return a.ord; if (m === "s") return a.s;
      if (m === "cr") return a.s ? (a.ord / a.s) * 100 : 0;
      if (m === "pv") return a.s ? (a.pv / a.s) * 100 : 0;
      if (m === "atc") return a.pv ? (a.atc / a.pv) * 100 : 0;
      if (m === "co") return a.atc ? (a.co / a.atc) * 100 : 0;
      return a.co ? (a.ord / a.co) * 100 : 0;
    }
    function draw() {
      out.innerHTML = "";
      const f = { from: st.from, to: st.to, ch: st.ch, dev: st.dev }, a = AH.funnelAgg(w, f);
      const kp = [["Sessions", AH.num(a.s)], ["Orders", AH.num(a.ord)], ["Order rate", (a.s ? (a.ord / a.s) * 100 : 0).toFixed(2) + " per 100 sessions"], ["Revenue", AH.inr(a.rev)]];
      if (!st.dev && (!st.ch || st.ch === "Paid Search" || st.ch === "Paid Social")) kp.push(["Ad spend (paid channels)", AH.inr(a.spend)]);
      out.append(el("div", { class: "sx-kpis" }, kp.map(([l, v]) => el("div", { class: "sx-kpi static" }, el("span", { class: "sx-kpi-l" }, l), el("span", { class: "sx-kpi-v" }, v)))));
      /* funnel table */
      const keys = AH.funnelStages.map((x) => x[0]);
      const rows = AH.funnelStages.map(([k, lab], i) => ({ stage: lab, n: a[k], pct: a.s ? (a[k] / a.s) * 100 : 0, step: i === 0 ? null : a[keys[i - 1]] ? (a[k] / a[keys[i - 1]]) * 100 : 0 }));
      out.append(AH.ui.table([{ key: "stage", label: "Stage", align: "l" }, { key: "n", label: "Count", fmt: (v) => AH.num(v) }, { key: "pct", label: "% of sessions", fmt: (v) => v.toFixed(1) + "%" }, { key: "step", label: "% of previous stage", fmt: (v) => (v == null ? "–" : v.toFixed(1) + "%") }], rows, { sortKey: null }));
      /* daily chart */
      const days = []; for (let d = w.rows[0].d; d <= w.N - 1; d++) { const dt = AH.addDays(w.start, d); if (dt >= st.from && dt <= st.to) days.push(dt); }
      const colors = T._line ? ["#5F49E7", "#EB9439", "#1F9D6B"] : [];
      const series = (st.dev ? [st.dev] : ["Mobile", "Desktop"]).map((dv, i) => ({ name: dv, color: colors[i], data: days.map((dt) => val(AH.funnelAgg(w, { from: dt, to: dt, ch: st.ch, dev: dv }), st.metric)) }));
      out.append(el("h4", { class: "sx-h" }, M[st.metric][0] + " by day"));
      out.append(T._line({ labels: days.map((d) => AH.fmtDate(d)), series, yFmt: M[st.metric][1], title: M[st.metric][0] }));
    }
    const sel = T._select;
    root.append(el("div", { class: "sx-bar" },
      el("div", { class: "sx-range" }, el("input", { type: "date", class: "ah-date", value: st.from, min: w.start, max: w.last, "aria-label": "Start date", onchange: (e) => { if (e.target.value && e.target.value <= st.to) { st.from = e.target.value; draw(); } } }), el("span", {}, "to"),
        el("input", { type: "date", class: "ah-date", value: st.to, min: w.start, max: w.last, "aria-label": "End date", onchange: (e) => { if (e.target.value && e.target.value >= st.from) { st.to = e.target.value; draw(); } } })),
      sel("Channel", [{ v: "", t: "All channels" }].concat(w.chans.map((c) => ({ v: c, t: c }))), "", (v) => { st.ch = v; draw(); }),
      sel("Device", [{ v: "", t: "All devices" }].concat(w.devs.map((c) => ({ v: c, t: c }))), "", (v) => { st.dev = v; draw(); }),
      sel("Chart", Object.keys(M).map((k) => ({ v: k, t: M[k][0] })), "ord", (v) => { st.metric = v; draw(); })), out);
    draw();
  };

  T.cohorts = function (panel, w) {
    const st = { src: "All", view: "ret" };
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    const out = el("div", {});
    const cols = []; for (let m = 0; m <= w.maxM - 2; m++) cols.push(m);
    function draw() {
      out.innerHTML = "";
      const rs = w.rows.filter((r) => st.src === "All" || r.src === st.src);
      const byC = {}; rs.forEach((r) => { const c = byC[r.coh] || (byC[r.coh] = { coh: r.coh, n: 0, buyers: [], spend: 0 }); c.n += r.n; c.spend += r.n * r.cac; r.buyers.forEach((b, i) => { c.buyers[i] = (c.buyers[i] || 0) + b; }); });
      const list = w.months.map((m) => byC[m]).filter(Boolean);
      const totN = list.reduce((a, c) => a + c.n, 0), blended = list.reduce((a, c) => a + c.spend, 0) / totN;
      out.append(el("div", { class: "sx-kpis" }, [["Customers acquired", AH.num(totN)], ["Avg. acquisition cost (CAC)", AH.inr(blended)], ["Gross margin on sales", Math.round(w.margin * 100) + "%"], ["Data runs to", "Dec 2026"]].map(([l, v]) => el("div", { class: "sx-kpi static" }, el("span", { class: "sx-kpi-l" }, l), el("span", { class: "sx-kpi-v" }, v)))));
      const tbl = el("table", { class: "ah-tbl sx-heat" });
      tbl.append(el("thead", {}, el("tr", {}, [el("th", { class: "l" }, "First-order month"), el("th", {}, "Customers"), el("th", {}, "CAC")].concat(cols.map((m) => el("th", {}, m === 0 ? "M0" : "M" + m))))));
      const tb = el("tbody", {});
      list.forEach((c) => {
        const tr = el("tr", {}, [el("td", { class: "l" }, c.coh), el("td", {}, AH.num(c.n)), el("td", {}, AH.inr(c.spend / c.n))]);
        cols.forEach((m) => {
          if (c.buyers[m] == null) { tr.append(el("td", { class: "sx-na" }, "")); return; }
          const p = (c.buyers[m] / c.n) * 100;
          const td = el("td", { style: m === 0 ? "" : "background:rgba(95,73,231," + Math.min(0.75, p / 16).toFixed(2) + ");color:" + (p / 16 > 0.4 ? "#fff" : "inherit") }, p.toFixed(1) + "%");
          tr.append(td);
        });
        tb.append(tr);
      });
      tbl.append(tb);
      out.append(el("p", { class: "ah-note" }, "Each cell is the share of that month's new customers who ordered again in month M (M0 is their first order). Blank cells are months that have not happened yet."), el("div", { class: "sx-scroll" }, tbl));
      /* unit economics, for customers with at least 6 months of history */
      const srcs = st.src === "All" ? w.srcs : [st.src];
      const econ = srcs.map((s) => { const e = AH.cohortEcon(w, s, 6); return { src: s, n: e.n, first: e.first, ord: e.ordersAfter, rev: e.first + e.rep, cac: e.cac }; });
      out.append(el("h4", { class: "sx-h" }, "Per customer, first 6 months (cohorts with 6+ months of data only)"),
        AH.ui.table([{ key: "src", label: "Source", align: "l" }, { key: "n", label: "Customers", fmt: (v) => AH.num(v) }, { key: "first", label: "Avg. first order", fmt: (v) => AH.inr(v) }, { key: "ord", label: "Repeat orders per customer", fmt: (v) => v.toFixed(2) }, { key: "rev", label: "Revenue per customer (6 mo)", fmt: (v) => AH.inr(v) }, { key: "cac", label: "CAC", fmt: (v) => AH.inr(v) }], econ, { sortKey: null }));
    }
    root.append(el("div", { class: "sx-bar" }, T._select("Acquisition source", ["All"].concat(w.srcs), "All", (v) => { st.src = v; draw(); })), out);
    draw();
  };

  /* Free-form notes panel: threads, release notes, policies. */
  T.note = function (panel, html) { const root = el("div", { class: "sx-tool sx-note" }); root.innerHTML = html; panel.append(root); };

  /* Finance sheet: plain, read-only figures. rows = [[label, value, note]] */
  T.sheet = function (panel, o) {
    const root = el("div", { class: "sx-tool" }); panel.append(root);
    root.append(el("h3", {}, o.title));
    if (o.intro) root.append(el("p", {}, o.intro));
    root.append(AH.ui.table([{ key: "a", label: "Item", align: "l" }, { key: "b", label: "Value", align: "l" }, { key: "c", label: "Note", align: "l" }], o.rows.map((r) => ({ a: r[0], b: r[1], c: r[2] || "" })), { sortKey: null }));
    if (o.foot) root.append(el("p", { class: "ah-note" }, o.foot));
  };
})();
