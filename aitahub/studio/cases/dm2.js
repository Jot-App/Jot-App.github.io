/* Case dm-2 · The Email That Flopped (Level 2, Email Studio plus Store Orders). */
(function () {
  "use strict";
  const AH = window.AH, inr = AH.inr;
  AH.registerCase({
    id: "dm-2",
    setup() {
      const w = AH.worldLaunch(909), E = w.emailStats, e1 = E.find((e) => e.id === "E1"), e2 = E.find((e) => e.id === "E2");
      const rate = (e, k) => e[k] / e.delivered;
      const extraUnsubs = (rate(e2, "unsubs") - rate(e1, "unsubs")) * e2.delivered;
      const rpd = (e) => e.revenue / e.delivered;
      return { w, e1, e2, ctor2: (e2.clicks / e2.opens) * 100, spam2: (e2.spam / e2.delivered) * 100, extraUnsubs, rpd1: rpd(e1), rpd2: rpd(e2), drop: (1 - rpd(e2) / rpd(e1)) * 100 };
    },
    brief() {
      return { from: "Aditya Rao", title: "CRM Manager, Monsoon Roast",
        subject: "The reminder email 'did great' on opens. So why is my inbox full of complaints?",
        body: "<p>Hi,</p><p>We sent two campaign emails for the launch: <b>Launch Announcement</b> (E1) and <b>Launch Reminder + Free Sample</b> (E2). The agency says E2 was a success because the open rate went up. But support is getting more unsubscribe and 'this is spam' messages, and I'm not sure the money followed.</p><p>Please compare the two emails properly and tell me whether E2 helped us, and what we should do before the next send.</p><p>Aditya</p>" };
    },
    tools(x) { return [{ id: "email", label: "Email Studio", icon: "✉️", render(p) { AH.Tools.email(p, x.w); } }, { id: "orders", label: "Store Orders", icon: "🧾", render(p) { AH.Tools.orders(p, x.w); } }]; },
    tasks: [
      { id: "t1", type: "choice", skills: ["email-metrics"], cols: true, prompt: "Which message had the <b>higher open rate</b>, and which had the <b>higher click rate</b>?",
        options: () => [{ id: "a", text: "E2 opened more, E1 clicked more" }, { id: "b", text: "E1 opened more and clicked more" }, { id: "c", text: "E2 opened more and clicked more" }, { id: "d", text: "E1 opened more, E2 clicked more" }], correct: (x) => (x.e2.opens / x.e2.delivered > x.e1.opens / x.e1.delivered ? (x.e2.clicks / x.e2.delivered > x.e1.clicks / x.e1.delivered ? "c" : "a") : x.e2.clicks / x.e2.delivered > x.e1.clicks / x.e1.delivered ? "d" : "b"),
        why: () => "Check both columns for E1 and E2 in Email Studio.", hints: () => ["Compare Open rate and Click rate for the two campaigns.", "Ignore the flows (E3 to E5).", "E2 opened slightly more, but E1 got more clicks."], explain: (x) => "E2 opened " + ((x.e2.opens / x.e2.delivered) * 100).toFixed(1) + "% vs " + ((x.e1.opens / x.e1.delivered) * 100).toFixed(1) + "% for E1, yet its click rate was lower. More people looked and fewer acted." },
      { id: "t2", type: "number", skills: ["email-metrics"], prompt: "What was E2's <b>click-to-open rate</b> (clicks ÷ opens, as a %)? One decimal is fine.",
        truth: (x) => x.ctor2, tol: { abs: 0.4 }, wrong: () => "Not within 0.4 points. Divide E2's click rate by its open rate.", hints: (x) => ["Click-to-open = click rate ÷ open rate.", "Use the E2 row's two percentages.", "About <b>" + x.ctor2.toFixed(1) + "%</b>."], explain: (x) => "Only " + x.ctor2.toFixed(1) + "% of people who opened E2 clicked. The open was not matched by interest." },
      { id: "t3", type: "number", skills: ["deliverability"], prompt: "What was E2's <b>spam complaint rate</b> (%, two decimals)? Mailbox providers expect it to stay under <b>0.30%</b>.",
        truth: (x) => x.spam2, tol: { abs: 0.025 }, wrong: () => "Not within 0.025. Read the Spam complaints column on the E2 row.", hints: () => ["It is in Email Studio, the Spam complaints column.", "Red means it is above the safe line.", "Look at the E2 row."], explain: (x) => "E2 ran at " + x.spam2.toFixed(2) + "%, over the 0.30% line. Sustained, that hurts inbox placement for every future email." },
      { id: "t4", type: "number", skills: ["email-metrics"], prompt: "E2's unsubscribe rate was higher than E1's. Using E1's rate as the baseline, about <b>how many extra people unsubscribed</b> because of E2? (Whole people.)",
        truth: (x) => x.extraUnsubs, tol: { rel: 0.14 }, wrong: () => "Not within 14%. Extra = (E2 rate − E1 rate) × E2 delivered.", hints: (x) => ["Take the difference of the two unsubscribe rates.", "Multiply by how many E2 delivered.", "About <b>" + Math.round(x.extraUnsubs) + "</b>."], explain: (x) => "Around " + Math.round(x.extraUnsubs) + " extra people left, a permanent loss of reach." },
      { id: "t4b", type: "number", skills: ["email-metrics", "discount-analysis"], prompt: "Second source: in <b>Store Orders</b>, filter the code to <b>LAUNCH15</b> and the dates to <b>15 to 17 Nov</b> (the three days from the E2 send). How many orders used the code?",
        truth: (x) => x.w.orders.filter((o) => o.code === "LAUNCH15" && o.date >= "2026-11-15" && o.date <= "2026-11-17").length, tol: { abs: 0 }, wrong: () => "Not quite. Set the code filter to LAUNCH15 and the range to 15 to 17 Nov.",
        hints: () => ["Use the date pickers and the Discount code dropdown in Store Orders.", "Read the Orders card.", "Compare with 8 to 10 Nov, the three days from E1."], explain: (x) => { const f = (a, b) => x.w.orders.filter((o) => o.code === "LAUNCH15" && o.date >= a && o.date <= b).length; return "E2 was followed by " + f("2026-11-15", "2026-11-17") + " coded orders in three days, against " + f("2026-11-08", "2026-11-10") + " after E1. The reminder did not pull more buying."; } },
      { id: "t5", type: "number", skills: ["email-metrics", "unit-economics"], prefix: "₹", prompt: "Switch the attribution to the default and compare <b>revenue per delivered email</b>. What did E2 earn per delivered email? (Two decimals.)",
        truth: (x) => x.rpd2, tol: { abs: 0.04 }, wrong: () => "Not within ₹0.04. Use the Revenue / delivered column for E2 with “Opened or clicked within 5 days”.", hints: () => ["Use the default attribution setting.", "Read Revenue / delivered for E2.", "Compare with E1 in the same column."], explain: (x) => "E2: " + inr(x.rpd2, 2) + " per delivered email against " + inr(x.rpd1, 2) + " for E1, " + x.drop.toFixed(0) + "% lower even with the generous attribution rule." },
      { id: "t6", type: "choice", skills: ["email-metrics", "deliverability"], prompt: "Which explanation best fits the evidence?",
        options: () => [{ id: "a", text: "The free-sample offer and pressure tactics lifted curiosity opens but not buying, and annoyed part of the list. Open rate was the wrong success measure." }, { id: "b", text: "The difference between E1 and E2 is random noise." }, { id: "c", text: "E2 was sent at the wrong time of day, which explains everything." }, { id: "d", text: "Unsubscribes are a good sign: the list is cleaning itself." }], correct: () => "a",
        why: (v) => ({ b: "Differences this consistent across clicks, spam, unsubscribes and revenue are not noise.", c: "Send time could matter, but nothing here measures it, and it wouldn't explain the spam complaints.", d: "Some list cleaning is healthy, but a spam rate over the 0.30% line is a warning, not a cleanup." }[v]),
        hints: () => ["Look at all the metrics together, not opens alone.", "Spam complaints and revenue moved the wrong way.", "Statement a."], explain: () => "Open rate is the easiest number to move and the least connected to money. The combination of more opens, fewer clicks, more complaints and lower revenue per email points to a weak, over-promotional message." },
      { id: "t7", type: "memo", skills: ["insight-memo", "deliverability"], minWords: 55, rows: 8,
        prompt: "<b>Deliverable.</b> Write to Aditya: verdict on E2, two figures that prove it, and what to do before the next send.",
        decision: { q: "What is the right call?", options: [
          { id: "a", text: "E2 underperformed despite its open rate. Before the next send, segment to engaged subscribers, drop the pressure wording, and track clicks, complaints and revenue per email rather than opens." },
          { id: "b", text: "E2 was a success because opens rose. Send it again to everyone." },
          { id: "c", text: "Stop emailing the list for a month." },
          { id: "d", text: "Buy a larger list so the complaint rate falls." }], correct: () => "a" },
        rubric: (x) => [
          { id: "s", label: "Gives the spam complaint rate (" + x.spam2.toFixed(2) + "%) vs the 0.30% line", test: (t) => /0?\.3[0-9]\s?%|0\.30|over the (limit|line|threshold)|above (the )?(0\.3|limit)/i.test(t) },
          { id: "r", label: "Compares revenue per email or clicks for E2 and E1", test: (t) => /revenue per|per delivered|click[- ]?(rate|to[- ]open)|CTOR/i.test(t) },
          { id: "o", label: "Says opens alone are misleading", test: (t) => /open rate[^.]{0,80}(mislead|not|isn't|doesn't|wrong)|opens? (alone|are)|vanity/i.test(t) },
          { id: "a", label: "Gives a fix (segment to engaged, change wording)", test: (t) => /engaged|segment|suppress|wording|copy|frequency|double opt|sunset/i.test(t) }],
        model: (x) => "<p><i>Aditya, E2 looked good on opens but underperformed where it matters: its click-to-open rate was " + x.ctor2.toFixed(1) + "%, spam complaints reached " + x.spam2.toFixed(2) + "% (over the 0.30% line) and it earned " + inr(x.rpd2, 2) + " per delivered email against " + inr(x.rpd1, 2) + " for E1. About " + Math.round(x.extraUnsubs) + " extra people unsubscribed. Before the next send I'd segment to engaged subscribers, drop the pressure wording, and judge it on clicks, complaints and revenue per email, not opens: open rate alone is misleading.</i></p>" }
    ],
    debrief() { return "<p><b>What to practise next:</b></p><ul><li>Pick the metric that is closest to money and hardest to inflate, then watch the guardrails (complaints, unsubscribes) beside it.</li><li>Machine opens inflate open rates. Treat them as a weak signal.</li></ul>"; }
  });
})();
