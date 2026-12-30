/* aitahub learning platform: router, lesson renderer, runnable cells, quizzes, progress. */
(function () {
  "use strict";
  const C = window.COURSE, R = window.Runner;
  const KEY = "aitahub.learn.v1";

  /* ------------------------------------------------------------- storage */
  let S = { done: {}, code: {}, quiz: {}, quizFirst: {}, reflect: {}, checklist: {}, blank: {}, last: null };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  S.blank = S.blank || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const bump = () => { save(); document.dispatchEvent(new Event("ah-progress")); };

  /* ------------------------------------------------------------- helpers */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v === false || v == null) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  }
  const $ = (sel, root) => (root || document).querySelector(sel);

  const PY_KW = new Set("False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" "));
  function highlight(code) {
    const re = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(\d+\.?\d*)\b|\b([A-Za-z_]\w*)\b(?=\s*\()|\b([A-Za-z_]\w*)\b/g;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      if (m[1]) out += '<span class="tk-c">' + esc(m[1]) + "</span>";
      else if (m[2]) out += '<span class="tk-s">' + esc(m[2]) + "</span>";
      else if (m[3]) out += '<span class="tk-n">' + m[3] + "</span>";
      else if (m[4]) out += PY_KW.has(m[4]) ? '<span class="tk-k">' + m[4] + "</span>" : '<span class="tk-f">' + m[4] + "</span>";
      else if (m[5]) out += PY_KW.has(m[5]) ? '<span class="tk-k">' + m[5] + "</span>" : m[5];
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }
  const codeBlock = (code) => {
    const pre = h("pre", { class: "codeblock" }, h("code", { html: highlight(code.replace(/\n$/, "")) }));
    const btn = h("button", { class: "copy", type: "button", onclick: () => { navigator.clipboard && navigator.clipboard.writeText(code); btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy"), 1200); } }, "Copy");
    return h("div", { class: "codewrap" }, pre, btn);
  };

  /* ------------------------------------------------------------- progress */
  const REQ = new Set(["quiz", "ex", "reflect", "checklist"]);
  const reqBlocks = (s) => s.blocks.filter((b) => REQ.has(b.t));
  function blockDone(b) {
    if (b.t === "checklist") return !!S.done[b.uid];
    return !!S.done[b.uid];
  }
  function sessProgress(s) {
    const r = reqBlocks(s);
    const d = r.filter(blockDone).length;
    return { done: d, total: r.length, complete: r.length > 0 && d === r.length };
  }
  function overall() {
    const all = C.ordered();
    const done = all.filter((s) => sessProgress(s).complete).length;
    return { done, total: all.length };
  }

  /* ------------------------------------------------------------- layout refs */
  const sidebar = $("#sidebar"), main = $("#main"), chip = $("#pychip");

  R.onChange((state, msg) => {
    chip.dataset.state = state;
    chip.textContent = state === "ready" ? "Python ready" : state === "failed" ? "Python unavailable" : state === "idle" ? "Python: idle" : msg;
    chip.title = msg;
  });

  /* ------------------------------------------------------------- sidebar */
  function renderSidebar(currentId) {
    sidebar.innerHTML = "";
    const o = overall();
    sidebar.append(
      h("a", { class: "side-home" + (currentId == null ? " active" : ""), href: "#/" }, "Course home"),
      h("div", { class: "side-progress" },
        h("div", { class: "bar" }, h("i", { style: `width:${(o.done / o.total) * 100}%` })),
        h("span", {}, `${o.done} of ${o.total} sessions complete`))
    );
    C.weeks.forEach((w) => {
      const sessions = C.ordered().filter((s) => s.week === w.n);
      const hasCur = sessions.some((s) => s.id === currentId);
      const det = h("details", { class: "wk wk-" + w.color, open: hasCur || currentId == null || w.n === 0 ? true : false });
      det.append(h("summary", {}, h("i", { class: "wdot" }), h("span", {}, h("b", {}, w.name), h("small", {}, w.title))));
      const ul = h("ul", {});
      sessions.forEach((s) => {
        const p = sessProgress(s);
        ul.append(h("li", {}, h("a", { href: "#/s/" + s.id, class: (s.id === currentId ? "active " : "") + (p.complete ? "done" : "") },
          h("i", { class: "sdot " + C.types[s.type].cls }),
          h("span", { class: "sl" }, h("em", {}, s.id === "0" ? "" : s.id), " ", s.title),
          p.complete ? h("span", { class: "tick" }, "✓") : null)));
      });
      det.append(ul);
      sidebar.append(det);
    });
  }

  /* ------------------------------------------------------------- blocks */
  function renderBlock(b, s) {
    switch (b.t) {
      case "h": return h(b.level === 3 ? "h3" : "h2", { id: b.anchor }, b.text);
      case "p": return h("p", { html: b.html });
      case "ul": return h("ul", { class: "list", html: b.items.map((i) => "<li>" + i + "</li>").join("") });
      case "ol": return h("ol", { class: "list", html: b.items.map((i) => "<li>" + i + "</li>").join("") });
      case "callout": return h("div", { class: "callout k-" + (b.kind || "note") }, b.title ? h("b", {}, b.title) : null, h("div", { html: b.html }));
      case "code": return codeBlock(b.code);
      case "html": return h("div", { class: "rawhtml", html: b.html });
      case "table": return h("div", { class: "tablewrap" }, h("table", { class: "tbl" },
        h("thead", {}, h("tr", {}, b.head.map((x) => h("th", { html: x })))),
        h("tbody", {}, b.rows.map((r) => h("tr", {}, r.map((x) => h("td", { html: x })))))));
      case "steps": return h("ol", { class: "steps" }, b.items.map((it) => h("li", {}, h("b", {}, it.title), h("div", { html: it.html }))));
      case "takeaways": return h("div", { class: "takeaways" }, h("b", {}, "Key takeaways"), h("ul", { class: "list", html: b.items.map((i) => "<li>" + i + "</li>").join("") }));
      case "widget": return widget(b);
      case "try": return cell(b, s, false);
      case "ex": return cell(b, s, true);
      case "quiz": return quiz(b);
      case "reflect": return reflect(b);
      case "checklist": return checklist(b);
      case "score": return score(b, s);
      default: return h("div", {}, "[unknown block " + b.t + "]");
    }
  }

  /* ---- quiz */
  function quiz(b) {
    const wrap = h("div", { class: "quiz" });
    const fb = h("div", { class: "qfb" });
    const opts = h("div", { class: "qopts" });
    let attempts = 0;
    const setDone = (idx) => {
      opts.querySelectorAll("button").forEach((x, i) => { x.disabled = true; x.classList.toggle("right", i === b.answer); });
      fb.className = "qfb good"; fb.innerHTML = "<b>Correct.</b> " + b.why;
    };
    b.options.forEach((o, i) => {
      opts.append(h("button", { type: "button", class: "qopt", html: o, onclick: (ev) => {
        if (S.done[b.uid]) return;
        attempts++;
        if (S.quizFirst[b.uid] === undefined) S.quizFirst[b.uid] = i === b.answer;
        if (i === b.answer) { S.done[b.uid] = true; S.quiz[b.uid] = i; setDone(i); bump(); }
        else {
          ev.currentTarget.classList.add("wrong"); ev.currentTarget.disabled = true;
          fb.className = "qfb bad";
          fb.innerHTML = attempts >= 2 ? "<b>Not quite.</b> " + (b.hint || "Think about it once more.") : "<b>Not quite.</b> Have another go.";
        }
        save();
      } }));
    });
    wrap.append(h("div", { class: "qq" }, h("span", { class: "qtag" }, "Check"), h("span", { html: b.q })), opts, fb);
    if (S.done[b.uid]) setDone(S.quiz[b.uid]);
    return wrap;
  }

  /* ---- reflection */
  function reflect(b) {
    const min = b.min || 40;
    const ta = h("textarea", { class: "reflect-ta", rows: 5, placeholder: b.placeholder || "Write in your own words…" });
    ta.value = S.reflect[b.uid] || "";
    const cnt = h("span", { class: "rcount" });
    const upd = () => {
      const n = ta.value.trim().length;
      cnt.textContent = n >= min ? "✓ Saved" : `${n}/${min} characters`;
      cnt.className = "rcount" + (n >= min ? " ok" : "");
    };
    ta.addEventListener("input", () => {
      S.reflect[b.uid] = ta.value;
      const was = !!S.done[b.uid];
      S.done[b.uid] = ta.value.trim().length >= min;
      upd();
      if (was !== S.done[b.uid]) bump(); else save();
    });
    upd();
    return h("div", { class: "reflect" }, h("div", { class: "qtag" }, "Write-up"), h("div", { class: "rprompt", html: b.prompt }), ta, cnt);
  }

  /* ---- checklist */
  function checklist(b) {
    const st = S.checklist[b.uid] || (S.checklist[b.uid] = b.items.map(() => false));
    const wrap = h("div", { class: "checklist" }, h("div", { class: "qtag" }, b.title || "Before you finish"));
    b.items.forEach((it, i) => {
      const cb = h("input", { type: "checkbox" }); cb.checked = !!st[i];
      cb.addEventListener("change", () => {
        st[i] = cb.checked; const all = st.every(Boolean); const was = !!S.done[b.uid]; S.done[b.uid] = all;
        was !== all ? bump() : save();
      });
      wrap.append(h("label", {}, cb, h("span", { html: it })));
    });
    return wrap;
  }

  /* ---- readiness score */
  function score(b, s) {
    const box = h("div", { class: "score" });
    const ids = s.blocks.filter((x) => x.t === "quiz").map((x) => x.uid);
    const draw = () => {
      const answered = ids.filter((id) => S.done[id]).length;
      const right = ids.filter((id) => S.quizFirst[id] === true).length;
      if (answered < ids.length) { box.innerHTML = `<b>Your result appears here</b><p>Answer all ${ids.length} questions above (${answered} done).</p>`; return; }
      let msg, cls;
      const r = right / ids.length;
      if (r >= 0.85) { cls = "good"; msg = "You're ready. Head straight to Week 1."; }
      else if (r >= 0.55) { cls = "mid"; msg = "Nearly there. Week 1 will work, but skim a Python basics refresher first. The <a href='https://docs.python.org/3/tutorial/introduction.html' target='_blank' rel='noopener'>official Python tutorial</a> (sections 3 to 5) covers exactly what you need."; }
      else { cls = "low"; msg = "Spend a few hours on Python basics before starting, or the exercises will be frustrating. The <a href='https://docs.python.org/3/tutorial/' target='_blank' rel='noopener'>official Python tutorial</a> is a free start. You can still read the theory sessions."; }
      box.className = "score " + cls;
      box.innerHTML = `<b>${right} of ${ids.length} right first time</b><p>${msg}</p>`;
    };
    draw();
    document.addEventListener("ah-progress", draw);
    return box;
  }

  /* ------------------------------------------------------------- run cells */
  const FRIENDLY = {
    NameError: "Python doesn't know that name. Check the spelling, and that you've defined it on an earlier line (or run the cell above first).",
    KeyError: "That column or key doesn't exist. Print <code>df.columns</code> to see the exact names. They're case-sensitive.",
    FileNotFoundError: "That data file wasn't found. Use the file name exactly as shown in the data chips above the editor.",
    SyntaxError: "Python couldn't read this line. Look for a missing bracket, quote, comma or colon.",
    IndentationError: "Indentation is off. Python groups code by consistent spaces at the start of the line.",
    TypeError: "A value is the wrong type for that operation (for example text where a number is expected).",
    AttributeError: "That object doesn't have that method or column. Check the spelling, and whether it's a DataFrame or a Series.",
    ValueError: "The value is the right type but not acceptable here. Read the message for what Python expected.",
    ZeroDivisionError: "Something was divided by zero. Check the denominator.",
    ImportError: "That library isn't available in this in-browser Python."
  };

  function renderResult(out, res, graded, onpass) {
    out.innerHTML = "";
    if (res.error) {
      const e = res.error;
      out.append(h("div", { class: "err" },
        h("b", {}, e.type + ": "), h("span", {}, e.message),
        e.line ? h("div", { class: "errline" }, "line " + e.line + (e.src ? ":  " + e.src : "")) : null,
        FRIENDLY[e.type] ? h("div", { class: "errhint", html: FRIENDLY[e.type] }) : null));
    }
    if (res.stdout) out.append(h("pre", { class: "stdout" }, res.stdout));
    if (res.stderr) out.append(h("pre", { class: "stderr" }, res.stderr));
    if (res.display) out.append(res.display.html ? h("div", { class: "dfwrap", html: res.display.html }) : h("pre", { class: "stdout" }, res.display.text));
    (res.figs || []).forEach((b64) => out.append(h("img", { class: "fig", alt: "Chart output", src: "data:image/png;base64," + b64 })));
    (res.widgets || []).forEach((w) => { if (w.kind === "threshold") out.append(thresholdWidget(w)); });
    if (!out.children.length && !res.checks) out.append(h("div", { class: "muted" }, "(no output) Use print(...) or end the cell with a variable to see it."));
    if (graded && res.checks) {
      const total = res.checks.filter((c) => c.ok !== null).length, okn = res.checks.filter((c) => c.ok === true).length;
      const box = h("div", { class: "checks " + (res.passed ? "pass" : "fail") },
        h("div", { class: "chead" }, res.passed ? "✓ All checks passed" : `${okn} of ${total} checks passed`));
      res.checks.forEach((c) => box.append(h("div", { class: "crow " + (c.ok === true ? "ok" : c.ok === false ? "no" : "info") },
        h("i", {}, c.ok === true ? "✓" : c.ok === false ? "✗" : "i"), h("span", { html: esc(c.msg).replace(/`([^`]+)`|\[\[([^\]]+)\]\]/g, (m, a, b) => "<code>" + (a || b) + "</code>") }))));
      out.append(box);
      if (res.passed) onpass();
    }
  }

  function cell(b, s, graded) {
    const sid = "sess-" + s.id;
    const wrap = h("div", { class: "cell" + (graded ? " graded" : "") });
    const head = h("div", { class: "chead2" },
      h("span", { class: "ctag " + (graded ? "ex" : "try") }, graded ? "Exercise" : "Try it"),
      h("b", {}, b.title || ""),
      graded ? h("span", { class: "cstate", id: "st-" + b.uid }) : null);
    wrap.append(head);
    if (b.prompt) wrap.append(h("div", { class: "cprompt", html: b.prompt }));
    if (b.files && b.files.length) wrap.append(h("div", { class: "files" }, "Data files: ", b.files.map((f) => h("a", { class: "fchip", href: "data/" + f, download: f, title: "Download " + f }, f))));
    const ta = h("textarea", { class: "editor", spellcheck: "false", autocapitalize: "off", autocomplete: "off" });
    const wk = (COURSE.weeks || []).find((w) => w.n === s.week) || {};
    const noSol = !!wk.noSolution;
    const blanks = !graded && b.blank ? (Array.isArray(b.blank) ? b.blank : [b.blank]) : null;
    const fillTemplate = (n) => {
      let code = b.code;
      blanks.forEach((bl, i) => { code = code.replace("___", i < n ? bl.options[bl.answer].c : "___"); });
      return code;
    };
    if (blanks) {
      const n = S.blank[b.uid] || 0;
      ta.value = n >= blanks.length && S.code[b.uid] != null ? S.code[b.uid] : fillTemplate(n);
      ta.readOnly = n < blanks.length;
    } else {
      ta.value = S.code[b.uid] != null ? S.code[b.uid] : b.starter || b.code || "";
    }
    const fit = () => { ta.rows = Math.min(30, Math.max(6, ta.value.split("\n").length + 1)); };
    fit();
    ta.addEventListener("input", () => { S.code[b.uid] = ta.value; fit(); save(); });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const st = ta.selectionStart, en = ta.selectionEnd;
        ta.setRangeText("    ", st, en, "end"); ta.dispatchEvent(new Event("input"));
      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
      else if (e.key === "Enter") {
        const st = ta.selectionStart, before = ta.value.slice(0, st), line = before.split("\n").pop();
        let ind = (line.match(/^\s*/) || [""])[0];
        if (/:\s*$/.test(line)) ind += "    ";
        e.preventDefault(); ta.setRangeText("\n" + ind, st, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input"));
      }
    });
    const out = h("div", { class: "cout" });
    const runBtn = h("button", { class: "btn run", type: "button", onclick: () => run() }, "▶ Run", h("small", {}, " Ctrl+Enter"));
    const resetBtn = h("button", { class: "btn ghost", type: "button", onclick: () => {
      if (!confirm("Reset this editor to the starting code? Your changes will be lost.")) return;
      if (blanks) { S.blank[b.uid] = 0; delete S.code[b.uid]; ta.value = fillTemplate(0); ta.readOnly = true; renderBlank(); fit(); save(); out.innerHTML = ""; return; }
      ta.value = b.starter || b.code || ""; S.code[b.uid] = ta.value; fit(); save(); out.innerHTML = "";
    } }, "Reset code");
    const tools = h("div", { class: "ctools" }, runBtn, resetBtn);
    let hintN = 0, tries = 0;
    const hintBox = h("div", { class: "hints" });
    // In no-solution weeks the learner gets at most 3 hints; the last one is the answer itself.
    let hintList = (b.hints || []).map((x) => ({ html: x }));
    if (noSol && b.solution) hintList = hintList.slice(0, 2).concat([{ answer: true }]);
    if ((graded || b.hints) && hintList.length) {
      const hb = h("button", { class: "btn ghost", type: "button", onclick: () => {
        if (hintN < hintList.length) {
          const it = hintList[hintN];
          hintBox.append(it.answer
            ? h("div", { class: "hint answer" }, h("b", {}, "Hint " + (hintN + 1) + " (the answer): "), codeBlock(b.solution))
            : h("div", { class: "hint" }, h("b", {}, "Hint " + (hintN + 1) + ": "), h("span", { html: it.html })));
          hintN++;
          hb.textContent = hintN < hintList.length ? `Another hint (${hintN}/${hintList.length})` : `No more hints (${hintN}/${hintList.length})`;
          if (hintN >= hintList.length) hb.disabled = true;
        }
      } }, `Hint (0/${hintList.length})`);
      tools.append(hb);
    }
    const solBox = h("div", { class: "solbox" });
    if (graded && b.solution && !noSol) {
      const sb = h("button", { class: "btn ghost", type: "button", onclick: () => {
        if (tries < 2 && !S.done[b.uid]) { if (!confirm("Try a couple of runs first. You learn far more from fixing your own attempt. Show the solution anyway?")) return; }
        sb.disabled = true;
        solBox.innerHTML = "";
        solBox.append(h("div", { class: "qtag" }, "One possible solution"), codeBlock(b.solution),
          h("button", { class: "btn ghost", type: "button", onclick: () => { ta.value = b.solution; S.code[b.uid] = ta.value; fit(); save(); } }, "Copy into editor"));
      } }, "Show solution");
      tools.append(sb);
    }
    const choiceBox = h("div", { class: "blankbox" });
    function renderBlank() {
      choiceBox.innerHTML = "";
      if (!blanks) return;
      const n = S.blank[b.uid] || 0;
      if (n >= blanks.length) {
        choiceBox.append(h("div", { class: "blankdone" }, "✓ Code complete. Press Run, then try changing it."));
        runBtn.disabled = false; ta.readOnly = false; return;
      }
      runBtn.disabled = true;
      const bl = blanks[n];
      const fb = h("div", { class: "blankfb" });
      choiceBox.append(h("div", { class: "qtag" }, `Fill the gap${blanks.length > 1 ? ` (${n + 1} of ${blanks.length})` : ""}`),
        h("div", { class: "blankq", html: bl.q }));
      const opts = h("div", { class: "qopts" });
      bl.options.forEach((o, i) => {
        const bt = h("button", { class: "qopt", type: "button" }, h("code", {}, o.c));
        bt.addEventListener("click", () => {
          if (i === bl.answer) {
            S.blank[b.uid] = n + 1; delete S.code[b.uid]; save();
            ta.value = fillTemplate(n + 1); fit();
            if (n + 1 < blanks.length) { renderBlank(); } else { renderBlank(); }
            const done = choiceBox.querySelector(".blankdone");
            if (done) done.prepend(h("span", { class: "blankwhy", html: "<b>Right.</b> " + (o.why || "") + " " }));
          } else {
            bt.classList.add("wrong"); bt.disabled = true;
            fb.innerHTML = "<b>Not quite.</b> " + (o.why || "That doesn't fit here.");
          }
        });
        opts.append(bt);
      });
      choiceBox.append(opts, fb);
    }
    wrap.append(ta);
    if (blanks) wrap.append(choiceBox);
    wrap.append(tools, hintBox, out, solBox);
    renderBlank();

    const markState = () => {
      const st = document.getElementById("st-" + b.uid);
      if (st) st.textContent = S.done[b.uid] ? "✓ Completed" : "";
    };
    setTimeout(markState, 0);

    async function run() {
      runBtn.disabled = true; runBtn.firstChild.textContent = "Running…";
      out.innerHTML = ""; out.append(h("div", { class: "muted" }, R.statusMsg || "Starting Python…"));
      const t = setInterval(() => { const m = out.firstChild; if (m && m.classList && m.classList.contains("muted")) m.textContent = R.statusMsg || "Working…"; }, 400);
      tries++;
      try {
        const res = await R.run({ sid, code: ta.value, check: graded ? b.check : null, files: b.files || s.files || [], packages: b.packages || s.packages || [], timeout: b.timeout || 45000 });
        renderResult(out, res, graded, () => { if (!S.done[b.uid]) { S.done[b.uid] = true; bump(); } markState(); });
      } catch (e) {
        out.innerHTML = "";
        out.append(h("div", { class: "err" }, h("b", {}, e.timeout ? "Stopped: " : "Couldn't run: "),
          h("span", {}, e.timeout ? `your code ran for more than ${e.seconds} seconds, so it was stopped (a loop that never ends is the usual cause). Variables from earlier cells were reset.`
            : /Could not download/.test(e.message) ? e.message + ". Check your internet connection and reload." : e.message)));
      } finally {
        clearInterval(t); runBtn.disabled = false; runBtn.firstChild.textContent = "▶ Run";
      }
    }
    return wrap;
  }

  /* ------------------------------------------------------------- widgets */
  function widget(b) {
    if (b.kind === "confusion") return confusionWidget();
    return h("div", {}, "[widget]");
  }

  function metrics(tp, fp, fn, tn) {
    const p = tp + fp ? tp / (tp + fp) : 0, r = tp + fn ? tp / (tp + fn) : 0;
    const f1 = p + r ? (2 * p * r) / (p + r) : 0, acc = (tp + tn) / Math.max(1, tp + fp + fn + tn);
    return { p, r, f1, acc };
  }
  const pct = (x) => (x * 100).toFixed(1) + "%";

  function confusionWidget() {
    const vals = { tp: 40, fp: 60, fn: 20, tn: 9880 };
    const box = h("div", { class: "wgt" }, h("div", { class: "qtag" }, "Explorable: the accuracy trap"));
    const grid = h("div", { class: "cm" });
    const inputs = {};
    const lab = { tp: "True positives (fraud caught)", fp: "False positives (false alarms)", fn: "False negatives (fraud missed)", tn: "True negatives (legit passed)" };
    ["tp", "fp", "fn", "tn"].forEach((k) => {
      const inp = h("input", { type: "number", min: 0, value: vals[k] });
      inp.addEventListener("input", () => { vals[k] = Math.max(0, +inp.value || 0); draw(); });
      inputs[k] = inp;
      grid.append(h("label", { class: "cmc cm-" + k }, h("span", {}, lab[k]), inp));
    });
    const res = h("div", { class: "cmres" });
    const presets = h("div", { class: "presets" }, "Try: ",
      ...[["Flag nothing", { tp: 0, fp: 0, fn: 100, tn: 9900 }], ["Flag everything", { tp: 100, fp: 9900, fn: 0, tn: 0 }], ["A decent detector", { tp: 70, fp: 30, fn: 30, tn: 9870 }]].map(([n, v]) =>
        h("button", { type: "button", class: "btn ghost sm", onclick: () => { Object.assign(vals, v); for (const k in v) inputs[k].value = v[k]; draw(); } }, n)));
    function draw() {
      const m = metrics(vals.tp, vals.fp, vals.fn, vals.tn);
      res.innerHTML = `<div><b>${pct(m.acc)}</b><span>accuracy</span></div><div><b>${pct(m.p)}</b><span>precision</span></div><div><b>${pct(m.r)}</b><span>recall</span></div><div><b>${m.f1.toFixed(2)}</b><span>F1</span></div>`;
    }
    draw();
    box.append(presets, grid, res, h("p", { class: "muted sm" }, "Notice that “flag nothing” scores 99% accuracy while catching zero fraud. That is why we use precision, recall and F1."));
    return box;
  }

  function thresholdWidget(d) {
    const y = d.y, s = d.s, n = y.length;
    const box = h("div", { class: "wgt" }, h("div", { class: "qtag" }, "Explorable: move the decision threshold"));
    const slider = h("input", { type: "range", min: 0.01, max: 0.99, step: 0.01, value: 0.5 });
    const tval = h("b", {}, "0.50");
    const table = h("div", { class: "cmres" });
    const hist = h("div", { class: "hist" });
    const note = h("p", { class: "muted sm" });
    // best F1 threshold
    let bestT = 0.5, bestF = -1;
    for (let t = 0.02; t < 0.99; t += 0.01) { const m = calc(t); if (m.f1 > bestF) { bestF = m.f1; bestT = t; } }
    function calc(t) {
      let tp = 0, fp = 0, fn = 0, tn = 0;
      for (let i = 0; i < n; i++) { const pred = s[i] >= t; if (pred && y[i]) tp++; else if (pred) fp++; else if (y[i]) fn++; else tn++; }
      return Object.assign({ tp, fp, fn, tn }, metrics(tp, fp, fn, tn));
    }
    const BINS = 20, pos = new Array(BINS).fill(0), neg = new Array(BINS).fill(0);
    for (let i = 0; i < n; i++) { const b = Math.min(BINS - 1, Math.floor(s[i] * BINS)); (y[i] ? pos : neg)[b]++; }
    const maxv = Math.max(...pos.map((v, i) => Math.max(1, Math.log1p(v))), ...neg.map((v) => Math.log1p(v)));
    const cols = [];
    for (let i = 0; i < BINS; i++) {
      cols.push(h("div", { class: "hcol" }, h("i", { class: "hp", style: `height:${(Math.log1p(pos[i]) / maxv) * 100}%` }), h("i", { class: "hn", style: `height:${(Math.log1p(neg[i]) / maxv) * 100}%` })));
    }
    const hw = h("div", { class: "hwrap" }, hist);
    cols.forEach((c) => hist.append(c));
    const marker = h("div", { class: "hmark" });
    hist.append(marker);
    function draw() {
      const t = +slider.value; tval.textContent = t.toFixed(2);
      const m = calc(t);
      marker.style.left = t * 100 + "%";
      table.innerHTML = `<div><b>${m.tp}</b><span>caught</span></div><div><b>${m.fp}</b><span>false alarms</span></div><div><b>${m.fn}</b><span>missed</span></div><div><b>${pct(m.p)}</b><span>precision</span></div><div><b>${pct(m.r)}</b><span>recall</span></div><div><b>${m.f1.toFixed(2)}</b><span>F1</span></div>`;
      note.textContent = `Best F1 on this data is ${bestF.toFixed(2)} at a threshold near ${bestT.toFixed(2)}. Lower the threshold and you catch more fraud but raise more false alarms.`;
    }
    slider.addEventListener("input", draw);
    box.append(h("div", { class: "trow" }, h("span", {}, "Threshold"), slider, tval), hw,
      h("div", { class: "hleg" }, h("i", { class: "hp" }), " actual fraud  ", h("i", { class: "hn" }), " legitimate  (bars use a log scale)"), table, note);
    draw();
    return box;
  }

  /* ------------------------------------------------------------- views */
  function typeBadge(s) { const t = C.types[s.type]; return h("span", { class: "badge" }, h("i", { class: t.cls }), t.label); }

  function renderSession(s) {
    main.innerHTML = "";
    const w = C.weeks.find((x) => x.n === s.week);
    const all = C.ordered(), idx = all.indexOf(s);
    const prev = all[idx - 1], next = all[idx + 1];
    const hdr = h("header", { class: "shead wk-" + w.color },
      h("div", { class: "crumb" }, h("a", { href: "#/" }, "Course"), " / ", w.name, s.id !== "0" ? " / Session " + s.id : ""),
      h("div", { class: "trow2" }, typeBadge(s), s.minutes ? h("span", { class: "mins" }, "≈ " + s.minutes + " min") : null),
      h("h1", {}, s.title),
      s.objectives ? h("div", { class: "objs" }, h("b", {}, "By the end you'll be able to"), h("ul", { class: "list", html: s.objectives.map((o) => "<li>" + o + "</li>").join("") })) : null);
    const prog = h("div", { class: "sprog" });
    const drawProg = () => {
      const p = sessProgress(s);
      prog.innerHTML = p.total ? `<div class="bar"><i style="width:${(p.done / p.total) * 100}%"></i></div><span>${p.complete ? "✓ Session complete" : p.done + " of " + p.total + " activities done"}</span>` : "";
      prog.classList.toggle("complete", p.complete);
    };
    drawProg();
    main.append(hdr, prog);
    const body = h("article", { class: "lesson" });
    s.blocks.forEach((b) => body.append(renderBlock(b, s)));
    main.append(body);

    const nav = h("div", { class: "lnav" },
      prev ? h("a", { class: "btn ghost", href: "#/s/" + prev.id }, "← " + prev.title) : h("span", {}),
      next ? h("a", { class: "btn primary", href: "#/s/" + next.id, id: "nextbtn" }, "Next: " + next.title + " →") : h("a", { class: "btn primary", href: "#/" }, "Back to course home"));
    main.append(nav);
    const onProg = () => { if (!document.body.contains(prog)) { document.removeEventListener("ah-progress", onProg); return; } drawProg(); renderSidebar(s.id); };
    document.addEventListener("ah-progress", onProg);
    if (s.packages || s.blocks.some((b) => b.t === "try" || b.t === "ex")) R.start();
  }

  function renderHome() {
    main.innerHTML = "";
    const o = overall(), all = C.ordered();
    const nextS = all.find((s) => !sessProgress(s).complete && s.id !== "0") || all[all.length - 1];
    const started = Object.keys(S.done).length > 0;
    const hero = h("section", { class: "hhero" },
      h("div", { class: "dots3" }, h("span"), h("span"), h("span")),
      h("h1", {}, started ? "Welcome back." : "Learn data science by doing it."),
      h("p", {}, "Fifteen guided sessions across three weeks. Read the theory, run real Python in your browser, get instant feedback, and finish with a project of your own. Everything saves automatically on this device."),
      h("div", { class: "hactions" },
        h("a", { class: "btn primary", href: "#/s/" + (started ? nextS.id : "0") }, started ? "Continue: " + nextS.title : "Start with the readiness check"),
        started ? null : h("a", { class: "btn ghost", href: "#/s/1.1" }, "Skip to Week 1")),
      h("div", { class: "hstats" }, h("div", {}, h("b", {}, `${o.done}/${o.total}`), h("span", {}, "sessions complete")),
        h("div", {}, h("b", {}, Object.keys(S.done).filter((k) => S.done[k]).length), h("span", {}, "activities done"))));
    main.append(hero);
    C.weeks.forEach((w) => {
      const sessions = all.filter((s) => s.week === w.n);
      const card = h("section", { class: "wkcard wk-" + w.color },
        h("div", { class: "wkhead" }, h("div", { class: "wnum" }, w.n === 0 ? "★" : h("span", {}, h("small", {}, "WEEK"), w.n)),
          h("div", {}, h("h2", {}, w.title), h("p", {}, w.goal), w.dataset ? h("span", { class: "dschip" }, "Data: " + w.dataset) : null)));
      const list = h("ol", { class: "slist" });
      sessions.forEach((s) => {
        const p = sessProgress(s);
        list.append(h("li", {}, h("a", { href: "#/s/" + s.id, class: p.complete ? "done" : "" },
          h("i", { class: "sdot " + C.types[s.type].cls }),
          h("span", { class: "sid" }, s.id === "0" ? "Start" : s.id),
          h("span", { class: "st" }, h("b", {}, s.title), h("small", {}, C.types[s.type].label + (s.minutes ? " · ≈" + s.minutes + " min" : ""))),
          h("span", { class: "sstat" }, p.complete ? "✓" : p.done ? `${p.done}/${p.total}` : "→"))));
      });
      card.append(list);
      main.append(card);
    });
    main.append(h("section", { class: "hfoot" },
      h("button", { class: "btn ghost", type: "button", onclick: exportWork }, "Download my work (.md)"),
      h("button", { class: "btn ghost", type: "button", onclick: () => { if (confirm("Reset ALL progress and saved code on this device? This can't be undone.")) { S = { done: {}, code: {}, quiz: {}, quizFirst: {}, reflect: {}, checklist: {}, blank: {}, last: null }; save(); route(); } } }, "Reset all progress"),
      h("p", { class: "muted sm" }, "Progress is stored in this browser only. Use “Download my work” to keep a copy of your write-ups and code.")));
  }

  function exportWork() {
    let md = "# My aitahub data science work\n\n";
    C.ordered().forEach((s) => {
      const parts = [];
      s.blocks.forEach((b) => {
        if (b.t === "reflect" && S.reflect[b.uid]) parts.push(`**${b.prompt.replace(/<[^>]+>/g, "")}**\n\n${S.reflect[b.uid]}\n`);
        if (b.t === "ex" && S.done[b.uid] && S.code[b.uid]) parts.push(`### ${b.title}\n\n\`\`\`python\n${S.code[b.uid]}\n\`\`\`\n`);
      });
      if (parts.length) md += `## ${s.id === "0" ? "" : s.id + " "}${s.title}\n\n${parts.join("\n")}\n`;
    });
    const a = h("a", { href: URL.createObjectURL(new Blob([md], { type: "text/markdown" })), download: "my-aitahub-work.md" });
    document.body.append(a); a.click(); a.remove();
  }

  /* ------------------------------------------------------------- router */
  function route() {
    const m = location.hash.match(/^#\/s\/([\d.]+)$/);
    document.body.classList.remove("navopen");
    if (m && C.byId(m[1])) {
      const s = C.byId(m[1]);
      S.last = s.id; save();
      renderSidebar(s.id); renderSession(s);
      document.title = s.title + " · aitahub";
    } else {
      renderSidebar(null); renderHome();
      document.title = "Course · aitahub";
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  $("#menubtn").addEventListener("click", () => document.body.classList.toggle("navopen"));
  $("#scrim").addEventListener("click", () => document.body.classList.remove("navopen"));
  route();
})();
