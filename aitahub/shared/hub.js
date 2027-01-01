/* Depth-tier hub shared by Studio and Lab. Structure only: each track styles it with its own theme.
   Levels are depth tiers. Each tier shows every challenge at that level as a node; choosing a node opens its detail. */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {}), el = AH.el, esc = AH.esc;

  function ringSVG(p, soon) {
    const C = 2 * Math.PI * 44;
    return '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="44"/>' +
      (soon ? "" : '<circle class="prg" cx="50" cy="50" r="44" stroke-dasharray="' + (C * p).toFixed(1) + " " + C.toFixed(1) + '" transform="rotate(-90 50 50)"/>') + "</svg>";
  }

  AH.renderHub = function (trackId, cfg) {
    const cat = AH.CATALOG[trackId];
    const wrap = el("div", { class: "hub hub-" + trackId });
    if (cfg.hero) wrap.append(cfg.hero);
    const descent = el("div", { class: "descent" });

    cfg.tiers.forEach((tier, ti) => {
      const level = ti + 1, items = cat.filter((m) => m.level === level);
      const live = items.filter((m) => m.status === "live" && AH.CASES[m.id]);
      const cleared = live.filter((m) => AH.caseState(m.id).done).length;
      const sec = el("section", { class: "tier", "data-level": level, "aria-labelledby": "tier-" + level });
      sec.append(el("header", { class: "tier-head" },
        el("div", { class: "tier-depth" }, el("span", { class: "tier-n" }, cfg.depthWord + " " + level), el("span", { class: "tier-lvl" }, AH.LEVELS[ti].name)),
        el("h2", { id: "tier-" + level }, tier.name),
        el("p", { class: "tier-blurb" }, tier.blurb),
        el("div", { class: "tier-meter" }, live.length ? cleared + " of " + live.length + " cleared" : "Briefs only, cases coming")));

      const nodes = el("div", { class: "nodes" });
      const pod = el("div", { class: "pod", "aria-live": "polite" });
      let sel = (live.find((m) => !AH.caseState(m.id).done) || items[0] || {}).id;

      function drawPod() {
        const m = items.find((x) => x.id === sel);
        pod.innerHTML = "";
        if (!m) return;
        const c = AH.CASES[m.id], isLive = m.status === "live" && c, st = AH.caseState(m.id);
        let cta;
        if (isLive) {
          const p = AH.progress(c);
          cta = el("div", { class: "cta" },
            el("a", { class: "btn go", href: "#/c/" + m.id }, st.done ? "Revisit" : p.done ? "Continue" : "Enter challenge", " →"),
            el("span", { class: "status" + (st.done ? " done" : "") }, st.done ? "✓ Cleared" : p.done + " of " + p.total + " checkpoints"));
        } else {
          cta = el("div", { class: "cta" }, el("a", { class: "btn light", href: "#/c/" + m.id }, "Preview the brief"), el("span", { class: "status" }, "Coming soon"));
        }
        pod.append(
          el("div", { class: "pod-meta" }, AH.ui.chip(m.role), el("span", {}, m.company), el("span", {}, "· about " + m.minutes + " min")),
          el("h3", {}, m.title), el("p", { class: "pod-tag" }, m.tagline),
          el("div", { class: "toolrow" }, m.tools.map((t) => el("span", { class: "tool" }, AH.TOOLS[t]))),
          el("div", { class: "pod-skills" }, m.skills.map((s) => AH.ui.chip((AH.SKILLS[s] && AH.SKILLS[s].name) || s, "skill"))),
          AH.ui.dials(m.dials), cta);
      }
      function drawNodes() {
        nodes.innerHTML = "";
        items.forEach((m, i) => {
          const c = AH.CASES[m.id], isLive = m.status === "live" && c;
          const p = isLive ? AH.progress(c) : { done: 0, total: 1 }, st = AH.caseState(m.id);
          const frac = isLive ? p.done / p.total : 0;
          const b = el("button", { type: "button", class: "node" + (isLive ? "" : " soon") + (st.done ? " done" : "") + (m.id === sel ? " sel" : ""), style: "--p:" + frac.toFixed(3) + ";--i:" + i, "aria-pressed": m.id === sel ? "true" : "false", "aria-label": m.title + (isLive ? "" : " (coming soon)"),
            onclick: () => { sel = m.id; drawNodes(); drawPod(); } });
          b.append(el("span", { class: "orb", html: ringSVG(frac, !isLive) + '<span class="glyph">' + esc(m.glyph || "●") + '</span><span class="needle"></span><span class="tick">' + (st.done ? "✓" : "") + "</span>" }),
            el("span", { class: "nl" }, m.title), el("span", { class: "nm" }, isLive ? (st.done ? "cleared" : p.done ? p.done + "/" + p.total : m.minutes + " min") : "coming soon"));
          nodes.append(b);
        });
      }
      drawNodes(); drawPod();
      sec.append(nodes, pod);
      descent.append(sec);
      if (ti < cfg.tiers.length - 1) descent.append(el("div", { class: "sep", "aria-hidden": "true", html: cfg.sepHTML || "" }));
    });
    wrap.append(descent);
    return wrap;
  };
})();
