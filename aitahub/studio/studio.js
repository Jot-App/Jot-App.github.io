/* Studio app shell: ladder home, case runner with brief, checkpoints, workspace tools, debrief. */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});
  const el = AH.el;
  AH.CASES = AH.CASES || {};
  AH.registerCase = function (c) { AH.CASES[c.id] = c; };
  const ctxs = {};
  const ctxFor = (c) => ctxs[c.id] || (ctxs[c.id] = c.setup());
  let main, crumb;

  function setCrumb(t) { crumb.textContent = t || ""; document.title = (t ? t + " · " : "") + "Studio · aitahub"; }

  /* ---------------- home: the descent (depth tiers) ---------------- */
  const TIERS = [
    { name: "The Surface", blurb: "One tool, one clear question. Read a single report and say what it means." },
    { name: "The Stream", blurb: "Two sources that must be joined or compared. Find out why, not just what." },
    { name: "The Current", blurb: "Several tools that disagree. Reconcile them and make a call." },
    { name: "The Core", blurb: "Everything at once, with real money on the line. Defend the plan." }
  ];
  const SEP = '<svg viewBox="0 0 1200 70" preserveAspectRatio="none"><defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset=".5" stop-color="#18c8ff"/><stop offset="1" stop-color="#ff5ca8"/></linearGradient></defs><path d="M0 35 C 150 0, 300 70, 450 35 S 750 0, 900 35 S 1100 70, 1200 35" fill="none" stroke="url(#sg)" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/></svg>';
  function heroArt() {
    const rings = [[55, 0.9], [88, 0.7], [121, 0.55], [154, 0.4], [187, 0.3]].map((r, i) =>
      '<g class="orb-g g' + i + '"><ellipse cx="250" cy="250" rx="' + r[0] * 1.15 + '" ry="' + r[0] * 0.92 + '" fill="none" stroke="url(#og)" stroke-width="1.6" stroke-dasharray="' + (i % 2 ? "3 7" : "1 0") + '" opacity="' + r[1] + '"/><circle cx="' + (250 + r[0] * 1.15) + '" cy="250" r="' + (5 + (4 - i)) + '" fill="' + ["#7c5cff", "#18c8ff", "#ff5ca8", "#ffb020", "#22d3a7"][i] + '" class="dot"/></g>').join("");
    return '<svg class="orbits" viewBox="0 0 500 500" role="img" aria-label="Decorative orbits of data"><defs><linearGradient id="og" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#18c8ff"/></linearGradient><radialGradient id="core"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#b9a6ff"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient></defs><circle cx="250" cy="250" r="110" fill="url(#core)" class="pulse"/>' + rings + "</svg>";
  }
  function home() {
    setCrumb("");
    const cat = AH.CATALOG.dm, ev = AH.evidence();
    const live = cat.filter((m) => m.status === "live" && AH.CASES[m.id]);
    const cleared = live.filter((m) => AH.caseState(m.id).done).length;
    const skillsN = Object.keys(ev).filter((k) => AH.SKILLS[k] && AH.SKILLS[k].track === "dm").length;
    const hero = el("section", { class: "hero2" }, el("div", { class: "in" },
      el("div", { class: "copy" },
        el("span", { class: "kicker" }, el("span", { class: "dots" }, el("i"), el("i"), el("i")), "Studio · Digital Marketing"),
        el("h1", { html: "Dive into the data.<br><em>Work your way down.</em>" }),
        el("p", { class: "lead" }, "Every challenge is a real marketing problem at a fictional D2C coffee brand: a stakeholder, a set of tools, messy numbers. Start at the surface with one tool. The deeper you go, the more sources you juggle."),
        el("div", { class: "sum" },
          el("span", { class: "pill" }, el("b", {}, cleared + " of " + live.length), " challenges cleared"),
          el("span", { class: "pill" }, el("b", {}, skillsN + ""), " skills evidenced"),
          el("span", { class: "pill" }, "No accounts. Progress stays in this browser."))),
      el("div", { class: "art", html: heroArt() })));
    const hub = AH.renderHub("dm", { hero, tiers: TIERS, depthWord: "Layer", sepHTML: SEP });
    hub.append(el("div", { class: "passlink" }, el("div", { class: "passbox" },
      el("div", {}, el("b", {}, "Your skills passport"), el("br"), el("span", {}, "See which skills you have evidenced, at which depth, and what the next layer needs.")),
      el("a", { class: "btn", href: "../passport/" }, "Open passport →"))));
    main.replaceChildren(hub);
    window.scrollTo(0, 0);
  }

  /* ---------------- case view ---------------- */
  function caseView(id) {
    const meta = AH.findCase(id);
    if (!meta || meta.track !== "dm") { location.hash = "#/"; return; }
    const c = AH.CASES[id];
    setCrumb(meta.title);
    if (!c || meta.status !== "live") return preview(meta);
    const ctx = ctxFor(c);
    const b = c.brief(ctx);
    const left = el("div", { class: "left" });
    const lv = AH.LEVELS[meta.level - 1];
    left.append(el("div", { class: "chead" },
      el("span", { class: "lvl" }, "Level " + meta.level + " · " + lv.name),
      el("h1", {}, meta.title),
      el("p", { class: "sub" }, meta.company + " · you are the " + meta.role + " · about " + meta.minutes + " min"),
      AH.ui.dials(meta.dials)));
    const trail = el("div", { class: "trail" });
    left.append(trail);
    left.append(el("div", { class: "brief" },
      el("div", { class: "from" }, el("div", { class: "avatar" }, b.from.split(" ").map((x) => x[0]).slice(0, 2).join("")), el("div", {}, el("b", {}, b.from), el("small", {}, b.title))),
      el("div", { class: "subj" }, b.subject), el("div", { class: "body", html: b.body })));
    left.append(el("div", { class: "h2" }, "Checkpoints"));
    const debriefBox = el("div", {});
    const colors = ["var(--red)", "var(--indigo)", "var(--amber)"];
    function refresh() {
      const st = AH.caseState(id);
      trail.innerHTML = "";
      c.tasks.forEach((t, i) => {
        const on = st.tasks[t.id] && st.tasks[t.id].ok;
        trail.append(el("a", { class: on ? "on" : "", href: "#/c/" + id, style: "--c:" + colors[i % 3], title: "Checkpoint " + (i + 1), onclick: (e) => { e.preventDefault(); const n = document.getElementById("t-" + t.id); if (n) n.scrollIntoView({ behavior: "smooth", block: "center" }); } }));
      });
      const p = AH.progress(c);
      trail.append(el("span", {}, p.done + " of " + p.total + " cleared"));
      const done = AH.refreshDone(c);
      debriefBox.innerHTML = "";
      if (done) debriefBox.append(debrief(c, meta, ctx));
    }
    function pinView(cid, tools, tabs) {
      const panel = tabs.querySelector(".ah-panel:not([hidden])"); const tb = tabs.querySelector(".ah-tab.on");
      if (!panel || !tb) return;
      const tool = tools.find((t) => tb.textContent.indexOf(t.label) >= 0) || tools[0];
      const f = {};
      panel.querySelectorAll("label.sx-field").forEach((l) => { const sp = l.querySelector("span"), sel = l.querySelector("select"); if (sp && sel) f[sp.textContent.trim()] = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : sel.value; });
      panel.querySelectorAll("input[type=date]").forEach((d) => { if (d.value) f[d.getAttribute("aria-label") || "Date"] = d.value; });
      const on = panel.querySelector(".sx-pill.on"); if (on) f["Range"] = on.textContent.trim();
      panel.querySelectorAll(".sx-kpi.on").forEach((k) => { const l = k.querySelector(".sx-kpi-l"); if (l) f["Metric"] = l.textContent.trim(); });
      AH.pins.add(cid, { tool: tool.id, label: tool.label, f });
      AH.ui.toast("Pinned: " + tool.label);
    }
    c.tasks.forEach((t, i) => left.append(AH.ui.task(t, i + 1, { cid: id, level: meta.level, ctx, onChange: refresh })));
    left.append(debriefBox);
    left.append(el("p", { class: "ah-note", style: "margin-top:26px" }, "Grading runs in your browser, so this is practice mode. ", el("a", { href: "#/c/" + id, onclick: (e) => { e.preventDefault(); if (confirm("Reset your answers for this case?")) { AH.resetCase(id); caseView(id); } } }, "Reset this case")));

    const tools = c.tools(ctx);
    const tabs = AH.ui.tabs(tools);
    const right = el("div", { class: "right" }, el("div", { class: "window" },
      el("div", { class: "wbar" }, el("span", { class: "dots" }, el("i"), el("i"), el("i")), el("span", { class: "wt" }, "Workspace · " + meta.company.split(" (")[0] + " · " + tools.length + (tools.length === 1 ? " tool" : " tools")),
        c.tasks.some((t) => t.type === "evidence") ? el("button", { class: "pinbtn", type: "button", title: "Keep the current view as evidence", onclick: () => pinView(id, tools, tabs) }, "📌 Pin this view") : null), tabs));
    main.replaceChildren(el("div", { class: "case" }, left, right));
    tabs.show(tools[0].id);
    refresh();
    window.scrollTo(0, 0);
  }

  function debrief(c, meta, ctx) {
    const st = AH.caseState(c.id);
    const skills = {};
    Object.values(st.tasks).forEach((t) => (t.skills || []).forEach((s) => { if (t.ok) skills[s] = skills[s] === "solid" ? "solid" : t.revealed ? "assisted" : "solid"; }));
    const assisted = Object.values(st.tasks).filter((t) => t.ok && t.revealed).length;
    const next = AH.CATALOG.dm.find((m) => m.level > meta.level);
    return el("section", { class: "debrief" },
      el("h2", {}, "Case cleared"),
      el("p", {}, assisted ? assisted + " checkpoint" + (assisted === 1 ? " was" : "s were") + " cleared after seeing the answer, so they count as assisted on your passport. Redo them later to earn them outright." : "Every checkpoint cleared without seeing an answer. That counts as solid evidence on your passport."),
      el("div", { class: "row" }, Object.keys(skills).map((s) => AH.ui.chip((AH.SKILLS[s] ? AH.SKILLS[s].name : s) + (skills[s] === "assisted" ? " (assisted)" : ""), ""))),
      el("div", { html: c.debrief(ctx) }),
      el("div", { class: "cta", style: "gap:10px;display:flex;flex-wrap:wrap" },
        el("a", { class: "btn", href: "../passport/" }, "See my passport →"),
        next ? el("a", { class: "btn", href: "#/c/" + next.id }, "Next rung: " + next.title + " →") : null));
  }

  function preview(meta) {
    const lv = AH.LEVELS[meta.level - 1];
    const w = el("div", { class: "case", style: "grid-template-columns:1fr;max-width:860px" },
      el("div", { class: "left" },
        el("div", { class: "chead" }, el("span", { class: "lvl" }, "Level " + meta.level + " · " + lv.name + " · coming soon"),
          el("h1", {}, meta.title), el("p", { class: "sub" }, meta.company + " · you are the " + meta.role + " · about " + meta.minutes + " min"), AH.ui.dials(meta.dials)),
        el("div", { class: "brief" }, el("div", { class: "subj" }, "The ask"), el("div", { class: "body" }, el("p", {}, meta.tagline))),
        el("div", { class: "h2" }, "Workspace"),
        el("div", { class: "toolrow" }, meta.tools.map((t) => el("span", { class: "tool" }, AH.TOOLS[t]))),
        el("div", { class: "h2" }, "What clearing this proves"),
        el("p", {}, meta.proves),
        el("div", { class: "row", style: "display:flex;flex-wrap:wrap;gap:6px;margin-top:10px" }, meta.skills.map((s) => AH.ui.chip(AH.SKILLS[s] ? AH.SKILLS[s].name : s, "skill"))),
        el("div", { class: "preview-note", style: "margin-top:22px" }, "This case is still being built. Clear the live cases first, then ask for this one to be next: ",
          el("a", { href: "mailto:amit@madhatcomm.in?subject=" + encodeURIComponent("aitahub Studio: I want the case \"" + meta.title + "\"") }, "tell us you want it"), "."),
        el("p", { style: "margin-top:18px" }, el("a", { class: "btn light", href: "#/" }, "← Back to the descent"))));
    main.replaceChildren(w);
    window.scrollTo(0, 0);
  }

  function route() {
    const h = location.hash || "#/";
    const m = h.match(/^#\/c\/([\w-]+)/);
    if (m) caseView(m[1]); else home();
  }

  AH.studioStart = function () {
    main = document.getElementById("main"); crumb = document.getElementById("crumb");
    window.addEventListener("hashchange", route);
    route();
  };
})();
