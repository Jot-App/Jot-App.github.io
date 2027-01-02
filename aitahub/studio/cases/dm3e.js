/* Case dm-3e · The Subject Line That Won (Level 3, Experiment Lab: sample ratio mismatch, inflated opens, guardrail). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.abkit, CID = "dm-3e";
  const spec = { seed: 5203, days: 28, traffic: 6000, srm: { seg: "ios", loss: 0.15, from: 0 },
    segs: [{ id: "ios", share: 0.45, props: { client: "Apple Mail" } }, { id: "oth", share: 0.55, props: { client: "Other clients" } }],
    metrics: [{ id: "click", label: "Click rate", kind: "rate" }, { id: "open", label: "Open rate", kind: "rate" }, { id: "purch", label: "Purchase rate", kind: "rate" }, { id: "unsub", label: "Unsubscribe rate", kind: "rate" }],
    base: { open: { ios: 0.55, oth: 0.24 }, click: { ios: 0.02, oth: 0.05 }, purch: { _: 0.008 }, unsub: { _: 0.004 } },
    effect: { open: { _: 0.12 }, click: { _: 0.01 }, purch: { _: -0.03 }, unsub: { _: 0.4 } } };
  const F = [["client", "Apple Mail"], ["client", "Other clients"]];
  const res = (x, m, f) => K.res(CID, x.w, m, f);
  AH.registerCase({
    id: CID,
    setup() { return { w: AH.abWorld(spec) }; },
    brief() {
      return { from: "Karan Malhotra", title: "Lifecycle Lead, Monsoon Roast",
        subject: "Subject line B beat A by a mile. Can I roll it out?",
        body: "<p>Hi,</p><p>For the welcome email to new subscribers (about 6,000 a day) we want to test the current subject line against a new, more curious one. The agency ran a first look and says <b>B won on open rate</b>, so I'm ready to switch everything over.</p><p>Before I do, I would like you to run it properly in the Experiment Lab. I don't just want 'which won'. I want to know <b>whether I can trust the test</b>, and what it costs us if I'm wrong.</p>" };
    },
    tools: K.tool(CID, spec, "<b>Experiment Lab.</b> About 6,000 welcome emails are sent a day. Each new subscriber is meant to be assigned at random to the current or the new subject line. Measures: opens, clicks, purchases, and unsubscribes.", F),
    tasks: [
      K.planTask([K.S("a", "Choose the primary metric and the guardrails before launch"), K.S("b", "Check whether the test has enough emails for the primary metric"), K.S("c", "Launch with a balanced split over whole weeks"), K.S("d", "Run the sample-ratio check before reading any result"), K.S("e", "Read the result in the segments as well as overall"), K.S("f", "Decide, and write down what you learned"), K.S("g", "Pick open rate as the winner because it moves fastest"), K.S("h", "Skip the split check if the top-line p-value is small")],
        { required: ["a", "b", "c", "d", "e", "f"], order: [["a", "c"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"]], forbidden: ["g", "h"], solution: ["a", "b", "c", "d", "e", "f"] },
        "The split check comes before any result. If the arms are not what you asked for, randomisation failed and nothing after it can be trusted."),
      K.designTask(CID, spec, { ask: "Design the test in step 1. Think about which metric can be trusted, which can be powered in two weeks and which must not get worse. Lock it, then press Check.", primary: ["click"], primaryMsg: "Primary metric is the click rate: opens are inflated by Apple's mail privacy and purchases are too rare to power in two weeks", guards: ["unsub"], guardMsg: "Unsubscribe rate is watched as a guardrail (a curious subject line can annoy people)",
        hints: ["Open rate is the easiest to move and the least reliable. Purchases are rare, so their power is thin.", "Use the power helper: it tells you how many emails each arm needs.", "Primary = click rate. Guardrail = unsubscribe rate. 50% for 14 days."], explain: "Clicks are a real human action with enough volume to power the test. Unsubscribes guard against a subject line that wins attention and loses goodwill." }),
      K.runTask(CID),
      K.num(CID, "n1", "What was the <b>relative lift in open rate</b> overall, in %? (All visitors, whole run.)", (x) => { const r = res(x, "open"); return r ? r.stat.lift * 100 : null; }, { abs: 0.3 }, "B looks like a clear winner on opens. That is what the agency saw. Read on."),
      K.num(CID, "n2", "Now the <b>click rate</b>. What was the relative lift overall, in %?", (x) => { const r = res(x, "click"); return r ? r.stat.lift * 100 : null; }, { abs: 0.3 }, "Even clicks look like a win overall, and a significant one. Hold that thought: the next check shows why this comparison is too good to trust."),
      K.num(CID, "n3", "Run the <b>sample-ratio check</b> overall. What share of all delivered emails went to the new subject line (%)? The split asked for 50%.", (x) => { const r = res(x, "click"); return r ? r.srm.shareB * 100 : null; }, { abs: 0.15 }, "The new arm got fewer emails than you asked for, and the chi-square p-value is tiny. That cannot be chance."),
      K.num(CID, "n4", "Select the <b>Apple Mail</b> segment and run the check again. What share of Apple Mail emails went to the new subject line (%)?", (x) => { const r = res(x, "click", { prop: "client", value: "Apple Mail" }); return r ? r.srm.shareB * 100 : null; }, { abs: 0.15 }, "The randomiser dropped a fifth of Apple Mail subscribers from the new arm. The other clients sit at 50%. The bug lives in one place, and it affects the open rate, because Apple Mail opens are the most inflated."),
      K.hypo("h1", "What can you conclude? Give each statement a verdict.", [["a", "The higher open rate proves that subject line B is better", "r"], ["b", "Randomisation is broken for one mail client, so the headline comparison can't be trusted until it is fixed", "s"], ["c", "Subject line B raised the unsubscribe rate", "s"], ["d", "Subject line B really does drive more clicks than A", "u"], ["e", "Subject line B raised the purchase rate significantly", "r"]], "Open rate is not a reliable measure (a). The split is broken (b). B annoyed some people (c). The overall click lift is inflated because B lost a group of low-clicking Apple Mail subscribers, and in the clean segment it is not reliable (d: can't tell yet). Purchases did not move reliably (e)."),
      K.decisionTask(CID, ["rerun", "keep"], "Fix the setup and re-run, or keep the current subject line, not ship B", "You cannot ship on a test with a broken split, a click lift that may be an artefact of it, and a guardrail moving the wrong way. Fix the assignment bug, re-run, and judge B on clicks and unsubscribes.")
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>Always run the sample-ratio check first. It is the smoke alarm for a broken experiment.</li><li>Choose a primary metric that is human and powerful enough. Opens are neither.</li><li>Guardrails catch the winner that loses goodwill.</li></ul>"; }
  });
})();
