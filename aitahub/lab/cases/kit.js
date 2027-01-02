/* Small helpers so each Lab case stays short. Every code task carries its full solution (last hint). */
(function () {
  "use strict";
  const AH = window.AH, R = String.raw;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const solHint = (sol) => sol.trim().split("\n").map((l) => "<code>" + esc(l).replace(/^( +)/, (m) => "&nbsp;".repeat(m.length)) + "</code>").join("<br>");
  const guard = (nums) => !nums || !nums.length ? "" :
    "need(" + nums.map((n) => "'" + n + "'").join(", ") + ")\nfor _gv in (" + nums.map((n) => "'" + n + "'").join(", ") + ",):\n    if not _isnum(_ns[_gv]):\n        check(False, '', '[[' + _gv + ']] still is not a number. Replace the ... with code.')\n        stop()\n";
  // The author lists only the lines that answer the blanks. The full, runnable cell is the starter with those lines swapped in.
  const tgt = (l) => { const m = /^(\S.*?)\s=\s/.exec(l); if (m && !/^(if|for|while|def|return)\b/.test(m[1])) return m[1]; const c = /^([A-Za-z_][\w.]*)\(/.exec(l); return c && !/^(print|check|info)$/.test(c[1]) ? c[1] : null; };
  const full = (starter, sol) => {
    const map = {}; sol.trim().split("\n").forEach((l) => { const t = tgt(l); if (t) map[t] = l; });
    const used = new Set(); const out = starter.split("\n").map((l) => { const t = tgt(l); if (t && map[t]) { used.add(t); return map[t]; } return l; });
    Object.keys(map).forEach((t) => { if (!used.has(t)) out.push(map[t]); });
    return out.join("\n").replace(/\n+$/, "\n");
  };
  const K = AH.kit = {
    code(o) {
      const fullSol = o.full || full(o.starter, o.solution || "");
      o = Object.assign({}, o, { solution: fullSol });
      const hints = (o.hints || []).concat([solHint(o.solution)]);
      return { id: o.id, type: "code", skills: o.skills, files: o.files, packages: o.packages || [], timeout: o.timeout || 90000,
        prompt: o.prompt, ask: o.ask, starter: o.starter, solution: o.solution, hints, explain: o.explain || "",
        check: o.ref + "\n" + guard(o.nums) + (o.need ? "need(" + o.need.map((n) => "'" + n + "'").join(", ") + ")\n" : "") + o.body };
    },
    gap(o) {
      return { id: o.id, type: "gap", skills: o.skills, files: o.files, prompt: o.prompt, template: o.template, explain: o.explain || "",
        blanks: o.blanks.map((b) => ({ q: b.q, options: b.options, answer: 0, why: b.why })) };
    },
    choice(o) {
      return { id: o.id, type: "choice", skills: o.skills, prompt: o.prompt,
        options: o.options.map((x) => ({ id: x[0], text: x[1] })), correct: () => o.correct,
        why: (v) => o.why[v], hints: o.hints || ["Re-read the numbers you produced above.", "Think about what the data does and does not show.", "Statement <b>" + o.correct + "</b>."], explain: o.explain || "" };
    },
    memo(o) {
      return { id: o.id, type: "memo", skills: o.skills, minWords: o.minWords || 55, rows: 8, prompt: o.prompt,
        rubric: () => o.rubric.map((r, i) => ({ id: "r" + i, label: r[0], test: (t) => r[1].test(t) })), model: () => "<p><i>" + o.model + "</i></p>" };
    }
  };
  K.plan = (steps, rules, explain) => ({ id: "p0", type: "plan", skills: ["experiment-thinking"], prompt: "Before you write any code: build your plan.", ask: "Before you write any code, plan the analysis. Pick the steps you would take and put them in order. Leave out the ones that would mislead you.", steps: () => steps, rules: () => rules, explain: () => explain, hints: () => ["Start with checking the data, and end with what you would tell the stakeholder.", "A step that uses a result must come after the step that produces it.", "Drop steps that skip validation or bend the evidence toward a preferred answer."] });
  K.hypo = (tid, q, hs, explain, skills) => ({ id: tid, type: "hypo", skills: skills || ["decision-making"], prompt: q, ask: q, hypotheses: () => hs.map((h) => ({ id: h[0], text: h[1] })), verdicts: () => { const o = {}; hs.forEach((h) => (o[h[0]] = h[2])); return o; }, explain: () => explain, hints: () => ["Settle each one from what your own results showed, not from instinct.", "“Can't tell yet” fits only when the data genuinely can't decide it.", "Re-read your earlier outputs: most of these are answered there."] });
  K.S = (id, text) => ({ id, text });
  AH.kit.R = R;
})();
