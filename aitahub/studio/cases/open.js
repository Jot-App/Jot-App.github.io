/* Open-up overlay for Studio Levels 2 to 4.
   Adds goal-only prompts (`ask`), typed answers, a self-built investigation plan, a hypothesis tree and an evidence board.
   Level 1 stays guided. Loaded after every case file. */
(function () {
  "use strict";
  const AH = window.AH;
  const C = (id) => AH.CASES[id];
  const get = (id, tid) => C(id).tasks.find((t) => t.id === tid);
  const ask = (id, m) => Object.keys(m).forEach((tid) => { get(id, tid).ask = m[tid]; });
  const before = (id, tid, list) => { const ts = C(id).tasks; ts.splice(ts.findIndex((t) => t.id === tid), 0, ...list); };
  const replace = (id, tid, nt) => { const ts = C(id).tasks; ts[ts.findIndex((t) => t.id === tid)] = nt; };
  const append = (id, list, beforeId) => { const ts = C(id).tasks; if (beforeId) ts.splice(ts.findIndex((t) => t.id === beforeId), 0, ...list); else ts.push(...list); };
  const first = (id, list) => C(id).tasks.unshift(...list);
  /* A typed-answer version of a choice task: the accepted answers come from the old correct option. */
  function toText(id, tid, askText, extra) {
    const o = get(id, tid);
    replace(id, tid, { id: tid, type: "text", skills: o.skills, prompt: o.prompt, ask: askText, hints: o.hints, explain: o.explain,
      answers: (x) => { const opt = o.options(x).find((q) => q.id === o.correct(x)); const plain = opt ? opt.text.replace(/<[^>]+>/g, "") : ""; return [o.correct(x), plain].concat(plain.split(" · ")).concat(extra ? extra(x) : []); },
      accept: o.accept });
  }
  const plan = (id, steps, rules, explain) => ({ id: "p0", type: "plan", skills: ["insight-memo"], prompt: "Before you open any tool: build your plan.", ask: "Before you open any tool, plan the investigation. Pick the steps you would take and put them in order. Leave out what would not help.", steps: () => steps, rules: () => rules, solution: () => rules.solution, explain: () => explain, hints: () => ["Start with what you need to know before you can judge anything, and end with what you would tell the stakeholder.", "Each measurement step should come before the step that uses its result.", "Keep only steps that produce evidence or a decision. Drop the ones that change things before you know the cause."] });
  const S = (id, text) => ({ id, text });
  const hypo = (tid, q, hs, verd, explain, skills) => ({ id: tid, type: "hypo", skills: skills || ["insight-memo"], prompt: q, ask: q, hypotheses: () => hs.map((h) => ({ id: h[0], text: h[1] })), verdicts: (x) => { const o = {}; hs.forEach((h) => (o[h[0]] = typeof h[2] === "function" ? h[2](x) : h[2])); return o; }, explain, hints: () => ["Settle each one with a number from a tool, not a feeling.", "“Can't tell yet” is right only when no tool here can decide it.", "Work the hypotheses you can test fastest first."] });
  const evidence = (tid, q, need, extra) => Object.assign({ id: tid, type: "evidence", skills: ["insight-memo"], prompt: q, ask: q, need: () => need, maxPins: 4, minWords: 14 }, extra || {});
  const P = AH.pinMatch;
  const rx = (r) => (p, k) => r.test((p.f || {})[k] || "");

  /* ---------------- dm-2 The Email That Flopped ---------------- */
  (function () {
    const id = "dm-2", o1 = get(id, "t1");
    replace(id, "t1", { id: "t1", type: "number", skills: o1.skills, prompt: o1.prompt, ask: "By how many percentage points did E2's open rate differ from E1's? (E2 minus E1, one decimal.)", suffix: "pts", truth: (x) => (x.e2.opens / x.e2.delivered - x.e1.opens / x.e1.delivered) * 100, tol: { abs: 0.25 }, wrong: () => "Not within 0.25 points. Read both open rates in Email Studio.", hints: () => ["Open rate is in Email Studio for each campaign.", "Subtract E1's from E2's.", "A small positive number."], explain: (x) => "E2's open rate was " + ((x.e2.opens / x.e2.delivered - x.e1.opens / x.e1.delivered) * 100).toFixed(1) + " points higher, which is all the agency looked at." });
    ask(id, { t2: "E2's click-to-open rate, as a percentage (one decimal).", t3: "E2's spam complaint rate, as a percentage (two decimals).", t4: "About how many more people unsubscribed because of E2, compared with what E1's unsubscribe rate would have produced? (Whole people.)", t4b: "How many orders used the launch discount code in the three days after E2 was sent (15 to 17 Nov)?", t5: "What did E2 earn per delivered email under the default attribution? (Two decimals.)" });
    const t6 = get(id, "t6"); replace(id, "t6", hypo("t6", "The agency calls E2 a success. Test each claim and explanation against the evidence.", [
      ["a", "E2's subject line and offer earned more opens than E1", (x) => (x.e2.opens / x.e2.delivered > x.e1.opens / x.e1.delivered ? "s" : "r")],
      ["b", "People who opened E2 were more likely to click than people who opened E1", (x) => (x.e2.clicks / x.e2.opens > x.e1.clicks / x.e1.opens ? "s" : "r")],
      ["c", "E2's spam complaint rate stayed inside the safe 0.30% line", (x) => (x.spam2 < 0.3 ? "s" : "r")],
      ["d", "E2 earned more revenue per delivered email than E1", (x) => (x.rpd2 > x.rpd1 ? "s" : "r")],
      ["e", "Sending E2 at the wrong time of day is what caused the weak result", "u"]],
      null, () => "The open rate went up, but clicks, complaints and revenue per email all say E2 was weaker. Nothing in the tools measures send time, so that one stays open.", ["email-metrics", "deliverability"]));
    get(id, "t6").verdicts = get(id, "t6").verdicts;
    first(id, [plan(id, [S("a", "Compare open and click rates for E1 and E2"), S("b", "Work out click-to-open for each"), S("c", "Check spam complaints and unsubscribes against the safe line"), S("d", "Compare revenue per delivered email"), S("e", "Cross-check orders around the E2 send dates in Store Orders"), S("f", "Write the verdict and the fix before the next send"), S("x1", "Rebuild the landing page design first"), S("x2", "Resend E2 to the whole list tonight to fix the numbers"), S("x3", "Compare keyword rankings for the product")],
      { required: ["a", "b", "c", "d", "e", "f"], order: [["a", "b"], ["b", "f"], ["c", "f"], ["d", "f"], ["e", "f"]], forbidden: ["x1", "x2", "x3"], solution: ["a", "b", "c", "d", "e", "f"] }, "You measured before you judged, and the verdict came last.")]);
  })();

  /* ---------------- dm-2b Where Do Shoppers Drop Off? ---------------- */
  (function () {
    const id = "dm-2b", stage = { 1: "viewed product views page", 2: "cart", 3: "checkout", 4: "order purchase" };
    const step = (a, i) => { const K = ["s", "pv", "atc", "co", "ord"]; return a[K[i - 1]] ? a[K[i]] / a[K[i - 1]] : 0; };
    ask(id, { t1: "What is the overall order rate across the whole period, as orders per 100 sessions? (Two decimals.)", t5: "On what date did the weak step first fall sharply for the affected visitors?", t6: "Estimate the orders lost since that date, compared with how the same step performed in the 28 days before.", t7: "Roughly how much revenue is that, at the average order value of the affected visitors? (Nearest lakh.)" });
    const mk = (tid, q, key) => { const o = get(id, tid); replace(id, tid, { id: tid, type: "text", skills: o.skills, prompt: o.prompt, ask: q, hints: o.hints, explain: o.explain, accept: (n, x) => { const w = { 1: /view|product/, 2: /cart/, 3: /checkout/, 4: /order|purchase|pay/ }[o[key](x)]; const a = n.indexOf("checkout") >= 0 && n.indexOf("order") >= 0; return w.test(n) && !(a && o[key](x) === 3 && false); }, answers: (x) => [x.stageName(o[key](x))], wrong: () => "Name the stage of the funnel. Compare the numbers rather than guessing." }); };
    const t2 = get(id, "t2"), t3 = get(id, "t3");
    replace(id, "t2", { id: "t2", type: "text", skills: t2.skills, prompt: t2.prompt, ask: "Over the whole period, at which stage of the funnel do shoppers drop out in the largest share? Name the stage.", hints: t2.hints, explain: t2.explain, answers: (x) => [x.stageName(x.lowest)], accept: (n, x) => ({ 1: /view|product/, 2: /cart/, 3: /checkout/, 4: /order|purchase/ }[x.lowest]).test(n) });
    replace(id, "t3", { id: "t3", type: "text", skills: t3.skills, prompt: t3.prompt, ask: "Compare the last two weeks with the two weeks before. Which stage got noticeably worse?", hints: t3.hints, explain: t3.explain, answers: (x) => [x.stageName(x.worse)], accept: (n, x) => ({ 1: /view|product/, 2: /cart/, 3: /checkout/, 4: /order|purchase/ }[x.worse]).test(n) && !(x.worse === 3 && /order|purchase/.test(n) && !/checkout/.test(n)) });
    const t4 = get(id, "t4");
    replace(id, "t4", { id: "t4", type: "text", skills: t4.skills, prompt: t4.prompt, ask: "Is the problem concentrated on one device, and if so which? Answer “mobile”, “desktop” or “both”.", hints: t4.hints, explain: t4.explain, answers: (x) => [x.devDrop === "both" ? "both" : x.devDrop], accept: (n, x) => new RegExp(t4.correct(x) === "both" ? "both|all|equal" : t4.correct(x).toLowerCase()).test(n) });
    append(id, [hypo("h1", "Something changed on the site. Rule the possible causes in or out.", [
      ["a", "Fewer people are arriving at the site (a traffic fall)", (x) => { const A = (f) => AH.funnelAgg(x.w, f); const r = A(x.cur).s / A(x.prev).s; return r > 0.9 && r < 1.1 ? "r" : "s"; }],
      ["b", "Shoppers are abandoning at the final step (checkout to order)", (x) => (x.worse === 4 ? "s" : "r")],
      ["c", "Desktop visitors are converting worse as well", (x) => { const A = (f) => AH.funnelAgg(x.w, f); const b = A({ dev: "Desktop", from: x.prev.from, to: x.prev.to }), c = A({ dev: "Desktop", from: x.cur.from, to: x.cur.to }); return step(c, 4) / step(b, 4) < 0.9 ? "s" : "r"; }],
      ["d", "Product pages stopped interesting people (view to cart fell)", (x) => { const A = (f) => AH.funnelAgg(x.w, f); return step(A(x.cur), 2) / step(A(x.prev), 2) < 0.9 ? "s" : "r"; }],
      ["e", "A payment provider outage is the cause", "u"]],
      null, () => "The drop is at the last step and on the affected device only. Nothing in the tools can confirm or rule out a payment outage, so that stays open.", ["funnel-diagnosis", "segmentation"])], "t8");
    first(id, [plan(id, [S("a", "Look at the whole funnel with no filters"), S("b", "Compare the last two weeks with the two before, stage by stage"), S("c", "Split the weak stage by device and channel"), S("d", "Chart the weak stage by day to find the start"), S("e", "Estimate orders and revenue lost since then"), S("f", "Write the escalation with a first action"), S("x1", "Rewrite every product description"), S("x2", "Pause all campaigns while investigating"), S("x3", "Compare your traffic to a competitor's")], { required: ["a", "b", "c", "d", "e", "f"], order: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]], forbidden: ["x1", "x2", "x3"], solution: ["a", "b", "c", "d", "e", "f"] }, "Wide first, narrow second, cost last.")]);
    append(id, [evidence("e1", "Pin the views that prove where and for whom the funnel broke, then state the finding.", [
      { label: "A pin of the Funnel filtered to Mobile, charting the order step", test: (p) => p.tool === "funnel" && /mobile/i.test(p.f.Device || "") && /^order/i.test(p.f.Chart || "") },
      { label: "A comparison pin: the same step for Desktop", test: (p) => p.tool === "funnel" && /desktop/i.test(p.f.Device || "") }], { claim: () => [{ label: "The claim names the mobile device", test: (t) => /mobile/i.test(t) }], explain: () => "Two pins are all it takes: the affected slice, and a healthy slice beside it." })], "t8");
  })();

  /* ---------------- dm-2c Paid Says Yes, Analytics Says Maybe ---------------- */
  (function () {
    const id = "dm-2c";
    ask(id, { t1: "How many purchases does Ads Manager claim in total across all campaigns?", t2: "How many transactions does Web Analytics credit to Paid Social over the whole launch?", t3: "How many times more purchases does Ads Manager claim than Analytics credits to Paid Social? (Two decimals.)", t5: "What is the most conservative number of purchases Ads Manager can claim?", t6: "Using that conservative view, what is the blended cost per purchase? (Whole rupees.)" });
    replace(id, "t4", hypo("t4", "Meera's agency says Analytics is undercounting. Her analyst says Ads Manager over-claims. Test each explanation.", [
      ["a", "Analytics is missing most orders because tracking is broken", (x) => { const tr = x.w.orders.filter((o) => o.tracked).length / x.w.orders.length; return tr > 0.85 ? "r" : "s"; }],
      ["b", "Ads Manager credits itself for people who only saw an ad and later arrived another way", (x) => (x.adsPurch > x.p1 ? "s" : "r")],
      ["c", "Tightening the attribution window to 1-day click shrinks the gap", (x) => (x.p1 < x.adsPurch ? "s" : "r")],
      ["d", "The same Paid Social order is counted twice inside Analytics", "r"],
      ["e", "Ads Manager is charging for clicks that did not happen", "u"]],
      null, () => "Tracking covers most store orders, so Analytics is not broken. The gap is mostly the window and view credit. Whether the spend is billed correctly cannot be tested with these tools.", ["attribution-windows", "attribution-reconciliation"]));
    first(id, [plan(id, [S("a", "Read Ads Manager's claim under its default view"), S("b", "Read what Analytics credits to Paid Social"), S("c", "Tighten Ads Manager to the strictest window and read again"), S("d", "Work out the cost per purchase on that strict view"), S("e", "Recommend which number to use, and how to measure true incrementality"), S("x1", "Delete the view-through conversions in the ad account"), S("x2", "Average the two tools' numbers")], { required: ["a", "b", "c", "d", "e"], order: [["a", "c"], ["c", "d"], ["d", "e"], ["b", "e"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e"] }, "Measure both sides, tighten the claim, then recommend.")]);
    append(id, [evidence("e1", "Pin the views that show the same ad spend told two ways, and say what they mean.", [
      { label: "Ads Manager on the default 7-day click + 1-day view setting", test: (p) => p.tool === "ads" && /1-day view/i.test(p.f["Attribution setting"] || "") },
      { label: "Ads Manager on 1-day click", test: (p) => p.tool === "ads" && /^1-day click/i.test(p.f["Attribution setting"] || "") },
      { label: "Web Analytics by channel", test: (p) => p.tool === "analytics" && /channel/i.test(p.f.By || "") }], { maxPins: 5, claim: () => [{ label: "The claim mentions the attribution window or view-through", test: (t) => /window|view|click/i.test(t) }], explain: () => "Three views: generous, strict and last-click. The gap between them is the story." })], "t7");
  })();

  /* ---------------- dm-2d Who Comes Back? ---------------- */
  (function () {
    const id = "dm-2d";
    ask(id, { t1: "How many customers made their first order in January 2026, across all sources?", t2: "Of January's Paid Social customers, what percentage ordered again in the following month? (One decimal.)", t4: "Over the first six months, how many repeat orders does the average Paid Search customer place? (Two decimals.)", t5: "How many customers did Paid Social acquire in total across all nine cohorts?" });
    const t3 = get(id, "t3");
    replace(id, "t3", { id: "t3", type: "text", skills: t3.skills, prompt: t3.prompt, ask: "Which source's customers are most likely to order again in the month after their first order (January cohort)? Name it.", hints: () => ["Read the same cell for each source.", "Switch the source filter four times.", "Compare the four numbers."], explain: t3.explain, answers: (x) => [x.bestSrc] });
    replace(id, "t6", hypo("t6", "Aditya wants to know who comes back. Rule each statement in or out.", [
      ["a", "Paid Social customers reorder about as often as customers from the other sources", (x) => (x.m1("Paid Social") > 0.85 * x.m1(x.bestSrc) ? "s" : "r")],
      ["b", "In the January cohort, the share ordering again falls month after month", (x) => { const r = x.jan("Paid Search"); return r.buyers[1] > r.buyers[6] ? "s" : "r"; }],
      ["c", "Paid Search customers reorder more than Paid Social customers", (x) => (x.m1("Paid Search") > x.m1("Paid Social") ? "s" : "r")],
      ["d", "September's cohort will end up with fewer six-month repeat orders than January's", "u"],
      ["e", "Nobody from the newest cohorts has come back, because the blank cells are zeros", "r"]],
      null, () => "Blank cells mean not yet observed, not zero, so the newest cohorts cannot be judged on later months. Compare like for like.", ["cohort-retention", "data-literacy"]));
    first(id, [plan(id, [S("a", "Compare month-1 repeat rates by source for the same cohort"), S("b", "Check repeat orders per customer over six months"), S("c", "Treat blank cells as not yet observed and compare only equal ages"), S("d", "Pick the big, weak-repeat source and design a campaign for it"), S("x1", "Average all sources into one retention number"), S("x2", "Compare September's month 9 with January's month 9")], { required: ["a", "b", "c", "d"], order: [["c", "d"], ["a", "d"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d"] }, "Like-for-like comparison first, action second.")]);
    append(id, [evidence("e1", "Pin the views that show which sources retain best and worst, and state who comes back.", [
      { label: "A pin of the best-repeating source", test: (p) => p.tool === "cohorts" && /^(Paid Search|Organic Search|Influencer)$/.test(p.f["Acquisition source"] || "") },
      { label: "A pin of Paid Social", test: (p) => p.tool === "cohorts" && /Paid Social/.test(p.f["Acquisition source"] || "") }], { claim: () => [{ label: "The claim compares two sources", test: (t) => /paid social/i.test(t) && /(search|organic|influencer)/i.test(t) }], explain: () => "Two sources side by side: the contrast is the finding." })], "t7");
  })();

  /* ---------------- dm-3 Launch Week ---------------- */
  (function () {
    const id = "dm-3";
    ask(id, { t1: "What was the launch's real revenue, according to the store? (Rupees, no commas.)", t2: "Add up what Ads Manager, Email Studio and Web Analytics (organic, direct and referral) each claim as revenue under their default settings. What is the total? (Rupees.)", t3: "By what percentage do the tools' combined claims exceed the store's revenue?", t4: "On the strictest Ads Manager attribution, what is the blended ROAS across all campaigns? (Two decimals.)", t6: "How many times more expensive is a new customer from retargeting than from prospecting? (Spend per new-customer purchase, retargeting over prospecting.)", t7: "How many times larger is Email Studio's credit for the abandoned-cart flow than the number of orders that actually used its code?" });
    const t5 = get(id, "t5");
    replace(id, "t5", { id: "t5", type: "text", skills: t5.skills, prompt: t5.prompt, ask: "Which campaign reports the highest ROAS on the default settings? Name it (its code or its name).", hints: t5.hints, explain: t5.explain, answers: (x) => { const c = x.w.campaigns.find((q) => q.id === x.T.bestRoas); return [c.id, c.name]; } });
    const t8 = get(id, "t8"); t8.ask = "Which non-branded keywords are the best quick wins for SEO? Choose all that fit: meaningful volume, stuck on page two, and realistically winnable.";
    get(id, "t9").ask = "Propose how to split the next ₹ 7,00,000, inside the limits finance has set.";
    get(id, "t10").ask = "Write the note to Priya. Explain why the numbers disagree, what you would cut and fund, and how you would prove it.";
    const ad = (x) => AH.adsView(x.w, "7c1v"), ps = (o, f) => Object.values(o).filter(f).reduce((a, c) => a + c.purch, 0);
    first(id, [plan(id, [S("a", "Fix the truth: store revenue from Store Orders"), S("b", "Add each tool's default claim and compare with the store"), S("c", "Tighten the attribution and see which claims shrink"), S("d", "Find the over-credited campaign and the one finding new customers"), S("e", "Sense-check the email flow's claim against orders that used its code"), S("f", "Look for an SEO quick win"), S("g", "Propose the ₹7 L split inside finance's rules"), S("h", "Write the note to Priya"), S("x1", "Raise every campaign's budget by 20% first"), S("x2", "Trust whichever platform shows the highest ROAS")], { required: ["a", "b", "c", "d", "e", "g", "h"], order: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "g"], ["e", "h"], ["g", "h"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f", "g", "h"] }, "Anchor on the bank figure, measure the inflation, then decide.")]);
    append(id, [hypo("h1", "Priya wants to know what to believe. Rule each statement in or out.", [
      ["a", "Retargeting reports higher ROAS than prospecting because it targets people already likely to buy", (x) => { const l = Object.values(ad(x)); const r = (t) => { const c = l.filter((q) => q.type === t); return c.reduce((a, q) => a + q.value, 0) / c.reduce((a, q) => a + q.spend, 0); }; return r("Retargeting") > r("Prospecting") ? "s" : "r"; }],
      ["b", "Prospecting finds new customers more cheaply than retargeting does", (x) => (x.T.newCpaRatio > 1 ? "s" : "r")],
      ["c", "Email Studio's cart-flow claim matches the orders that used the cart code", (x) => (x.T.cartRatio < 1.3 ? "s" : "r")],
      ["d", "The tools together claim more revenue than the store received", (x) => (x.T.claimed > x.T.store ? "s" : "r")],
      ["e", "The launch email caused most of the revenue", "u"]],
      null, () => "Three of these are settled by the tools. Whether the email caused the revenue needs a holdout, which these tools cannot run.", ["attribution-reconciliation", "paid-efficiency"])], "t9");
    append(id, [evidence("e1", "Pin the views that prove which spend is finding new customers and which is taking credit, then say what you would move.", [
      { label: "Ads Manager broken down by customer type", test: (p) => p.tool === "ads" && /customer type/i.test(p.f.Breakdown || "") },
      { label: "Ads Manager on a strict window (1-day click)", test: (p) => p.tool === "ads" && /^1-day click/i.test(p.f["Attribution setting"] || "") }], { claim: () => [{ label: "The claim names retargeting or prospecting", test: (t) => /retarget|prospect/i.test(t) }], explain: () => "Customer type shows who is new. The strict window shows who is taking credit." })], "t9");
  })();

  /* ---------------- dm-3b The Coupon Leak ---------------- */
  (function () {
    const id = "dm-3b";
    ask(id, { t1: "How many orders used the code meant for first-time customers?", t2: "How many of those orders came from returning customers?", t3: "How many rupees of discount did those returning-customer orders receive? (Nearest ₹100.)", t4: "The announcement code was meant for the email list. How many of its orders arrived through social, search or referral instead?", t5: "How many times more orders does Email Studio credit to the abandoned-cart flow than actually used its code? (One decimal.)", t6: "What is the total discount given away across all three codes? (Nearest ₹1,000.)" });
    replace(id, "t7", hypo("t7", "Priya suspects the codes leak. Which statements does the evidence support?", [
      ["a", "The first-time-customer code was used by returning customers", (x) => (x.Wret.length > 0 ? "s" : "r")],
      ["b", "The email-announcement code stayed within the email list", (x) => (x.Lnon.length > 0 ? "r" : "s")],
      ["c", "Email Studio's cart-flow credit matches the orders that used its code", (x) => (x.cartRatio < 1.3 ? "s" : "r")],
      ["d", "Unique single-use codes would stop the announcement code spreading", "u"],
      ["e", "Customers who used a code would not have bought without it", "u"]],
      null, () => "The first three are settled by the orders. Whether single-use codes would work, or what the discount really added, needs a test.", ["discount-analysis", "email-attribution"]));
    first(id, [plan(id, [S("a", "List each code and who it was meant for"), S("b", "Check who actually used each code (new vs returning, source)"), S("c", "Measure the discount given away"), S("d", "Compare the cart email's credit with the orders that used its code"), S("e", "Decide what to change at checkout and in the emails"), S("f", "Write the note to finance"), S("x1", "Remove all discounts permanently"), S("x2", "Email customers asking them not to share codes")], { required: ["a", "b", "c", "d", "e", "f"], order: [["a", "b"], ["b", "c"], ["b", "e"], ["e", "f"], ["d", "f"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f"] }, "Intended audience, then actual use, then the cost and the fix.")]);
    append(id, [evidence("e1", "Pin the views that show the two biggest leaks, then state what each cost.", [
      { label: "Store Orders: the first-time code used by returning customers", test: (p) => p.tool === "orders" && /welcome10/i.test(p.f["Discount code"] || "") && /returning/i.test(p.f.Customer || "") },
      { label: "Store Orders: the announcement code broken out by utm_source", test: (p) => p.tool === "orders" && /launch15/i.test(p.f["Discount code"] || "") && /utm/i.test(p.f["Group by"] || "") }], { claim: () => [{ label: "The claim names both codes", test: (t) => /welcome10/i.test(t) && /launch15/i.test(t) }], explain: () => "One pin per leak: who used it, and where they came from." })], "t8");
  })();

  /* ---------------- dm-3c The Double Credit ---------------- */
  (function () {
    const id = "dm-3c";
    ask(id, { t1: "What did the store actually take in? (Rupees, no commas.)", t2: "How much purchase value does Ads Manager claim only through view-through? (Rupees, no commas.)", t3: "How many times larger is Email Studio's claim when it counts opens as well as clicks? (Two decimals.)", t4: "Rebuild a strict total: Ads Manager on its strictest window, email on clicks only, and Analytics for organic, direct and referral. By what percentage does it differ from store revenue? (One decimal.)" });
    replace(id, "t5", hypo("t5", "Finance asks what the reconciliation proves. Rule each statement in or out.", [
      ["a", "View-through credit inflates Ads Manager's total", (x) => (x.vt > 0 ? "s" : "r")],
      ["b", "Counting opens instead of clicks inflates Email Studio's claim", (x) => (x.emRatio > 1.1 ? "s" : "r")],
      ["c", "Web Analytics misses most of the store's revenue", (x) => { const an = x.w.anRows.reduce((a, r) => a + r.r, 0); return an / x.T.store > 0.8 ? "r" : "s"; }],
      ["d", "On strict rules the tools' combined claim lands within 15% of the store", (x) => (Math.abs(x.strictOver) < 15 ? "s" : "r")],
      ["e", "Strict rules tell you which channel caused the sales", "r"]],
      null, () => "Strict rules make the books add up, but credit is not causation.", ["attribution-reconciliation"]));
    first(id, [plan(id, [S("a", "Anchor on store revenue"), S("b", "Add each tool's default claim"), S("c", "Isolate what generous rules (views, opens) add"), S("d", "Rebuild a strict total and compare with the store"), S("e", "Decide what finance should report and what to test"), S("x1", "Average the three tools' claims"), S("x2", "Use the largest claim as the headline")], { required: ["a", "b", "c", "d", "e"], order: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e"] }, "Anchor, inflate, isolate, rebuild, recommend.")]);
    append(id, [evidence("e1", "Pin the settings that create the over-claim and the ones that remove it, then say what finance should report.", [
      { label: "Ads Manager on the generous default window", test: (p) => p.tool === "ads" && /1-day view/i.test(p.f["Attribution setting"] || "") },
      { label: "Ads Manager on 1-day click", test: (p) => p.tool === "ads" && /^1-day click/i.test(p.f["Attribution setting"] || "") },
      { label: "Email Studio on a click-only rule", test: (p) => p.tool === "email" && /^clicked/i.test(p.f["Revenue attribution"] || "") }], { maxPins: 5, claim: () => [{ label: "The claim mentions the store as the anchor", test: (t) => /store|bank/i.test(t) }], explain: () => "Loose versus strict, for each tool, against the store." })], "t6");
  })();

  /* ---------------- dm-3d What's a Customer Worth? ---------------- */
  (function () {
    const id = "dm-3d";
    ask(id, { t1: "What does Paid Social cost to acquire a customer (CAC)? (Whole rupees.)", t2: "How much revenue does the average Paid Search customer bring in their first six months? (Whole rupees.)", t3: "What is that customer's six-month gross profit, at the brand's margin? (Whole rupees.)", t4: "What is Paid Social's LTV:CAC after six months? (Two decimals.)", t6: "After paying for acquisition, how much gross profit does the average Paid Social customer leave over six months? (A loss is negative.)" });
    const t5 = get(id, "t5");
    replace(id, "t5", { id: "t5", type: "text", skills: t5.skills, prompt: t5.prompt, ask: "Of the two paid sources, which has the better LTV:CAC after six months? Name it.", hints: t5.hints, explain: t5.explain, answers: (x) => [x.better] });
    append(id, [hypo("h1", "Meera believes the cheapest source is the best one. Test the claims.", [
      ["a", "Paid Social has the lowest CAC of the two paid sources", (x) => (x.ps.cac < x.pse.cac ? "s" : "r")],
      ["b", "Paid Social has the better six-month LTV:CAC of the two paid sources", (x) => (x.ps.ltvCac > x.pse.ltvCac ? "s" : "r")],
      ["c", "Organic and Influencer both beat either paid source on LTV:CAC", (x) => (Math.min(x.org.ltvCac, x.inf.ltvCac) > Math.max(x.ps.ltvCac, x.pse.ltvCac) ? "s" : "r")],
      ["d", "Paid Social earns back more than twice its CAC in gross profit within six months", (x) => (x.ps.ltvCac > 2 ? "s" : "r")],
      ["e", "Doubling Paid Search spend will keep its LTV:CAC the same", "u"]],
      null, () => "Cheap to acquire is not the same as worth acquiring. Scaling effects can't be judged from past cohorts.", ["ltv-cac", "channel-mix"])], "t7");
    first(id, [plan(id, [S("a", "Read CAC for each source"), S("b", "Read six-month revenue and repeat buying per customer"), S("c", "Convert revenue to gross profit using the margin"), S("d", "Compute LTV:CAC for every source"), S("e", "Recommend where the next rupee goes, with the limits of the data"), S("x1", "Rank the sources by CAC alone"), S("x2", "Compare cohorts of different ages as if they were equal")], { required: ["a", "b", "c", "d", "e"], order: [["a", "d"], ["b", "c"], ["c", "d"], ["d", "e"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e"] }, "Cost, value, margin, ratio, recommendation.")]);
    append(id, [evidence("e1", "Pin the views for the two paid sources, then say which one deserves the next rupee.", [
      { label: "A pin of Paid Social", test: (p) => p.tool === "cohorts" && /Paid Social/.test(p.f["Acquisition source"] || "") },
      { label: "A pin of Paid Search", test: (p) => p.tool === "cohorts" && /Paid Search/.test(p.f["Acquisition source"] || "") }], { claim: () => [{ label: "The claim mentions LTV or CAC", test: (t) => /ltv|cac|lifetime|acquisition cost/i.test(t) }], explain: () => "Two sources side by side, with the verdict in words." })], "t7");
  })();

  /* ---------------- dm-4 The Quarter-End Budget Fight ---------------- */
  (function () {
    const id = "dm-4";
    ask(id, { t1: "What contribution did the launch earn before advertising, using the finance sheet's rules? (Nearest thousand.)", t2: "How many orders came from new customers?", t3: "What is the true blended CAC, using the store's new customers rather than the platforms' claims? (Whole rupees.)", t4: "What was the launch's profit after ad spend? (A loss is negative; nearest thousand.)", t5: "By what percentage do the tools' default claims exceed store revenue? (Nearest whole %.)" });
    const t6 = get(id, "t6");
    replace(id, "t6", { id: "t6", type: "text", skills: t6.skills, prompt: t6.prompt, ask: "Which prospecting campaign buys new customers most cheaply? Name it (its code or its name).", hints: t6.hints, explain: t6.explain, answers: (x) => { const c = x.w.campaigns.find((q) => q.id === x.best); return [c.id, c.name]; } });
    get(id, "t7").ask = "Split the next ₹ 7,00,000. The three owners agreed these limits: retargeting is cut but not cancelled; no campaign moves by more than 60%; total prospecting doesn't shrink; the cheapest new-customer campaign grows by at least 15%; the SEO sprint gets ₹40,000 to ₹1,20,000; the email list-growth offer gets ₹30,000 to ₹90,000.";
    get(id, "t8").ask = "Write the note to Karan, Priya and the agency: the launch's profit after ads, the true CAC, how far the tools over-claim, your proposed split and what you would test.";
    append(id, [hypo("h1", "Three people want the money. Which of their arguments survive the numbers?", [
      ["a", "The launch made a profit after advertising", (x) => (x.profit > 0 ? "s" : "r")],
      ["b", "The tools together claim more revenue than the store banked", (x) => (x.T.claimed > x.T.store ? "s" : "r")],
      ["c", "Moving budget to the cheapest prospecting campaign is backed by the data", "s"],
      ["d", "Retargeting's high ROAS proves it earns customers we would not get otherwise", "u"],
      ["e", "Each channel owner's own reported numbers are reliable as they stand", "r"]],
      null, () => "Use store revenue and the finance sheet as the anchor. ROAS alone cannot prove incremental sales.", ["unit-economics", "attribution-reconciliation"])], "t7");
    first(id, [plan(id, [S("a", "Anchor on store revenue and the order count"), S("b", "Compute contribution using the finance sheet"), S("c", "Count new customers and compute the true blended CAC"), S("d", "Compute profit after ads"), S("e", "Compare the tools' claims with the store to size the over-claim"), S("f", "Find the cheapest way to add new customers"), S("g", "Allocate the ₹7 L inside the agreed limits"), S("h", "Write the note to Karan, Priya and the agency"), S("x1", "Allocate in proportion to each campaign's ROAS"), S("x2", "Skip the finance sheet because platform numbers are enough")], { required: ["a", "b", "c", "d", "e", "f", "g", "h"], order: [["a", "b"], ["b", "d"], ["c", "d"], ["f", "g"], ["d", "g"], ["g", "h"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f", "g", "h"] }, "Unit economics first, then the allocation, then the note.")]);
    append(id, [evidence("e1", "Pin the views behind your allocation: who is finding new customers, and what the new-customer base is.", [
      { label: "Ads Manager broken down by customer type", test: (p) => p.tool === "ads" && /customer type/i.test(p.f.Breakdown || "") },
      { label: "Store Orders filtered to new customers", test: (p) => p.tool === "orders" && /^new/i.test(p.f.Customer || "") }], { claim: () => [{ label: "The claim names a campaign or channel to fund", test: (t) => /prospect|P[1-4]|seo|email|retarget/i.test(t) }], explain: () => "The allocation rests on these two views." })], "t7");
  })();

  /* ---------------- dm-4b The Checkout Crisis ---------------- */
  (function () {
    const id = "dm-4b";
    ask(id, { t1: "On what date did the problem start?", t2: "On what date was the funnel healthy again?", t5: "How much did the business spend on Paid Social ads on the affected days? (Rupees, no commas.)", t6: "How many orders were lost on Paid Social, compared with the 28 days before the problem?", t7: "How much of that ad spend bought visits that couldn't convert? (Nearest thousand.)", t8: "Using the finance sheet, how much contribution did the lost orders cost? (Nearest thousand.)", t9: "Write the post-mortem for Karan: what broke and when, who was affected, what it cost, why nobody noticed, and what you would change." });
    const t3 = get(id, "t3"), t4 = get(id, "t4");
    replace(id, "t3", { id: "t3", type: "text", skills: t3.skills, prompt: t3.prompt, ask: "Which channel was affected? Name it.", hints: t3.hints, explain: t3.explain, answers: (x) => [x.chDrop] });
    replace(id, "t4", { id: "t4", type: "text", skills: t4.skills, prompt: t4.prompt, ask: "Was the problem limited to one device? Answer “mobile”, “desktop” or “both”.", hints: t4.hints, explain: t4.explain, answers: (x) => [x.both ? "both" : "mobile"], accept: (n, x) => (x.both ? /both|all|neither|every/ : /mobile/).test(n) });
    append(id, [hypo("h1", "Karan wants to know what happened. Rule each explanation in or out.", [
      ["a", "The release of the new landing template coincided with the start of the drop", "s"],
      ["b", "Paid Search traffic was also affected", (x) => { const A = (f) => AH.funnelAgg(x.w, f), k = (a) => a.atc / a.pv; const b = A({ ch: "Paid Search", from: AH.addDays(x.start, -14), to: AH.addDays(x.start, -1) }), d = A({ ch: "Paid Search", from: x.start, to: x.endBad }); return k(d) / k(b) < 0.85 ? "s" : "r"; }],
      ["c", "Only mobile visitors were affected", (x) => (x.both ? "r" : "s")],
      ["d", "Clicks and CPC looked normal, so the ad platform's metrics would not have flagged it", "s"],
      ["e", "The failure was in the payment step at checkout", "r"],
      ["f", "The ad platform will refund the wasted spend", "u"]],
      null, () => "Paid Social only, both devices, at the add-to-cart step, on the day the template shipped. Ad metrics look at clicks, not what happens after them.", ["incident-response", "funnel-diagnosis"])], "t9");
    first(id, [plan(id, [S("a", "Find when the funnel broke"), S("b", "Find which stage, channel and device were hit"), S("c", "Use the release thread to find the cause and the recovery date"), S("d", "Total the ad spend over the affected days"), S("e", "Estimate lost orders and wasted spend"), S("f", "Convert to contribution using the finance sheet"), S("g", "Write the post-mortem with prevention"), S("x1", "Blame the ad creative"), S("x2", "Pause Paid Social permanently")], { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "b"], ["b", "e"], ["d", "e"], ["e", "f"], ["f", "g"], ["c", "g"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f", "g"] }, "Locate, scope, explain, cost, then prevent.")]);
    append(id, [evidence("e1", "Pin the views that show which channel and stage broke, and one that shows a healthy comparison.", [
      { label: "Funnel on Paid Social charting add-to-cart", test: (p) => p.tool === "funnel" && /paid social/i.test(p.f.Channel || "") && /^add to cart/i.test(p.f.Chart || "") },
      { label: "A healthy comparison (another channel) on the same chart", test: (p) => p.tool === "funnel" && !/paid social/i.test(p.f.Channel || "") && /^add to cart/i.test(p.f.Chart || "") }], { claim: () => [{ label: "The claim names Paid Social and add-to-cart", test: (t) => /paid social/i.test(t) && /cart/i.test(t) }], explain: () => "A cliff in one line and a flat line beside it is the whole incident." })], "t9");
  })();
})();
