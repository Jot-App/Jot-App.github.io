/* Case dm-3f · Social Proof on the Product Page (Level 3, Experiment Lab: segment heterogeneity). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.abkit, CID = "dm-3f";
  const spec = { seed: 6307, days: 28, traffic: 40000,
    segs: [{ id: "new", share: 0.6, props: { type: "New visitors" } }, { id: "ret", share: 0.4, props: { type: "Returning visitors" } }],
    metrics: [{ id: "conv", label: "Purchase rate", kind: "rate" }, { id: "aov", label: "Average order value", kind: "mean", of: "conv", sd: 430 }],
    base: { conv: { new: 0.022, ret: 0.055 }, aov: { _: 1100 } }, effect: { conv: { new: 0.14, ret: -0.07 }, aov: { _: 0 } } };
  const F = [["type", "New visitors"], ["type", "Returning visitors"]];
  const res = (x, f) => K.res(CID, x.w, "conv", f);
  AH.registerCase({
    id: CID,
    setup() { return { w: AH.abWorld(spec) }; },
    brief() {
      return { from: "Tanvi Shah", title: "Ecommerce Manager, Monsoon Roast",
        subject: "Reviews block on the product page: flat result, so why does the team disagree?",
        body: "<p>Hi,</p><p>We added a <b>customer-reviews and 'bought by 1,200 people' block</b> to the top of the product page and ran it for two weeks. Overall the purchase rate hardly moved, so one person says 'it does nothing, scrap it'. Another says she saw it work in the new-visitor numbers.</p><p>Please design the test properly, run it, and tell me what is <b>actually</b> going on. 40,000 visitors a day, 60% of them new.</p>" };
    },
    tools: K.tool(CID, spec, "<b>Experiment Lab.</b> About 40,000 visitors a day, 60% new, 40% returning. The new version shows reviews and a 'bought by 1,200 people' line at the top of the product page.", F),
    tasks: [
      K.planTask([K.S("a", "Decide the primary metric and the guardrail before launch"), K.S("b", "Size the test for the lift that matters"), K.S("c", "Run whole weeks at a balanced split"), K.S("d", "Check the split is healthy"), K.S("e", "Read the overall result"), K.S("f", "Break the result down by new and returning visitors"), K.S("g", "Decide what to ship, and to whom"), K.S("h", "Call a flat overall result 'no effect' and stop"), K.S("i", "Hunt through many segments until one is significant")],
        { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "c"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"], ["f", "g"]], forbidden: ["h", "i"], solution: ["a", "b", "c", "d", "e", "f", "g"] },
        "Decide which segments you will look at before you see the result: new against returning is a reasoned split, not a fishing trip. A flat average can hide two opposite effects."),
      K.designTask(CID, spec, { ask: "Design the test in step 1 of the Experiment Lab. Lock it, then press Check.", primary: ["conv"], primaryMsg: "Primary metric is the purchase rate", guards: ["aov"], guardMsg: "Average order value is watched as a guardrail",
        hints: ["Primary = the behaviour reviews should change. Guardrail = basket size.", "Whole weeks, balanced split.", "Try 14 days at 50%."], explain: "Purchase rate as primary, order value as guardrail, enough traffic for both arms." }),
      K.runTask(CID),
      K.num(CID, "n1", "What was the <b>overall relative lift in purchase rate</b> (all visitors), in %?", (x) => { const r = res(x); return r ? r.stat.lift * 100 : null; }, { abs: 0.3 }, "Close to zero, and not significant. This is the number that made one colleague say 'it does nothing'."),
      K.num(CID, "n2", "Now the <b>New visitors</b> segment. What was the relative lift in purchase rate, in %?", (x) => { const r = res(x, { prop: "type", value: "New visitors" }); return r ? r.stat.lift * 100 : null; }, { abs: 0.3 }, "New visitors bought clearly more often. Social proof helps people who do not know you yet."),
      K.num(CID, "n3", "Now <b>Returning visitors</b>. What was the relative lift in purchase rate, in %?", (x) => { const r = res(x, { prop: "type", value: "Returning visitors" }); return r ? r.stat.lift * 100 : null; }, { abs: 0.3 }, "Returning visitors bought less often. For them the block is clutter on a page they already trust."),
      K.hypo("h1", "What is going on? Give each statement a verdict.", [["a", "The reviews block has no effect on anyone, because the overall result is flat", "r"], ["b", "The block helps new visitors", "s"], ["c", "The block hurts returning visitors", "s"], ["d", "The overall result is flat because the two opposite effects cancel out", "s"], ["e", "The split between the arms was faulty", "r"]], "A flat average is the sum of a gain and a loss (a is wrong, b, c and d are right). The split was healthy: run the sample-ratio check to see it."),
      K.decisionTask(CID, ["segment", "rerun"], "Ship to new visitors only (or re-run as a segmented test), do not ship to everyone", "Show the block to new visitors only, and keep the page unchanged for returning visitors. Confirm with a follow-up test, since segment results are more fragile than the headline.")
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>A flat overall result can hide a winner and a loser.</li><li>Choose your segments for a reason, before you look. Many segments, and one will look significant by chance.</li><li>'Ship to everyone' is not the only decision. Targeting is one too.</li></ul>"; }
  });
})();
