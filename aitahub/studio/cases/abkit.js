/* Builders shared by the A/B test cases. */
(function () {
  "use strict";
  const AH = window.AH;
  const K = (AH.abkit = {});
  K.baseRate = (spec) => (mid) => { const m = spec.metrics.find((q) => q.id === mid); if (!m || m.kind !== "rate") return null; return spec.segs.reduce((a, s) => a + s.share * (spec.base[mid][s.id] !== undefined ? spec.base[mid][s.id] : spec.base[mid]._), 0); };
  K.need = (spec, d) => { const b = K.baseRate(spec)(d.primary); return b ? AH.abNeeded(b, d.mde) : 0; };
  K.have = (spec, d) => { const sb = d.splitB / 100; return Math.round(spec.traffic * 1.02 * Math.min(sb, 1 - sb) * d.days); };
  K.tool = (cid, spec, about, filters) => (x) => [{ id: "abtest", label: "Experiment Lab", icon: "🧪", render(p) { AH.Tools.abtest(p, x.w, { cid, about, filters, baseRate: K.baseRate(spec), dailyTraffic: spec.traffic * 1.02 }); } }];
  K.designTask = (cid, spec, rules) => ({ id: "d1", type: "sim", skills: ["experiment-design"], prompt: "Design the test in the Experiment Lab and lock it.", ask: rules.ask, note: "Use step 1 in the Experiment Lab, then press Check.",
    hints: () => rules.hints, explain: () => rules.explain,
    test: () => { const d = AH.abState(cid).design; if (!d) return [{ ok: false, msg: "Lock a design first: choose the settings in step 1 of the Experiment Lab and launch." }];
      const need = K.need(spec, d), have = K.have(spec, d);
      return [{ ok: rules.primary.indexOf(d.primary) >= 0, msg: rules.primaryMsg }, { ok: rules.guards.every((g) => d.guards.indexOf(g) >= 0), msg: rules.guardMsg }, { ok: d.days >= 14 && d.days % 7 === 0, msg: "Runs in whole weeks, at least two (you chose " + d.days + " days), so weekday patterns balance out" }, { ok: !need || have >= need, msg: "Enough traffic to detect the lift you said mattered (needs " + AH.num(need) + " per arm, gets " + AH.num(have) + ")" }, { ok: d.splitB >= 40 && d.splitB <= 60, msg: "A balanced split (40% to 60%)" }]; } });
  K.runTask = (cid) => ({ id: "d2", type: "sim", skills: ["experiment-design"], prompt: "Run the test to its planned end.", ask: "Run the test. Let it finish what you planned. Don't stop early because the numbers look good.", note: "Step 2 in the Experiment Lab. Look at the evidence as it builds, but decide when to stop before you start.",
    hints: () => ["Use the run buttons in step 2.", "Stopping early with a promising p-value is the classic mistake.", "Press “Run to planned end”."],
    explain: () => "A test runs for the length you committed to, whatever the numbers do on the way.",
    test: () => { const st = AH.abState(cid), d = st.design; if (!d) return [{ ok: false, msg: "Lock a design first." }]; return [{ ok: st.day >= d.days && !st.stopped, msg: "Ran the full " + d.days + " planned days (you reached day " + st.day + (st.stopped ? ", stopped early" : "") + ")" }]; } });
  K.decisionTask = (cid, accept, msg, explain) => ({ id: "d3", type: "sim", skills: ["decision-making"], prompt: "Record your decision and what you learned.", ask: "Make the call and record what you learned, in step 4 of the Experiment Lab (at least 15 words).", note: "Step 4 appears once the test has ended.",
    hints: () => ["Choose a decision from the list and write the lesson in your own words.", "Your note must explain why, not restate the decision.", msg], explain: () => explain,
    test: () => { const st = AH.abState(cid), words = (st.note || "").trim() ? st.note.trim().split(/\s+/).length : 0; return [{ ok: accept.indexOf(st.decision) >= 0, msg: msg }, { ok: words >= 15, msg: "A learning note of at least 15 words (you wrote " + words + ")" }]; } });
  K.planTask = (steps, rules, explain) => ({ id: "p0", type: "plan", skills: ["experiment-design"], prompt: "Before you launch anything: plan the test.", ask: "Before you launch anything, plan the experiment. Pick the steps that a careful experimenter would take, and put them in order. Leave out the shortcuts.", steps: () => steps, rules: () => rules, explain: () => explain, hints: () => ["Decisions about success come before data exists.", "Anything you check should be checked before you rely on it.", "Drop the steps that let the numbers decide what counts as success."] });
  K.S = (id, text) => ({ id, text });
  K.hypo = (tid, q, hs, explain) => ({ id: tid, type: "hypo", skills: ["hypothesis-testing"], prompt: q, ask: q, hypotheses: () => hs.map((h) => ({ id: h[0], text: h[1] })), verdicts: () => { const o = {}; hs.forEach((h) => (o[h[0]] = h[2])); return o; }, explain: () => explain, hints: () => ["Settle each from what your own test showed.", "Use the segment and the day selectors to check.", "“Can't tell yet” is right only when your data truly cannot decide it."] });
  /* a number task whose truth comes from the learner's own run */
  K.num = (cid, id, ask, f, tol, explain, extra) => Object.assign({ id, type: "number", skills: ["hypothesis-testing"], prompt: ask, ask, truth: (x) => { const v = f(x); return v === null || v === undefined ? NaN : v; }, tol, wrong: () => "Not quite. Re-read it from the Experiment Lab at the end of your run, using the settings the task names.", hints: () => ["Use the Metric and Segment selectors in step 3.", "Read the value at the last day of your run.", "Check the units: percent, rupees, or a p-value."], explain }, extra || {});
  K.res = (cid, w, mid, filt) => (AH.abState(cid).design ? AH.abResult(w, cid, filt, mid) : null);
})();
