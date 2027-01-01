/* Case dm-1e · Did the Discount Code Pay? (Level 1, Store Orders only). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  AH.registerCase({
    id: "dm-1e",
    setup() {
      const w = AH.worldLaunch(512), O = w.orders;
      const by = (c) => O.filter((o) => o.code === c), sum = (l) => l.reduce((a, o) => a + o.amt, 0);
      const L = by("LAUNCH15"), none = O.filter((o) => !o.code);
      const codes = ["LAUNCH15", "CART10", "WELCOME10"].map((c) => ({ c, n: by(c).length })).sort((a, b) => b.n - a.n);
      const cost = sum(L) * (0.15 / 0.85);
      return { w, O, L, none, sum, codes, cost, aovL: sum(L) / L.length, aovN: sum(none) / none.length, newShareL: (L.filter((o) => o.cust === "New").length / L.length) * 100, newShareN: (none.filter((o) => o.cust === "New").length / none.length) * 100 };
    },
    brief() {
      return { from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "LAUNCH15 cost us margin. Was it worth it?",
        body: "<p>Hi,</p><p>For the Cold Brew launch we gave 15% off with the code <b>LAUNCH15</b>. Finance now asks whether the discount actually brought in extra customers or just gave money to people who would have bought anyway.</p><p>Everything I need is in Store Orders. Please work out how many orders used the code, what they were worth compared with orders without one, whether it pulled in new customers, and what the discount cost us in rupees.</p><p>Meera</p>" };
    },
    tools(x) { return [{ id: "orders", label: "Store Orders", icon: "🧾", render(p) { AH.Tools.orders(p, x.w); } }]; },
    tasks: [
      { id: "t1", type: "number", skills: ["discount-analysis"], prompt: "In <b>Store Orders</b>, filter the discount code to <b>LAUNCH15</b> (whole window). How many orders used it?",
        truth: (x) => x.L.length, tol: { abs: 0 }, wrong: () => "Not quite. Set Discount code to LAUNCH15 and read the Orders card.",
        hints: (x) => ["Use the Discount code dropdown.", "Read the Orders card, not the table length.", "<b>" + x.L.length + "</b>."], explain: (x) => x.L.length + " orders used LAUNCH15, about " + ((x.L.length / x.O.length) * 100).toFixed(0) + "% of all orders." },
      { id: "t2", type: "number", skills: ["discount-analysis"], prefix: "₹", prompt: "What was the <b>average order value</b> of orders that used LAUNCH15? (Whole rupees.)",
        truth: (x) => x.aovL, tol: { abs: 3 }, wrong: () => "Not within ₹3. With the LAUNCH15 filter on, read the Average order value card.",
        hints: (x) => ["The AOV card updates with the filter.", "AOV is revenue divided by orders.", "About <b>" + inr(x.aovL) + "</b>."], explain: (x) => "LAUNCH15 orders average " + inr(x.aovL) + ", measured after the discount." },
      { id: "t3", type: "number", skills: ["discount-analysis"], prefix: "₹", prompt: "And the average order value of orders with <b>no code</b> at all?",
        truth: (x) => x.aovN, tol: { abs: 3 }, wrong: () => "Not within ₹3. Choose “No code” in the Discount code dropdown.",
        hints: (x) => ["Choose “No code”.", "Read the Average order value card.", "About <b>" + inr(x.aovN) + "</b>."], explain: (x) => "Orders without a code average " + inr(x.aovN) + ". Since LAUNCH15 orders are paid after a 15% discount, compare carefully: the basket before discount is larger than it looks." },
      { id: "t4", type: "number", skills: ["discount-analysis", "order-analysis"], prompt: "What percentage of <b>LAUNCH15 orders came from new customers</b>? (Nearest whole %.)",
        truth: (x) => x.newShareL, tol: { abs: 1.5 }, wrong: () => "Not within 1.5 points. Use the “New customers” card with the LAUNCH15 filter on.",
        hints: (x) => ["Filter to LAUNCH15 and read the New customers card.", "Compare it with all orders (about " + ((x.O.filter((o) => o.cust === "New").length / x.O.length) * 100).toFixed(0) + "% are new).", "About <b>" + x.newShareL.toFixed(0) + "%</b>."], explain: (x) => x.newShareL.toFixed(0) + "% of LAUNCH15 orders were new customers, against " + x.newShareN.toFixed(0) + "% of orders without a code. A code that mostly rewards existing customers is a margin giveaway." },
      { id: "t5", type: "number", skills: ["discount-analysis", "unit-economics"], prefix: "₹", prompt: "LAUNCH15 takes 15% off the <i>list</i> price, so revenue recorded is 85% of list. How many rupees of <b>discount</b> did LAUNCH15 give away in total? (Nearest thousand is fine.)",
        truth: (x) => x.cost, tol: { rel: 0.03 }, wrong: () => "Not within 3%. Paid revenue × 15 ÷ 85 gives the discount given.",
        hints: () => ["Revenue paid is 85% of list, so list = revenue ÷ 0.85.", "Discount = list − revenue = revenue × 0.15 ÷ 0.85.", "Take the LAUNCH15 revenue from the Revenue card."], explain: (x) => "About " + inr(x.cost) + " of discount, or " + inr(x.cost / x.L.length) + " per coded order." },
      { id: "t6", type: "choice", skills: ["discount-analysis"], cols: true, prompt: "Which of the three codes was used on the <b>most orders</b>?",
        options: () => ["LAUNCH15", "CART10", "WELCOME10"].map((c) => ({ id: c, text: c })), correct: (x) => x.codes[0].c, why: () => "Another code was used more often. Group by Discount code.",
        hints: () => ["Use Group by: Discount code.", "Compare the Orders column.", "Look for the biggest number."], explain: (x) => x.codes.map((c) => c.c + " " + c.n).join(", ") + " orders." },
      { id: "t7", type: "memo", skills: ["insight-memo", "discount-analysis"], minWords: 50, rows: 7,
        prompt: "<b>Deliverable.</b> Tell Meera whether LAUNCH15 was worth it. Choose your stance, then in 3–5 sentences give the order count, the discount cost, and who it reached.",
        decision: { q: "What is the fairest verdict?", options: [
          { id: "a", text: "Unproven and expensive: it gave away real margin, and only a minority of coded orders were new customers. Next time, limit it to first-time buyers or to one channel and test it against a no-code control." },
          { id: "b", text: "A clear success because orders with the code exist." },
          { id: "c", text: "Harmless, because a discount always increases total revenue." },
          { id: "d", text: "Fine as is: the AOV of coded orders is lower, so it must be working." }], correct: () => "a" },
        rubric: (x) => [
          { id: "n", label: "Gives the number of coded orders (" + x.L.length + ")", test: (t) => new RegExp("\\b" + x.L.length + "\\b").test(t) },
          { id: "c", label: "Gives the discount cost in rupees", test: (t) => /₹\s?[\d,]+|lakh|rs\.?\s?[\d,]+/i.test(t) },
          { id: "w", label: "Says who it reached (new vs existing customers)", test: (t) => /new customer|existing|returning|first[- ]time/i.test(t) },
          { id: "t", label: "Proposes a test or a restriction", test: (t) => /control|test|restrict|limit|first[- ]time|only (for|to)/i.test(t) }],
        model: (x) => "<p><i>Meera, " + x.L.length + " orders used LAUNCH15 and the 15% discount cost about " + inr(x.cost) + ". Only " + x.newShareL.toFixed(0) + "% of those orders came from new customers, so most of the money went to people who already knew us. I'd call it unproven: next time limit it to first-time buyers and run it against a no-code control so we can see what it really adds.</i></p>" }
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>A discount's cost is what you gave away on orders that would have happened anyway. Only a control group can tell you that number.</li><li>In <i>The Coupon Leak</i> you will find codes reaching the wrong customers.</li></ul>"; }
  });
})();
