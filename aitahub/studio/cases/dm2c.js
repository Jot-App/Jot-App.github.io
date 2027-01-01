/* Case dm-2c · Paid Says Yes, Analytics Says Maybe (Level 2, Ads Manager vs Web Analytics). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  AH.registerCase({
    id: "dm-2c",
    setup() {
      const w = AH.worldLaunch(1313);
      const a7 = AH.adsView(w, "7c1v"), a1 = AH.adsView(w, "1c"), a7c = AH.adsView(w, "7c");
      const sumP = (o, f) => Object.values(o).filter(f || (() => true)).reduce((a, c) => a + c.purch, 0);
      const sumV = (o) => Object.values(o).reduce((a, c) => a + c.value, 0);
      const adsPurch = sumP(a7), adsPro = sumP(a7, (c) => c.type === "Prospecting");
      const anSocial = w.orders.filter((o) => o.tracked && o.lastCh === "Paid Social").length;
      const spend = Object.values(a7).reduce((a, c) => a + c.spend, 0);
      const vtOnly = sumV(a7) - sumV(a7c);
      return { w, adsPurch, adsPro, anSocial, ratio: adsPurch / anSocial, p1: sumP(a1), cpa1: spend / sumP(a1), spend, vtOnly, viewShare: (vtOnly / sumV(a7)) * 100 };
    },
    brief() {
      return { from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "Ads Manager and Analytics can't both be right about paid social",
        body: "<p>Hi,</p><p>Ads Manager says our Instagram campaigns drove a lot of purchases. Web Analytics says far fewer orders came from Paid Social. My paid media agency says Analytics is undercounting. My analyst says Ads Manager is over-claiming.</p><p>Please measure the gap, explain it in plain language, and tell me which number I should use for cost per purchase.</p><p>Meera</p>" };
    },
    tools(x) {
      const w = x.w, view = { rows: w.anRows, start: w.start, last: w.last, N: w.N, dims: { ch: { label: "Channel (last non-direct click)", values: ["Organic Search", "Paid Social", "Email", "Referral", "Direct"] }, dev: { label: "Device", values: ["Mobile", "Desktop", "Tablet"] }, ut: { label: "User type", values: ["New", "Returning"] } } };
      return [{ id: "ads", label: "Ads Manager", icon: "📣", render(p) { AH.Tools.ads(p, w); } }, { id: "analytics", label: "Web Analytics", icon: "📈", render(p) { AH.Tools.analytics(p, view, { from: w.start, to: w.last, cmp: false, presets: [["Whole launch", 21], ["Last 7 days", 7]] }); } }];
    },
    tasks: [
      { id: "t1", type: "number", skills: ["attribution-windows"], prompt: "In <b>Ads Manager</b>, whole window, default attribution: how many <b>purchases</b> do all campaigns claim together?",
        truth: (x) => x.adsPurch, tol: { abs: 0 }, wrong: () => "Not quite. Read Purchases in the All campaigns row with the 7-day click + 1-day view setting.", hints: () => ["The last row of the table adds everything up.", "Keep the default attribution setting.", "Read the Purchases column."], explain: (x) => "Ads Manager claims " + AH.num(x.adsPurch) + " purchases." },
      { id: "t2", type: "number", skills: ["attribution-reconciliation"], prompt: "In <b>Web Analytics</b>, whole launch, how many <b>transactions</b> are credited to the <b>Paid Social</b> channel?",
        truth: (x) => x.anSocial, tol: { abs: 0 }, wrong: () => "Not quite. Set the range to the whole launch and read Transactions in the Paid Social row of the channel table.", hints: () => ["Pick “Whole launch” and read the channel table.", "Transactions, not Sessions.", "Look for the Paid Social row."], explain: (x) => "Analytics credits Paid Social with " + AH.num(x.anSocial) + " transactions." },
      { id: "t3", type: "number", skills: ["attribution-reconciliation"], prompt: "How many <b>times more</b> purchases does Ads Manager claim than Analytics credits to Paid Social? (Two decimals.)",
        truth: (x) => x.ratio, tol: { abs: 0.06 }, wrong: () => "Not within 0.06. Ads Manager purchases ÷ Analytics Paid Social transactions.", hints: () => ["Divide the first number by the second.", "Use your answers from the two previous steps.", "A bit over two."], explain: (x) => "Ads Manager claims " + x.ratio.toFixed(2) + "x what analytics credits to Paid Social. Some of the gap is legitimate, and some is not." },
      { id: "t4", type: "choice", skills: ["attribution-windows"], prompt: "What is the <b>main reason</b> the two tools differ?",
        options: () => [{ id: "a", text: "The ads platform credits itself for anyone who saw or clicked an ad in the past 7 days and then bought, even if they arrived later through email, search or direct. Analytics credits only the last click." }, { id: "b", text: "Analytics is broken and is missing most orders." }, { id: "c", text: "The ads platform is lying about its spend." }, { id: "d", text: "Paid Social orders are counted twice in Analytics." }], correct: () => "a",
        why: (v) => ({ b: "Analytics tracks most orders (the store total confirms it), just credited to other channels.", c: "Spend is billed, so it is reliable. The disputed part is the credit for purchases.", d: "Nothing suggests double counting in Analytics. The inflated side is the platform's own claim." }[v]),
        hints: () => ["Think about what each tool counts as 'driven by an ad'.", "One tool counts views and 7 days. The other counts a single last click.", "Statement a."], explain: () => "Different questions, different answers: 'who touched the customer' versus 'who got the last click'. Neither is the truth about incremental sales." },
      { id: "t5", type: "number", skills: ["attribution-windows"], prompt: "Switch Ads Manager to <b>1-day click</b>, the strictest setting. How many purchases do all campaigns claim now?",
        truth: (x) => x.p1, tol: { abs: 0 }, wrong: () => "Not quite. Change the Attribution setting to 1-day click and read Purchases in the All campaigns row.", hints: () => ["Use the Attribution setting dropdown.", "Read the All campaigns row.", "It falls a lot."], explain: (x) => "Under 1-day click the claim drops to " + AH.num(x.p1) + " purchases. The same ads, a different window, a very different answer." },
      { id: "t6", type: "number", skills: ["paid-efficiency"], prefix: "₹", prompt: "Using the strict 1-day-click purchases, what is the blended <b>cost per purchase</b> (total spend ÷ purchases)? Whole rupees.",
        truth: (x) => x.cpa1, tol: { rel: 0.015 }, wrong: () => "Not within 1.5%. Total amount spent ÷ purchases with 1-day click.", hints: () => ["The All campaigns row shows Cost / purchase.", "Keep the 1-day click setting.", "About ₹" + "… check the row."], explain: (x) => "About " + inr(x.cpa1) + " per purchase on the strict view, the more conservative base for a CPA target." },
      { id: "t7", type: "memo", skills: ["insight-memo", "attribution-windows"], minWords: 55, rows: 8,
        prompt: "<b>Deliverable.</b> Tell Meera which number to use and why, with the two purchase counts and the ratio.",
        decision: { q: "Which number should she use for cost per purchase?", options: [
          { id: "a", text: "Neither platform number is the truth. Use the strict (1-day click) view as a conservative baseline, compare it with analytics, and use a holdout test to measure real incrementality." },
          { id: "b", text: "Ads Manager, because the agency is the expert." },
          { id: "c", text: "Analytics only, because ads platforms always lie." },
          { id: "d", text: "Average the two." }], correct: () => "a" },
        rubric: (x) => [
          { id: "a", label: "Gives Ads Manager's claim (" + AH.num(x.adsPurch) + ")", test: (t) => new RegExp(String(x.adsPurch).replace(/(\d)(\d{3})$/, "$1,?$2")).test(t) },
          { id: "b", label: "Gives Analytics' figure (" + x.anSocial + ")", test: (t) => new RegExp("\\b" + x.anSocial + "\\b").test(t) },
          { id: "r", label: "Gives the ratio (about " + x.ratio.toFixed(1) + "x)", test: (t) => new RegExp("\\b" + x.ratio.toFixed(1).replace(".", "\\.") + "|" + Math.floor(x.ratio) + "\\.\\d").test(t) },
          { id: "w", label: "Explains the window / view-through / last-click difference", test: (t) => /window|view|last[- ]click|7[- ]day|1[- ]day|overlap|credit/i.test(t) },
          { id: "t", label: "Mentions incrementality or a holdout test", test: (t) => /incremental|holdout|hold-out|geo|lift|experiment|test/i.test(t) }],
        model: (x) => "<p><i>Meera, Ads Manager claims " + AH.num(x.adsPurch) + " purchases but Analytics credits only " + x.anSocial + " to Paid Social, a " + x.ratio.toFixed(1) + "x gap. The platform credits itself for anyone who clicked within 7 days or viewed within a day, even when they later bought via email, search or direct, while Analytics credits the last click only. On the strict 1-day-click view the cost per purchase is about " + inr(x.cpa1) + ", which I'd use as the conservative baseline, and I'd run a holdout test to learn how many of these purchases are truly incremental.</i></p>" }
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>An attribution number always comes with its rule. State the window whenever you quote it.</li><li>In <i>Launch Week</i> and <i>The Double Credit</i> you add email and store revenue and see how far the tools overclaim together.</li></ul>"; }
  });
})();
