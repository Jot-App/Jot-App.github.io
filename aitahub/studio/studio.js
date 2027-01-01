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

  /* ---------------- home: the ladder ---------------- */
  function home() {
    setCrumb("");
    const cat = AH.CATALOG.dm;
    const ev = AH.evidence();
    const cleared = cat.filter((m) => AH.CASES[m.id] && AH.caseState(m.id).done).length;
    const wrap = el("div", {});
    wrap.append(el("section", { class: "hero" }, el("div", { class: "hero-in" },
      el("span", { class: "kicker" }, el("span", { class: "dots" }, el("i"), el("i"), el("i")), "Studio · Digital Marketing"),
      el("h1", { html: "Don't take a course.<br><em>Take the brief.</em>" }),
      el("p", { class: "lead" }, "Each case is a real marketing problem at a fictional D2C coffee brand. You get the tools, the messy data and a stakeholder waiting on an answer. Cases climb from one tool to five, and from reading a report to defending a budget."),
      el("div", { class: "sum" },
        el("span", { class: "pill" }, el("b", {}, cleared + " of " + cat.length), " cases cleared"),
        el("span", { class: "pill" }, el("b", {}, Object.keys(ev).filter((k) => AH.SKILLS[k] && AH.SKILLS[k].track === "dm").length + ""), " skills evidenced"),
        el("span", { class: "pill" }, "No accounts, no credit card. Progress stays in this browser.")))));
    const lad = el("div", { class: "ladder" });
    cat.forEach((m) => {
      const lv = AH.LEVELS[m.level - 1];
      const c = AH.CASES[m.id];
      let cta;
      if (m.status === "live" && c) {
        const p = AH.progress(c), st = AH.caseState(m.id);
        cta = el("div", { class: "cta" },
          el("a", { class: "btn grad", href: "#/c/" + m.id }, st.done ? "Revisit case" : p.done ? "Continue case" : "Start case", " →"),
          el("span", { class: "status" + (st.done ? " done" : "") }, st.done ? "✓ Cleared" : p.done + " of " + p.total + " checkpoints"));
      } else {
        cta = el("div", { class: "cta" }, el("a", { class: "btn light", href: "#/c/" + m.id }, "Preview the brief"), el("span", { class: "status" }, "Coming soon"));
      }
      lad.append(el("div", { class: "rung" },
        el("div", { class: "lv" }, el("div", { class: "n" }, "L" + m.level), el("div", { class: "t" }, lv.name)),
        el("article", { class: "card" + (m.status === "live" ? "" : " soon") },
          el("div", { class: "meta" }, AH.ui.chip(m.role), el("span", {}, m.company), el("span", {}, "· about " + m.minutes + " min")),
          el("h2", {}, m.title),
          el("p", { class: "tagline" }, m.tagline),
          el("div", { class: "toolrow" }, m.tools.map((t) => el("span", { class: "tool" }, AH.TOOLS[t]))),
          AH.ui.dials(m.dials), cta)));
    });
    wrap.append(lad);
    wrap.append(el("div", { class: "passlink" }, el("div", { class: "passbox" },
      el("div", {}, el("b", {}, "Your skills passport"), el("br"), el("span", {}, "See which skills you have evidenced, at which level, and what the next rung needs.")),
      el("a", { class: "btn", href: "../passport/" }, "Open passport →"))));
    main.replaceChildren(wrap);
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
    c.tasks.forEach((t, i) => left.append(AH.ui.task(t, i + 1, { cid: id, level: meta.level, ctx, onChange: refresh })));
    left.append(debriefBox);
    left.append(el("p", { class: "ah-note", style: "margin-top:26px" }, "Grading runs in your browser, so this is practice mode. ", el("a", { href: "#/c/" + id, onclick: (e) => { e.preventDefault(); if (confirm("Reset your answers for this case?")) { AH.resetCase(id); caseView(id); } } }, "Reset this case")));

    const tools = c.tools(ctx);
    const tabs = AH.ui.tabs(tools);
    const right = el("div", { class: "right" }, el("div", { class: "window" },
      el("div", { class: "wbar" }, el("span", { class: "dots" }, el("i"), el("i"), el("i")), el("span", { class: "wt" }, "Workspace · " + meta.company.split(" (")[0] + " · " + tools.length + (tools.length === 1 ? " tool" : " tools"))), tabs));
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
        el("p", { style: "margin-top:18px" }, el("a", { class: "btn light", href: "#/" }, "← Back to the ladder"))));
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
