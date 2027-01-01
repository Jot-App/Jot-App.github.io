/* Case dm-3c · The Double Credit (Level 3, how attribution rules inflate claims). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  const L = (v) => "₹ " + (v / 100000).toFixed(1) + " L";
  AH.registerCase({
    id: "dm-3c",
    setup() {
      const w = AH.worldLaunch(5150), T = AH.launchTruth(w);
      const a7 = AH.adsView(w, "7c1v"), a7c = AH.adsView(w, "7c"), a1 = AH.adsView(w, "1c");
      const V = (o) => Object.values(o).reduce((a, c) => a + c.value, 0);
      const vt = V(a7) - V(a7c);
      const emC = w.emailStats.reduce((a, e) => a + e.revenueClick, 0), emO = T.emailClaim;
      const strict = V(a1) + emC + T.anOther;
      return { w, T, vt, vtShare: (vt / V(a7)) * 100, emRatio: emO / emC, emC, emO, strict, strictOver: (strict / T.store - 1) * 100, loose: T.claimed, looseOver: T.overclaimPct, adsLoose: V(a7), ads1: V(a1) };
    },
    brief() {
      return { from: "Priya Menon", title: "Finance Lead, Monsoon Roast",
        subject: "Add up every tool's revenue and it's more than we banked. How bad is it, and which rule is to blame?",
        body: "<p>Hi,</p><p>Ads Manager, Email Studio and Analytics each report revenue 'they drove'. Added together they claim more than the store actually took. I don't want a fight between teams; I want to know <b>how much each attribution rule inflates the total</b>, and what a defensible version looks like.</p><p>You can change the attribution settings in Ads Manager and Email Studio. Please show me the loose total, the strict total and the truth.</p><p>Priya</p>" };
    },
    tools(x) {
      const w = x.w, view = { rows: w.anRows, start: w.start, last: w.last, N: w.N, dims: { ch: { label: "Channel (last non-direct click)", values: ["Organic Search", "Paid Social", "Email", "Referral", "Direct"] }, dev: { label: "Device", values: ["Mobile", "Desktop", "Tablet"] }, ut: { label: "User type", values: ["New", "Returning"] } } };
      return [{ id: "orders", label: "Store Orders", icon: "🧾", render(p) { AH.Tools.orders(p, w); } }, { id: "analytics", label: "Web Analytics", icon: "📈", render(p) { AH.Tools.analytics(p, view, { from: w.start, to: w.last, cmp: false, presets: [["Whole launch", 21], ["Last 7 days", 7]] }); } }, { id: "ads", label: "Ads Manager", icon: "📣", render(p) { AH.Tools.ads(p, w); } }, { id: "email", label: "Email Studio", icon: "✉️", render(p) { AH.Tools.email(p, w); } }];
    },
    tasks: [
      { id: "t1", type: "number", skills: ["attribution-reconciliation"], prefix: "₹", prompt: "Start with the truth. Total <b>store revenue</b> for the whole launch, from Store Orders. Rupees, no commas.",
        truth: (x) => x.T.store, tol: { rel: 0.0005 }, wrong: () => "Not quite. Read Revenue in Store Orders with every filter on All.", hints: (x) => ["Store Orders, no filters.", "The Revenue card.", "<b>" + inr(x.T.store) + "</b>."], explain: (x) => "The bank saw " + inr(x.T.store) + ". Every other figure is a claim." },
      { id: "t2", type: "number", skills: ["attribution-windows"], prefix: "₹", prompt: "In Ads Manager, how much purchase value is claimed <b>only through view-through</b>? That is (7-day click + 1-day view) minus (7-day click), all campaigns. Rupees, no commas.",
        truth: (x) => x.vt, tol: { rel: 0.003 }, wrong: () => "Not quite. Read Purchase value in All campaigns under both settings and subtract.", hints: () => ["Use the Attribution setting dropdown twice.", "Read Purchase value in the All campaigns row each time.", "Subtract the smaller from the larger."], explain: (x) => inr(x.vt) + " (" + x.vtShare.toFixed(0) + "% of the platform's claim) comes from people who only saw an ad." },
      { id: "t3", type: "number", skills: ["email-attribution"], prompt: "In Email Studio, compare the two attribution rules for <b>all sends</b>. How many times larger is the claim under “Opened or clicked within 5 days” than under “Clicked within 5 days”? (Two decimals.)",
        truth: (x) => x.emRatio, tol: { abs: 0.05 }, wrong: () => "Not within 0.05. Divide All sends attributed revenue (open or click) by All sends revenue (click only).", hints: () => ["Read the All sends total under each setting.", "Divide the bigger by the smaller.", "Between two and five."], explain: (x) => "Counting opens (including machine opens) multiplies the claim by " + x.emRatio.toFixed(2) + "." },
      { id: "t4", type: "number", skills: ["attribution-reconciliation"], prompt: "Build the <b>strict</b> total: Ads Manager (1-day click) purchase value + Email Studio (click only) revenue + Web Analytics revenue for the Organic Search, Direct and Referral channels. By what percentage does it exceed store revenue? (One decimal; it may be small or negative.)",
        truth: (x) => x.strictOver, tol: { abs: 1.5 }, wrong: () => "Not within 1.5 points. Add the three strict pieces, divide by store revenue, subtract 1.", hints: () => ["Ads at 1-day click, email at click only, Analytics channels excluding Paid Social and Email.", "Add them up and compare with store revenue.", "Around 0 to 10%."], explain: (x) => "The strict total is " + L(x.strict) + ", " + x.strictOver.toFixed(1) + "% against the store. Under the loose rules the same tools claim " + x.looseOver.toFixed(0) + "% too much." },
      { id: "t5", type: "choice", skills: ["attribution-reconciliation"], prompt: "Which statement is most accurate?",
        options: () => [{ id: "a", text: "Tools over-claim because each uses a generous rule (views, opens, long windows) and each credits the same order. Tightening the rules narrows the gap but doesn't prove what was incremental." }, { id: "b", text: "The tools are wrong and the store revenue is also unreliable." }, { id: "c", text: "Once the rules are strict, the channel numbers are the incremental truth." }, { id: "d", text: "Over-claiming happens only in ads platforms." }], correct: () => "a",
        why: (v) => ({ b: "Store revenue is the bank figure. It is the anchor.", c: "Strict rules reduce double counting but still measure credit, not incrementality.", d: "Email's open-based rule over-claims as well, as you saw." }[v]),
        hints: () => ["What did the strict rules change, and what didn't they change?", "Credit and causation are different.", "Statement a."], explain: () => "Strict attribution gets the books to add up. Whether a channel caused orders needs an experiment." },
      { id: "t6", type: "memo", skills: ["exec-recommendation", "attribution-reconciliation"], minWords: 90, rows: 10,
        prompt: "<b>Deliverable.</b> Write the reconciliation for Priya: store revenue, the loose total and its over-claim, the strict total, the biggest culprits and what to report from now on.",
        decision: { q: "What should finance report from now on?", options: [
          { id: "a", text: "Store revenue as the anchor, with each channel's claim shown under a strict rule, and incrementality tests for the big budget decisions." },
          { id: "b", text: "The sum of all platform claims." },
          { id: "c", text: "Only the platform with the highest claim." },
          { id: "d", text: "Ignore channel numbers entirely." }], correct: () => "a" },
        rubric: (x) => [
          { id: "s", label: "States store revenue (" + L(x.T.store) + ")", test: (t) => /4?\d(\.\d)?\s?(L|lakh|crore)|₹\s?[\d,]{7,}/i.test(t) || new RegExp(String(x.T.store).replace(/(\d)(\d{3})$/, "$1,?$2")).test(t) },
          { id: "o", label: "Gives the loose over-claim % (about " + x.looseOver.toFixed(0) + "%)", test: (t) => { const m = t.match(/\d+(\.\d+)?(?=\s?%)/g) || []; return m.some((n) => Math.abs(parseFloat(n) - x.looseOver) <= 6); } },
          { id: "v", label: "Names view-through or opens as a culprit", test: (t) => /view[- ]through|opens?|machine opens/i.test(t) },
          { id: "t", label: "Mentions the strict total or a strict rule", test: (t) => /strict|click only|1-day click|click-only/i.test(t) },
          { id: "i", label: "Mentions incrementality or testing", test: (t) => /incremental|holdout|test|experiment/i.test(t) }],
        model: (x) => "<p><i>Priya, store revenue was " + L(x.T.store) + ". Under the platforms' default rules the tools claim " + L(x.loose) + ", " + x.looseOver.toFixed(0) + "% too much. Two rules do most of the damage: view-through in Ads Manager (" + L(x.vt) + " claimed by people who only saw an ad) and open-based attribution in Email Studio, which is " + x.emRatio.toFixed(1) + "x the click-only figure. On strict rules (1-day click, email clicks, plus analytics' organic, direct and referral) the total is " + L(x.strict) + ", within " + Math.abs(x.strictOver).toFixed(0) + "% of the store. I'd report store revenue as the anchor, show channels on the strict rule, and use incrementality tests for big budget moves.</i></p>" }
    ],
    debrief() { return "<p><b>What a lead would do next:</b></p><ul><li>Set one company-wide attribution rule and put it in the dashboard footer.</li><li>Ask each platform for holdout or lift studies, and run your own.</li></ul>"; }
  });
})();
