/* Case ds-1c · Outliers in the Ledger (Level 1, one table, Python statistics). */
(function () {
  "use strict";
  const AH = window.AH, R = String.raw;
  const FILES = ["transactions.csv", "merchants.csv"];
  const LOAD = R`import pandas as pd
t = pd.read_csv("transactions.csv")
`;
  const REF = R`import pandas as pd, numpy as np
_t = pd.read_csv('transactions.csv'); _m = pd.read_csv('merchants.csv')
_q1, _q3 = _t['amount'].quantile([.25, .75]); _iqr = _q3 - _q1; _fence = _q3 + 1.5 * _iqr
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)
`;
  AH.registerCase({
    id: "ds-1c", files: FILES,
    setup() { return {}; },
    brief() {
      return {
        from: "Mehul Shah", title: "Finance Controller, Paylane",
        subject: "Some payments look absurdly large. Are they errors?",
        body: "<p>Hi,</p><p>When I sort the card ledger by amount, the top rows are ₹1.5 lakh, ₹2 lakh, even ₹2.7 lakh. My team wants to delete anything that looks like an outlier before we report average spend to the board.</p><p>Before anyone deletes anything: can you measure how skewed the data is, find out how many payments the standard outlier rule flags, and tell me honestly whether deleting them is right? Please be specific.</p><p>Mehul</p>"
      };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "ticket", label: "Ticket", icon: "✉", render(p) { AH.LabTools.html(p, "<h3>Ticket FIN-302</h3>" + AH.LabTools.msg("Mehul Shah", "Wed 14:10", "<p>Board pack goes out Friday. The average payment figure needs to be defensible. I do not want to explain to the audit committee why we deleted real transactions.</p>") + AH.LabTools.msg("Priya (Data Eng)", "Wed 14:35", "<p>All amounts are in rupees and already de-duplicated. There are no known data-entry errors in the amount column, but I haven't checked every row.</p>")); } }
      ];
    },
    tasks: [
      {
        id: "t1", type: "gap", skills: ["descriptive-stats"], files: FILES,
        prompt: "<b>Warm-up: summarise the column.</b>",
        template: LOAD + 't["amount"].___()',
        blanks: [{ q: "Which method prints count, mean, spread, min, quartiles and max in one go?", options: ["describe", "info", "head", "unique"], answer: 0, why: { 1: "info() lists column types and non-null counts, not the statistics.", 2: "head() shows the first rows only.", 3: "unique() lists distinct values, which is thousands of numbers here." } }],
        explain: "describe() shows the mean (about 5,140) far above the median (50% row, about 1,264): the first clue of a skewed column."
      },
      {
        id: "t2", type: "code", skills: ["descriptive-stats"], files: FILES,
        prompt: "<b>Mean versus median.</b> Compute the <code>mean</code>, the <code>median</code>, and the <code>p99</code> (99th percentile) of <code>amount</code>, and the biggest single payment as <code>biggest</code>.",
        starter: LOAD + R`
mean = ...       # average amount
median = ...     # middle amount
p99 = ...        # 99th percentile, use quantile(0.99)
biggest = ...    # largest single amount
print(round(mean), round(median), round(p99), round(biggest))
`,
        check: REF + R`need('mean', 'median', 'p99', 'biggest')
for n in ('mean', 'median', 'p99', 'biggest'):
    if not _isnum(_ns[n]):
        check(False, '', "[[" + n + "]] still isn't a number. Replace the ... with code.")
        stop()
check(abs(mean - _t['amount'].mean()) < 1, "mean is right.", "mean should be t['amount'].mean().")
check(abs(median - _t['amount'].median()) < 1, "median is right.", "median should be t['amount'].median().")
check(abs(p99 - _t['amount'].quantile(0.99)) < 5, "p99 is right.", "p99 should be t['amount'].quantile(0.99).")
check(abs(biggest - _t['amount'].max()) < 1, "biggest is right.", "biggest should be t['amount'].max().")
info(f"The mean is {mean/median:.1f} times the median. When that happens, the mean is describing the big payments, not a typical one.")`,
        hints: ["Each one is a method on the column: .mean(), .median(), .quantile(0.99), .max().", "t['amount'].quantile(0.99) gives the 99th percentile.", R`<code>mean = t["amount"].mean()</code><br><code>median = t["amount"].median()</code><br><code>p99 = t["amount"].quantile(0.99)</code><br><code>biggest = t["amount"].max()</code>`],
        explain: "Mean about ₹5,140, median about ₹1,264, 99th percentile about ₹48,700, biggest about ₹2.75 lakh. Heavy right skew."
      },
      {
        id: "t3", type: "code", skills: ["outliers", "descriptive-stats"], files: FILES,
        prompt: "<b>The standard outlier rule.</b> The <b>IQR rule</b> flags a value above <code>Q3 + 1.5 × IQR</code>, where IQR = Q3 − Q1. Compute <code>q1</code>, <code>q3</code>, the upper fence <code>fence</code>, and how many payments exceed it as <code>n_out</code>.",
        starter: LOAD + R`
q1 = t["amount"].quantile(0.25)
q3 = ...
fence = ...       # q3 + 1.5 * (q3 - q1)
n_out = ...       # payments above the fence
print(round(fence), n_out)
`,
        check: REF + R`need('q1', 'q3', 'fence', 'n_out')
for n in ('q1', 'q3', 'fence', 'n_out'):
    if not _isnum(_ns[n]):
        check(False, '', "[[" + n + "]] still isn't a number. Replace the ... with code.")
        stop()
check(abs(q1 - _q1) < 1 and abs(q3 - _q3) < 1, "Quartiles are right.", "q1 and q3 are the 25th and 75th percentiles: quantile(0.25) and quantile(0.75).")
check(abs(fence - _fence) < 2, "fence is right.", "fence = q3 + 1.5 * (q3 - q1).")
check(int(n_out) == int((_t['amount'] > _fence).sum()), "n_out is right.", "n_out counts amounts strictly above the fence: (t['amount'] > fence).sum().")
info(f"{int(n_out)} of 6,000 payments, about {n_out/6000*100:.0f}%, are flagged. When a fifth of the data is an 'outlier', it's the shape of the data, not a handful of errors.")`,
        hints: ["q3 is the 75th percentile: quantile(0.75).", "fence = q3 + 1.5 * (q3 - q1). Then count with (t['amount'] > fence).sum().", R`<code>q3 = t["amount"].quantile(0.75)</code><br><code>fence = q3 + 1.5 * (q3 - q1)</code><br><code>n_out = int((t["amount"] > fence).sum())</code>`],
        explain: "The fence is about ₹8,107 and it flags 1,089 payments (about 18%). That's far too many to be mistakes."
      },
      {
        id: "t4", type: "code", skills: ["outliers"], files: FILES,
        prompt: "<b>What happens if we delete them?</b> Compute <code>mean_kept</code>, the mean of the payments at or below the fence, and <code>pct_drop</code>, the percentage by which the mean falls compared with the mean of all payments (a positive number). Use your <code>fence</code> from the last step (it is still in memory).",
        starter: R`# uses t and fence from the previous checkpoint
kept = t[t["amount"] <= fence]
mean_kept = ...
pct_drop = ...    # (mean_all - mean_kept) / mean_all * 100
print(round(mean_kept), round(pct_drop, 1))
`,
        check: REF + R`need('mean_kept', 'pct_drop')
for n in ('mean_kept', 'pct_drop'):
    if not _isnum(_ns[n]):
        check(False, '', "[[" + n + "]] still isn't a number. Replace the ... with code.")
        stop()
_k = _t[_t['amount'] <= _fence]['amount'].mean()
check(abs(mean_kept - _k) < 1, "mean_kept is right.", "mean_kept is the mean of the kept rows: kept['amount'].mean().")
check(abs(pct_drop - (_t['amount'].mean() - _k) / _t['amount'].mean() * 100) < 0.2, "pct_drop is right.", "pct_drop = (mean of all - mean_kept) / mean of all * 100.")
info(f"Deleting the flagged payments would cut reported average spend by {pct_drop:.0f}%, and remove most of the money too.")`,
        hints: ["kept is already filtered. mean_kept = kept['amount'].mean().", "Compare with t['amount'].mean() for all payments.", R`<code>mean_kept = kept["amount"].mean()</code><br><code>pct_drop = (t["amount"].mean() - mean_kept) / t["amount"].mean() * 100</code>`],
        explain: "The mean would fall by about 71%, from ₹5,140 to ₹1,511. That isn't cleaning; it's rewriting the board figure."
      },
      {
        id: "t5", type: "code", skills: ["outliers", "groupby-analysis"], files: FILES,
        prompt: "<b>Where do the flagged payments come from?</b> Merge <code>t</code> with <code>merchants.csv</code> on <code>merchant_id</code>, keep the flagged payments (above your <code>fence</code>) and count them by <code>category</code>. Save the counts as <code>out_by_cat</code> (largest first) and the top category's name as <code>top_out_cat</code>.",
        starter: R`import pandas as pd
m = pd.read_csv("merchants.csv")
d = t.merge(m, on="merchant_id")
flagged = d[d["amount"] > fence]
out_by_cat = ...     # value_counts of category
top_out_cat = ...    # name of the category with the most flagged payments
print(out_by_cat)
`,
        check: REF + R`need('out_by_cat', 'top_out_cat')
_d = _t.merge(_m, on='merchant_id'); _f = _d[_d['amount'] > _fence]
_vc = _f['category'].value_counts()
if not check(hasattr(out_by_cat, 'index') and len(out_by_cat) == len(_vc), "out_by_cat has one row per category.", "out_by_cat should be flagged['category'].value_counts()."):
    stop()
check(int(out_by_cat.iloc[0]) == int(_vc.iloc[0]), "Counts are right.", "Counts don't match. Use flagged['category'].value_counts().")
check(str(top_out_cat) == _vc.index[0], "top_out_cat is right.", "top_out_cat is the first index entry of out_by_cat.")
info("Flagged payments cluster in categories where big purchases are normal (electronics, jewellery, travel). They are expensive goods, not errors.")`,
        hints: ["flagged['category'].value_counts() counts per category, biggest first.", "top_out_cat = out_by_cat.index[0].", R`<code>out_by_cat = flagged["category"].value_counts()</code><br><code>top_out_cat = out_by_cat.index[0]</code>`],
        explain: "Electronics, Travel and Jewellery dominate. Large tickets are normal there."
      },
      {
        id: "t6", type: "choice", skills: ["outliers", "data-storytelling"],
        prompt: "What should Mehul do about the flagged payments?",
        options: [
          { id: "a", text: "Keep them: they are real, mostly in big-ticket categories. Report the median alongside the mean, and investigate only payments that look odd for their merchant." },
          { id: "b", text: "Delete all flagged payments so the average looks more typical." },
          { id: "c", text: "Delete the top 10 payments only, since those look the strangest." },
          { id: "d", text: "Replace every flagged value with the average." }
        ],
        correct: () => "a",
        why: (v) => ({ b: "That would remove about 18% of payments and most of the money, and change the board figure by roughly 70%.", c: "Deleting by eye is arbitrary. If you can't say why a payment is wrong, you shouldn't remove it.", d: "Replacing values invents data and hides how skewed the business is." }[v]),
        hints: ["Were any of the flagged payments shown to be mistakes?", "Think about what removing real money does to a financial report.", "Statement <b>a</b>."],
        explain: "Outliers are questions, not verdicts. Delete only what you can show to be wrong."
      },
      {
        id: "t7", type: "memo", skills: ["data-storytelling", "outliers"], minWords: 60, rows: 8,
        prompt: "<b>Deliverable: the note to Mehul.</b> In 4–6 sentences give the mean and the median, explain what the outlier rule flagged, what deleting them would do, and what you recommend for the board figure.",
        rubric: () => [
          { id: "mm", label: "Gives both the mean and the median with numbers", test: (t) => /mean|average/i.test(t) && /median/i.test(t) && /\d/.test(t) },
          { id: "n", label: "Mentions the number or share flagged (1,089 or about 18%)", test: (t) => /1,?089|18\s?%|one in (five|six)|a fifth/i.test(t) },
          { id: "d", label: "Says what deleting would do to the average", test: (t) => /(delet|remov|drop)[^.]{0,80}(average|mean)|(average|mean)[^.]{0,80}(fall|drop|cut)/i.test(t) },
          { id: "k", label: "Recommends keeping them / reporting the median", test: (t) => /keep|retain|not delete|don't delete|do not delete|report the median|median/i.test(t) },
          { id: "w", label: "Explains why (real big-ticket purchases)", test: (t) => /electronic|jewel|travel|big[- ]ticket|genuine|real|expensive/i.test(t) }
        ],
        model: () => "<p><i>Mehul, average payment is about ₹5,140 but the median is only about ₹1,264, so the data is heavily skewed. The standard IQR rule flags 1,089 payments (about 18%) above roughly ₹8,100, far too many to be errors. They come mostly from electronics, jewellery and travel, where big purchases are normal. Deleting them would cut the mean by about 71% and remove most of the money, which isn't defensible. I recommend keeping them, reporting the median alongside the mean, and investigating only payments that look odd for their merchant.</i></p>"
      }
    ],
    debrief() {
      return "<p><b>What a senior analyst would also do:</b></p><ul><li>Look at outliers <b>within</b> each category or customer segment, where “unusual” is meaningful, instead of across the whole table.</li><li>Use a log scale when plotting skewed money data.</li><li>In the fraud case (Level 3) you will meet the other side of this: sometimes the unusual payments <i>are</i> the signal.</li></ul>";
    }
  });
})();
