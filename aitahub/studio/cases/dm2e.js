/* Case dm-2e · The Free-Shipping Banner (Level 2, Experiment Lab). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.abkit, CID = "dm-2e";
  const spec = { seed: 4101, days: 28, traffic: 30000, segs: [{ id: "all", share: 1, props: {} }],
    metrics: [{ id: "conv", label: "Purchase rate", kind: "rate" }, { id: "aov", label: "Average order value", kind: "mean", of: "conv", sd: 430 }],
    base: { conv: { _: 0.03 }, aov: { _: 1050 } }, effect: { conv: { _: 0.03 }, aov: { _: -70 } }, novelty: { conv: { amp: 6, tau: 5 } } };
  AH.registerCase({
    id: CID,
    setup() { return { w: AH.abWorld(spec) }; },
    brief() {
      return { from: "Meera Iyer", title: "Head of Growth, Monsoon Roast",
        subject: "Free-shipping banner: the designer says ship it after three days",
        body: "<p>Hi,</p><p>We want to put a <b>“Free shipping on every order”</b> banner across the top of the store. Until now shipping was free only above ₹1,200, and the average order is about ₹1,050.</p><p>Our designer already looked at a quick split and says it 'obviously wins'. I'd like <b>you</b> to run the test properly before we pay for free shipping on every order for a year.</p><p>The Experiment Lab is set up. Design it, run it, and tell me what we learned, not just whether a number went up.</p>" };
    },
    tools: K.tool(CID, spec, "<b>Experiment Lab.</b> About 30,000 visitors a day reach the store. The <i>new version</i> shows the free-shipping banner; the <i>current version</i> does not. Work down the four steps. Your settings are locked once you launch, like a real test.", null),
    tasks: [
      K.planTask([K.S("a", "Decide the primary metric and the guardrails before launch"), K.S("b", "Work out how many visitors each arm needs for the lift that matters"), K.S("c", "Choose a duration made of whole weeks"), K.S("d", "Launch with a balanced split"), K.S("e", "Let the test run to the planned end"), K.S("f", "Read the result by week, not only the total"), K.S("g", "Decide and write down what you learned"), K.S("h", "Stop the moment the banner looks like a winner"), K.S("i", "Pick whichever metric looks best after the fact")],
        { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "d"], ["b", "c"], ["d", "e"], ["e", "f"], ["f", "g"]], forbidden: ["h", "i"], solution: ["a", "b", "c", "d", "e", "f", "g"] },
        "You decide success before the data exists, size the test, run it for what you committed to, and only then read it. Stopping on a good-looking day and choosing the metric afterwards are the two ways a test lies to you."),
      K.designTask(CID, spec, { ask: "Design the test in step 1 of the Experiment Lab. Choose what success means, what must not get worse, how the traffic is split and how long it runs. Lock it, then press Check.", primary: ["conv"], primaryMsg: "Primary metric is the purchase rate, the behaviour the banner is meant to change", guards: ["aov"], guardMsg: "Average order value is watched as a guardrail (free shipping can change basket size)",
        hints: ["Primary = the thing the banner should move. Guardrail = something it could damage.", "A longer test avoids one-off weekday effects. Use whole weeks.", "Try 14 days at a 50% split."], explain: "A primary metric, at least one guardrail, whole weeks and enough traffic: the design is settled before anyone sees a number." }),
      K.runTask(CID),
      K.num(CID, "n1", "What was the <b>relative lift in purchase rate</b> over your whole run, in %? (Read it from step 3, one decimal.)", (x) => { const r = K.res(CID, x.w, "conv"); return r ? r.stat.lift * 100 : null; }, { abs: 0.3 }, "That is the headline figure, the one that is easy to be fooled by. Next, the weeks."),
      K.num(CID, "n2", "Look at <b>Week 1</b> on its own, then your <b>last full week</b>. What was the <b>drop in relative lift</b> between them, in percentage points? (Week 1 lift minus last-week lift.)", (x) => { const st = AH.abState(CID), d = st.design; if (!d) return null; const wkL = (a, b) => AH.abStat(x.w, AH.abAgg(x.w, d.splitB / 100, b, null, a), "conv").lift * 100; const n = Math.floor(st.day / 7); return n < 2 ? null : wkL(0, 7) - wkL((n - 1) * 7, n * 7); }, { abs: 0.3 }, "The lift fades week over week. A banner is new only once, and the early excitement is not the long-run effect. That is a novelty effect.", { prefix: "" }),
      K.num(CID, "n3", "Switch the metric to <b>Average order value</b>. What was the difference in ₹ (new minus current) over your whole run?", (x) => { const r = K.res(CID, x.w, "aov"); return r ? r.stat.diff : null; }, { abs: 6 }, "Free shipping on every order removed the reason to add a second item to reach ₹1,200. Baskets got smaller."),
      K.hypo("h1", "What did the test tell you? Give each statement a verdict.", [["a", "Part of the early lift was novelty that faded over the weeks", "s"], ["b", "Free shipping increased the size of the average basket", "r"], ["c", "The week-1 lift is what the business will see every week from now on", "r"], ["d", "The traffic split was faulty (the arms are unequal)", "r"], ["e", "Purchase rate went up, but the average basket shrank, so the gain in revenue per visitor is much smaller than the purchase-rate lift suggests", "s"]], "A novelty effect fades (a). The basket shrank (b is wrong, e is right). The first week overstates the long run (c). The split was healthy (d): run the sample-ratio check to see it."),
      K.decisionTask(CID, ["keep", "rerun", "extend"], "A decision that matches the evidence: not shipping now (keep the current version, extend, or re-run with a shipping threshold)", "The honest call is not to ship on this evidence. The lift is shrinking, the baskets are smaller, and what the business earns per visitor is barely moved. A sensible next test keeps a threshold (free shipping above ₹1,000 say) so that shipping is still an incentive to add an item.")
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>Set the primary metric and a guardrail before launch. Whole weeks, enough traffic.</li><li>Read the result by week. If the lift is shrinking, the total flatters you.</li><li>A lift in one metric can hide damage in another. Check revenue per visitor, not just conversions.</li></ul>"; }
  });
})();
