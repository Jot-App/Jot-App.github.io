/* Case dm-1b · Keep or Cut? (Level 1, Ads Manager only). */
(function () {
  "use strict";
  const AH = window.AH;
  const inr = AH.inr;
  AH.registerCase({
    id: "dm-1b",
    setup() {
      const w = AH.worldLaunch(88), ads = AH.adsView(w, "7c1v"), list = Object.values(ads);
      const spend = list.reduce((a, c) => a + c.spend, 0), value = list.reduce((a, c) => a + c.value, 0);
      const roas = (c) => c.value / c.spend;
      const sorted = list.slice().sort((a, b) => roas(b) - roas(a));
      const best = sorted[0], pros = list.filter((c) => c.type === "Prospecting").sort((a, b) => roas(a) - roas(b));
      const worstPro = pros[0], bestPro = pros[pros.length - 1];
      return { w, ads, list, spend, value, roasAll: value / spend, best, worstPro, bestPro, roas, cpa: (c) => c.spend / c.purch, newShare: (c) => (c.newPurch / c.purch) * 100 };
    },
    brief() {
      return {
        from: "Meera Rao", title: "Head of Growth, Monsoon Roast",
        subject: "Six campaigns, one review on Friday. Which ones earn their keep?",
        body: "<p>Hi,</p><p>I'm presenting the launch ad spend on Friday and I only have the Ads Manager screen to go on. Before I say anything clever I need the basics right: what did we spend, what did it return, which campaign is strongest, and which is the weakest of the <b>prospecting</b> campaigns (the ones that find new customers).</p><p>Then tell me what you would do with next month's money. Keep it simple: numbers first, opinion second.</p><p>Thanks,<br>Meera</p>"
      };
    },
    tools(x) { return [{ id: "ads", label: "Ads Manager", icon: "📣", render(p) { AH.Tools.ads(p, x.w); } }]; },
    tasks: [
      {
        id: "t1", type: "number", skills: ["roas-basics"], prefix: "₹",
        prompt: "Open <b>Ads Manager</b> with the whole launch window selected. How much was spent across <b>all campaigns</b>? Enter rupees, no commas.",
        truth: (x) => x.spend, tol: { rel: 0.0005 },
        wrong: () => "Not quite. Read “Amount spent” in the All campaigns row with the full date range.",
        hints: (x) => ["The last row of the table, All campaigns, adds everything up.", "Make sure the dates run from 8 Nov to 28 Nov.", "<b>" + inr(x.spend) + "</b>."],
        explain: (x) => "Total spend was " + inr(x.spend) + "."
      },
      {
        id: "t2", type: "number", skills: ["roas-basics"],
        prompt: "What was the <b>blended ROAS</b> (purchase value ÷ amount spent) across all campaigns, using the default attribution setting? Two decimals.",
        truth: (x) => x.roasAll, tol: { abs: 0.03 },
        wrong: () => "Not within 0.03. Use the ROAS cell in the All campaigns row, with the default 7-day click + 1-day view setting.",
        hints: (x) => ["ROAS is on the All campaigns row.", "Or divide total purchase value by total spend.", "About <b>" + x.roasAll.toFixed(2) + "</b>."],
        explain: (x) => "Every rupee spent is credited with " + x.roasAll.toFixed(2) + " rupees of purchases. Remember that the platform is marking its own homework, so treat it as an upper bound."
      },
      {
        id: "t3", type: "choice", skills: ["roas-basics", "campaign-triage"], cols: true,
        prompt: "Which campaign has the <b>highest ROAS</b>?",
        options: (x) => x.w.campaigns.map((c) => ({ id: c.id, text: c.name })),
        correct: (x) => x.best.id,
        why: () => "Another campaign has a higher ROAS. Sort the table by ROAS.",
        hints: () => ["Click the ROAS column header to sort.", "Retargeting campaigns show people who already know the brand.", "The top row after sorting."],
        explain: (x) => x.best.name + " leads with ROAS " + x.roas(x.best).toFixed(2) + ". Retargeting usually does, because it talks to people already close to buying."
      },
      {
        id: "t4", type: "choice", skills: ["campaign-triage"], cols: true,
        prompt: "Among the <b>prospecting</b> campaigns only, which has the <b>weakest ROAS</b>?",
        options: (x) => x.list.filter((c) => c.type === "Prospecting").map((c) => ({ id: c.id, text: c.name })),
        correct: (x) => x.worstPro.id,
        why: () => "That one is not the weakest of the four prospecting campaigns. Compare their ROAS values.",
        hints: () => ["Ignore the two retargeting rows.", "Sort by ROAS and read upwards from the bottom of the prospecting rows.", "The lowest ROAS among P1 to P4."],
        explain: (x) => x.worstPro.name + " returns " + x.roas(x.worstPro).toFixed(2) + " against " + x.roas(x.bestPro).toFixed(2) + " for " + x.bestPro.name + "."
      },
      {
        id: "t5", type: "number", skills: ["campaign-triage"], prefix: "₹",
        prompt: "What is the <b>cost per purchase</b> of that weakest prospecting campaign? Enter rupees, nearest whole number.",
        truth: (x) => x.cpa(x.worstPro), tol: { rel: 0.012 },
        wrong: () => "Not within about 1%. Read “Cost / purchase” for that campaign, or divide its spend by its purchases.",
        hints: (x) => ["There is a Cost / purchase column on the right of the table.", "Spend ÷ purchases for that one campaign.", "About <b>" + inr(x.cpa(x.worstPro)) + "</b>."],
        explain: (x) => "It costs about " + inr(x.cpa(x.worstPro)) + " to win a purchase there, versus " + inr(x.cpa(x.bestPro)) + " in the best prospecting campaign."
      },
      {
        id: "t6", type: "choice", skills: ["campaign-triage", "roas-basics"],
        prompt: "Retargeting ROAS is far higher than prospecting ROAS. Switch the table to <b>Breakdown: By customer type</b> and look at the new-customer purchases. What is the sensible conclusion?",
        options: [
          { id: "a", text: "Move all prospecting money into retargeting, because its ROAS is so much higher." },
          { id: "b", text: "Retargeting mostly converts existing customers, so its ROAS flatters it. Prospecting is what brings in new customers, so keep funding both." },
          { id: "c", text: "Retargeting ROAS must be a reporting error." },
          { id: "d", text: "ROAS is meaningless, so ignore the table." }
        ],
        correct: () => "b",
        why: (v) => ({ a: "Retargeting can only retarget people who have already visited. With no prospecting, the pool dries up.", c: "It is not an error. It is what retargeting looks like: people close to buying.", d: "ROAS is useful, it just needs context. Here the context is who the buyers are." }[v]),
        hints: () => ["Check how many of each campaign's purchases are from new customers.", "Where do the people being retargeted come from?", "Statement <b>b</b>."],
        explain: () => "Retargeting harvests demand that prospecting (and other channels) created. Good media planning funds both and judges them on different numbers: new-customer cost for prospecting, ROAS for retargeting."
      },
      {
        id: "t7", type: "memo", skills: ["insight-memo", "campaign-triage"], minWords: 50, rows: 7,
        prompt: "<b>Deliverable.</b> Write three or four sentences for Meera's Friday slide. Choose your recommendation, then state the spend, the ROAS, the best and the weakest campaign, and what you would do next month.",
        decision: {
          q: "What should next month's budget do?",
          options: [
            { id: "a", text: "Keep both types running. Trim the weakest prospecting campaign a little, move that money to the strongest prospecting campaign, and test the change." },
            { id: "b", text: "Stop all prospecting and spend everything on retargeting." },
            { id: "c", text: "Cut the whole budget, since ROAS under 10 is not good enough." },
            { id: "d", text: "Double every campaign equally." }
          ],
          correct: () => "a"
        },
        rubric: (x) => [
          { id: "sp", label: "Mentions the total spend or a rupee figure", test: (t) => /₹|rs\.?\s?\d|\d+(\.\d+)?\s?(l\b|lakh|k\b)|\d{2},\d{3}/i.test(t) },
          { id: "roas", label: "Mentions ROAS with a number", test: (t) => /roas[^.]{0,40}\d|\d[^.]{0,20}roas/i.test(t) },
          { id: "best", label: "Names the strongest campaign (" + x.best.name.split(" · ")[1] + ")", test: (t) => new RegExp(x.best.name.split(" · ")[1].split(" ")[0], "i").test(t) },
          { id: "worst", label: "Names the weakest prospecting campaign (" + x.worstPro.name.split(" · ")[1] + ")", test: (t) => new RegExp(x.worstPro.name.split(" · ")[1].split(" ").slice(0, 2).join("\\s+"), "i").test(t) },
          { id: "act", label: "Says what to do next (move, trim, test, keep)", test: (t) => /move|shift|trim|cut|reduce|test|keep|increase/i.test(t) }
        ],
        model: (x) => "<p><i>We spent " + inr(x.spend) + " and the platform credits " + x.roasAll.toFixed(2) + "x ROAS, which is an upper bound. " + x.best.name + " is strongest at " + x.roas(x.best).toFixed(2) + ", though retargeting mostly reaches existing customers. Among prospecting, " + x.worstPro.name + " is weakest at " + x.roas(x.worstPro).toFixed(2) + ". Next month I would trim it slightly, shift that money to " + x.bestPro.name + ", keep retargeting, and test the move.</i></p>"
      }
    ],
    debrief(x) {
      return "<p><b>What to practise next:</b></p><ul><li>Change the attribution setting to 1-day click and watch ROAS fall. The same ads look very different under stricter rules (you will meet this in <i>Launch Week</i>).</li><li>Judge prospecting on cost per <b>new</b> customer, not blended ROAS.</li><li>Never change more than a little of a budget at once: you need to see whether the move worked.</li></ul>";
    }
  });
})();
