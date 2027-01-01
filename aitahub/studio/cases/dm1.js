/* Case dm-1 · The Traffic Dip (Level 1, Web Analytics only). All answers are computed from the seeded data. */
(function () {
  "use strict";
  const AH = window.AH, el = AH.el;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const n0 = (v) => AH.num(Math.abs(v));
  const pc = (v, d) => Math.abs(v).toFixed(d == null ? 1 : d) + "%";

  function dateRegex(iso) {
    const day = String(+iso.slice(8)), mm = iso.slice(5, 7), mon = MON[+mm - 1];
    return new RegExp("(\\b" + day + "(st|nd|rd|th)?\\s*(of\\s*)?" + mon + ")|(" + mon + "[a-z]*\\.?\\s*" + day + "\\b)|(\\b" + day + "[\\/\\-.]" + mm + "\\b)|" + iso, "i");
  }

  AH.registerCase({
    id: "dm-1",
    setup() {
      const w = AH.worldTraffic(2026), m = w.meta, A = (f) => AH.aggregate(w.rows, f);
      const cur = m.cur, prev = m.prev;
      const chs = w.dims.ch.values.map((ch) => { const c = A({ from: cur.from, to: cur.to, ch }).s, p = A({ from: prev.from, to: prev.to, ch }).s; return { ch, c, p, d: c - p }; });
      const worst = chs.slice().sort((a, b) => a.d - b.d)[0];
      const within = (key, vals) => vals.map((v) => { const f = { ch: worst.ch, [key]: v }; return { v, d: A(Object.assign({ from: cur.from, to: cur.to }, f)).s - A(Object.assign({ from: prev.from, to: prev.to }, f)).s }; }).sort((a, b) => a.d - b.d)[0].v;
      const dev = within("dev", w.dims.dev.values), pg = within("pg", w.dims.pg.values);
      const tc = A({ from: cur.from, to: cur.to }), tp = A({ from: prev.from, to: prev.to });
      const ps = chs.find((x) => x.ch === "Paid Social"), em = chs.find((x) => x.ch === "Email");
      return { w, cur, prev, chs, worst, dev, pg, dropDate: m.dropDate, revPct: (tc.r / tp.r - 1) * 100, sessPct: (tc.s / tp.s - 1) * 100, chPct: (worst.c / worst.p - 1) * 100, ps, em };
    },

    brief(x) {
      return {
        from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "Sessions look soft. Am I about to get a phone call from Karthik?",
        body: "<p>Hi,</p><p>The dashboard says traffic is down this fortnight and our founder has already asked me about it twice. I have a call at 4 pm and need to know three things:</p><ul><li>Did traffic really fall, and <b>what fell</b>?</li><li>Where and <b>when</b> did it start?</li><li>Should we worry about <b>revenue</b>?</li></ul><p>Use the Web Analytics tool on the right. Compare <b>the last 14 days</b> (15–28 Nov) with <b>the 14 days before</b> (1–14 Nov). Work through the checkpoints, then write me a short note I can forward.</p><p>Thanks,<br>Meera</p>"
      };
    },

    tools(x) {
      return [{ id: "analytics", label: "Web Analytics", icon: "📈", render(panel) { AH.Tools.analytics(panel, x.w, {}); } }];
    },

    tasks: [
      {
        id: "t1", type: "choice", skills: ["period-comparison"], cols: true,
        prompt: "Compare <b>the last 14 days</b> with <b>the 14 days before</b>. Which channel <b>lost the most sessions</b> (in absolute numbers)?",
        options: (x) => x.w.dims.ch.values.map((v) => ({ id: v, text: v })),
        correct: (x) => x.worst.ch,
        hints: (x) => ["Use the “Last 14 days” preset with “Compare to previous period” ticked, then break the table down by Channel.", "Read the <b>Δ sessions</b> column (a number), not Δ %. A tiny channel can fall by a big percentage and still matter little.", "<b>" + x.worst.ch + "</b> lost " + n0(x.worst.d) + " sessions."],
        why: (v, x) => v === "Referral" ? "Referral fell by a large-looking percentage, but it is a small channel, so it lost far fewer sessions than the channel we want." : v === "Paid Social" || v === "Email" ? v + " actually grew over this period. Look at the sign in the Δ sessions column." : "Check the Δ sessions column: that channel did lose sessions, but another lost clearly more.",
        explain: (x) => x.worst.ch + " went from " + n0(x.worst.p) + " to " + n0(x.worst.c) + " sessions. Paid Social and Email grew, which is why the total fell by only " + pc(x.sessPct) + "."
      },
      {
        id: "t2", type: "number", skills: ["period-comparison"], suffix: "% fall",
        prompt: "By what percentage did sessions from <b>that channel</b> fall between the two periods? Enter the size of the fall as a positive number (for example 12.5).",
        truth: (x) => Math.abs(x.chPct), accept: (v, x) => AH.near(Math.abs(v), Math.abs(x.chPct), { abs: 1 }),
        wrong: () => "Not within a point of the real figure. Use the Δ % column for that channel, with the two 14-day ranges set exactly.",
        hints: (x) => ["The Δ % column in the channel table already shows it. Make sure both ranges are exactly 14 days.", "Δ % = (this period ÷ previous period − 1). Use the sessions for that one channel only.", "About <b>" + pc(x.chPct) + "</b>."],
        explain: (x) => "Right: a " + pc(x.chPct) + " fall in one channel."
      },
      {
        id: "t3", type: "choice", skills: ["segmentation"],
        prompt: "Stay on that channel: filter Channel in the tool. Which <b>device</b> accounts for most of the lost sessions?",
        options: (x) => x.w.dims.dev.values.map((v) => ({ id: v, text: v })),
        correct: (x) => x.dev,
        hints: (x) => ["Set the Channel filter, then change “Breakdown by” to Device.", "Compare the Δ sessions column across the three devices.", "<b>" + x.dev + "</b>."],
        why: () => "That device lost far fewer sessions in this channel. Compare the Δ sessions values.",
        explain: (x) => x.dev + " carries almost all of the loss."
      },
      {
        id: "t4", type: "choice", skills: ["segmentation"], cols: true,
        prompt: "With the channel and device filters both on, which <b>landing page group</b> explains the loss?",
        options: (x) => x.w.dims.pg.values.map((v) => ({ id: v, text: v })),
        correct: (x) => x.pg,
        hints: (x) => ["Add the device filter, then change “Breakdown by” to Landing page group.", "One group should lose a large share and the others almost nothing.", "<b>" + x.pg + "</b>."],
        why: () => "That group barely moved for this segment. Look for the row with the big negative Δ sessions.",
        explain: (x) => "All of the loss sits in " + x.pg + " on " + x.dev.toLowerCase() + ". That is a narrow, specific problem rather than a general decline."
      },
      {
        id: "t5", type: "date", skills: ["anomaly-timing"], min: "2026-10-01", max: "2026-11-28",
        prompt: "Filter to that channel, device <b>and</b> landing page group, and set the range to the last 28 days. On which <b>date</b> did sessions drop?",
        truth: (x) => x.dropDate, tolDays: 1,
        hints: (x) => ["Show the Sessions chart for this segment only. Look for a step change, not a slow slide.", "Group by Day and hover the line around the middle of the period. Ignore the normal weekend wobble.", "The drop begins on <b>" + AH.fmtDate(x.dropDate) + "</b>."],
        explain: (x) => "Sessions fall off a cliff on " + AH.fmtDate(x.dropDate) + ". A step change on one date usually points to a site change, a release, or an indexing or rendering problem, not seasonality."
      },
      {
        id: "t6", type: "number", skills: ["traffic-vs-revenue"], suffix: "% change",
        prompt: "Clear all filters. What happened to <b>total revenue</b> between the two 14-day periods? Enter the % change (use a minus sign for a fall).",
        truth: (x) => x.revPct, tol: { abs: 0.6 },
        wrong: () => "Not within 0.6 points. Clear every filter, set the two 14-day ranges exactly, and read the Revenue Δ from the totals row.",
        hints: (x) => ["Clear the filters, set “Last 14 days” with compare on, and look at the Revenue KPI card.", "The KPI card shows the change versus the previous period.", "About <b>" + (x.revPct >= 0 ? "+" : "−") + pc(x.revPct, 1) + "</b>."],
        explain: (x) => "Revenue moved " + (x.revPct >= 0 ? "+" : "−") + pc(x.revPct) + " while sessions moved −" + pc(x.sessPct) + ". Traffic and revenue do not always move together."
      },
      {
        id: "t7", type: "choice", skills: ["traffic-vs-revenue"],
        prompt: "Which statement is <b>best supported</b> by what you found?",
        options: [
          { id: "a", text: "Revenue is collapsing along with traffic. This is an emergency." },
          { id: "b", text: "Most lost visits were mobile readers of blog and guide pages arriving from organic search. They rarely buy, and other channels grew, so revenue held up. The content problem still needs fixing." },
          { id: "c", text: "Paid Social took visits away from organic search, which caused the drop." },
          { id: "d", text: "Tracking broke on one date, so none of this data can be trusted." }
        ],
        correct: () => "b",
        why: (v) => ({ a: "Revenue did not fall with traffic. Re-check the revenue change you calculated.", c: "Paid Social grew, but nothing in the data links it to the organic loss. The loss is confined to one segment and starts on one date.", d: "Only one segment dropped. Other segments, and revenue, look normal, so tracking as a whole did not break." }[v]),
        hints: () => ["Rule out statements that your own numbers contradict: revenue, and the segment-only nature of the drop.", "The best answer is specific about who, where and what it means for revenue.", "Statement <b>b</b> is the one the data supports."],
        explain: (x) => "Correct. Lost blog traffic converts at a fraction of the rate of product or offer traffic, so revenue (" + (x.revPct >= 0 ? "+" : "−") + pc(x.revPct) + ") barely noticed. But blog readers often become later buyers, so it should not be ignored."
      },
      {
        id: "t8", type: "memo", skills: ["insight-memo"], minWords: 60, rows: 9,
        prompt: "<b>Deliverable.</b> Write the note Meera can forward to Karthik. Choose the first action you recommend, then write 3–5 sentences: what fell, where, since when, what it means for revenue, and what happens next.",
        decision: {
          q: "What should happen first?",
          options: [
            { id: "a", text: "Audit how mobile blog and guide pages render and get indexed around the drop date (templates, robots, Search Console, releases), then decide on fixes." },
            { id: "b", text: "Raise Paid Search spend to replace the lost sessions." },
            { id: "c", text: "Pause Paid Social until organic traffic recovers." },
            { id: "d", text: "Do nothing. Revenue is fine, so traffic does not matter." }
          ],
          correct: () => "a"
        },
        rubric: (x) => [
          { id: "ch", label: "Names the channel that fell (organic search)", test: (t) => /organic/i.test(t) },
          { id: "dev", label: "Names the device (" + x.dev.toLowerCase() + ")", test: (t) => new RegExp(x.dev, "i").test(t) },
          { id: "pg", label: "Names the page type (blog or guides)", test: (t) => /blog|guide/i.test(t) },
          { id: "dt", label: "Gives the date it started", test: (t) => dateRegex(x.dropDate).test(t) },
          { id: "pct", label: "Quantifies the fall with a % figure", test: (t) => /\d+(\.\d+)?\s?%/.test(t) },
          { id: "rev", label: "Says what it means for revenue", test: (t) => /revenue/i.test(t) }
        ],
        model: (x) => "<p><i>Hi Karthik, total sessions were down " + pc(x.sessPct) + " over the last two weeks, but revenue moved " + (x.revPct >= 0 ? "+" : "−") + pc(x.revPct) + ". The fall is confined to organic search on " + x.dev.toLowerCase() + ", on blog and guide pages, and it began on " + AH.fmtDate(x.dropDate) + ". Organic sessions are down " + pc(x.chPct) + " overall. Those visits convert at a very low rate and paid social and email grew, which is why revenue held. The step change on one date suggests a site or indexing problem, so next I will check what shipped that day and look at Search Console for those pages. I will report back by Friday.</i></p>"
      }
    ],

    debrief(x) {
      return "<p><b>What a senior analyst would also check:</b></p><ul><li>Search Console: impressions, clicks and average position for the blog templates on " + AH.fmtDate(x.dropDate) + ".</li><li>The release log: what shipped on or just before that date?</li><li>Assisted conversions: do blog readers buy later through another channel? If so, revenue will sag with a delay.</li></ul>";
    }
  });
})();
