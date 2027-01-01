/* Lab app shell: ladder home, notebook-style case runner (code cells, fill-the-gap, SQL console, data files). */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});
  const el = AH.el, esc = AH.esc;
  const Runner = window.Runner;
  AH.CASES = AH.CASES || {};
  AH.registerCase = function (c) { AH.CASES[c.id] = c; };
  const ctxs = {};
  const ctxFor = (c) => ctxs[c.id] || (ctxs[c.id] = c.setup ? c.setup() : {});
  let main, crumb;

  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };
  const kCode = (cid, tid) => "aitahub.code." + cid + "." + tid;
  const kOk = (cid, tid) => "aitahub.ok." + cid + "." + tid;
  const fmtMsg = (s) => esc(s).replace(/\[\[([^\]]+)\]\]/g, "<code>$1</code>").replace(/`([^`]+)`/g, "<code>$1</code>");

  function setCrumb(t) { crumb.textContent = t ? "/" + t : ""; document.title = (t ? t + " · " : "") + "Lab · aitahub"; }

  /* ---------- python runtime bookkeeping ---------- */
  let seenWorker = null, ran = new Set();
  function syncRuntime() { if (Runner.worker !== seenWorker) { seenWorker = Runner.worker; ran = new Set(); } }

  /* After a reload the Python session is empty. Quietly re-run the code that already passed, in order. */
  async function ensureState(c, upto) {
    Runner.start(); syncRuntime();
    for (const t of c.tasks) {
      if (t.id === upto) break;
      if (t.type !== "code" && t.type !== "gap") continue;
      if (ran.has(t.id)) continue;
      const code = lsGet(kOk(c.id, t.id));
      if (!code) continue;
      await Runner.run({ sid: c.id, code, files: t.files || c.files || [], packages: t.packages || [], timeout: 90000 });
      syncRuntime(); ran.add(t.id);
    }
  }

  /* ---------- output rendering ---------- */
  function renderOut(box, res) {
    box.innerHTML = "";
    if (res.error) {
      const e = res.error;
      box.append(el("div", { class: "err", html: "<b>" + esc(e.type) + "</b>: " + esc(e.message) + (e.line ? " <span>(line " + e.line + ")</span>" : "") + (e.src ? "<code>" + esc(e.src) + "</code>" : "") }));
    }
    if (res.stdout) box.append(el("pre", {}, res.stdout));
    if (res.display) { if (res.display.html) box.append(el("div", { class: "df", html: res.display.html })); else box.append(el("pre", {}, res.display.text)); }
    (res.figs || []).forEach((b) => box.append(el("img", { src: "data:image/png;base64," + b, alt: "Chart output" })));
    if (res.checks) {
      const ul = el("ul", { class: "checks" });
      res.checks.forEach((c) => ul.append(el("li", { class: c.ok === null ? "inf" : c.ok ? "ok" : "no", html: (c.ok === null ? "ℹ " : c.ok ? "✓ " : "✗ ") + fmtMsg(c.msg) })));
      box.append(ul);
    }
  }

  function runError(box, e) {
    box.innerHTML = "";
    let m = e.message || String(e);
    if (e.timeout) m = "That took longer than " + e.seconds + " seconds, so Python was restarted. Check for an endless loop, or try a lighter approach. Earlier cells will be re-run for you.";
    else if (m === "restarted") m = "Python was restarted while this was running. Press Run again.";
    box.append(el("div", { class: "err", html: "<b>Could not run</b>: " + esc(m) }));
  }

  /* ---------- hint ladder (last hint is the answer) ---------- */
  function hintsUI(t, ctx, cid, level, onChange) {
    const box = el("div", { class: "ah-hints" });
    const btn = el("button", { class: "ah-btn ghost", type: "button" }, "Hint");
    const hs = () => (t.hints ? (typeof t.hints === "function" ? t.hints(ctx) : t.hints) : []);
    let shown = (AH.taskState(cid, t.id) || {}).hints || 0;
    function draw() {
      const list = hs(); box.innerHTML = "";
      for (let i = 0; i < Math.min(shown, list.length); i++) {
        const last = i === list.length - 1;
        box.append(el("div", { class: "ah-hint" + (last ? " answer" : "") }, el("b", {}, last ? "Answer" : "Hint " + (i + 1)), el("div", { html: list[i] })));
      }
      if (!list.length) { btn.style.display = "none"; return; }
      btn.textContent = shown >= list.length ? "No more hints (" + list.length + "/" + list.length + ")" : "Hint (" + shown + "/" + list.length + ")" + (shown === list.length - 1 ? " · reveals the answer" : "");
      btn.disabled = shown >= list.length;
    }
    btn.addEventListener("click", () => {
      const list = hs(); if (shown >= list.length) return;
      shown += 1; AH.markHint(cid, t.id, shown, shown === list.length, { skills: t.skills, level }); draw(); if (onChange) onChange();
    });
    draw();
    return { box, btn, shown: () => shown, revealed: () => hs().length > 0 && shown >= hs().length };
  }

  /* ---------- code editor widget ---------- */
  function editor(initial, readonly) {
    const ln = el("div", { class: "ln" });
    const ta = el("textarea", { class: "editor", spellcheck: "false", autocapitalize: "off", autocomplete: "off", "aria-label": "Python code editor" });
    ta.value = initial; if (readonly) ta.readOnly = true;
    const wrap = el("div", { class: "ed" }, ln, ta);
    const upd = () => { const n = ta.value.split("\n").length; let s = ""; for (let i = 1; i <= n; i++) s += i + "\n"; ln.textContent = s; ta.rows = Math.max(4, Math.min(24, n + 1)); ln.style.height = ta.offsetHeight + "px"; };
    ta.addEventListener("input", upd);
    ta.addEventListener("scroll", () => { ln.scrollTop = ta.scrollTop; });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !ta.readOnly) { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
    });
    upd(); setTimeout(upd, 0);
    return { wrap, ta, upd };
  }

  /* ---------- a code task (graded by a Python checker) ---------- */
  function codeTask(c, t, idx, ctx, onChange) {
    const cid = c.id, level = c.level;
    const wrap = el("section", { class: "ah-task lab-task", id: "t-" + t.id });
    wrap.append(el("header", { class: "ah-task-h" }, el("span", { class: "ah-task-n" }, String(idx)), el("div", { class: "ah-task-p", html: t.prompt })));
    const starter = typeof t.starter === "function" ? t.starter(ctx) : t.starter;
    const saved = lsGet(kCode(cid, t.id));
    const ed = editor(saved != null ? saved : starter, false);
    wrap.append(el("div", { class: "ah-task-b" }, ed.wrap));
    const out = el("div", { class: "out" });
    const fb = el("div", { class: "ah-fb", "aria-live": "polite" });
    const H = hintsUI(t, ctx, cid, level, onChange);
    const runBtn = el("button", { class: "ah-btn primary", type: "button" }, "Run & check ▶");
    const resetBtn = el("button", { class: "ah-btn ghost", type: "button", onclick: () => { if (ed.ta.value !== starter && !confirm("Reset this cell to the starter code?")) return; ed.ta.value = starter; lsDel(kCode(cid, t.id)); ed.upd(); } }, "Reset code");
    wrap.append(el("div", { class: "runrow" }, runBtn, resetBtn, H.btn, el("span", { class: "ah-skills" }, (t.skills || []).map((s) => AH.ui.chip((AH.SKILLS[s] && AH.SKILLS[s].name) || s, "skill")))), out, fb, H.box);
    ed.ta.addEventListener("input", () => lsSet(kCode(cid, t.id), ed.ta.value));
    const st0 = AH.taskState(cid, t.id);
    if (st0 && st0.ok) { wrap.classList.add("done"); fb.className = "ah-fb ok"; fb.innerHTML = "<b>✓ Cleared</b><p>Run it again any time. Your earlier cells are re-run automatically after a page reload.</p>"; runBtn.textContent = "Re-run & check ▶"; }
    let busy = false;
    async function go() {
      if (busy) return; busy = true; runBtn.disabled = true;
      const line = el("div", { class: "running" }, "Starting…");
      out.innerHTML = ""; out.append(line); fb.className = "ah-fb";
      const listener = (s, m) => { line.textContent = m || s; };
      Runner.onChange(listener);
      try {
        await ensureState(c, t.id);
        const res = await Runner.run({ sid: cid, code: ed.ta.value, check: t.check, files: t.files || c.files || [], packages: t.packages || [], timeout: t.timeout || 90000 });
        syncRuntime(); ran.add(t.id);
        renderOut(out, res);
        if (res.checks) {
          const pass = !!res.passed;
          AH.record(cid, t.id, { ok: pass }, { hints: H.shown(), revealed: H.revealed(), skills: t.skills, level });
          if (pass) {
            lsSet(kOk(cid, t.id), ed.ta.value);
            wrap.classList.add("done"); fb.className = "ah-fb ok"; fb.innerHTML = "<b>✓ All checks passed</b>" + (t.explain ? "<p>" + t.explain + "</p>" : ""); runBtn.textContent = "Re-run & check ▶";
            AH.ui.toast("Checkpoint cleared");
          } else { fb.className = "ah-fb no"; fb.innerHTML = "<b>✗ Not yet</b><p>Read the failed checks above, adjust the code and run again. Hints are below if you need them.</p>"; }
          if (onChange) onChange();
        } else if (res.error) { fb.className = "ah-fb no"; fb.innerHTML = "<b>✗ Your code raised an error</b><p>Read the message above. Errors usually name the line and the problem.</p>"; }
      } catch (e) { runError(out, e); }
      finally { Runner.listeners.delete(listener); busy = false; runBtn.disabled = false; }
    }
    runBtn.addEventListener("click", go);
    ed.ta.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); go(); } });
    return wrap;
  }

  /* ---------- a fill-the-gap task (multiple choice inside code) ---------- */
  function gapTask(c, t, idx, ctx, onChange) {
    const cid = c.id, level = c.level;
    const wrap = el("section", { class: "ah-task lab-task", id: "t-" + t.id });
    wrap.append(el("header", { class: "ah-task-h" }, el("span", { class: "ah-task-n" }, String(idx)), el("div", { class: "ah-task-p", html: t.prompt })));
    const cs = AH.caseState(cid); cs.gaps = cs.gaps || {};
    let solved = cs.gaps[t.id] || 0;
    const n = t.blanks.length;
    const filled = () => { let code = t.template; for (let k = 0; k < solved; k++) code = code.replace("___", t.blanks[k].options[t.blanks[k].answer]); return code; };
    const ed = editor(filled(), true);
    wrap.append(el("div", { class: "ah-task-b" }, ed.wrap));
    const box = el("div", { class: "gapbox" });
    const out = el("div", { class: "out" });
    const fb = el("div", { class: "ah-fb" });
    const runBtn = el("button", { class: "ah-btn primary", type: "button" }, "Run ▶");
    wrap.append(box, el("div", { class: "runrow" }, runBtn, el("span", { class: "ah-skills" }, (t.skills || []).map((s) => AH.ui.chip((AH.SKILLS[s] && AH.SKILLS[s].name) || s, "skill")))), out, fb);
    function draw() {
      ed.ta.value = filled(); ed.ta.readOnly = solved < n; ed.upd();
      runBtn.disabled = solved < n; box.innerHTML = "";
      if (solved >= n) { box.append(el("div", { class: "gapdone" }, "✓ Gap filled. Press Run to see what the code does. You can edit it freely now.")); return; }
      const b = t.blanks[solved];
      box.append(el("div", { class: "gapq" }, "Fill the gap (" + (solved + 1) + " of " + n + "): " + b.q));
      const opts = el("div", { class: "gapopts" });
      const msg = el("div", { class: "gapfb" });
      b.options.forEach((o, i) => opts.append(el("button", { class: "gapopt", type: "button", onclick: () => {
        if (i === b.answer) { solved += 1; cs.gaps[t.id] = solved; AH.save(); draw(); }
        else msg.textContent = (b.why && b.why[i]) || "Not that one. Read the question again.";
      } }, el("code", {}, o))));
      box.append(opts, msg);
    }
    draw();
    const st0 = AH.taskState(cid, t.id);
    if (st0 && st0.ok) { wrap.classList.add("done"); fb.className = "ah-fb ok"; fb.innerHTML = "<b>✓ Cleared</b>"; }
    let busy = false;
    runBtn.addEventListener("click", async () => {
      if (busy || solved < n) return; busy = true; runBtn.disabled = true;
      const line = el("div", { class: "running" }, "Starting…"); out.innerHTML = ""; out.append(line);
      const listener = (s, m) => { line.textContent = m || s; }; Runner.onChange(listener);
      try {
        await ensureState(c, t.id);
        const res = await Runner.run({ sid: cid, code: ed.ta.value, files: t.files || c.files || [], packages: t.packages || [], timeout: 60000 });
        syncRuntime(); ran.add(t.id);
        renderOut(out, res);
        if (!res.error) {
          AH.record(cid, t.id, { ok: true }, { hints: 0, revealed: false, skills: t.skills, level });
          lsSet(kOk(cid, t.id), ed.ta.value);
          wrap.classList.add("done"); fb.className = "ah-fb ok"; fb.innerHTML = "<b>✓ Cleared</b>" + (t.explain ? "<p>" + t.explain + "</p>" : "");
          AH.ui.toast("Checkpoint cleared"); if (onChange) onChange();
        }
      } catch (e) { runError(out, e); }
      finally { Runner.listeners.delete(listener); busy = false; runBtn.disabled = solved < n; }
    });
    return wrap;
  }

  /* ---------- tools for the right-hand workspace ---------- */
  function parseCSV(txt) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (ch !== "\r") cur += ch;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  const Tools = (AH.LabTools = {});
  Tools.html = function (panel, html) { panel.append(el("div", { class: "tool-html", html })); };
  Tools.files = function (panel, files) {
    const list = el("div", { class: "fileslist" }), view = el("div", {});
    panel.append(el("div", { class: "ah-note", style: "margin-bottom:8px" }, "These files are already available to your Python code in the working folder. Load them by name."), list, view);
    const cache = {};
    async function show(f, btn) {
      list.querySelectorAll(".fbtn").forEach((b) => b.classList.toggle("on", b === btn));
      view.innerHTML = "<p class='ah-note'>Loading…</p>";
      try {
        if (!cache[f]) { const r = await fetch("data/" + f); if (!r.ok) throw new Error("not found"); cache[f] = parseCSV(await r.text()); }
        const rows = cache[f].filter((r) => r.length > 1 || r[0] !== "");
        const head = rows[0], body = rows.slice(1);
        const t = el("table", { class: "ah-tbl" }, el("thead", {}, el("tr", {}, head.map((h) => el("th", { class: "" }, h)))), el("tbody", {}, body.slice(0, 15).map((r) => el("tr", {}, r.map((v) => el("td", {}, v))))));
        view.innerHTML = ""; view.append(el("p", { class: "ah-note", style: "margin:4px 0 8px" }, f + ": " + AH.num(body.length) + " rows × " + head.length + " columns. Showing the first 15 rows."), el("div", { class: "ah-scroll" }, t), el("p", { style: "margin-top:8px" }, el("a", { href: "data/" + f, download: f, class: "ah-note" }, "Download " + f)));
      } catch (e) { view.innerHTML = "<p class='ah-note'>Could not load " + esc(f) + ".</p>"; }
    }
    files.forEach((f, i) => { const b = el("button", { class: "fbtn", type: "button", onclick: () => show(f, b) }, f); list.append(b); if (i === 0) setTimeout(() => show(f, b), 0); });
  };
  Tools.sql = function (panel, tables, files) {
    const ta = el("textarea", { class: "sqlbox", spellcheck: "false", "aria-label": "SQL query", placeholder: "SELECT * FROM transactions LIMIT 5" });
    const out = el("div", { class: "out", style: "margin:10px 0 0" });
    const run = el("button", { class: "ah-btn primary", type: "button" }, "Run query ▶");
    const sch = el("div", { class: "schema" }, tables.map((t) => el("button", { type: "button", title: t.cols.join(", "), onclick: () => { ta.value = "SELECT * FROM " + t.name + " LIMIT 5"; } }, t.name + " (" + t.cols.length + ")")));
    panel.append(el("div", { class: "ah-note", style: "margin-bottom:8px" }, "Read-only warehouse. Click a table for a starter query; hover it to see its columns. Use Ctrl/Cmd+Enter to run."), sch, ta, el("div", { style: "margin-top:8px" }, run), out);
    ta.value = "SELECT * FROM " + tables[0].name + " LIMIT 5";
    let busy = false;
    async function go() {
      if (busy) return; busy = true; run.disabled = true; out.innerHTML = ""; const line = el("div", { class: "running" }, "Starting…"); out.append(line);
      const l = (s, m) => { line.textContent = m || s; }; Runner.onChange(l);
      try {
        const res = await Runner.run({ sid: "warehouse", code: "sql(" + JSON.stringify(ta.value) + ")", files, timeout: 60000 });
        renderOut(out, res);
      } catch (e) { runError(out, e); }
      finally { Runner.listeners.delete(l); busy = false; run.disabled = false; }
    }
    run.addEventListener("click", go);
    ta.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); go(); } });
  };
  AH.LabTools.msg = (who, when, html, me) => '<div class="msg' + (me ? " me" : "") + '"><b>' + esc(who) + "</b><small>" + esc(when) + "</small>" + html + "</div>";

  /* ---------------- home ---------------- */
  function home() {
    setCrumb("");
    const cat = AH.CATALOG.ds, ev = AH.evidence();
    const cleared = cat.filter((m) => AH.CASES[m.id] && AH.caseState(m.id).done).length;
    const wrap = el("div", {});
    wrap.append(el("section", { class: "hero" }, el("div", { class: "hero-in" },
      el("div", { class: "kicker" }, "lab · data science · ", el("b", {}, "python + sql in your browser")),
      el("h1", { html: "Skip the tutorial.<br><em>Ship the analysis.</em>" }),
      el("p", { class: "lead" }, "Each case is a ticket from a real-sounding team: messy tables, a warehouse, a data catalog and a stakeholder with a budget. Write real Python and SQL, get checked against the data, and climb from cleaning a CSV to choosing a threshold the business can afford."),
      el("div", { class: "sum" },
        el("span", { class: "pill" }, el("b", {}, cleared + "/" + cat.length), " cases cleared"),
        el("span", { class: "pill" }, el("b", {}, Object.keys(ev).filter((k) => AH.SKILLS[k] && AH.SKILLS[k].track === "ds").length + ""), " skills evidenced"),
        el("span", { class: "pill" }, "runs locally in your browser · nothing to install")))));
    const lad = el("div", { class: "ladder" });
    cat.forEach((m) => {
      const lv = AH.LEVELS[m.level - 1], c = AH.CASES[m.id];
      let cta;
      if (m.status === "live" && c) {
        const p = AH.progress(c), st = AH.caseState(m.id);
        cta = el("div", { class: "cta" }, el("a", { class: "btn", href: "#/c/" + m.id }, st.done ? "Revisit case" : p.done ? "Continue case" : "Open ticket", " →"), el("span", { class: "status" + (st.done ? " done" : "") }, st.done ? "✓ cleared" : p.done + "/" + p.total + " checkpoints"));
      } else cta = el("div", { class: "cta" }, el("a", { class: "btn light", href: "#/c/" + m.id }, "Preview the ticket"), el("span", { class: "status" }, "coming soon"));
      lad.append(el("div", { class: "rung" }, el("div", { class: "lv" }, el("div", { class: "n" }, "L" + m.level), el("div", { class: "t" }, lv.name)),
        el("article", { class: "card" + (m.status === "live" ? "" : " soon") },
          el("div", { class: "meta" }, AH.ui.chip(m.role), el("span", {}, m.company), el("span", {}, "· ~" + m.minutes + " min")),
          el("h2", {}, m.title), el("p", { class: "tagline" }, m.tagline),
          el("div", { class: "toolrow" }, m.tools.map((t) => el("span", { class: "tool" }, AH.TOOLS[t]))), AH.ui.dials(m.dials), cta)));
    });
    wrap.append(lad);
    wrap.append(el("div", { class: "passlink" }, el("div", { class: "passbox" }, el("div", {}, el("b", {}, "Skills passport"), el("br"), el("span", {}, "Which skills you have evidenced, at which level, and what the next rung needs.")), el("a", { class: "btn", href: "../passport/" }, "Open passport →"))));
    main.replaceChildren(wrap); window.scrollTo(0, 0);
  }

  /* ---------------- case view ---------------- */
  function caseView(id) {
    const meta = AH.findCase(id);
    if (!meta || meta.track !== "ds") { location.hash = "#/"; return; }
    const c = AH.CASES[id];
    setCrumb(meta.title);
    if (!c || meta.status !== "live") return preview(meta);
    c.level = meta.level;
    const ctx = ctxFor(c), b = c.brief(ctx);
    const left = el("div", { class: "left" });
    left.append(el("div", { class: "chead" }, el("span", { class: "lvl" }, "L" + meta.level + " · " + AH.LEVELS[meta.level - 1].name), el("h1", {}, meta.title),
      el("p", { class: "sub" }, meta.company + " · you are the " + meta.role + " · ~" + meta.minutes + " min"), AH.ui.dials(meta.dials)));
    const trail = el("div", { class: "trail" }); left.append(trail);
    left.append(el("div", { class: "brief" }, el("div", { class: "from" }, el("div", { class: "avatar" }, b.from.split(" ").map((x) => x[0]).slice(0, 2).join("")), el("div", {}, el("b", {}, b.from), el("small", {}, b.title))), el("div", { class: "subj" }, b.subject), el("div", { class: "body", html: b.body })));
    left.append(el("div", { class: "h2" }, "checkpoints"));
    const debriefBox = el("div", {});
    const colors = ["var(--red)", "var(--indigo)", "var(--amber)"];
    function refresh() {
      const st = AH.caseState(id); trail.innerHTML = "";
      c.tasks.forEach((t, i) => {
        const on = st.tasks[t.id] && st.tasks[t.id].ok;
        trail.append(el("a", { class: on ? "on" : "", href: "#/c/" + id, style: "--c:" + colors[i % 3], onclick: (e) => { e.preventDefault(); const n = document.getElementById("t-" + t.id); if (n) n.scrollIntoView({ behavior: "smooth", block: "center" }); } }));
      });
      const p = AH.progress(c); trail.append(el("span", {}, p.done + "/" + p.total + " cleared"));
      debriefBox.innerHTML = "";
      if (AH.refreshDone(c)) debriefBox.append(debrief(c, meta, ctx));
    }
    c.tasks.forEach((t, i) => {
      if (t.type === "code") left.append(codeTask(c, t, i + 1, ctx, refresh));
      else if (t.type === "gap") left.append(gapTask(c, t, i + 1, ctx, refresh));
      else left.append(AH.ui.task(t, i + 1, { cid: id, level: meta.level, ctx, onChange: refresh }));
    });
    left.append(debriefBox);
    left.append(el("p", { class: "ah-note", style: "margin-top:24px" }, "Grading runs in your browser, so this is practice mode. ", el("a", { href: "#/c/" + id, onclick: (e) => { e.preventDefault(); if (confirm("Reset your answers and code for this case?")) { c.tasks.forEach((t) => { lsDel(kCode(id, t.id)); lsDel(kOk(id, t.id)); }); AH.resetCase(id); if (Runner.worker) Runner.resetSession(id); caseView(id); } } }, "Reset this case")));
    const tools = c.tools(ctx), tabs = AH.ui.tabs(tools);
    const right = el("div", { class: "right" }, el("div", { class: "window" }, el("div", { class: "wbar" }, "workspace · " + tools.length + " tools"), tabs));
    main.replaceChildren(el("div", { class: "case" }, left, right));
    tabs.show(tools[0].id); refresh(); window.scrollTo(0, 0);
  }

  function debrief(c, meta, ctx) {
    const st = AH.caseState(c.id), skills = {};
    Object.values(st.tasks).forEach((t) => (t.skills || []).forEach((s) => { if (t.ok) skills[s] = skills[s] === "solid" ? "solid" : t.revealed ? "assisted" : "solid"; }));
    const assisted = Object.values(st.tasks).filter((t) => t.ok && t.revealed).length;
    const next = AH.CATALOG.ds.find((m) => m.level > meta.level);
    return el("section", { class: "debrief" }, el("h2", {}, "Case cleared"),
      el("p", {}, assisted ? assisted + " checkpoint" + (assisted === 1 ? " was" : "s were") + " cleared after seeing the answer, so they count as assisted on your passport." : "Every checkpoint cleared without seeing an answer. That counts as solid evidence on your passport."),
      el("div", { class: "row" }, Object.keys(skills).map((s) => AH.ui.chip((AH.SKILLS[s] ? AH.SKILLS[s].name : s) + (skills[s] === "assisted" ? " (assisted)" : ""), ""))),
      el("div", { html: c.debrief(ctx) }),
      el("div", { style: "display:flex;gap:10px;flex-wrap:wrap" }, el("a", { class: "btn", href: "../passport/" }, "See my passport →"), next ? el("a", { class: "btn light", href: "#/c/" + next.id, style: "margin-top:14px" }, "Next rung: " + next.title + " →") : null));
  }

  function preview(meta) {
    main.replaceChildren(el("div", { class: "case", style: "grid-template-columns:1fr;max-width:860px" }, el("div", { class: "left" },
      el("div", { class: "chead" }, el("span", { class: "lvl" }, "L" + meta.level + " · " + AH.LEVELS[meta.level - 1].name + " · coming soon"), el("h1", {}, meta.title), el("p", { class: "sub" }, meta.company + " · you are the " + meta.role + " · ~" + meta.minutes + " min"), AH.ui.dials(meta.dials)),
      el("div", { class: "brief" }, el("div", { class: "subj" }, "The ticket"), el("div", { class: "body" }, el("p", {}, meta.tagline))),
      el("div", { class: "h2" }, "workspace"), el("div", { class: "toolrow" }, meta.tools.map((t) => el("span", { class: "tool" }, AH.TOOLS[t]))),
      el("div", { class: "h2" }, "what clearing this proves"), el("p", {}, meta.proves),
      el("div", { style: "display:flex;flex-wrap:wrap;gap:6px;margin-top:10px" }, meta.skills.map((s) => AH.ui.chip(AH.SKILLS[s] ? AH.SKILLS[s].name : s, "skill"))),
      el("div", { class: "preview-note", style: "margin-top:20px" }, "This case is still being built. Clear the live cases first, then ask for this one next: ", el("a", { href: "mailto:amit@madhatcomm.in?subject=" + encodeURIComponent("aitahub Lab: I want the case \"" + meta.title + "\"") }, "tell us you want it"), "."),
      el("p", { style: "margin-top:16px" }, el("a", { class: "btn light", href: "#/" }, "← Back to the ladder")))));
    window.scrollTo(0, 0);
  }

  function route() { const m = (location.hash || "#/").match(/^#\/c\/([\w-]+)/); if (m) caseView(m[1]); else home(); }
  AH.labStart = function () {
    main = document.getElementById("main"); crumb = document.getElementById("crumb");
    const s = document.getElementById("pystate");
    Runner.onChange((st, msg) => { s.dataset.s = st; s.textContent = "python: " + (st === "idle" ? "not started" : msg || st); });
    window.addEventListener("hashchange", route); route();
  };
})();
