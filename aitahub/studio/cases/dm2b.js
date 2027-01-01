/* Case dm-2b · Where Do Shoppers Drop Off? (Level 2, funnel tool with a hidden payment problem). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr, fmtDate = AH.fmtDate;
  const K = ["s", "pv", "atc", "co", "ord"];
  const step = (a, i) => (a[K[i - 1]] ? a[K[i]] / a[K[i - 1]] : 0);
  AH.registerCase({
    id: "dm-2b",
    setup() {
      const w = AH.worldFunnel(3301, { step: "ord", dev: "Mobile", from: 42, to: null, factor: 0.5 });
      const A = (f) => AH.funnelAgg(w, f), all = A({});
      const cur = { from: AH.addDays(w.last, -13), to: w.last }, prev = { from: AH.addDays(w.last, -27), to: AH.addDays(w.last, -14) };
      const ac = A(cur), ap = A(prev);
      const lowest = [1, 2, 3, 4].map((i) => ({ i, r: step(all, i) })).sort((a, b) => a.r - b.r)[0].i;
      const worse = [1, 2, 3, 4].map((i) => ({ i, d: step(ac, i) / step(ap, i) })).sort((a, b) => a.d - b.d)[0].i;
      const incDate = AH.addDays(w.start, 42);
      const mob = (f) => A(Object.assign({ dev: "Mobile" }, f));
      const before = mob({ from: AH.addDays(incDate, -28), to: AH.addDays(incDate, -1) }), after = mob({ from: incDate, to: w.last });
      const lost = after.co * (before.ord / before.co - after.ord / after.co), aov = after.rev / after.ord;
      const devDrop = w.devs.map((d) => { const b = A({ dev: d, from: prev.from, to: prev.to }), c = A({ dev: d, from: cur.from, to: cur.to }); return { d, v: step(c, 4) / step(b, 4) }; }).sort((a, b) => a.v - b.v)[0].d;
      return { w, all, lowest, worse, incDate, cur, prev, lost, aov, lostRev: lost * aov, devDrop, orderRate: (all.ord / all.s) * 100, stageName: (i) => AH.funnelStages[i][1] };
    },
    brief() {
      return { from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "Sessions are steady but orders feel soft. Where are we losing people?",
        body: "<p>Hi,</p><p>Traffic looks fine but the order count seems to have slipped in the last couple of weeks. I want to know <b>where in the journey</b> shoppers are falling out, whether something changed recently, and what it has cost us.</p><p>The Funnel tool shows every step from visiting to ordering, by day, channel and device. Please work from there and tell me what to escalate.</p><p>Meera</p>" };
    },
    tools(x) { return [{ id: "funnel", label: "Funnel", icon: "🪣", render(p) { AH.Tools.funnel(p, x.w); } }]; },
    tasks: [
      { id: "t1", type: "number", skills: ["funnel-diagnosis"], prompt: "Over the <b>whole period</b> with no filters, what is the overall <b>order rate</b> (orders per 100 sessions)? Two decimals.",
        truth: (x) => x.orderRate, tol: { abs: 0.03 }, wrong: () => "Not within 0.03. Read the Order rate card with all dates, channels and devices selected.", hints: (x) => ["Leave every filter on All.", "The Order rate card shows it directly.", "About <b>" + x.orderRate.toFixed(2) + "</b>."], explain: (x) => "About " + x.orderRate.toFixed(2) + " orders per 100 sessions across the eight weeks." },
      { id: "t2", type: "choice", skills: ["funnel-diagnosis"], cols: true, prompt: "Over the whole period, which step of the funnel loses the <b>largest share</b> of the people who reach it (lowest “% of previous stage”)?",
        options: () => [1, 2, 3, 4].map((i) => ({ id: String(i), text: AH.funnelStages[i][1] + " (from the stage before)" })), correct: (x) => String(x.lowest), why: () => "Another step has a lower conversion. Compare “% of previous stage” down the table.",
        hints: () => ["Use the last column of the funnel table.", "Ignore the first row.", "Look for the smallest percentage."], explain: (x) => "“" + x.stageName(x.lowest) + "” is the leakiest step by design: most browsers don't add to cart. It is normal, and that is why you must compare periods, not stages in isolation." },
      { id: "t3", type: "choice", skills: ["funnel-diagnosis", "period-comparison"], cols: true, prompt: "Now compare the <b>last 14 days</b> with the <b>14 days before</b>. Which step got <b>noticeably worse</b> between the two periods?",
        options: () => [1, 2, 3, 4].map((i) => ({ id: String(i), text: AH.funnelStages[i][1] + " (from the stage before)" })), correct: (x) => String(x.worse), why: () => "That step looks similar in both periods. Set the dates to each window and compare the last column.",
        hints: (x) => ["Set the range to " + fmtDate(x.prev.from) + " to " + fmtDate(x.prev.to) + ", note the last column, then repeat for " + fmtDate(x.cur.from) + " to " + fmtDate(x.cur.to) + ".", "Three of the four steps barely move.", "It is near the end of the journey."], explain: (x) => "“" + x.stageName(x.worse) + "” fell sharply: " + (step(AH.funnelAgg(x.w, x.prev), x.worse) * 100).toFixed(0) + "% to " + (step(AH.funnelAgg(x.w, x.cur), x.worse) * 100).toFixed(0) + "% of the stage before." },
      { id: "t4", type: "choice", skills: ["funnel-diagnosis", "segmentation"], prompt: "Where is the problem concentrated?",
        options: (x) => [{ id: "Mobile", text: "Mobile only" }, { id: "Desktop", text: "Desktop only" }, { id: "both", text: "Both devices equally" }], correct: (x) => x.devDrop, why: () => "Apply the Device filter and compare the weakened step in both periods.",
        hints: () => ["Filter Device = Mobile, then Desktop, and compare the same two windows.", "One device barely moves.", "It is the device most people shop on."], explain: (x) => x.devDrop + " carries the drop. The other device's step is steady, so this is not a demand or pricing problem." },
      { id: "t5", type: "date", skills: ["anomaly-timing"], min: "2026-09-01", max: "2026-10-27", prompt: "Filter to the affected device, chart the affected step (“Order (% of checkouts)”) by day and find the <b>first day</b> the rate fell.",
        truth: (x) => x.incDate, tolDays: 1, hints: () => ["Use the Chart dropdown: “Order (% of checkouts)”.", "Look for a step change, not a slide.", "It happens in mid-October."], explain: (x) => "The rate falls on " + fmtDate(x.incDate) + " and stays down. A cliff on one date means a change was made: a release, a gateway change or a provider outage." },
      { id: "t6", type: "number", skills: ["funnel-diagnosis", "unit-economics"], prompt: "Estimate the <b>orders lost</b> on that device since that day: (checkouts started since the drop) × (the order rate in the 28 days <i>before</i> − the order rate since). Whole orders.",
        truth: (x) => x.lost, tol: { rel: 0.14 }, wrong: () => "Not within 14%. Use Device = affected, compare 28 days before the drop with the days since, and multiply the checkout count by the difference in rates.",
        hints: (x) => ["Step 1: rate before = orders ÷ checkouts over the 28 days before " + fmtDate(x.incDate) + ".", "Step 2: rate after over the days since. Then checkouts since × (before − after).", "About <b>" + Math.round(x.lost) + "</b> orders."], explain: (x) => "About " + Math.round(x.lost) + " orders never happened, though the shoppers had started checkout." },
      { id: "t7", type: "number", skills: ["unit-economics"], prefix: "₹", prompt: "Roughly how much <b>revenue</b> is that? Use the average order value on that device since the drop (revenue ÷ orders). Nearest lakh is fine.",
        truth: (x) => x.lostRev, tol: { rel: 0.16 }, wrong: () => "Not within 16%. Lost orders × average order value since the drop.", hints: () => ["AOV = Revenue ÷ Orders for the affected device since the drop.", "Multiply by your lost-orders figure.", "Around ₹1,000 per order."], explain: (x) => "About " + inr(x.lostRev) + " of revenue, still accruing every day it stays broken." },
      { id: "t8", type: "memo", skills: ["insight-memo", "funnel-diagnosis"], minWords: 60, rows: 8,
        prompt: "<b>Deliverable.</b> Write the escalation to Meera: what broke, where, since when, the cost, and the first action.",
        decision: { q: "What should happen first?", options: [
          { id: "a", text: "Escalate to engineering and the payment provider as a priority incident: the checkout-to-order step on the affected device has failed since the drop date. Fix or roll back, then add a daily alert on step conversion." },
          { id: "b", text: "Cut the ad budget: traffic quality has fallen." },
          { id: "c", text: "Run a discount to win shoppers back." },
          { id: "d", text: "Wait a week to see whether it recovers on its own." }], correct: () => "a" },
        rubric: (x) => [
          { id: "d", label: "Names the device (" + x.devDrop + ")", test: (t) => new RegExp(x.devDrop, "i").test(t) },
          { id: "s", label: "Names the step (checkout to order / payment)", test: (t) => /checkout|payment|order step|pay/i.test(t) },
          { id: "w", label: "Gives the start date", test: (t) => new RegExp(fmtDate(x.incDate).replace(" ", "\\s?") + "|" + x.incDate.slice(5).replace("-", "[-/]") + "|13\\s?Oct|Oct(ober)?\\s?13", "i").test(t) },
          { id: "c", label: "Quantifies the cost (orders or ₹)", test: (t) => /₹|lakh|\d{2,}\s?orders|orders/i.test(t) },
          { id: "a", label: "Proposes an action and prevention (alert / monitor)", test: (t) => /alert|monitor|roll ?back|escalat|fix|incident/i.test(t) }],
        model: (x) => "<p><i>Meera, the payment step is failing on " + x.devDrop + ": the share of checkouts that become orders roughly halved on " + fmtDate(x.incDate) + " and has stayed there, while every earlier step is normal. That has cost about " + Math.round(x.lost) + " orders, around " + inr(x.lostRev) + ". I'd escalate today as a priority incident to engineering and the payment provider, roll back the latest mobile checkout change if there was one, and add a daily alert on step conversion so we find the next one in a day, not two weeks.</i></p>" }
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>Compare step conversion, not just totals. Sessions looked fine because the break was deep in the funnel.</li><li>Always cut by device, channel and date. A problem in one cell of the table hides in the average.</li><li>In <i>The Checkout Crisis</i> you will put an ad bill next to a broken funnel.</li></ul>"; }
  });
})();
