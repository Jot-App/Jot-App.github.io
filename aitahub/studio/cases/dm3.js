/* Case dm-3 · Launch Week: Who Gets the Credit? (Level 3, five tools that disagree). */
(function () {
  "use strict";
  const AH = window.AH, el = AH.el;
  const L = (v) => "₹ " + (v / 100000).toFixed(1) + " L";
  const inr = AH.inr;

  AH.registerCase({
    id: "dm-3",
    setup() {
      const w = AH.worldLaunch(4711);
      const T = AH.launchTruth(w);
      const ads = AH.adsView(w, "7c1v");
      const list = Object.values(ads);
      const nm = (id) => w.campaigns.find((c) => c.id === id).name;
      const cur = {}; w.campaigns.forEach((c) => (cur[c.id] = c.spend));
      const retCur = cur.R1 + cur.R2, proCur = cur.P1 + cur.P2 + cur.P3 + cur.P4;
      const best = list.find((c) => c.id === T.bestRoas);
      /* a known-good plan, used for the last hint and for tests */
      const plan = { R1: 80000, R2: 35000, SEO: 50000, EML: 35000 };
      const pros = ["P1", "P2", "P3", "P4"], b = T.bestNewCpaId;
      plan[b] = Math.round((cur[b] * 1.3) / 1000) * 1000;
      const rest = w.budgetNext - 200000 - plan[b], others = pros.filter((id) => id !== b), otherCur = others.reduce((a, id) => a + cur[id], 0);
      others.forEach((id) => (plan[id] = Math.round(((cur[id] / otherCur) * rest) / 1000) * 1000));
      plan[others[0]] += w.budgetNext - Object.values(plan).reduce((a, v) => a + v, 0);
      return { w, T, ads, list, nm, cur, retCur, proCur, best, plan };
    },

    brief() {
      return {
        from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "Cold Brew launch: nobody's numbers add up, and finance wants an answer",
        body: "<p>Hi,</p><p>The Cold Brew Concentrate launch (<b>8–28 Nov</b>) went well, but Priya in finance has noticed that Ads Manager, Email Studio and Analytics each say they drove a big chunk of revenue, and together they claim far more than what landed in the bank. She will not approve the next ₹ 7 L until we explain why.</p><p>You have five tools on the right. Please:</p><ul><li>Reconcile what each tool claims against the <b>store's real revenue</b>.</li><li>Work out which spend is really finding <b>new customers</b>, and which is taking credit for people who would have bought anyway.</li><li>Check the email claims and find an SEO quick win.</li><li>Propose how to split the <b>next ₹ 7 L</b>, and write the note to Priya.</li></ul><p>Store Orders is the source of truth for revenue. Everything else is someone's opinion.</p><p>Thanks,<br>Meera</p>"
      };
    },

    tools(x) {
      const w = x.w;
      const view = {
        rows: w.anRows, start: w.start, last: w.last, N: w.N,
        dims: {
          ch: { label: "Channel (last non-direct click)", values: ["Organic Search", "Paid Social", "Email", "Referral", "Direct"] },
          dev: { label: "Device", values: ["Mobile", "Desktop", "Tablet"] },
          ut: { label: "User type", values: ["New", "Returning"] }
        }
      };
      return [
        { id: "orders", label: "Store Orders", icon: "🧾", render(p) { AH.Tools.orders(p, w); } },
        { id: "analytics", label: "Web Analytics", icon: "📈", render(p) { AH.Tools.analytics(p, view, { from: w.start, to: w.last, cmp: false, presets: [["Whole launch", 21], ["Last 7 days", 7]] }); } },
        { id: "ads", label: "Ads Manager", icon: "📣", render(p) { AH.Tools.ads(p, w); } },
        { id: "email", label: "Email Studio", icon: "✉️", render(p) { AH.Tools.email(p, w); } },
        { id: "keywords", label: "Keyword Explorer", icon: "🔎", render(p) { AH.Tools.keywords(p, w); } }
      ];
    },

    tasks: [
      {
        id: "t1", type: "number", skills: ["attribution-reconciliation"], prefix: "₹",
        prompt: "Start with the truth. In <b>Store Orders</b>, what was total <b>revenue</b> for the whole launch window (8–28 Nov)? Enter rupees, no commas.",
        truth: (x) => x.T.store, tol: { rel: 0.0005 },
        wrong: () => "That does not match the Revenue card with the full date range and no filters applied.",
        hints: (x) => ["Open Store Orders, leave every filter on “All”, and read the Revenue card.", "The date range must cover 8 Nov to 28 Nov.", "<b>" + inr(x.T.store) + "</b>."],
        explain: (x) => inr(x.T.store) + " across " + AH.num(x.w.orders.length) + " orders. This is the number to reconcile everything else against."
      },
      {
        id: "t2", type: "number", skills: ["attribution-reconciliation"], prefix: "₹",
        prompt: "Now add up what the tools <b>claim</b>: (a) <b>Ads Manager</b> purchase value (default attribution), plus (b) <b>Email Studio</b> attributed revenue (default), plus (c) <b>Web Analytics</b> revenue from <b>Organic Search + Direct + Referral</b> (the channels no ad platform claims). Enter the total in rupees.",
        truth: (x) => x.T.claimed, tol: { rel: 0.002 },
        wrong: () => "Not close. Check you used the whole launch window, Ads Manager on “7-day click + 1-day view”, Email on “Opened or clicked”, and only the three analytics channels.",
        hints: (x) => ["Three numbers: Ads total row, Email total row, and three rows from the Analytics channel table.", "In Analytics use “Whole launch” and Break down by Channel. Exclude Paid Social and Email, because the ad platform and email tool already claim those.", "Ads " + inr(x.T.adsClaim) + " + Email " + inr(x.T.emailClaim) + " + Analytics " + inr(x.T.anOther) + " = <b>" + inr(x.T.claimed) + "</b>."],
        explain: (x) => "Ads " + L(x.T.adsClaim) + " + Email " + L(x.T.emailClaim) + " + Analytics " + L(x.T.anOther) + " = " + L(x.T.claimed) + ". That is more than the store took in."
      },
      {
        id: "t3", type: "number", skills: ["attribution-reconciliation"], suffix: "% over",
        prompt: "By what percentage do the claimed revenues <b>exceed</b> real store revenue? (claimed ÷ store − 1, as a %)",
        truth: (x) => x.T.overclaimPct, tol: { abs: 1 },
        wrong: (v, x, t) => v < 0 ? "A negative number means the tools claim less than the store. Re-check your totals." : "Not within a point. Use your own answers to the last two checkpoints.",
        hints: (x) => ["Divide the claimed total by the store revenue, then subtract 1 and multiply by 100.", "Use the store figure from checkpoint 1 and the claimed total from checkpoint 2.", "About <b>" + x.T.overclaimPct.toFixed(0) + "%</b>."],
        explain: (x) => "The tools over-claim by roughly " + x.T.overclaimPct.toFixed(0) + "%. The same order is being counted by several tools, because each one uses its own attribution rules."
      },
      {
        id: "t4", type: "number", skills: ["attribution-windows"],
        prompt: "In <b>Ads Manager</b>, change the attribution setting to <b>1-day click</b>. What is the blended ROAS across all campaigns now (purchase value ÷ spend, two decimals)?",
        truth: (x) => x.T.roas1, tol: { abs: 0.03 },
        wrong: () => "Not within 0.03. Make sure the setting is “1-day click” and read the ROAS in the All campaigns row.",
        hints: (x) => ["Use the Attribution setting dropdown and read the ROAS in the “All campaigns” row.", "The whole-window date range must be selected.", "About <b>" + x.T.roas1.toFixed(2) + "</b>."],
        explain: (x) => "Under the default window the platform reports ROAS " + (x.T.adsClaim / x.T.spend).toFixed(2) + ". With a strict 1-day click window it is " + x.T.roas1.toFixed(2) + ". Same spend and same customers, a very different story: the window is a choice, not a fact."
      },
      {
        id: "t5", type: "choice", skills: ["paid-efficiency"], cols: true,
        prompt: "Back on the default setting, which campaign reports the <b>highest ROAS</b>?",
        options: (x) => x.w.campaigns.map((c) => ({ id: c.id, text: c.name })),
        correct: (x) => x.T.bestRoas,
        hints: (x) => ["Sort the table by ROAS.", "Look at the objective column too: the winner will not be a prospecting campaign.", "<b>" + x.nm(x.T.bestRoas) + "</b>."],
        why: () => "Sort by ROAS and read the top row.",
        explain: (x) => "That is " + x.nm(x.T.bestRoas) + " at " + (x.best.value / x.best.spend).toFixed(1) + "×. Hold that thought: turn on the customer-type breakdown and see how many of its buyers are new."
      },
      {
        id: "t6", type: "number", skills: ["paid-efficiency"], suffix: "× as expensive",
        prompt: "Turn on the <b>customer type breakdown</b> in Ads Manager (default attribution). Work out the cost per <b>new-customer</b> purchase (spend ÷ new-customer purchases) for all <b>Retargeting</b> campaigns combined and for all <b>Prospecting</b> campaigns combined. How many times more expensive is a new customer through retargeting?",
        truth: (x) => x.T.newCpaRatio, tol: { rel: 0.04 },
        wrong: () => "Not within 4%. Add the spend and the new-customer purchases of the two retargeting campaigns, do the same for the four prospecting ones, then divide the two costs.",
        hints: (x) => ["You need four totals: spend and new-customer purchases, for Retargeting and for Prospecting.", "New-customer cost = spend ÷ new-customer purchases. Then divide retargeting cost by prospecting cost.", "About <b>" + x.T.newCpaRatio.toFixed(1) + "×</b>."],
        explain: (x) => "Roughly " + x.T.newCpaRatio.toFixed(1) + "× as expensive. Retargeting looks brilliant on ROAS because it mostly reaches people already in the store's orbit. It is not finding new customers."
      },
      {
        id: "t7", type: "number", skills: ["email-attribution"], suffix: "×",
        prompt: "Email Studio credits a number of orders to the <b>Abandoned Cart flow</b> (default attribution). In <b>Store Orders</b>, count the orders that used its code, <b>CART10</b>. How many times larger is the flow's claim than the coded orders? (claimed ÷ coded, one decimal)",
        truth: (x) => x.T.cartRatio, tol: { abs: 0.15 },
        wrong: () => "Not within 0.15. Use the flow's “Attributed orders” from Email Studio and filter Store Orders by the CART10 code over the whole window.",
        hints: (x) => ["Two numbers: Attributed orders for the Abandoned Cart flow, and the count of orders with discount code CART10.", "Filter Store Orders by Discount code = CART10 across the whole window.", "<b>" + x.T.cartClaimed + " ÷ " + x.T.cartCoded + " = " + x.T.cartRatio.toFixed(1) + "</b>."],
        explain: (x) => "The flow claims " + x.T.cartClaimed + " orders, but only " + x.T.cartCoded + " used its code. Not every buyer uses the code, so this is a ceiling, not proof. It is still strong evidence that “opened within 5 days” credits email for purchases it did not cause."
      },
      {
        id: "t8", type: "multi", skills: ["seo-opportunity"], cols: true,
        prompt: "In <b>Keyword Explorer</b>, which <b>non-branded</b> keywords have monthly volume of at least <b>1,500</b>, our position between <b>11 and 20</b> (page two) and difficulty of <b>40 or less</b>? Select every one that fits.",
        options: (x) => x.w.keywords.filter((k) => !k.brand).map((k) => ({ id: k.kw, text: k.kw })).sort((a, b) => a.text.localeCompare(b.text)),
        correct: (x) => x.T.seo,
        hints: (x) => ["Use the filters: Min volume 1500, Max difficulty 40, Position 11 to 20, and untick “Include branded”.", "Count how many rows remain and match them to the list. Boundaries are inclusive.", "<b>" + x.T.seo.join("</b>, <b>") + "</b>."],
        explain: (x) => x.T.seo.length + " keywords sit on page two with real volume and modest difficulty. A content and internal-link sprint on these is the cheapest growth on the board, and they feed the launch product."
      },
      {
        id: "t9", type: "alloc", skills: ["budget-allocation"], cta: "Check my plan",
        prompt: "<b>Deliverable 1: the plan.</b> Split the next <b>₹ 7,00,000</b> across the lines below. Rules finance will hold you to: retargeting must be cut but not cancelled; no existing campaign moves by more than 60%; prospecting in total must not shrink; the best new-customer campaign must grow by at least 15%; and you must fund an SEO content sprint and an email list-growth offer.",
        total: (x) => x.w.budgetNext,
        lines: (x) => x.w.campaigns.map((c) => ({ id: c.id, label: c.name, current: c.spend, note: c.type })).concat([
          { id: "SEO", label: "SEO content sprint (page-two keywords)", current: 0, note: "New line. Between ₹ 40,000 and ₹ 1,20,000" },
          { id: "EML", label: "Email list-growth offer", current: 0, note: "New line. Between ₹ 30,000 and ₹ 90,000" }
        ]),
        rules: (v, x) => {
          const ret = v.R1 + v.R2, pro = v.P1 + v.P2 + v.P3 + v.P4, b = x.T.bestNewCpaId;
          const items = [
            { ok: ret >= 0.35 * x.retCur && ret <= 0.7 * x.retCur, msg: "Retargeting total is cut to between 35% and 70% of its current " + inr(x.retCur) + " (yours: " + inr(ret) + ")" },
            { ok: x.w.campaigns.every((c) => Math.abs(v[c.id] - c.spend) <= 0.6 * c.spend + 0.5), msg: "No existing campaign moves by more than 60%" },
            { ok: pro >= x.proCur, msg: "Prospecting in total does not shrink (yours: " + inr(pro) + " vs " + inr(x.proCur) + ")" },
            { ok: v[b] >= 1.15 * x.cur[b] - 0.5, msg: "The best new-customer campaign grows by at least 15%" },
            { ok: v.SEO >= 40000 && v.SEO <= 120000, msg: "SEO sprint is between ₹ 40,000 and ₹ 1,20,000" },
            { ok: v.EML >= 30000 && v.EML <= 90000, msg: "Email list-growth offer is between ₹ 30,000 and ₹ 90,000" }
          ];
          return items;
        },
        hints: (x) => ["Money freed from retargeting has to go somewhere: SEO, the email offer, and prospecting.", "The best new-customer campaign is the prospecting campaign with the lowest spend per new customer. Switch on the customer-type breakdown to find it.", "A plan that passes: " + x.w.campaigns.map((c) => x.plan[c.id] >= 0 ? c.id + " " + inr(x.plan[c.id]) : "").join(", ") + ", SEO " + inr(x.plan.SEO) + ", Email " + inr(x.plan.EML) + "."],
        explain: () => "Plan accepted. You moved money toward customer acquisition that the data supports, and away from campaigns that mostly take credit."
      },
      {
        id: "t10", type: "memo", skills: ["exec-recommendation"], minWords: 100, rows: 11,
        prompt: "<b>Deliverable 2: the note to Priya.</b> Choose the headline, then write it up for a finance reader: why the numbers disagree (with a figure), what you would cut, what you would fund and why, and how you would prove it.",
        decision: {
          q: "What is the right headline for finance?",
          options: [
            { id: "a", text: "Judge spend by store revenue and cost per new customer, not platform ROAS. Cut retargeting, fund prospecting and SEO, and prove retargeting's real effect with a holdout test." },
            { id: "b", text: "Trust each platform's ROAS and keep scaling the highest one." },
            { id: "c", text: "Pause all paid media until attribution is perfect." },
            { id: "d", text: "Credit Email with everything it reports and move paid budget into email." }
          ],
          correct: () => "a"
        },
        rubric: (x) => [
          { id: "oc", label: "Explains the over-claim (double counting or overlap between tools)", test: (t) => /over-?claim|double[- ]?count|overlap|inflat|more than (the )?(store|bank|actual)/i.test(t) },
          { id: "pct", label: "Quantifies the over-claim with a % close to your reconciliation", test: (t) => { const m = t.match(/\d+(\.\d+)?(?=\s?%)/g) || []; return m.some((n) => Math.abs(parseFloat(n) - x.T.overclaimPct) <= 6); } },
          { id: "rt", label: "Says what to do with retargeting", test: (t) => /retarget/i.test(t) },
          { id: "nc", label: "Uses new-customer cost as the yardstick", test: (t) => /new[- ]customer/i.test(t) },
          { id: "seo", label: "Mentions the SEO opportunity", test: (t) => /seo|organic|keyword/i.test(t) },
          { id: "test", label: "Proposes a way to prove incrementality (holdout, lift or geo test)", test: (t) => /holdout|hold-out|incremental|lift test|geo[- ]?test|experiment|control group/i.test(t) },
          { id: "amt", label: "Gives budget amounts", test: (t) => /₹|rs\.?\s?\d|lakh|\d{2,3},\d{3}|\d+\s?k\b/i.test(t) }
        ],
        model: (x) => "<p><i>Priya, the tools disagree because each credits itself for the same orders. Adding Ads Manager (" + L(x.T.adsClaim) + "), Email Studio (" + L(x.T.emailClaim) + ") and the untouched analytics channels (" + L(x.T.anOther) + ") gives " + L(x.T.claimed) + " against " + L(x.T.store) + " of real revenue, an over-claim of about " + x.T.overclaimPct.toFixed(0) + "%. The headline ROAS is also flattering: retargeting reports the best ROAS, but a new customer through retargeting costs about " + x.T.newCpaRatio.toFixed(1) + "× more than through prospecting, because it mostly reaches people who already know us. For the next ₹ 7 L I propose cutting retargeting from " + L(x.retCur) + " to about ₹ 1.2 L, putting ₹ 60,000 into an SEO sprint on the page-two keywords, ₹ 40,000 into an email list-growth offer, and the rest into prospecting, led by the campaign with the lowest new-customer cost. To prove it, we will run a two-week holdout on retargeting and judge everything on store revenue and cost per new customer.</i></p>"
      }
    ],

    debrief(x) {
      return "<p><b>What a lead would do next:</b></p><ul><li>Run the retargeting holdout (ghost-bid or geo split) before cutting further. The whole recommendation rests on incrementality, and a test is the only way to measure it.</li><li>Move reporting to a blended view: store revenue ÷ total marketing spend (MER) and cost per new customer, with platform ROAS as a diagnostic only.</li><li>Fix the tracking gaps: roughly a sixth of store orders have no UTM tags, and email “opens” are inflated by mail-privacy features.</li><li>Check the second email send: its spam complaint rate is above the 0.3% mailbox-provider threshold, which puts future deliverability at risk.</li></ul>";
    }
  });
})();
