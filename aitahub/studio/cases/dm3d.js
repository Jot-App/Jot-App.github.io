/* Case dm-3d · What's a Customer Worth? (Level 3, cohorts plus acquisition cost). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  AH.registerCase({
    id: "dm-3d",
    setup() {
      const w = AH.worldCohorts(404), e = (s) => AH.cohortEcon(w, s, 6);
      const ps = e("Paid Social"), pse = e("Paid Search"), org = e("Organic Search"), inf = e("Influencer");
      const better = ps.ltvCac > pse.ltvCac ? "Paid Social" : "Paid Search";
      return { w, e, ps, pse, org, inf, better, worse: better === "Paid Social" ? "Paid Search" : "Paid Social", rev: (s) => e(s).first + e(s).rep };
    },
    brief() {
      return { from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "Paid Social is our cheapest paid channel. Why does finance keep asking about Paid Search?",
        body: "<p>Hi,</p><p>The dashboard says Paid Social buys a customer for ₹500-odd and Paid Search for ₹600-odd, so naturally I keep feeding Paid Social. Priya says that's the wrong comparison: what matters is what a customer is <b>worth</b> once they've repeated, not what they cost on day one.</p><p>The Cohorts tool has acquisition cost, first orders and repeat buying for every source. Please work out each source's 6-month gross profit per customer against its CAC, and tell me where the next rupee should go.</p><p>Meera</p>" };
    },
    tools(x) { return [{ id: "cohorts", label: "Cohorts", icon: "🧬", render(p) { AH.Tools.cohorts(p, x.w); } }]; },
    tasks: [
      { id: "t1", type: "number", skills: ["ltv-cac"], prefix: "₹", prompt: "In the <i>Per customer, first 6 months</i> table, what is the <b>CAC</b> for <b>Paid Social</b>? (Whole rupees.)",
        truth: (x) => x.ps.cac, tol: { abs: 2 }, wrong: () => "Not within ₹2. Read the CAC column on the Paid Social row of the second table.", hints: () => ["Select Paid Social or All sources.", "Second table, CAC column.", "Around five hundred rupees."], explain: (x) => "Paid Social CAC is " + inr(x.ps.cac) + ", against " + inr(x.pse.cac) + " for Paid Search." },
      { id: "t2", type: "number", skills: ["ltv-cac"], prefix: "₹", prompt: "What is <b>revenue per customer over 6 months</b> for <b>Paid Search</b>? (Whole rupees.)",
        truth: (x) => x.rev("Paid Search"), tol: { abs: 6 }, wrong: () => "Not within ₹6. Read Revenue per customer (6 mo) on the Paid Search row.", hints: () => ["The second table.", "Revenue per customer (6 mo).", "More than ₹1,000."], explain: (x) => "A Paid Search customer brings " + inr(x.rev("Paid Search")) + " in six months, including the first order." },
      { id: "t3", type: "number", skills: ["ltv-cac", "unit-economics"], prefix: "₹", prompt: "Gross margin on sales is <b>55%</b> (shown at the top of the tool). What is the <b>gross profit per customer over 6 months</b> for Paid Search? (Whole rupees.)",
        truth: (x) => x.pse.gp, tol: { abs: 5 }, wrong: () => "Not within ₹5. Revenue per customer × 0.55.", hints: () => ["Use your previous answer.", "Gross profit = revenue × margin.", "Multiply by 0.55."], explain: (x) => "Gross profit per Paid Search customer: " + inr(x.pse.gp) + "." },
      { id: "t4", type: "number", skills: ["ltv-cac"], prompt: "Compute the <b>LTV:CAC ratio</b> for <b>Paid Social</b>: 6-month gross profit per customer ÷ CAC. (Two decimals.)",
        truth: (x) => x.ps.ltvCac, tol: { abs: 0.04 }, wrong: () => "Not within 0.04. (Revenue per customer × 0.55) ÷ CAC for Paid Social.", hints: () => ["Revenue per customer for Paid Social is on its row.", "Multiply by 0.55, divide by CAC.", "A little above 1."], explain: (x) => "Paid Social returns " + x.ps.ltvCac.toFixed(2) + " of gross profit per rupee of CAC in six months, so barely above break-even." },
      { id: "t5", type: "choice", skills: ["ltv-cac", "channel-mix"], prompt: "Between the two paid sources, which has the <b>better LTV:CAC</b> after six months?",
        options: () => [{ id: "Paid Social", text: "Paid Social" }, { id: "Paid Search", text: "Paid Search" }], correct: (x) => x.better, why: () => "Compute the ratio for both. The cheaper one isn't necessarily the better one.", hints: () => ["You have Paid Social's ratio already.", "Compute Paid Search's the same way.", "Compare."], explain: (x) => x.better + " returns " + x.e(x.better).ltvCac.toFixed(2) + " vs " + x.e(x.worse).ltvCac.toFixed(2) + " for " + x.worse + ". Repeat buying closes the price gap." },
      { id: "t6", type: "number", skills: ["ltv-cac", "unit-economics"], prefix: "₹", prompt: "For Paid Social, how much <b>gross profit is left per customer after paying for acquisition</b> over 6 months (gross profit − CAC)? A negative number is a loss.",
        truth: (x) => x.ps.gp - x.ps.cac, tol: { abs: 7 }, wrong: () => "Not within ₹7. 6-month gross profit per customer minus CAC.", hints: () => ["Use your gross profit for Paid Social.", "Subtract CAC.", "Small, close to zero."], explain: (x) => "Left per customer: " + inr(x.ps.gp - x.ps.cac) + ". Hardly worth scaling, and every rupee of ad cost is upfront." },
      { id: "t7", type: "memo", skills: ["insight-memo", "channel-mix"], minWords: 70, rows: 9,
        prompt: "<b>Deliverable.</b> Advise Meera where the next rupee should go, using LTV:CAC for at least three sources, and be clear about the limits of the data.",
        decision: { q: "What is the right recommendation?", options: [
          { id: "a", text: "Shift a measured share of budget from the weaker paid source to the stronger one, protect Organic and Influencer, add a second-order campaign for the weakest-retaining source, and re-check as newer cohorts mature." },
          { id: "b", text: "Put everything in the cheapest CAC channel." },
          { id: "c", text: "Cut all paid spending because LTV:CAC is near 1." },
          { id: "d", text: "Ignore repeat buying, since first orders pay for acquisition." }], correct: () => "a" },
        rubric: (x) => [
          { id: "r", label: "Gives LTV:CAC for Paid Social (" + x.ps.ltvCac.toFixed(2) + ")", test: (t) => new RegExp(x.ps.ltvCac.toFixed(2).replace(".", "\\.") + "|" + x.ps.ltvCac.toFixed(1).replace(".", "\\.")).test(t) },
          { id: "s", label: "Gives LTV:CAC for Paid Search (" + x.pse.ltvCac.toFixed(2) + ")", test: (t) => new RegExp(x.pse.ltvCac.toFixed(2).replace(".", "\\.") + "|" + x.pse.ltvCac.toFixed(1).replace(".", "\\.")).test(t) },
          { id: "o", label: "Mentions Organic or Influencer", test: (t) => /organic|influencer/i.test(t) },
          { id: "a", label: "Recommends shifting budget / a campaign", test: (t) => /shift|move|reallocat|increase|second[- ]order|retention|campaign/i.test(t) },
          { id: "l", label: "States a limit (6 months only, younger cohorts, scale)", test: (t) => /6[- ]month|six|younger|newer|mature|scale|diminish|limit|assum/i.test(t) }],
        model: (x) => "<p><i>Meera, on a six-month view " + x.better + " beats " + x.worse + ": LTV:CAC is " + x.e(x.better).ltvCac.toFixed(2) + " against " + x.e(x.worse).ltvCac.toFixed(2) + ", because its customers come back more even though each costs more to acquire. Organic (" + x.org.ltvCac.toFixed(1) + ") and Influencer (" + x.inf.ltvCac.toFixed(1) + ") are stronger still, but hard to scale with money. I'd shift a measured share of budget from " + x.worse + " to " + x.better + ", run a second-order email campaign for " + x.worse + " customers, and re-check as newer cohorts mature. Limits: only six months of history, and returns usually diminish as spend grows.</i></p>" }
    ],
    debrief() { return "<p><b>What a lead would do next:</b></p><ul><li>Project 12-month value with a retention curve rather than waiting for data, and state the assumptions.</li><li>Test the budget move in steps, and watch whether CAC rises as spend grows.</li></ul>"; }
  });
})();
