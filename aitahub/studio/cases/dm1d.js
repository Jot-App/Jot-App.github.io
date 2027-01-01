/* Case dm-1d · Keywords Worth Chasing (Level 1, Keyword Explorer only). */
(function () {
  "use strict";
  const AH = window.AH;
  const fmt = AH.num;
  AH.registerCase({
    id: "dm-1d",
    setup() {
      const w = AH.worldLaunch(7), K = w.keywords, nb = K.filter((k) => !k.brand);
      const big = nb.filter((k) => k.vol >= 3000);
      const topVol = nb.slice().sort((a, b) => b.vol - a.vol)[0];
      const climb = nb.slice().sort((a, b) => b.prev - b.pos - (a.prev - a.pos))[0];
      const buy = nb.filter((k) => (k.intent === "Commercial" || k.intent === "Transactional") && k.kd <= 35 && k.vol >= 1000).map((k) => k.kw).sort();
      const quick = nb.filter((k) => k.pos >= 11 && k.pos <= 20 && k.kd <= 30 && k.vol >= 1500).sort((a, b) => b.vol - a.vol);
      return { w, K, nb, big, topVol, climb, buy, quick, pick: quick[0] };
    },
    brief() {
      return {
        from: "Tanvi Kulkarni", title: "Content Lead, Monsoon Roast",
        subject: "I can write four articles this month. Which keywords first?",
        body: "<p>Hi,</p><p>We have a keyword list in Keyword Explorer but nobody has turned it into a plan. I can only write four pieces this month, so I want the ones most likely to pay off.</p><p>Start with what's big, then find the ones that <b>sell</b> (shoppers, not browsers), then tell me which single keyword I should start with and why.</p><p>Tanvi</p>"
      };
    },
    tools(x) { return [{ id: "keywords", label: "Keyword Explorer", icon: "🔎", render(p) { AH.Tools.keywords(p, x.w); } }]; },
    tasks: [
      {
        id: "t1", type: "number", skills: ["keyword-selection"],
        prompt: "Untick “Include branded” and set <b>Min volume</b> to 3000. How many keywords are left?",
        truth: (x) => x.big.length, tol: { abs: 0 },
        wrong: () => "Not quite. Untick “Include branded” and set Min volume to 3000, then count the rows.",
        hints: () => ["Use the filters at the top of the tool.", "Branded keywords contain “monsoon roast”.", "Count the rows that remain."],
        explain: (x) => x.big.length + " non-branded keywords pull at least 3,000 searches a month."
      },
      {
        id: "t2", type: "choice", skills: ["keyword-selection"], cols: true,
        prompt: "Which <b>non-branded</b> keyword has the highest monthly search volume?",
        options: (x) => x.nb.map((k) => ({ id: k.kw, text: k.kw })).sort((a, b) => a.text.localeCompare(b.text)),
        correct: (x) => x.topVol.kw,
        why: () => "Another keyword is bigger. Sort by volume with branded keywords hidden.",
        hints: () => ["Click the Volume header.", "Don't count branded keywords.", "It has volume " + "over 9,000."],
        explain: (x) => "“" + x.topVol.kw + "” gets " + fmt(x.topVol.vol) + " searches a month, but we rank around position " + x.topVol.pos + " and its difficulty is " + x.topVol.kd + ". Big does not mean easy."
      },
      {
        id: "t3", type: "multi", skills: ["keyword-selection", "seo-opportunity"], cols: true,
        prompt: "Tanvi wants keywords from <b>shoppers</b>. Select every non-branded keyword where the intent is <b>Commercial or Transactional</b>, difficulty is <b>35 or lower</b>, and volume is at least <b>1,000</b>.",
        options: (x) => x.nb.map((k) => ({ id: k.kw, text: k.kw })).sort((a, b) => a.text.localeCompare(b.text)),
        correct: (x) => x.buy,
        hints: (x) => ["Filter Intent, Max difficulty 35 and Min volume 1000, with branded unticked.", "Intent can be Commercial or Transactional, so check both.", "<b>" + x.buy.join("</b>, <b>") + "</b>."],
        explain: (x) => x.buy.length + " keywords match. Commercial and transactional terms come from people comparing or ready to buy, so they tend to convert better than informational ones."
      },
      {
        id: "t4", type: "choice", skills: ["keyword-selection"], cols: true,
        prompt: "Rankings move. Which non-branded keyword <b>improved its position the most</b> (previous position minus current position)?",
        options: (x) => x.nb.map((k) => ({ id: k.kw, text: k.kw })).sort((a, b) => a.text.localeCompare(b.text)),
        correct: (x) => x.climb.kw,
        why: () => "Another keyword gained more places. Subtract the current position from the previous one.",
        hints: () => ["Compare Position with Previous position for each row.", "A lower position number is better.", "Look for the biggest gap."],
        explain: (x) => "“" + x.climb.kw + "” climbed from " + x.climb.prev + " to " + x.climb.pos + ". Momentum like that suggests the page is being rewarded, so strengthen it."
      },
      {
        id: "t5", type: "choice", skills: ["seo-opportunity"], cols: true,
        prompt: "Quick wins sit on page two (positions 11–20) with difficulty of 30 or less and volume of at least 1,500. Of those, which has the <b>largest volume</b>?",
        options: (x) => x.nb.map((k) => ({ id: k.kw, text: k.kw })).sort((a, b) => a.text.localeCompare(b.text)),
        correct: (x) => x.pick.kw,
        why: () => "Check that the keyword meets all four rules, then compare volume.",
        hints: () => ["Set position 11 to 20, max difficulty 30, min volume 1500, branded unticked.", "Sort the few remaining rows by volume.", "The top row."],
        explain: (x) => "“" + x.pick.kw + "” (" + fmt(x.pick.vol) + " searches, difficulty " + x.pick.kd + ", position " + x.pick.pos + ") is the best first bet."
      },
      {
        id: "t6", type: "memo", skills: ["insight-memo", "seo-opportunity"], minWords: 45, rows: 7,
        prompt: "<b>Deliverable.</b> Recommend the first article. Choose your approach, then in 3–4 sentences name the keyword and give its volume, difficulty and current position.",
        decision: {
          q: "Where should Tanvi start?",
          options: [
            { id: "a", text: "A keyword already on page two with real volume and modest difficulty: the quickest climb to page one." },
            { id: "b", text: "The biggest keyword on the list, whatever its difficulty or position." },
            { id: "c", text: "Branded keywords, because they have the best rankings." },
            { id: "d", text: "The easiest keyword, even if nobody searches for it." }
          ],
          correct: () => "a"
        },
        rubric: (x) => [
          { id: "k", label: "Names the keyword (" + x.pick.kw + ")", test: (t) => new RegExp(x.pick.kw.replace(/\s+/g, "\\s+"), "i").test(t) },
          { id: "v", label: "Gives its monthly volume", test: (t) => new RegExp(String(x.pick.vol).replace(/(\d)(\d{3})$/, "$1,?$2")).test(t) },
          { id: "d", label: "Gives its difficulty (" + x.pick.kd + ")", test: (t) => new RegExp("\\b" + x.pick.kd + "\\b").test(t) },
          { id: "p", label: "Gives its current position (" + x.pick.pos + ")", test: (t) => new RegExp("\\b" + x.pick.pos + "\\b").test(t) },
          { id: "w", label: "Explains why (page two, close, modest difficulty)", test: (t) => /page (two|2)|close|quick|low difficulty|modest|achievable|easier/i.test(t) }
        ],
        model: (x) => "<p><i>Tanvi, start with “" + x.pick.kw + "”. It gets " + fmt(x.pick.vol) + " searches a month, difficulty is only " + x.pick.kd + ", and we already sit at position " + x.pick.pos + " on page two, so a stronger article and a few internal links are the quickest route to page one. I would track its ranking for six weeks before judging the result.</i></p>"
      }
    ],
    debrief() {
      return "<p><b>What to practise next:</b></p><ul><li>Volume is not value. Combine volume, difficulty, intent and your current position.</li><li>Track the chosen keyword for 6–8 weeks before judging the result.</li><li>In <i>Launch Week</i> you will size the same opportunity against paid media and email.</li></ul>";
    }
  });
})();
