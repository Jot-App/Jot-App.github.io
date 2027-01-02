/* Case dm-4c · Eight Weeks on the Ad Account (Level 4, live simulation). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.abkit, CID = "dm-4c", inr = AH.inr;
  const st = () => AH.adsimState(CID), runs = () => AH.adsimRun(st().decs), done = () => st().decs.length >= AH.adsim.WEEKS;
  const near = (a, b) => Math.abs(a - b) <= Math.max(1000, 0.1 * b);
  function controlled() {
    const D = st().decs; let n = 0;
    for (let i = 1; i < D.length; i++) {
      const p = D[i - 1], c = D[i]; let big = 0, calm = true;
      AH.adsim.LINES.forEach((l) => { const a = p.spend[l.id], b = c.spend[l.id]; if (Math.abs(b - a) >= 0.5 * Math.max(a, 2000)) big++; else if (!near(b, a)) calm = false; if (p.angle[l.id] !== c.angle[l.id]) calm = false; });
      if (big === 1 && calm && p.disc === c.disc) n++;
    }
    return n;
  }
  function angleTest() { const D = st().decs; return AH.adsim.LINES.some((l) => new Set(D.map((d) => d.angle[l.id])).size >= 2); }
  const baseline = () => AH.adsimTotal(AH.adsimRun(AH.adsimNaive()));
  AH.registerCase({
    id: CID,
    setup() { return { w: null }; },
    brief() {
      return { from: "Meera Iyer", title: "Head of Growth, Monsoon Roast",
        subject: "You have the ad account for the next eight weeks",
        body: "<p>Hi,</p><p>The agency is gone. For the next <b>eight weeks</b> the ad account is yours: five lines of spend (paid social for two audiences, brand search, non-brand search, retargeting), four creative angles, and a sitewide offer if you want one.</p><p>The platforms will tell you they are doing brilliantly. The store will tell you what happened. <b>They will not agree.</b> Finance sets a weekly cap, and it may change. I will judge you on the <b>profit after ad spend</b> and on what you <b>learn</b> along the way, not on any platform dashboard.</p><p>Nobody will tell you what works. Run small, controlled experiments inside the weeks, then act on what you find.</p>" };
    },
    tools(x) { return [{ id: "adsim", label: "Ad Account", icon: "📈", render(p) { AH.Tools.adsim(p, null, { cid: CID }); } }]; },
    tasks: [
      K.planTask([K.S("a", "Start from a sensible default and read the first week before changing much"), K.S("b", "Compare what each platform claims with what the store actually recorded"), K.S("c", "Change one line at a time so that you can see its effect"), K.S("d", "Try a second creative angle on a line and compare"), K.S("e", "Cut the lines that claim much and add little; reinvest in the ones that add most"), K.S("f", "Re-check the plan when the news or the cap changes"), K.S("g", "Write down what you learned as you go"), K.S("h", "Move money to whichever line shows the best ROAS in its own dashboard"), K.S("i", "Change every line every week to see what sticks"), K.S("j", "Use a big sitewide discount to guarantee orders")],
        { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "b"], ["b", "c"], ["c", "e"], ["e", "f"]], forbidden: ["h", "i", "j"], solution: ["a", "b", "c", "d", "e", "f", "g"] },
        "Operating an account is a cycle of isolating one change, reading the store rather than the platform, and reallocating. Chasing platform ROAS pours money into the lines that claim credit for customers who would have come anyway."),
      { id: "s1", type: "sim", skills: ["paid-media", "experiment-design"], prompt: "Play the eight weeks.", ask: "Play all eight weeks in the Ad Account. Somewhere in them, run at least one controlled change (move one line a lot, leave the rest and the offer alone) and test a second creative angle on a line.",
        note: "Open the Ad Account tab. Set the week, press Run, read the results, repeat.",
        hints: () => ["Week 1 is a free read. Run it, then look at the store results, not just the platform columns.", "Controlled change: in one week, cut or raise a single line by at least half and keep the others within 10%.", "Use the angle dropdown on one line for a few weeks, then switch it and compare the next week."],
        explain: () => "You now have a sequence of weeks to learn from. The real skill is what you did with them.",
        test: () => [{ ok: done(), msg: "Played all " + AH.adsim.WEEKS + " weeks (you played " + st().decs.length + ")" }, { ok: controlled() >= 1, msg: "Ran a controlled change: one line moved by half or more, the other lines within 10%, angles and offer unchanged" }, { ok: angleTest(), msg: "Tried at least two different creative angles on one line" }] },
      { id: "s2", type: "sim", skills: ["paid-media", "budget-allocation", "incrementality"], prompt: "Beat autopilot.", ask: "Finish with at least <b>25% more profit after ad spend</b> than if the account had stayed on autopilot (an equal split every week, one angle, no offer).",
        note: "Autopilot is the equal split you are given in week 1. The Check button compares your eight weeks to it.",
        hints: () => ["Compare each line's spend with what it really adds in the store, not with its platform ROAS.", "A line that adds few extra orders for its spend should get less. One that grows with more spend should get more.", "Cut retargeting and brand search hard, and put that money into social for enthusiasts and non-brand search. Use proof for gifters."],
        explain: () => "Profit after ad spend is the only number that cannot be argued with.",
        test: () => { const mine = AH.adsimTotal(runs()), b = baseline(); return [{ ok: done(), msg: "All eight weeks are played" }, { ok: done() && mine >= 1.25 * b, msg: "Profit after ads " + (done() ? inr(Math.round(mine)) + " against " + inr(Math.round(b)) + " on autopilot (needs at least " + inr(Math.round(1.25 * b)) + ")" : "is not known until week 8") }]; } },
      K.num(CID, "n1", "What was your <b>cumulative profit after ad spend</b> over the eight weeks (₹)? Read it from the last row of the store results.", () => (done() ? AH.adsimTotal(runs()) : null), { rel: 0.003 }, "That is your score. The next numbers say how it was made."),
      K.num(CID, "n2", "In <b>week 1</b>, how many <b>more orders did the platforms claim</b> than the store recorded as new-customer orders? (Platform-claimed total minus store new-customer orders.)", () => { const r = runs(); return r.length ? r[0].claimed - r[0].newOrders : null; }, { abs: 2 }, "The platforms claimed credit for customers who were coming anyway, and sometimes for the same customer twice. They report what they touched. The store reports what arrived."),
      K.hypo("h1", "What did the eight weeks teach about this account? Give each statement a verdict.", [["a", "Retargeting mostly gets credit for orders that would have happened anyway", "s"], ["b", "Brand-term search mostly captures people who were already coming to buy", "s"], ["c", "A 20% sitewide discount paid for itself", "r"], ["d", "Gift buyers respond better to reviews and social proof than to the farm story", "s"], ["e", "Running the same creative for many weeks kept results steady", "r"], ["f", "Doubling the spend on a line doubled its orders", "r"]],
        "Retargeting and brand search claim a lot but add little (a, b). A discount gives away margin on orders that would have come at full price (c). Gift buyers prefer proof (d). Creative wears out (e). Returns diminish as spend rises (f)."),
      { id: "m1", type: "memo", skills: ["insight-memo", "budget-allocation", "incrementality"], minWords: 70, rows: 9, prompt: "<b>Deliverable.</b> Write Meera a note: where the platforms and the store disagreed, what you moved and why, and what you would do with the account next quarter.",
        rubric: () => [
          { id: "i", label: "Separates what platforms claim from what the store shows (incremental, would have ordered anyway)", test: (t) => /incremental|would have (bought|ordered|happened|come)|already (coming|going to)|platform[s]?[^.]{0,60}(claim|report|over)|store (data|orders|revenue)/i.test(t) },
          { id: "r", label: "Names retargeting as an over-claimer", test: (t) => /retarget/i.test(t) },
          { id: "b", label: "Names brand search as an over-claimer", test: (t) => /brand (search|term|keyword)|branded/i.test(t) },
          { id: "d", label: "Explains diminishing returns or saturation", test: (t) => /diminish|saturat|marginal|each extra|more spend|plateau/i.test(t) },
          { id: "a", label: "Says what you reallocated and where to", test: (t) => /(cut|move|shift|reallocat|reduc|trim|reinvest)[^.]{0,90}(retarget|brand|social|search)/i.test(t) },
          { id: "s", label: "Mentions the calendar (gift season, competitor, cap) and how you responded", test: (t) => /gift|season|competitor|cap\b/i.test(t) }],
        model: () => "<p><i>Meera, the platforms and the store disagreed most on retargeting and brand search. Both claimed a large number of orders, but when I cut them the store barely noticed: they mostly take credit for people who would have ordered anyway, so their incremental contribution is small. I moved that money into paid social for enthusiasts and non-brand search, and gifters got the social-proof angle. Returns diminish on every line, so I stopped short of saturation instead of piling in. When the gift season started I shifted spend to gift buyers, and when finance cut the cap I trimmed the weakest lines first. Creative also wears out, so I rotated angles. Next quarter I would run a proper holdout on retargeting and brand search, and never judge a line by its own platform dashboard.</i></p>" }
    ],
    debrief() {
      const rows = AH.adsim.LINES.map((l) => "<tr><td>" + l.label + "</td><td>" + Math.round(l.inc * 100) + "%</td><td>" + (l.id === "srch_brand" ? "saturates almost at once" : l.id === "retarget" ? "small audience" : "keeps rising, with diminishing returns") + "</td><td>" + (Object.keys(l.aff).sort((a, b) => l.aff[b] - l.aff[a])[0]) + "</td></tr>").join("");
      return "<p><b>The hidden truth.</b> This is what the simulation was doing underneath:</p><table class=\"ah-table\"><thead><tr><th>Line</th><th>Share of platform-claimed orders that were truly incremental</th><th>Returns</th><th>Best creative angle</th></tr></thead><tbody>" + rows + "</tbody></table><p><b>What to practise next:</b></p><ul><li>Judge a line by what it adds in the store, never by what its own dashboard claims.</li><li>Change one thing at a time. Compare against the store, with noise in mind.</li><li>Every line saturates. Spend up to the point where the next rupee earns less than it costs.</li><li>Creative wears out, the calendar moves demand, and a discount gives away margin on orders that were coming anyway.</li></ul>";
    }
  });
})();
