/* Case dm-1c · The Subject Line Showdown (Level 1, Email Studio only). */
(function () {
  "use strict";
  const AH = window.AH;
  const inr = AH.inr;
  AH.registerCase({
    id: "dm-1c",
    setup() {
      const w = AH.worldLaunch(303), rows = w.emailStats.map((e) => ({ id: e.id, name: e.name, kind: e.kind, open: (e.opens / e.delivered) * 100, click: (e.clicks / e.delivered) * 100, unsub: (e.unsubs / e.delivered) * 100, spam: (e.spam / e.delivered) * 100, rev: e.revenue, revC: e.revenueClick, rpd: e.revenue / e.delivered, delivered: e.delivered }));
      const by = (k, dir) => rows.slice().sort((a, b) => dir * (b[k] - a[k]))[0];
      return { w, rows, topOpen: by("open", 1), topClick: by("click", 1), topRpd: by("rpd", 1), spamBreach: rows.filter((r) => r.spam >= 0.3), revClickTotal: rows.reduce((a, r) => a + r.revC, 0), e1: rows.find((r) => r.id === "E1"), e2: rows.find((r) => r.id === "E2") };
    },
    brief() {
      return {
        from: "Arjun Desai", title: "CRM Manager, Monsoon Roast",
        subject: "Five sends, and I'm told email is 'working'. Is it?",
        body: "<p>Hi,</p><p>I run the email programme but I've never had anyone check my numbers. Can you look at Email Studio and tell me which message gets opened most, which gets clicked most, which one is at risk of getting us blocked by mailbox providers, and which earns the most per email delivered?</p><p>Careful with open rates: they run high because of mail-privacy features. I'd rather have the truth than a nice number.</p><p>Arjun</p>"
      };
    },
    tools(x) { return [{ id: "email", label: "Email Studio", icon: "✉️", render(p) { AH.Tools.email(p, x.w); } }]; },
    tasks: [
      {
        id: "t1", type: "choice", skills: ["email-metrics"], cols: true,
        prompt: "Which message has the <b>highest open rate</b>?",
        options: (x) => x.rows.map((r) => ({ id: r.id, text: r.name })),
        correct: (x) => x.topOpen.id,
        why: () => "Another message opens better. Sort by Open rate.",
        hints: () => ["Click the Open rate column header.", "Flows that go to people who just signed up tend to open well.", "The top row after sorting by open rate."],
        explain: (x) => x.topOpen.name + " tops opens at " + x.topOpen.open.toFixed(1) + "%. Opens are inflated by machine opens, so they are a weak success measure on their own."
      },
      {
        id: "t2", type: "choice", skills: ["email-metrics"], cols: true,
        prompt: "Which message has the highest <b>click rate</b>, a better sign of real interest?",
        options: (x) => x.rows.map((r) => ({ id: r.id, text: r.name })),
        correct: (x) => x.topClick.id,
        why: () => "Another message gets more clicks. Sort by Click rate.",
        hints: () => ["Click the Click rate header.", "Behaviour-triggered flows usually beat one-off campaigns here.", "The top row after sorting by click rate."],
        explain: (x) => x.topClick.name + " leads at " + x.topClick.click.toFixed(2) + "%. It is triggered by something the customer just did, which is why it performs."
      },
      {
        id: "t3", type: "number", skills: ["email-metrics"], prefix: "₹",
        prompt: "Change <b>Revenue attribution</b> to <b>“Clicked within 5 days”</b>. What is the total attributed revenue across all sends now? Enter rupees, no commas.",
        truth: (x) => x.revClickTotal, tol: { rel: 0.0005 },
        wrong: () => "Not quite. Make sure the attribution dropdown says “Clicked within 5 days” and read the All sends row.",
        hints: () => ["Use the Revenue attribution dropdown.", "The All sends row shows the total.", "Add up the five rows if the total is missing."],
        explain: (x) => "Strict click attribution credits " + inr(x.revClickTotal) + ". The default ‘opened or clicked’ setting credits more, because machine opens also count."
      },
      {
        id: "t4", type: "choice", skills: ["deliverability"], cols: true,
        prompt: "Mailbox providers expect spam complaints to stay under <b>0.3%</b>. Which send is over the line?",
        options: (x) => x.rows.map((r) => ({ id: r.id, text: r.name })),
        correct: (x) => x.spamBreach[0].id,
        why: (v, x) => "That one is under the limit. Look at the Spam complaints column: the breach is shown in red.",
        hints: () => ["Look at the Spam complaints column, it's highlighted when too high.", "It is one of the two big one-off campaigns.", "Look for the red value."],
        explain: (x) => x.spamBreach[0].name + " has " + x.spamBreach[0].spam.toFixed(2) + "% complaints and the highest unsubscribe rate too. Repeated breaches push all your mail towards spam folders."
      },
      {
        id: "t5", type: "choice", skills: ["email-metrics", "insight-memo"], cols: true,
        prompt: "Which message earns the most <b>revenue per delivered email</b> (default attribution)?",
        options: (x) => x.rows.map((r) => ({ id: r.id, text: r.name })),
        correct: (x) => x.topRpd.id,
        why: () => "Check the Revenue / delivered column rather than total revenue, because sends differ in size.",
        hints: () => ["Use the Revenue / delivered column.", "Big campaigns have big totals but dilute them across lots of people.", "Sort by Revenue / delivered."],
        explain: (x) => x.topRpd.name + " earns " + inr(x.topRpd.rpd, 2) + " per delivered email, against " + inr(x.e1.rpd, 2) + " for the Launch Announcement."
      },
      {
        id: "t6", type: "memo", skills: ["insight-memo", "deliverability"], minWords: 50, rows: 7,
        prompt: "<b>Deliverable.</b> Write a short reply to Arjun. Choose what he should do first, then explain in 3–4 sentences using the numbers you found.",
        decision: {
          q: "What should Arjun do first?",
          options: [
            { id: "a", text: "Fix the send that breaches spam complaints (fewer people, an engaged segment, a better cadence), and put more effort into the high-earning flows." },
            { id: "b", text: "Send the risky campaign to the whole list again to make up the revenue." },
            { id: "c", text: "Judge the programme by open rate and celebrate." },
            { id: "d", text: "Stop all flows because campaigns are where the big volumes are." }
          ],
          correct: () => "a"
        },
        rubric: (x) => [
          { id: "n", label: "Names the send that breaches spam limits (" + x.spamBreach[0].name + ")", test: (t) => /reminder|sample|E2/i.test(t) },
          { id: "s", label: "Quotes a spam or unsubscribe figure", test: (t) => /\d\.\d+\s?%|\d+\s?%/.test(t) },
          { id: "f", label: "Mentions flows (cart, welcome) earning more per email", test: (t) => /flow|cart|welcome/i.test(t) },
          { id: "r", label: "Uses revenue per email or attributed revenue", test: (t) => /revenue|₹|per email|per delivered/i.test(t) },
          { id: "o", label: "Warns that open rates are inflated", test: (t) => /open[^.]{0,50}(inflat|privacy|machine|high|unreliable|misleading)|(inflat|privacy|machine)[^.]{0,50}open/i.test(t) }
        ],
        model: (x) => "<p><i>Arjun, open rate is the weakest number here because machine opens inflate it. The send to fix is " + x.spamBreach[0].name + ": " + x.spamBreach[0].spam.toFixed(2) + "% spam complaints is over the 0.3% limit, and it has the worst unsubscribe rate. Send it only to an engaged segment and slow the cadence. Meanwhile, " + x.topRpd.name + " earns " + inr(x.topRpd.rpd, 2) + " per delivered email, and the cart and welcome flows keep earning more per send than campaigns, so improve those first.</i></p>"
      }
    ],
    debrief() {
      return "<p><b>What to practise next:</b></p><ul><li>Compare open-or-click with click-only revenue: the gap is how much credit email takes that it may not deserve.</li><li>Segment by engagement before you send, not after complaints arrive.</li><li>Levels 2 and 3 connect email to on-site behaviour and paid media, where the same order can be claimed by several tools.</li></ul>";
    }
  });
})();
