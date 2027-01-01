/* Case dm-4b · The Checkout Crisis (Level 4, funnel plus ad spend plus release notes plus finance). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr, fmtDate = AH.fmtDate;
  const K = ["s", "pv", "atc", "co", "ord"];
  const rate = (a, k) => (a.s ? a[k] / a.s : 0);
  AH.registerCase({
    id: "dm-4b",
    setup() {
      const w = AH.worldFunnel(8080, { step: "atc", ch: "Paid Social", from: 30, to: 44, factor: 0.45 });
      const A = (f) => AH.funnelAgg(w, f), PS = (f) => A(Object.assign({ ch: "Paid Social" }, f));
      const start = AH.addDays(w.start, 30), fixed = AH.addDays(w.start, 45), endBad = AH.addDays(w.start, 44);
      const base = PS({ from: AH.addDays(start, -28), to: AH.addDays(start, -1) }), during = PS({ from: start, to: endBad });
      const rb = base.ord / base.s, rd = during.ord / during.s;
      const lost = (rb - rd) * during.s, aov = during.rev / during.ord, contrib = aov * 0.53 - 70;
      /* which channel's add-to-cart step fell most between the two windows */
      const chDrop = w.chans.map((c) => { const b = A({ ch: c, from: AH.addDays(start, -14), to: AH.addDays(start, -1) }), d = A({ ch: c, from: start, to: endBad }); return { c, v: d.atc / d.pv / (b.atc / b.pv) }; }).sort((a, b) => a.v - b.v)[0].c;
      const devDrops = w.devs.map((dv) => { const b = PS({ dev: dv, from: AH.addDays(start, -14), to: AH.addDays(start, -1) }), d = PS({ dev: dv, from: start, to: endBad }); return d.atc / d.pv / (b.atc / b.pv); });
      return { w, start, fixed, endBad, during, base, lost, aov, lostContrib: lost * contrib, spend: during.spend, wasted: during.spend * (1 - rd / rb), chDrop, both: Math.abs(devDrops[0] - devDrops[1]) < 0.12 };
    },
    brief() {
      return { from: "Karan Mehta", title: "COO, Monsoon Roast",
        subject: "Post-mortem: Paid Social looked fine in the dashboards for two weeks. What did it cost us?",
        body: "<p>Hi,</p><p>Our Paid Social ads kept running, clicks looked normal, yet order numbers from that channel were poor for a fortnight before someone noticed. I need a proper post-mortem for Monday: <b>what broke, when, for whom, how long it ran, what we paid for traffic that couldn't convert, and what profit we lost</b>.</p><p>Use the Funnel tool, the release thread and the finance sheet. I also want to know what we should change so we find the next one in a day.</p><p>Karan</p>" };
    },
    tools(x) {
      return [
        { id: "funnel", label: "Funnel", icon: "🪣", render(p) { AH.Tools.funnel(p, x.w); } },
        { id: "thread", label: "Release thread", icon: "✎", render(p) { AH.Tools.note(p, "<h3>#eng-releases</h3><p><b>Sep 30, 18:10 (web team):</b> Released landing-page template v3 for the social campaigns. New layout for the product block. 🎉</p><p><b>Oct 6 (paid media agency):</b> Click-through and CPC on Paid Social are stable. Nothing to report.</p><p><b>Oct 15, 23:40 (web team):</b> Hotfix shipped: the add-to-cart button was hidden below the fold on the v3 template for visitors arriving from social. Reverted the product block.</p>"); } },
        { id: "finance", label: "Finance sheet", icon: "₹", render(p) { AH.Tools.sheet(p, { title: "Unit economics", intro: "Use these for every profit figure in the post-mortem.", rows: [["Cost of goods", "45% of sales"], ["Payment fees", "2% of sales"], ["Shipping and packing", "₹ 70 per order"], ["Contribution per order", "Order value × 53% − ₹ 70", "Use the average order value for the channel and period"], ["Ad contract", "Pay-as-you-go", "No refunds for broken destinations"]] }); } }
      ];
    },
    tasks: [
      { id: "t1", type: "date", skills: ["anomaly-timing", "incident-response"], min: "2026-09-01", max: "2026-10-27", prompt: "Filter to <b>Paid Social</b>, chart <b>Add to cart (% of product views)</b> and find the <b>first day</b> it fell sharply.",
        truth: (x) => x.start, tolDays: 1, hints: () => ["Set Channel = Paid Social and the Chart dropdown to Add to cart.", "Look for a cliff, not a slide.", "It is right at the start of October."], explain: (x) => "The rate collapses on " + fmtDate(x.start) + ", the day after the template v3 release in the thread." },
      { id: "t2", type: "date", skills: ["anomaly-timing", "incident-response"], min: "2026-09-01", max: "2026-10-27", prompt: "On which date was the rate <b>back to normal</b> (the first good day)?",
        truth: (x) => x.fixed, tolDays: 1, hints: () => ["Same chart, later in the month.", "The thread mentions a hotfix.", "About two weeks after the drop."], explain: (x) => "Back to normal on " + fmtDate(x.fixed) + ", after the hotfix. The problem lasted " + (AH.daysBetween(x.start, x.endBad) + 1) + " days." },
      { id: "t3", type: "choice", skills: ["funnel-diagnosis"], cols: true, prompt: "Which channel was affected?",
        options: (x) => x.w.chans.map((c) => ({ id: c, text: c })), correct: (x) => x.chDrop, why: () => "Compare each channel's add-to-cart step before and during the incident.", hints: () => ["Change the Channel filter and compare the two windows.", "Only one channel falls.", "It matches the template note in the thread."], explain: (x) => x.chDrop + " is the only channel with the cliff. The release affected only the social landing pages." },
      { id: "t4", type: "choice", skills: ["funnel-diagnosis", "segmentation"], prompt: "Was it limited to one device?",
        options: () => [{ id: "both", text: "No, both mobile and desktop visitors were affected." }, { id: "Mobile", text: "Mobile only" }, { id: "Desktop", text: "Desktop only" }], correct: (x) => (x.both ? "both" : "Mobile"), why: () => "Compare the add-to-cart step for each device, for Paid Social, before and during.", hints: () => ["Filter Paid Social, then Device = Mobile and Desktop.", "Compare the same two windows.", "Both fall."], explain: () => "Both devices dropped, which points to the page template, not a device-specific bug." },
      { id: "t5", type: "number", skills: ["incident-response", "unit-economics"], prefix: "₹", prompt: "How much did the business <b>spend on Paid Social ads</b> during the affected days (from the first bad day to the last bad day, inclusive)? Rupees, no commas.",
        truth: (x) => x.spend, tol: { rel: 0.004 }, wrong: () => "Not quite. Channel = Paid Social, dates from the first bad day to the last bad day. Read the Ad spend card.", hints: () => ["Set both date pickers.", "Read Ad spend (paid channels).", "<b>" + "a bit over two lakh</b>."], explain: (x) => inr(x.spend) + " was spent on traffic that landed on a broken page." },
      { id: "t6", type: "number", skills: ["incident-response", "funnel-diagnosis"], prompt: "How many <b>orders were lost</b> on Paid Social? Compare orders per session in the 28 days <i>before</i> the drop with the affected days, then apply the difference to the affected days' sessions. Whole orders.",
        truth: (x) => x.lost, tol: { rel: 0.14 }, wrong: () => "Not within 14%. (orders ÷ sessions before − orders ÷ sessions during) × sessions during, for Paid Social.", hints: () => ["Rate before: orders ÷ sessions over the 28 days before the drop.", "Rate during: the same for the affected days.", "Lost = (before − during) × sessions during."], explain: (x) => "About " + Math.round(x.lost) + " orders never happened." },
      { id: "t7", type: "number", skills: ["incident-response", "unit-economics"], prefix: "₹", prompt: "How much of that ad spend was <b>wasted</b>, meaning it bought visits that couldn't convert? Waste = spend × (1 − rate during ÷ rate before). Nearest thousand.",
        truth: (x) => x.wasted, tol: { rel: 0.15 }, wrong: () => "Not within 15%. Spend × (1 − order rate during ÷ order rate before).", hints: () => ["Use the two order rates from the last step.", "The ratio during ÷ before is below one.", "Multiply 1 minus that ratio by spend."], explain: (x) => "About " + inr(x.wasted) + " of the ad bill bought nothing." },
      { id: "t8", type: "number", skills: ["incident-response", "unit-economics"], prefix: "₹", prompt: "Using the Finance sheet (contribution per order = order value × 53% − ₹70, with the channel's average order value during the affected days), how much <b>contribution</b> did the lost orders cost? Nearest thousand.",
        truth: (x) => x.lostContrib, tol: { rel: 0.16 }, wrong: () => "Not within 16%. Lost orders × (AOV × 0.53 − 70).", hints: () => ["AOV = Revenue ÷ Orders for Paid Social during the affected days.", "Contribution per order = AOV × 0.53 − 70.", "Multiply by your lost orders."], explain: (x) => "About " + inr(x.lostContrib) + " of profit contribution was lost, on top of the wasted spend." },
      { id: "t9", type: "memo", skills: ["exec-recommendation", "incident-response"], minWords: 100, rows: 11,
        prompt: "<b>Deliverable: the post-mortem for Karan.</b> What broke and when, who was affected, what it cost (orders, wasted spend, contribution), why nobody noticed, and the changes you recommend.",
        decision: { q: "What is the right core recommendation?", options: [
          { id: "a", text: "Add funnel-step alerts and a rule that pauses paid campaigns when their landing conversion falls sharply; require a checkout and landing test before releases that touch paid pages; and ask the web team to share releases with marketing." },
          { id: "b", text: "Reduce the social budget for good." },
          { id: "c", text: "Ask the ad platform to refund the spend." },
          { id: "d", text: "Nothing: it was fixed." }], correct: () => "a" },
        rubric: (x) => [
          { id: "d", label: "Gives the dates", test: (t) => /1\s?Oct|Oct(ober)?\s?1\b|2026-10-01/i.test(t) && /1[56]\s?Oct|Oct(ober)?\s?1[56]|hotfix|fixed/i.test(t) },
          { id: "s", label: "Says only Paid Social / the template was affected", test: (t) => /paid social|social/i.test(t) && /template|landing|add[- ]to[- ]cart|button/i.test(t) },
          { id: "q", label: "Quantifies the cost (orders, wasted spend or contribution in ₹)", test: (t) => /₹|lakh/i.test(t) && /order/i.test(t) },
          { id: "w", label: "Explains why it was missed (clicks looked fine)", test: (t) => /click|ctr|cpc|stable|looked (fine|normal)|nobody|no one|not (monitor|watch)/i.test(t) },
          { id: "p", label: "Proposes prevention (alerts, pause rule, release checks)", test: (t) => /alert|pause|monitor|release|test|checklist|guardrail/i.test(t) }],
        model: (x) => "<p><i>Karan, on " + fmtDate(x.start) + ", the day after landing-page template v3 shipped, the add-to-cart step for Paid Social traffic collapsed on both devices, and it stayed broken until the hotfix on " + fmtDate(x.fixed) + ". Other channels were fine. The damage: about " + Math.round(x.lost) + " lost orders, " + inr(x.wasted) + " of the " + inr(x.spend) + " ad spend wasted, and about " + inr(x.lostContrib) + " of contribution lost. Nobody noticed because the ad platform's clicks and CPC stayed normal and nobody watched the step after the click. I recommend funnel-step alerts by channel, an automatic pause rule for paid campaigns when landing conversion drops sharply, and a pre-release check on any page that receives paid traffic.</i></p>" }
    ],
    debrief() { return "<p><b>What a lead would do next:</b></p><ul><li>Put the funnel step rates on the daily dashboard by channel and device, with an alert threshold.</li><li>Make 'does this change touch paid landing pages?' a release checklist item.</li><li>Ask the platform about invalid-traffic credits, but don't count on refunds.</li></ul>"; }
  });
})();
