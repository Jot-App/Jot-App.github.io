/* Case dm-4 · The Quarter-End Budget Fight (Level 4, five tools plus a finance sheet). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  const L = (v) => "₹ " + (v / 100000).toFixed(1) + " L";
  const FEE = 0.02, COGS = 0.45, SHIP = 70;
  AH.registerCase({
    id: "dm-4",
    setup() {
      const w = AH.worldLaunch(31415), T = AH.launchTruth(w), O = w.orders;
      const rev = T.store, n = O.length, cm = rev * (1 - COGS - FEE) - SHIP * n;
      const newC = O.filter((o) => o.cust === "New").length;
      const ads = AH.adsView(w, "7c1v"), list = Object.values(ads), spend = T.spend;
      const cur = {}; w.campaigns.forEach((c) => (cur[c.id] = c.spend));
      const retCur = cur.R1 + cur.R2, proCur = cur.P1 + cur.P2 + cur.P3 + cur.P4;
      const b = T.bestNewCpaId;
      const plan = { R1: 80000, R2: 35000, SEO: 50000, EML: 35000 };
      plan[b] = Math.round((cur[b] * 1.3) / 1000) * 1000;
      const pros = ["P1", "P2", "P3", "P4"], rest = w.budgetNext - 200000 - plan[b], others = pros.filter((id) => id !== b), oc = others.reduce((a, id) => a + cur[id], 0);
      others.forEach((id) => (plan[id] = Math.round(((cur[id] / oc) * rest) / 1000) * 1000));
      plan[others[0]] += w.budgetNext - Object.values(plan).reduce((a, v) => a + v, 0);
      return { w, T, rev, n, cm, cmPerOrder: cm / n, newC, cac: spend / newC, profit: cm - spend, spend, cur, retCur, proCur, best: b, plan, list };
    },
    brief() {
      return { from: "Karan Mehta", title: "COO, Monsoon Roast",
        subject: "Quarter-end: I have ₹7 lakh and three people asking for it",
        body: "<p>Hi,</p><p>Growth wants to scale Instagram, Priya wants to cut marketing because 'we're growing but not earning', and the agency wants more retargeting. I have <b>₹ 7,00,000</b> for the next three weeks and need one recommendation I can defend.</p><p>Please use every tool plus the Finance sheet. I want to know: what the launch really earned after costs, what a new customer really costs us, and where the next ₹7 L should go. Then a one-page note to the three of them.</p><p>Karan</p>" };
    },
    tools(x) {
      const w = x.w, view = { rows: w.anRows, start: w.start, last: w.last, N: w.N, dims: { ch: { label: "Channel (last non-direct click)", values: ["Organic Search", "Paid Social", "Email", "Referral", "Direct"] }, dev: { label: "Device", values: ["Mobile", "Desktop", "Tablet"] }, ut: { label: "User type", values: ["New", "Returning"] } } };
      return [
        { id: "orders", label: "Store Orders", icon: "🧾", render(p) { AH.Tools.orders(p, w); } },
        { id: "analytics", label: "Web Analytics", icon: "📈", render(p) { AH.Tools.analytics(p, view, { from: w.start, to: w.last, cmp: false, presets: [["Whole launch", 21], ["Last 7 days", 7]] }); } },
        { id: "ads", label: "Ads Manager", icon: "📣", render(p) { AH.Tools.ads(p, w); } },
        { id: "email", label: "Email Studio", icon: "✉️", render(p) { AH.Tools.email(p, w); } },
        { id: "keywords", label: "Keyword Explorer", icon: "🔎", render(p) { AH.Tools.keywords(p, w); } },
        { id: "finance", label: "Finance sheet", icon: "₹", render(p) { AH.Tools.sheet(p, { title: "Unit economics", intro: "Finance's rules for profit, applied to every order in the launch window.", rows: [["Cost of goods", "45% of order value"], ["Payment fees", "2% of order value"], ["Shipping and packing", "₹ 70 per order"], ["Contribution", "Order value − COGS − fees − shipping", "Before advertising"], ["Profit after ads", "Contribution − total ad spend", "Before salaries and overhead"], ["Next 3 weeks budget", "₹ 7,00,000", "Across ads, SEO and email"]], foot: "Use Store Orders revenue, not any platform's claim." }); } }
      ];
    },
    tasks: [
      { id: "t1", type: "number", skills: ["unit-economics"], prefix: "₹", prompt: "From <b>Store Orders</b> (whole window) and the Finance sheet: what is the total <b>contribution</b> before advertising? Revenue − 45% COGS − 2% fees − ₹70 × orders. Nearest thousand.",
        truth: (x) => x.cm, tol: { rel: 0.003 }, wrong: () => "Not within 0.3%. Revenue × 0.53 − 70 × orders. Read revenue and order count from Store Orders with no filters.", hints: () => ["Revenue × (1 − 0.45 − 0.02).", "Subtract ₹70 × number of orders.", "Read both numbers from the cards."], explain: (x) => "Contribution before ads: " + inr(x.cm) + " (" + inr(x.cmPerOrder) + " per order)." },
      { id: "t2", type: "number", skills: ["unit-economics"], prompt: "How many orders came from <b>new customers</b>? (Store Orders, Customer = New.)",
        truth: (x) => x.newC, tol: { abs: 0 }, wrong: () => "Not quite. Set Customer to New and read the Orders card.", hints: () => ["Use the Customer filter.", "Read Orders.", "A bit over half of all orders."], explain: (x) => x.newC + " new-customer orders." },
      { id: "t3", type: "number", skills: ["unit-economics", "paid-efficiency"], prefix: "₹", prompt: "What is the <b>true blended CAC</b>: total ad spend (Ads Manager, all campaigns) ÷ new customers in Store Orders? Whole rupees.",
        truth: (x) => x.cac, tol: { rel: 0.01 }, wrong: () => "Not within 1%. Total amount spent ÷ new-customer orders from the store.", hints: () => ["Read Amount spent from the All campaigns row.", "Divide by your previous answer.", "Ignore the platform's own new-customer claims."], explain: (x) => "True blended CAC: " + inr(x.cac) + ". Platform 'cost per new purchase' figures are higher or lower depending on their claim rules." },
      { id: "t4", type: "number", skills: ["unit-economics"], prefix: "₹", prompt: "What was the <b>profit after ads</b> for the launch window (contribution − ad spend)? A loss is a negative number. Nearest thousand.",
        truth: (x) => x.profit, tol: { abs: 6000 }, wrong: () => "Not within ₹6,000. Contribution minus total ad spend.", hints: () => ["Use your contribution answer.", "Subtract total ad spend.", "Check the sign."], explain: (x) => "Profit after ads: " + inr(x.profit) + ". Priya's concern is about this line, before any repeat purchases." },
      { id: "t5", type: "number", skills: ["attribution-reconciliation"], prompt: "What percentage do the tools' default claims (Ads 7-day click + 1-day view, Email open or click, and Analytics organic, direct and referral) <b>over-claim</b> against store revenue? Nearest whole %.",
        truth: (x) => x.T.overclaimPct, tol: { abs: 4 }, wrong: () => "Not within 4 points. (Ads + Email + Analytics other channels) ÷ store revenue − 1.", hints: () => ["Read each tool's total revenue claim.", "Add the three; divide by store revenue.", "Tens of percent."], explain: (x) => "The tools claim " + L(x.T.claimed) + " against " + L(x.T.store) + " in the bank: " + x.T.overclaimPct.toFixed(0) + "% too much." },
      { id: "t6", type: "choice", skills: ["channel-mix"], cols: true, prompt: "Which <b>prospecting</b> campaign buys new customers most cheaply (lowest spend per new-customer purchase)?",
        options: (x) => ["P1", "P2", "P3", "P4"].map((id) => ({ id, text: id + " · " + x.w.campaigns.find((c) => c.id === id).name })), correct: (x) => x.best, why: () => "Compare Amount spent ÷ New-customer purchases across P1 to P4 (switch on the customer breakdown).", hints: () => ["Use the customer-type breakdown in Ads Manager.", "Divide spend by new purchases for each.", "Compare the four."], explain: (x) => x.best + " has the lowest spend per new customer." },
      { id: "t7", type: "alloc", skills: ["budget-allocation"], cta: "Check my plan", prompt: "<b>Deliverable 1: the plan.</b> Split the next <b>₹ 7,00,000</b>. Rules the three of them agreed: retargeting is cut to 35%–70% of its current level but not cancelled; no existing campaign moves more than 60%; prospecting in total must not shrink; the cheapest new-customer campaign grows by at least 15%; SEO sprint ₹40,000–₹1,20,000; email list-growth ₹30,000–₹90,000.",
        total: (x) => x.w.budgetNext,
        lines: (x) => x.w.campaigns.map((c) => ({ id: c.id, label: c.name, current: c.spend, note: c.type })).concat([{ id: "SEO", label: "SEO content sprint", current: 0, note: "New line" }, { id: "EML", label: "Email list-growth offer", current: 0, note: "New line" }]),
        rules: (v, x) => {
          const ret = v.R1 + v.R2, pro = v.P1 + v.P2 + v.P3 + v.P4, b = x.best;
          return [
            { ok: ret >= 0.35 * x.retCur && ret <= 0.7 * x.retCur, msg: "Retargeting cut to 35%–70% of " + inr(x.retCur) + " (yours: " + inr(ret) + ")" },
            { ok: x.w.campaigns.every((c) => Math.abs(v[c.id] - c.spend) <= 0.6 * c.spend + 0.5), msg: "No existing campaign moves by more than 60%" },
            { ok: pro >= x.proCur, msg: "Prospecting in total does not shrink (yours: " + inr(pro) + " vs " + inr(x.proCur) + ")" },
            { ok: v[b] >= 1.15 * x.cur[b] - 0.5, msg: "The cheapest new-customer campaign grows by at least 15%" },
            { ok: v.SEO >= 40000 && v.SEO <= 120000, msg: "SEO sprint is between ₹ 40,000 and ₹ 1,20,000" },
            { ok: v.EML >= 30000 && v.EML <= 90000, msg: "Email list-growth offer is between ₹ 30,000 and ₹ 90,000" }];
        },
        hints: (x) => ["Free money from retargeting and put it into prospecting, SEO and the email offer.", "The cheapest new-customer campaign is the one you found earlier.", "A plan that passes: " + x.w.campaigns.map((c) => c.id + " " + inr(x.plan[c.id])).join(", ") + ", SEO " + inr(x.plan.SEO) + ", Email " + inr(x.plan.EML) + "."],
        explain: () => "Plan accepted: money moves from campaigns that take credit to channels that find customers, within the limits finance agreed." },
      { id: "t8", type: "memo", skills: ["exec-recommendation", "unit-economics"], minWords: 110, rows: 12,
        prompt: "<b>Deliverable 2: the note to Karan, Priya and the agency.</b> Give the launch's profit after ads, the true blended CAC, how far the tools over-claim, the proposed split, and what you'd test.",
        decision: { q: "What is the right headline?", options: [
          { id: "a", text: "Protect profit by moving money from retargeting to genuine customer acquisition, and prove it with a holdout test." },
          { id: "b", text: "Scale Instagram as far as the platform says it is profitable." },
          { id: "c", text: "Cut marketing entirely until profit recovers." },
          { id: "d", text: "Give retargeting more, because its ROAS is highest." }], correct: () => "a" },
        rubric: (x) => [
          { id: "p", label: "States profit after ads (" + L(x.profit) + ")", test: (t) => /profit|loss/i.test(t) && /\d/.test(t) },
          { id: "c", label: "Gives true blended CAC (about " + inr(x.cac) + ")", test: (t) => { const m = t.replace(/,/g, "").match(/\d{3,4}/g) || []; return m.some((n) => Math.abs(+n - x.cac) <= x.cac * 0.03); } },
          { id: "o", label: "Mentions over-claiming (about " + x.T.overclaimPct.toFixed(0) + "%)", test: (t) => /over[- ]?claim|double|inflat|too much/i.test(t) },
          { id: "r", label: "Addresses retargeting", test: (t) => /retarget/i.test(t) },
          { id: "s", label: "Mentions SEO or email in the plan", test: (t) => /seo|email/i.test(t) },
          { id: "h", label: "Proposes a holdout / incrementality test", test: (t) => /holdout|incremental|test|experiment/i.test(t) }],
        model: (x) => "<p><i>Karan, after COGS, fees and shipping the launch earned " + inr(x.cm) + " of contribution, but ads cost " + inr(x.spend) + ", so profit after ads was " + inr(x.profit) + ". Our true blended CAC is " + inr(x.cac) + " per new customer, using store orders, not platform claims. The tools also over-claim revenue by about " + x.T.overclaimPct.toFixed(0) + "% in total, which is why everyone's numbers look better than the bank's. I'd move money out of retargeting, which mostly takes credit for people who would buy anyway, into the cheapest prospecting campaign (" + x.best + "), an SEO content sprint and an email list-growth offer, and run a holdout test on retargeting so we know what it really adds before the next review.</i></p>" }
    ],
    debrief() { return "<p><b>What a lead would do next:</b></p><ul><li>Agree one profit definition in advance, then make every request for budget quote it.</li><li>Tie next quarter's budget to measured incrementality, not to platform ROAS.</li></ul>"; }
  });
})();
