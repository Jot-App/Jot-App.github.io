/* Case dm-3b · The Coupon Leak (Level 3, Store Orders, Email Studio and Ads). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  AH.registerCase({
    id: "dm-3b",
    setup() {
      const w = AH.worldLaunch(2222), O = w.orders, sum = (l) => l.reduce((a, o) => a + o.amt, 0);
      const by = (c) => O.filter((o) => o.code === c);
      const L = by("LAUNCH15"), C = by("CART10"), W = by("WELCOME10");
      const Lnon = L.filter((o) => o.utmSource && o.utmSource !== "email");
      const Wret = W.filter((o) => o.cust === "Returning");
      const give = (l, r) => sum(l) * (1 - r) / r;
      const totalGive = give(L, 0.85) + give(C, 0.9) + give(W, 0.9);
      const cartE = w.emailStats.find((e) => e.id === "E3");
      return { w, O, L, C, W, Wret, Lnon, totalGive, leakCost: give(Wret, 0.9), leakShare: (Wret.length / W.length) * 100, cartE, cartRatio: cartE.orders / C.length, totalRev: sum(O), pctRev: (totalGive / (sum(O) + totalGive)) * 100 };
    },
    brief() {
      return { from: "Priya Menon", title: "Finance Lead, Monsoon Roast",
        subject: "Discount codes are costing more than the marketing plan said",
        body: "<p>Hi,</p><p>We created three codes for the launch: <b>LAUNCH15</b> (for the email announcement), <b>CART10</b> (for the abandoned-cart email) and <b>WELCOME10</b> (for <i>first-time</i> customers only). Our margin is thinner than planned and I suspect the codes are reaching people they weren't meant for.</p><p>Please use Store Orders, Email Studio and Ads Manager to find out where each code leaked, what it cost, and what to change. I need numbers I can put in front of the CEO.</p><p>Priya</p>" };
    },
    tools(x) { return [{ id: "orders", label: "Store Orders", icon: "🧾", render(p) { AH.Tools.orders(p, x.w); } }, { id: "email", label: "Email Studio", icon: "✉️", render(p) { AH.Tools.email(p, x.w); } }, { id: "ads", label: "Ads Manager", icon: "📣", render(p) { AH.Tools.ads(p, x.w); } }]; },
    tasks: [
      { id: "t1", type: "number", skills: ["discount-analysis"], prompt: "In <b>Store Orders</b> (whole window), how many orders used <b>WELCOME10</b>, the code meant for first-time customers?",
        truth: (x) => x.W.length, tol: { abs: 0 }, wrong: () => "Not quite. Set Discount code = WELCOME10 and read the Orders card.", hints: () => ["Use the Discount code dropdown.", "Read Orders.", "Keep Customer on All."], explain: (x) => x.W.length + " orders used WELCOME10." },
      { id: "t2", type: "number", skills: ["discount-analysis"], prompt: "Of those, how many came from <b>Returning</b> customers, who were not supposed to be able to use it?",
        truth: (x) => x.Wret.length, tol: { abs: 0 }, wrong: () => "Not quite. Keep the WELCOME10 filter and set Customer to Returning.", hints: () => ["Add the Customer filter: Returning.", "Read the Orders card.", "Roughly a fifth to a third."], explain: (x) => x.Wret.length + " returning-customer orders (" + x.leakShare.toFixed(0) + "% of WELCOME10 use) got the new-customer discount." },
      { id: "t3", type: "number", skills: ["discount-analysis", "unit-economics"], prefix: "₹", prompt: "WELCOME10 is 10% off list (customers pay 90%). How many rupees of discount did those <b>returning-customer</b> orders receive? Nearest ₹100.",
        truth: (x) => x.leakCost, tol: { rel: 0.04 }, wrong: () => "Not within 4%. Paid revenue × 10 ÷ 90 for those orders.", hints: () => ["Read the Revenue card with WELCOME10 + Returning.", "List price = revenue ÷ 0.9. Discount = list − revenue.", "Revenue × 0.1 ÷ 0.9."], explain: (x) => inr(x.leakCost) + " went to customers who had already bought." },
      { id: "t4", type: "number", skills: ["discount-analysis"], prompt: "LAUNCH15 was meant for the email announcement. Of the LAUNCH15 orders whose <b>utm_source is not blank and not email</b> (instagram, google or referral), how many are there? (Add the three counts, or use Group by utm_source.)",
        truth: (x) => x.Lnon.length, tol: { abs: 0 }, wrong: () => "Not quite. Filter code to LAUNCH15 and group by utm_source. Add the instagram, google and referral rows.", hints: () => ["Group by: utm_source with Discount code = LAUNCH15.", "Ignore the email and blank rows.", "Sum the remaining rows."], explain: (x) => x.Lnon.length + " LAUNCH15 orders came through social, search or referral: the code was shared beyond the email list." },
      { id: "t5", type: "number", skills: ["email-attribution", "discount-analysis"], prompt: "In <b>Email Studio</b>, the Abandoned Cart flow gets credit for many orders. Compare it with the orders that <b>actually used CART10</b>. How many times more orders does Email Studio credit to it than used the code? (One decimal.)",
        truth: (x) => x.cartRatio, tol: { abs: 0.3 }, wrong: () => "Not within 0.3. Email Studio's Abandoned Cart attributed orders ÷ orders with code CART10.", hints: () => ["Read Attributed orders for the Abandoned Cart row.", "Count orders with CART10 in Store Orders.", "Divide."], explain: (x) => "Email Studio credits the cart email with " + x.cartE.orders + " orders; only " + x.C.length + " used its code (" + x.cartRatio.toFixed(1) + "x). Most credited orders would have happened anyway, or came without the code." },
      { id: "t6", type: "number", skills: ["unit-economics"], prefix: "₹", prompt: "Total discount given away across <b>all three codes</b> (LAUNCH15 is 15% off, the others 10%). Use each code's revenue and the same list-price logic. Nearest ₹1,000.",
        truth: (x) => x.totalGive, tol: { rel: 0.03 }, wrong: () => "Not within 3%. For each code: revenue × discount ÷ (1 − discount). Then add them.", hints: () => ["LAUNCH15: revenue × 0.15 ÷ 0.85. Others: revenue × 0.1 ÷ 0.9.", "Get each code's revenue from Store Orders.", "Add the three."], explain: (x) => inr(x.totalGive) + " in total, about " + x.pctRev.toFixed(1) + "% of list-price sales." },
      { id: "t7", type: "multi", skills: ["discount-analysis"], prompt: "Which changes would <b>reduce the leak</b> without killing the launch? Select all that apply.",
        options: () => [{ id: "a", text: "Make WELCOME10 valid only on a customer's first order (checked at checkout)" }, { id: "b", text: "Generate unique, single-use LAUNCH15 codes for each email recipient" }, { id: "c", text: "Raise every discount to 20% so it feels generous" }, { id: "d", text: "Stop printing the codes anywhere that is not the intended email" }, { id: "e", text: "Remove utm tracking so leaks can't be measured" }],
        correct: () => ["a", "b", "d"], hints: () => ["Think about eligibility checks and code sharing.", "Which options make leakage harder rather than bigger or invisible?", "a, b and d."], explain: () => "Eligibility checks, unique single-use codes and keeping codes inside their channel all narrow who can use a code. Bigger discounts and worse tracking make it worse." },
      { id: "t8", type: "memo", skills: ["insight-memo", "exec-recommendation"], minWords: 80, rows: 10,
        prompt: "<b>Deliverable.</b> Write the note to Priya: where the codes leaked, what it cost (with figures), and what to change.",
        decision: { q: "What is the right headline?", options: [
          { id: "a", text: "The codes are leaking to the wrong customers and channels. Enforce eligibility and use unique codes, and stop crediting the cart email for orders that never used its code." },
          { id: "b", text: "Discounting works, so add more codes." },
          { id: "c", text: "The leak is too small to matter." },
          { id: "d", text: "Stop discounting entirely." }], correct: () => "a" },
        rubric: (x) => [
          { id: "w", label: "Quantifies the WELCOME10 leak (" + x.Wret.length + " returning orders)", test: (t) => new RegExp("\\b" + x.Wret.length + "\\b").test(t) },
          { id: "c", label: "Gives a rupee cost for the leak or total discounts", test: (t) => /₹|lakh|rs\.?\s?[\d,]+/i.test(t) },
          { id: "l", label: "Says LAUNCH15 spread beyond email", test: (t) => /launch15[^.]{0,120}(instagram|social|search|google|referral|beyond|outside|shared)|(instagram|social|shared|beyond)[^.]{0,80}launch15/i.test(t) },
          { id: "e", label: "Challenges the cart email's credit", test: (t) => /cart[^.]{0,120}(credit|attribut|claim|over)/i.test(t) },
          { id: "f", label: "Recommends eligibility checks / unique codes", test: (t) => /unique|single[- ]use|eligib|first[- ]order|first[- ]time|validate/i.test(t) }],
        model: (x) => "<p><i>Priya, the codes leaked in three places. " + x.Wret.length + " of " + x.W.length + " WELCOME10 orders (" + x.leakShare.toFixed(0) + "%) came from returning customers, costing about " + inr(x.leakCost) + ". LAUNCH15, meant for the email announcement, was used on " + x.Lnon.length + " orders that arrived via social, search or referral, so it was shared beyond the list. And Email Studio credits the cart flow with " + x.cartE.orders + " orders while only " + x.C.length + " used CART10. In total about " + inr(x.totalGive) + " of discount went out. I'd make WELCOME10 first-order only, switch LAUNCH15 to unique single-use codes, and stop counting the cart email's credit without the code.</i></p>" }
    ],
    debrief() { return "<p><b>What a lead would do next:</b></p><ul><li>Check eligibility rules in the checkout itself, not in a policy document.</li><li>Measure a code against a no-code control to learn what it adds, beyond what it gives away.</li></ul>"; }
  });
})();
