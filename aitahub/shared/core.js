/* aitahub core: shared by Studio (Digital Marketing) and Lab (Data Science).
   Progress store, skills evidence, seeded data helpers, and the task-card UI. */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});
  const KEY = "aitahub.v2";
  let S = null;

  /* ---------------- progress store ---------------- */
  function fresh() { return { v: 2, cases: {}, created: Date.now() }; }
  function load() {
    if (S) return S;
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || S.v !== 2) S = fresh();
    return S;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
  AH.state = load;
  AH.save = function () { load(); save(); };
  AH.resetAll = function () { S = fresh(); save(); };
  AH.caseState = function (id) {
    const s = load();
    return s.cases[id] || (s.cases[id] = { tasks: {}, done: false });
  };
  AH.taskState = function (cid, tid) { return AH.caseState(cid).tasks[tid] || null; };
  AH.resetCase = function (cid) { delete load().cases[cid]; save(); };

  /* Record one attempt. res = {ok}. meta = {hints, revealed, skills, level, val} */
  AH.record = function (cid, tid, res, meta) {
    const cs = AH.caseState(cid);
    const t = cs.tasks[tid] || (cs.tasks[tid] = { ok: false, tries: 0, hints: 0, revealed: false });
    t.tries += 1;
    t.hints = Math.max(t.hints, meta.hints || 0);
    t.revealed = t.revealed || !!meta.revealed;
    t.skills = meta.skills || [];
    t.level = meta.level;
    if (res.ok && !t.ok) { t.ok = true; t.firstTry = t.tries === 1 && !t.revealed; t.at = Date.now(); }
    if (meta.val !== undefined) t.val = meta.val;
    save();
    return t;
  };
  AH.markHint = function (cid, tid, n, revealed, meta) {
    const cs = AH.caseState(cid);
    const t = cs.tasks[tid] || (cs.tasks[tid] = { ok: false, tries: 0, hints: 0, revealed: false });
    t.hints = Math.max(t.hints, n);
    if (revealed) t.revealed = true;
    t.skills = meta.skills || []; t.level = meta.level;
    save();
  };
  AH.refreshDone = function (caseObj) {
    const cs = AH.caseState(caseObj.id);
    const req = caseObj.tasks.filter((t) => t.required !== false);
    const all = req.every((t) => cs.tasks[t.id] && cs.tasks[t.id].ok);
    if (all && !cs.done) { cs.done = true; cs.at = Date.now(); save(); }
    return cs.done;
  };
  AH.progress = function (caseObj) {
    const cs = AH.caseState(caseObj.id);
    const req = caseObj.tasks.filter((t) => t.required !== false);
    return { done: req.filter((t) => cs.tasks[t.id] && cs.tasks[t.id].ok).length, total: req.length };
  };

  /* Evidence per skill, computed from recorded tasks:
     solid = passed without revealing the answer; assisted = passed after seeing the answer. */
  AH.evidence = function () {
    const out = {};
    const s = load();
    Object.keys(s.cases).forEach((cid) => {
      const cs = s.cases[cid];
      Object.keys(cs.tasks).forEach((tid) => {
        const t = cs.tasks[tid];
        if (!t.ok) return;
        (t.skills || []).forEach((sk) => {
          const e = out[sk] || (out[sk] = { solid: 0, assisted: 0, cases: {} });
          if (t.revealed) e.assisted = Math.max(e.assisted, t.level || 1);
          else e.solid = Math.max(e.solid, t.level || 1);
          e.cases[cid] = true;
        });
      });
    });
    return out;
  };

  /* ---------------- small helpers ---------------- */
  AH.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  };
  AH.el = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    kids.flat().forEach((c) => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  };
  const EX = (t, ...a) => (typeof t.explain === "function" ? t.explain(...a) : t.explain || "");
  AH.inr = function (n, d) { return "₹ " + Number(n).toLocaleString("en-IN", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); };
  AH.num = function (n, d) { return Number(n).toLocaleString("en-IN", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d == null ? 0 : d }); };
  AH.pct = function (n, d) { return (n >= 0 ? "" : "−") + Math.abs(n).toFixed(d == null ? 1 : d) + "%"; };
  AH.near = function (val, truth, tol) {
    if (val === null || val === undefined || val === "" || isNaN(val)) return false;
    const a = Math.abs(val - truth);
    if (tol.abs != null && a <= tol.abs) return true;
    if (tol.rel != null && a <= Math.abs(truth) * tol.rel) return true;
    return false;
  };
  AH.iso = function (d) { return d.toISOString().slice(0, 10); };
  AH.addDays = function (iso, n) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return AH.iso(d); };
  AH.daysBetween = function (a, b) { return Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 864e5); };
  AH.fmtDate = function (iso) {
    const d = new Date(iso + "T00:00:00Z");
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  };

  /* Seeded RNG (mulberry32) so every learner sees the same world and answers can be computed from data. */
  AH.rng = function (seed) {
    let a = seed >>> 0;
    const next = function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.normal = function () { let u = 0, v = 0; while (u === 0) u = next(); while (v === 0) v = next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    next.pick = function (arr) { return arr[Math.floor(next() * arr.length)]; };
    next.chance = function (p) { return next() < p; };
    next.poisson = function (lambda) {
      if (lambda > 40) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * next.normal()));
      const L = Math.exp(-lambda); let k = 0, p = 1;
      do { k++; p *= next(); } while (p > L);
      return k - 1;
    };
    return next;
  };

  /* ---------------- UI pieces ---------------- */
  const U = (AH.ui = {});
  const el = AH.el;

  U.dials = function (dials) {
    const names = ["Sources", "Tools", "Data mess", "Ambiguity", "Stakes"];
    return el("div", { class: "ah-dials", title: "How hard this case is, on five dials" },
      names.map((n, i) => el("div", { class: "ah-dial" },
        el("span", { class: "ah-dial-n" }, n),
        el("span", { class: "ah-dial-bar" }, [1, 2, 3, 4, 5].map((k) => el("i", { class: k <= dials[i] ? "on" : "" }))))));
  };

  /* From Level 2 up a task may carry `ask`: the goal only, with no tool names, filters or steps. */
  U.promptFor = function (task, ctx, level) {
    const p = level >= 2 && task.ask ? task.ask : task.prompt;
    return typeof p === "function" ? p(ctx) : p;
  };
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9₹%.\s-]/g, " ").replace(/\s+/g, " ").trim();
  /* Evidence pins: per-case list of tool views the learner chose to keep as proof. */
  AH.pins = {
    list: (cid) => AH.caseState(cid).pins || [],
    add(cid, p) { const cs = AH.caseState(cid); (cs.pins || (cs.pins = [])).push(p); AH.save && AH.save(); if (AH.pins.onChange) AH.pins.onChange(cid); },
    remove(cid, i) { const cs = AH.caseState(cid); (cs.pins || []).splice(i, 1); AH.save && AH.save(); if (AH.pins.onChange) AH.pins.onChange(cid); }
  };
  /* True when pin p is from tool `tool` and every condition matches: conds = {"Channel": /paid social/i, ...}.
     A condition key matches any recorded control whose label contains the key (case-insensitive). */
  AH.pinMatch = function (p, tool, conds) {
    if (p.tool !== tool) return false;
    return Object.keys(conds || {}).every((k) => Object.keys(p.f || {}).some((fk) => fk.toLowerCase().indexOf(k.toLowerCase()) >= 0 && (conds[k] instanceof RegExp ? conds[k].test(p.f[fk]) : String(p.f[fk]) === String(conds[k]))));
  };

  U.chip = function (text, cls) { return el("span", { class: "ah-chip " + (cls || "") }, text); };

  U.toast = function (msg) {
    let t = document.querySelector(".ah-toast");
    if (!t) { t = el("div", { class: "ah-toast", role: "status" }); document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(U._tt); U._tt = setTimeout(() => t.classList.remove("show"), 2600);
  };

  function feedback(box, res) {
    box.className = "ah-fb " + (res.ok ? "ok" : "no");
    let h = '<b>' + (res.ok ? "✓ " : "✗ ") + AH.esc(res.title || (res.ok ? "Correct" : "Not yet")) + "</b>";
    if (res.msg) h += "<p>" + res.msg + "</p>";
    if (res.items) h += '<ul class="ah-fb-items">' + res.items.map((i) => '<li class="' + (i.ok ? "ok" : "no") + '">' + (i.ok ? "✓ " : "✗ ") + i.msg + "</li>").join("") + "</ul>";
    box.innerHTML = h;
  }

  /* task: {id, type, prompt, skills, hints(ctx)->[..], ...}  ctx = world/case context
     opts: {cid, level, ctx, onChange(cs)} */
  U.task = function (task, index, opts) {
    const cid = opts.cid, ctx = opts.ctx;
    const st = () => AH.taskState(cid, task.id);
    const wrap = el("section", { class: "ah-task", id: "t-" + task.id });
    const head = el("header", { class: "ah-task-h" },
      el("span", { class: "ah-task-n" }, String(index)),
      el("div", { class: "ah-task-p", html: U.promptFor(task, ctx, opts.level) }));
    const body = el("div", { class: "ah-task-b" });
    const fb = el("div", { class: "ah-fb", "aria-live": "polite" });
    const hintBox = el("div", { class: "ah-hints" });
    const btn = el("button", { class: "ah-btn primary", type: "button" }, task.cta || "Check answer");
    const hintBtn = el("button", { class: "ah-btn ghost", type: "button" }, "Hint");
    const foot = el("div", { class: "ah-task-f" }, btn, hintBtn,
      el("span", { class: "ah-skills" }, (task.skills || []).map((s) => U.chip((AH.SKILLS[s] && AH.SKILLS[s].name) || s, "skill"))));
    wrap.append(head, body, foot, fb, hintBox);

    /* ----- hints ----- */
    const hints = () => (task.hints ? (typeof task.hints === "function" ? task.hints(ctx) : task.hints) : []);
    let shown = (st() && st().hints) || 0;
    function renderHints() {
      const hs = hints();
      hintBox.innerHTML = "";
      for (let i = 0; i < Math.min(shown, hs.length); i++) {
        const last = i === hs.length - 1;
        hintBox.append(el("div", { class: "ah-hint" + (last ? " answer" : "") },
          el("b", {}, last ? "Answer" : "Hint " + (i + 1)), el("span", { html: hs[i] })));
      }
      if (!hs.length) { hintBtn.style.display = "none"; return; }
      hintBtn.textContent = shown >= hs.length ? "No more hints (" + hs.length + "/" + hs.length + ")" : "Hint (" + shown + "/" + hs.length + ")" + (shown === hs.length - 1 ? " · reveals the answer" : "");
      hintBtn.disabled = shown >= hs.length;
    }
    hintBtn.addEventListener("click", () => {
      const hs = hints();
      if (shown >= hs.length) return;
      shown += 1;
      AH.markHint(cid, task.id, shown, shown === hs.length, { skills: task.skills, level: opts.level });
      renderHints();
      if (opts.onChange) opts.onChange();
    });

    /* ----- input widgets: each returns {get(), set(v), lock(b)} ----- */
    let input;
    const T = task.type;
    if (T === "choice") {
      const name = "r-" + cid + "-" + task.id;
      const opts2 = typeof task.options === "function" ? task.options(ctx) : task.options;
      const list = el("div", { class: "ah-opts" + (task.cols ? " cols" : "") }, opts2.map((o) =>
        el("label", { class: "ah-opt" }, el("input", { type: "radio", name, value: o.id }), el("span", { html: o.text }))));
      body.append(list);
      input = {
        get: () => { const c = list.querySelector("input:checked"); return c ? c.value : null; },
        set: (v) => { const c = list.querySelector('input[value="' + v + '"]'); if (c) c.checked = true; },
        lock: (b) => list.querySelectorAll("input").forEach((i) => (i.disabled = b))
      };
    } else if (T === "multi") {
      const opts2 = typeof task.options === "function" ? task.options(ctx) : task.options;
      const list = el("div", { class: "ah-opts" + (task.cols ? " cols" : "") }, opts2.map((o) =>
        el("label", { class: "ah-opt" }, el("input", { type: "checkbox", value: o.id }), el("span", { html: o.text }))));
      body.append(list);
      input = {
        get: () => [...list.querySelectorAll("input:checked")].map((i) => i.value),
        set: (v) => (v || []).forEach((x) => { const c = list.querySelector('input[value="' + x + '"]'); if (c) c.checked = true; }),
        lock: (b) => list.querySelectorAll("input").forEach((i) => (i.disabled = b))
      };
    } else if (T === "number") {
      const inp = el("input", { type: "number", step: "any", class: "ah-num", placeholder: task.placeholder || "Type a number", inputmode: "decimal" });
      body.append(el("div", { class: "ah-numrow" }, task.prefix ? el("span", { class: "ah-aff" }, task.prefix) : null, inp, task.suffix ? el("span", { class: "ah-aff" }, task.suffix) : null));
      input = { get: () => (inp.value === "" ? null : Number(inp.value)), set: (v) => (inp.value = v), lock: (b) => (inp.disabled = b) };
    } else if (T === "date") {
      const inp = el("input", { type: "date", class: "ah-date" });
      if (task.min) inp.min = task.min; if (task.max) inp.max = task.max;
      body.append(inp);
      input = { get: () => inp.value || null, set: (v) => (inp.value = v), lock: (b) => (inp.disabled = b) };
    } else if (T === "alloc") {
      const lines = task.lines(ctx);
      const total = task.total(ctx);
      const status = el("div", { class: "ah-alloc-status" });
      const rows = lines.map((l) => {
        const inp = el("input", { type: "number", step: "1000", min: "0", class: "ah-num ah-alloc-in", value: l.current, "data-id": l.id });
        return el("tr", {}, el("td", {}, el("b", {}, l.label), l.note ? el("div", { class: "ah-note" }, l.note) : null),
          el("td", { class: "r" }, l.current != null && l.showCurrent !== false ? AH.inr(l.current) : "–"), el("td", {}, inp));
      });
      const tbl = el("table", { class: "ah-alloc" }, el("thead", {}, el("tr", {}, el("th", {}, "Line"), el("th", { class: "r" }, "Last 3 weeks"), el("th", {}, "Next 3 weeks (₹)"))), el("tbody", {}, rows));
      body.append(tbl, status);
      const read = () => { const o = {}; tbl.querySelectorAll(".ah-alloc-in").forEach((i) => (o[i.dataset.id] = Number(i.value) || 0)); return o; };
      const upd = () => { const v = read(); const sum = Object.values(v).reduce((a, b) => a + b, 0); const diff = total - sum;
        status.className = "ah-alloc-status " + (diff === 0 ? "ok" : "bad");
        status.innerHTML = "Total " + AH.inr(sum) + " of " + AH.inr(total) + " · " + (diff === 0 ? "balanced" : diff > 0 ? AH.inr(diff) + " left to allocate" : AH.inr(-diff) + " over budget"); };
      tbl.addEventListener("input", upd); upd();
      input = { get: read, set: (v) => { tbl.querySelectorAll(".ah-alloc-in").forEach((i) => { if (v && v[i.dataset.id] != null) i.value = v[i.dataset.id]; }); upd(); }, lock: (b) => tbl.querySelectorAll("input").forEach((i) => (i.disabled = b)) };
    } else if (T === "text") {
      const inp = el("input", { type: "text", class: "ah-text", placeholder: task.placeholder || "Type your answer", autocomplete: "off" });
      body.append(inp);
      input = { get: () => (inp.value.trim() === "" ? null : inp.value.trim()), set: (v) => (inp.value = v), lock: (b) => (inp.disabled = b) };
    } else if (T === "plan") {
      /* The learner builds their own investigation plan from a pool of steps (some irrelevant). */
      const pool0 = task.steps(ctx), byId = {}; pool0.forEach((p) => (byId[p.id] = p));
      const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
      const pool = pool0.slice().sort((a, b) => hash(task.id + a.id) - hash(task.id + b.id)); /* fixed shuffle: the pool order must not give the sequence away */
      let plan = [];
      const availBox = el("div", { class: "ah-plan-pool" }), planBox = el("ol", { class: "ah-plan-list" });
      const draw = () => {
        availBox.innerHTML = ""; planBox.innerHTML = "";
        pool.filter((p) => plan.indexOf(p.id) < 0).forEach((p) => availBox.append(el("button", { type: "button", class: "ah-plan-step", "data-id": p.id, onclick: () => { plan.push(p.id); draw(); } }, "+ " + p.text)));
        if (!plan.length) planBox.append(el("li", { class: "ah-plan-empty" }, "Your plan is empty. Add steps from the pool, in the order you would do them."));
        plan.forEach((id, i) => planBox.append(el("li", {}, el("span", {}, byId[id].text),
          el("span", { class: "ah-plan-ctl" },
            el("button", { type: "button", "aria-label": "Move up", onclick: () => { if (i > 0) { [plan[i - 1], plan[i]] = [plan[i], plan[i - 1]]; draw(); } } }, "↑"),
            el("button", { type: "button", "aria-label": "Move down", onclick: () => { if (i < plan.length - 1) { [plan[i + 1], plan[i]] = [plan[i], plan[i + 1]]; draw(); } } }, "↓"),
            el("button", { type: "button", "aria-label": "Remove", onclick: () => { plan.splice(i, 1); draw(); } }, "✕")))));
      };
      body.append(el("div", { class: "ah-plan-h" }, "Available steps"), availBox, el("div", { class: "ah-plan-h" }, "Your plan, in order"), planBox);
      draw();
      input = { get: () => plan.slice(), set: (v) => { plan = (v || []).filter((id) => byId[id]); draw(); }, lock: (b) => body.querySelectorAll("button").forEach((i) => (i.disabled = b)) };
    } else if (T === "hypo") {
      /* Hypothesis tree: for each candidate cause, say what the evidence shows. */
      const hs = task.hypotheses(ctx);
      const V = [["s", "Supported"], ["r", "Ruled out"], ["u", "Can't tell yet"]];
      const rows = hs.map((h) => el("div", { class: "ah-hypo", "data-id": h.id }, el("div", { class: "ah-hypo-t", html: h.text }),
        el("div", { class: "ah-hypo-v" }, V.map(([k, t]) => el("label", {}, el("input", { type: "radio", name: "h-" + cid + "-" + task.id + "-" + h.id, value: k }), el("span", {}, t))))));
      body.append(...rows);
      input = {
        get: () => { const o = {}; rows.forEach((r) => { const c = r.querySelector("input:checked"); if (c) o[r.dataset.id] = c.value; }); return o; },
        set: (v) => { rows.forEach((r) => { const k = v && v[r.dataset.id]; if (k) { const c = r.querySelector('input[value="' + k + '"]'); if (c) c.checked = true; } }); },
        lock: (b) => body.querySelectorAll("input").forEach((i) => (i.disabled = b))
      };
    } else if (T === "evidence") {
      /* Evidence board: pins captured from the tools, plus a one-line claim. */
      const list = el("div", { class: "ah-pins" });
      const claim = el("textarea", { class: "ah-memo", rows: 3, placeholder: task.placeholder || "In one or two sentences, what do these pins show?" });
      const draw = () => {
        list.innerHTML = "";
        const ps = AH.pins.list(cid);
        if (!ps.length) list.append(el("div", { class: "ah-plan-empty" }, "No pins yet. Open a tool, set the view that proves your point, then press “📌 Pin this view” in the workspace bar."));
        ps.forEach((p, i) => list.append(el("div", { class: "ah-pin" }, el("b", {}, p.label),
          el("span", { class: "ah-pin-f" }, Object.keys(p.f || {}).map((k) => k + ": " + p.f[k]).join(" · ") || "no filters"),
          el("button", { type: "button", class: "ah-pin-x", "aria-label": "Remove pin", onclick: () => AH.pins.remove(cid, i) }, "✕"))));
      };
      const prev = AH.pins.onChange;
      AH.pins.onChange = (c) => { if (prev) prev(c); if (c === cid) draw(); };
      body.append(list, claim); draw();
      input = { get: () => ({ pins: AH.pins.list(cid).slice(), text: claim.value }), set: (v) => { if (v && v.text) claim.value = v.text; }, lock: (b) => (claim.disabled = b) };
    } else if (T === "sim") {
      /* A task checked against what the learner did in a live environment in the workspace. */
      body.append(el("div", { class: "ah-simnote" }, task.note || "Do this in the workspace on the right, then press Check."));
      input = { get: () => ({ sim: true }), set: () => {}, lock: () => {} };
    } else if (T === "memo") {
      const ta = el("textarea", { class: "ah-memo", rows: task.rows || 9, placeholder: task.placeholder || "Write your memo here…" });
      const useDec = task.decision && !(opts.level >= 3);
      const sel = useDec ? el("div", { class: "ah-decision" }, el("div", { class: "ah-dq" }, task.decision.q),
        (typeof task.decision.options === "function" ? task.decision.options(ctx) : task.decision.options).map((o) =>
          el("label", { class: "ah-opt" }, el("input", { type: "radio", name: "d-" + cid + "-" + task.id, value: o.id }), el("span", { html: o.text })))) : null;
      const wc = el("div", { class: "ah-wc" }, "0 words");
      ta.addEventListener("input", () => { const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; wc.textContent = n + " words" + (task.minWords ? " (minimum " + task.minWords + ")" : ""); });
      if (sel) body.append(sel); body.append(ta, wc);
      input = {
        get: () => ({ text: ta.value, decision: sel ? (sel.querySelector("input:checked") || {}).value || null : null }),
        set: (v) => { if (v) { ta.value = v.text || ""; if (sel && v.decision) { const c = sel.querySelector('input[value="' + v.decision + '"]'); if (c) c.checked = true; } ta.dispatchEvent(new Event("input")); } },
        lock: (b) => { ta.disabled = b; if (sel) sel.querySelectorAll("input").forEach((i) => (i.disabled = b)); }
      };
    } else {
      body.append(el("p", {}, "Unsupported task type: " + T));
      input = { get: () => null, set() {}, lock() {} };
    }

    /* ----- checking ----- */
    function evaluate(v) {
      if (T === "choice") {
        const want = task.correct(ctx);
        const ok = v === want;
        return { ok, title: ok ? "Correct" : "Not quite", msg: ok ? (task.explain ? EX(task, ctx) : "") : (v && task.why && task.why(v, ctx)) || "That is not what the data supports. Re-check the tool and try again." };
      }
      if (T === "multi") {
        const want = new Set(task.correct(ctx)); const got = new Set(v || []);
        const missed = [...want].filter((x) => !got.has(x)).length, extra = [...got].filter((x) => !want.has(x)).length;
        const ok = !missed && !extra && got.size > 0;
        return { ok, title: ok ? "Correct" : "Not quite", msg: ok ? (task.explain ? EX(task, ctx) : "") : (got.size ? extra + " of your picks " + (extra === 1 ? "does" : "do") + " not fit and you missed " + missed + ". Re-read the criteria in the question." : "Pick at least one.") };
      }
      if (T === "number") {
        if (v == null || isNaN(v)) return { ok: false, title: "Enter a number", msg: "" };
        const truth = task.truth(ctx);
        const ok = task.accept ? task.accept(v, ctx, truth) : AH.near(v, truth, task.tol || { rel: 0.01 });
        return { ok, title: ok ? "Correct" : "Not quite", msg: ok ? (task.explain ? EX(task, ctx, truth) : "") : (task.wrong ? task.wrong(v, ctx, truth) : "Your number is outside the accepted range. Re-check the date range, filters and the column you are reading.") };
      }
      if (T === "date") {
        if (!v) return { ok: false, title: "Pick a date", msg: "" };
        const truth = task.truth(ctx);
        const off = Math.abs(AH.daysBetween(v, truth));
        const ok = off <= (task.tolDays == null ? 1 : task.tolDays);
        return { ok, title: ok ? "Correct" : "Not quite", msg: ok ? (task.explain ? EX(task, ctx, truth) : "") : off <= 4 ? "Close, but the change started on a different day. Zoom the chart to a daily view for the affected segment only." : "That is not where the change starts. Filter to the affected segment and read the daily line." };
      }
      if (T === "alloc") {
        const total = task.total(ctx);
        const sum = Object.values(v).reduce((a, b) => a + b, 0);
        const items = [{ ok: sum === total, msg: "Total equals the budget (" + AH.inr(total) + ")" }].concat(task.rules(v, ctx));
        const ok = items.every((i) => i.ok);
        return { ok, title: ok ? "Plan accepted" : "Plan breaks a rule", items, msg: ok && task.explain ? EX(task, ctx) : "" };
      }
      if (T === "text") {
        if (!v) return { ok: false, title: "Type an answer", msg: "" };
        const ok = task.accept ? !!task.accept(norm(v), ctx, v) : task.answers(ctx).some((a) => norm(a) === norm(v) || new RegExp("(^| )" + norm(a).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)").test(norm(v)));
        return { ok, title: ok ? "Correct" : "Not quite", msg: ok ? (task.explain ? EX(task, ctx) : "") : (task.wrong ? task.wrong(v, ctx) : "That is not what the data supports. Re-check the evidence and try again.") };
      }
      if (T === "plan") {
        const r = task.rules(ctx), pool = task.steps(ctx), txt = (id) => (pool.find((p) => p.id === id) || {}).text || id, pos = (id) => v.indexOf(id);
        const items = [];
        r.required.forEach((id) => items.push({ ok: pos(id) >= 0, msg: "Includes: " + txt(id) }));
        (r.order || []).forEach(([a, b]) => items.push({ ok: pos(a) >= 0 && pos(b) >= 0 && pos(a) < pos(b), msg: "“" + txt(a) + "” comes before “" + txt(b) + "”" }));
        const bad = v.filter((id) => (r.forbidden || []).indexOf(id) >= 0);
        items.push({ ok: !bad.length, msg: bad.length ? "Drop steps that would not help here: " + bad.map(txt).join("; ") : "No wasted steps" });
        if (r.max) items.push({ ok: v.length <= r.max, msg: "At most " + r.max + " steps (you have " + v.length + ")" });
        const ok = items.every((i) => i.ok) && v.length > 0;
        return { ok, title: ok ? "A sound plan" : "The plan has gaps", items, msg: ok && task.explain ? EX(task, ctx) : "" };
      }
      if (T === "hypo") {
        const want = task.verdicts(ctx), hs = task.hypotheses(ctx);
        const unanswered = hs.filter((h) => !v[h.id]).length;
        if (unanswered) return { ok: false, title: "Give every hypothesis a verdict", msg: unanswered + " still open." };
        const wrong = hs.filter((h) => v[h.id] !== want[h.id]);
        const ok = !wrong.length;
        return { ok, title: ok ? "Every verdict matches the evidence" : wrong.length + " of " + hs.length + " verdicts don't match the evidence", msg: ok ? (task.explain ? EX(task, ctx) : "") : "Re-check the tools for the hypotheses you are least sure about. A verdict of “can't tell yet” is right only when the data genuinely doesn't decide it." };
      }
      if (T === "evidence") {
        const ps = v.pins || [], words = (v.text || "").trim() ? v.text.trim().split(/\s+/).length : 0;
        const items = [{ ok: ps.length >= 1 && ps.length <= (task.maxPins || 4), msg: "Between 1 and " + (task.maxPins || 4) + " pinned views (you have " + ps.length + ")" }];
        task.need(ctx).forEach((n) => items.push({ ok: ps.some((p) => n.test(p)), msg: n.label }));
        items.push({ ok: words >= (task.minWords || 12), msg: "A claim of at least " + (task.minWords || 12) + " words (you have " + words + ")" });
        if (task.claim) task.claim(ctx).forEach((r) => items.push({ ok: !!r.test(v.text || ""), msg: r.label }));
        const ok = items.every((i) => i.ok);
        return { ok, title: ok ? "The evidence backs the claim" : "The evidence is incomplete", items, msg: ok && task.explain ? EX(task, ctx) : "" };
      }
      if (T === "sim") {
        const items = task.test(ctx), ok = items.every((i) => i.ok);
        return { ok, title: ok ? "Done" : "Not yet", items, msg: ok && task.explain ? EX(task, ctx) : "" };
      }
      if (T === "memo") {
        const text = v.text || "";
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const items = [];
        if (task.decision && !(opts.level >= 3)) items.push({ ok: v.decision === task.decision.correct(ctx), msg: "Recommended action: " + (v.decision === task.decision.correct(ctx) ? "this is the action the evidence supports" : "not the best-supported action") });
        if (task.minWords) items.push({ ok: words >= task.minWords, msg: "At least " + task.minWords + " words (you have " + words + ")" });
        task.rubric(ctx).forEach((r) => items.push({ ok: !!r.test(text), msg: r.ok && r.test(text) ? r.ok : r.label }));
        const ok = items.every((i) => i.ok);
        return { ok, title: ok ? "Memo covers what a reader needs" : "Memo is missing something", items, msg: ok ? '<span class="ah-note">This is a structure check: it confirms the memo names the evidence and the action. A hiring manager would also judge clarity and judgement.</span>' : "" };
      }
      return { ok: false };
    }

    function lockIfDone() {
      const s = st();
      if (s && s.ok) { wrap.classList.add("done"); btn.textContent = "Re-check"; }
    }
    btn.addEventListener("click", () => {
      const v = input.get();
      const res = evaluate(v);
      feedback(fb, res);
      if (res.title === "Enter a number" || res.title === "Pick a date" || res.title === "Type an answer" || res.title === "Give every hypothesis a verdict") return;
      AH.record(cid, task.id, res, { hints: shown, revealed: shown >= hints().length && hints().length > 0, skills: task.skills, level: opts.level, val: v });
      lockIfDone();
      if (res.ok && task.model) {
        const m = el("div", { class: "ah-model" }, el("b", {}, "A strong version looks like this"), el("div", { html: task.model(ctx) }));
        fb.append(m);
      }
      if (opts.onChange) opts.onChange();
      if (res.ok) U.toast("Checkpoint cleared");
    });

    /* restore */
    const s0 = st();
    if (s0 && s0.val !== undefined && s0.val !== null) { try { input.set(s0.val); } catch (e) { /* ignore */ } }
    if (s0 && s0.ok) { feedback(fb, { ok: true, title: "Cleared", msg: task.explain && T !== "alloc" && T !== "memo" ? EX(task, ctx, task.truth ? task.truth(ctx) : undefined) : "" }); lockIfDone(); }
    renderHints();
    return wrap;
  };

  /* Tool tabs: tabs = [{id,label,badge?,render(panel)}]. Panels render lazily, once. */
  U.tabs = function (tabs, cls) {
    const bar = el("div", { class: "ah-tabs " + (cls || ""), role: "tablist" });
    const panels = el("div", { class: "ah-panels" });
    const rendered = {};
    const byId = {};
    function show(id) {
      tabs.forEach((t) => {
        byId[t.id].btn.classList.toggle("on", t.id === id);
        byId[t.id].btn.setAttribute("aria-selected", t.id === id);
        byId[t.id].panel.hidden = t.id !== id;
      });
      if (!rendered[id]) { rendered[id] = true; const t = tabs.find((x) => x.id === id); t.render(byId[id].panel); }
    }
    tabs.forEach((t) => {
      const btn = el("button", { class: "ah-tab", type: "button", role: "tab", onclick: () => show(t.id) }, t.icon ? el("span", { class: "ah-tab-i" }, t.icon) : null, t.label);
      const panel = el("div", { class: "ah-panel", role: "tabpanel", hidden: true });
      byId[t.id] = { btn, panel }; bar.append(btn); panels.append(panel);
    });
    const root = el("div", { class: "ah-tabwrap" }, bar, panels);
    root.show = show;
    return root;
  };

  /* Download rows as CSV (used by tool "Export" buttons). */
  U.csv = function (name, rows) {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const q = (v) => { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const txt = [cols.join(",")].concat(rows.map((r) => cols.map((c) => q(r[c])).join(","))).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv" }));
    a.download = name; document.body.append(a); a.click(); a.remove();
  };

  /* Sortable table helper. cols=[{key,label,fmt?,align?,sortVal?}] rows=[{..}] */
  U.table = function (cols, rows, opts) {
    opts = opts || {};
    let sortKey = opts.sortKey || null, dir = opts.sortDir || -1;
    const tbl = el("table", { class: "ah-tbl" });
    function draw() {
      const fixed = rows.filter((r) => r._cls === "total");
      const data = rows.filter((r) => r._cls !== "total");
      if (sortKey) { const c = cols.find((x) => x.key === sortKey); const f = c.sortVal || ((r) => r[sortKey]); data.sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; }); }
      tbl.innerHTML = "";
      tbl.append(el("thead", {}, el("tr", {}, cols.map((c) => el("th", { class: (c.align === "l" ? "" : "r") + (sortKey === c.key ? " sorted" : ""), onclick: () => { if (sortKey === c.key) dir = -dir; else { sortKey = c.key; dir = -1; } draw(); } },
        c.label, sortKey === c.key ? (dir === -1 ? " ↓" : " ↑") : "")))));
      tbl.append(el("tbody", {}, data.concat(fixed).map((r) => el("tr", { class: r._cls || "" }, cols.map((c) => {
        const v = c.fmt ? c.fmt(r[c.key], r) : r[c.key];
        const td = el("td", { class: c.align === "l" ? "" : "r" });
        if (v && v.nodeType) td.append(v); else td.innerHTML = v == null ? "" : v;
        return td;
      })))));
    }
    draw();
    const scroller = el("div", { class: "ah-scroll" }, tbl);
    scroller.redraw = draw;
    return scroller;
  };
})();
