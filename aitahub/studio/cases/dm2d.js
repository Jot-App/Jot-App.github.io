/* Case dm-2d · Who Comes Back? (Level 2, cohort retention by acquisition source). */
(function () {
  "use strict";
  const AH = window.AH;
  AH.registerCase({
    id: "dm-2d",
    setup() {
      const w = AH.worldCohorts(77), R = w.rows;
      const jan = (s) => R.find((r) => r.coh === "2026-01" && r.src === s);
      const m1 = (s) => (jan(s).buyers[1] / jan(s).n) * 100;
      const bestSrc = w.srcs.slice().sort((a, b) => m1(b) - m1(a))[0], worstSrc = w.srcs.slice().sort((a, b) => m1(a) - m1(b))[0];
      const eco = (s) => AH.cohortEcon(w, s, 6);
      const total = (s) => R.filter((r) => !s || r.src === s).reduce((a, r) => a + r.n, 0);
      return { w, jan, m1, bestSrc, worstSrc, eco, total, janAll: R.filter((r) => r.coh === "2026-01").reduce((a, r) => a + r.n, 0) };
    },
    brief() {
      return { from: "Aditya Rao", title: "CRM Manager, Monsoon Roast",
        subject: "We buy customers. Do they ever come back?",
        body: "<p>Hi,</p><p>We acquire customers from four sources: Paid Social, Paid Search, Organic Search and Influencers. Growth talks about 'new customers' as one number. I'd like to know whether customers from different sources behave differently <b>after the first order</b>.</p><p>The Cohorts tool shows, for each month's new customers, how many ordered again in later months. Please find out who comes back and who doesn't.</p><p>Aditya</p>" };
    },
    tools(x) { return [{ id: "cohorts", label: "Cohorts", icon: "🧬", render(p) { AH.Tools.cohorts(p, x.w); } }]; },
    tasks: [
      { id: "t1", type: "number", skills: ["cohort-retention"], prompt: "With <b>All</b> sources selected, how many customers made their first order in <b>January 2026</b>?",
        truth: (x) => x.janAll, tol: { abs: 0 }, wrong: () => "Not quite. Read Customers on the 2026-01 row with All sources selected.", hints: () => ["Look at the first row of the table.", "The Customers column.", "Make sure the source filter says All."], explain: (x) => AH.num(x.janAll) + " new customers in January, across all sources." },
      { id: "t2", type: "number", skills: ["cohort-retention"], prompt: "Select <b>Paid Social</b>. For the January 2026 cohort, what percentage ordered again in <b>month 1</b> (column M1)? One decimal.",
        truth: (x) => x.m1("Paid Social"), tol: { abs: 0.15 }, wrong: () => "Not within 0.15 points. Read the 2026-01 row, M1 column, with Paid Social selected.", hints: () => ["Use the Acquisition source dropdown.", "Read the M1 cell in the first row.", "Low single digits."], explain: (x) => "Only " + x.m1("Paid Social").toFixed(1) + "% of January's Paid Social customers bought again in the next month." },
      { id: "t3", type: "choice", skills: ["cohort-retention", "segmentation"], cols: true, prompt: "Compare the four sources. Which had the <b>highest month-1 repeat rate</b> in the January cohort?",
        options: (x) => x.w.srcs.map((s) => ({ id: s, text: s })), correct: (x) => x.bestSrc, why: () => "Another source is higher. Switch the filter through each source and read the 2026-01 M1 cell.", hints: () => ["Change the source filter four times.", "Read the same cell each time.", "It is not a paid channel."], explain: (x) => x.bestSrc + " leads at " + x.m1(x.bestSrc).toFixed(1) + "%, ahead of " + x.worstSrc + " at " + x.m1(x.worstSrc).toFixed(1) + "%." },
      { id: "t4", type: "number", skills: ["cohort-retention"], prompt: "In the table <i>Per customer, first 6 months</i>, what is the <b>repeat orders per customer</b> for <b>Paid Search</b>? (Two decimals.)",
        truth: (x) => x.eco("Paid Search").ordersAfter, tol: { abs: 0.015 }, wrong: () => "Not within 0.015. Read the Repeat orders per customer column on the Paid Search row.", hints: () => ["Scroll to the second table.", "Select All sources to see every row, or just Paid Search.", "Under one order."], explain: (x) => "A Paid Search customer places about " + x.eco("Paid Search").ordersAfter.toFixed(2) + " repeat orders in six months, against " + x.eco("Paid Social").ordersAfter.toFixed(2) + " for Paid Social." },
      { id: "t5", type: "number", skills: ["cohort-retention"], prompt: "How many customers in total were acquired from <b>Paid Social</b> across all nine monthly cohorts? (The Customers acquired card.)",
        truth: (x) => x.total("Paid Social"), tol: { abs: 0 }, wrong: () => "Not quite. Select Paid Social and read the Customers acquired card.", hints: () => ["Use the source dropdown.", "Read the first card.", "A five-figure number."], explain: (x) => AH.num(x.total("Paid Social")) + " customers, the biggest source by volume." },
      { id: "t6", type: "choice", skills: ["cohort-retention", "data-literacy"], prompt: "Why are the later cells blank for the newer cohorts (for example September 2026)?",
        options: () => [{ id: "a", text: "Those months have not happened yet: the data runs to December 2026, so September customers have only three months of history." }, { id: "b", text: "Nobody from those cohorts came back." }, { id: "c", text: "The data was deleted." }, { id: "d", text: "Repeat buying only starts after six months." }], correct: () => "a",
        why: () => "A blank is not a zero. It means 'not observed yet'.", hints: () => ["Look at the note under the table.", "The data ends in December 2026.", "Statement a."], explain: () => "Blank means not yet observed, not zero. Comparing a young cohort's short history with an old cohort's long history would be unfair." },
      { id: "t7", type: "memo", skills: ["insight-memo", "cohort-retention"], minWords: 50, rows: 7,
        prompt: "<b>Deliverable.</b> Tell Aditya who comes back and who doesn't, with two numbers, and where a retention campaign would help most.",
        decision: { q: "Where should a win-back or second-order campaign focus?", options: [
          { id: "a", text: "On the source with the biggest volume and weakest repeat rate, where many customers are acquired but few come back." },
          { id: "b", text: "On the source that already retains best, to make it even higher." },
          { id: "c", text: "On every source equally, without looking at the data." },
          { id: "d", text: "Nowhere: repeat rates are the same everywhere." }], correct: () => "a" },
        rubric: (x) => [
          { id: "w", label: "Names the weakest source (" + x.worstSrc + ")", test: (t) => new RegExp(x.worstSrc, "i").test(t) },
          { id: "b", label: "Names the strongest source (" + x.bestSrc + ")", test: (t) => new RegExp(x.bestSrc, "i").test(t) },
          { id: "n", label: "Gives repeat numbers (percent or orders per customer)", test: (t) => /\d+(\.\d+)?\s?%|\d\.\d+ (repeat )?orders/i.test(t) },
          { id: "c", label: "Recommends a campaign for the big, weak source", test: (t) => /campaign|win[- ]?back|second[- ]order|retention|onboard|email|offer/i.test(t) }],
        model: (x) => "<p><i>Aditya, customers do not behave alike: " + x.bestSrc + " customers come back most (" + x.m1(x.bestSrc).toFixed(1) + "% bought again in month 1 for January's cohort) and " + x.worstSrc + " customers least (" + x.m1(x.worstSrc).toFixed(1) + "%), with about " + x.eco(x.worstSrc).ordersAfter.toFixed(2) + " repeat orders per customer in six months for " + x.worstSrc + ". " + x.worstSrc + " is also the biggest source, so a second-order campaign (an email series and a timed offer) aimed there is where retention work pays most.</i></p>" }
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>Always compare cohorts at the same age. Blank cells are not zeros.</li><li>In <i>What's a Customer Worth?</i> you put acquisition cost next to these repeat patterns to judge each source.</li></ul>"; }
  });
})();
