/* Case ds-4b · The Pricing Test That Won (Level 4, Simpson's paradox, standardisation, profit, uncertainty). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["ab_pricing.csv"];
  const REF = R`import pandas as pd, numpy as np
_d = pd.read_csv('ab_pricing.csv')
_r = _d.groupby(['variant', 'segment'])['bought'].mean().unstack()
_mix = _d['segment'].value_counts(normalize=True)
def _prof(v, price, r=_r, mix=_mix): return float((r.loc[v] * mix * (price - 300)).sum())
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-4b", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Aarav Desai", title: "CEO, LearnLoop (online courses)",
        subject: "The new price 'won' by 37%. My growth lead wants to ship it today.",
        body: "<p>Hi,</p><p>We tested a new price for our flagship course (₹499 instead of ₹460). The dashboard says the new price converts <b>37% better</b> and earns <b>48% more per visitor</b>. That sounds wrong to me: who converts better at a higher price?</p><p>You have the raw experiment table. Please tell me whether the dashboard is right, what really happened to conversion and profit, and whether I should ship. Our unit cost per sale is ₹300.</p><p>Aarav</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "dict", label: "Data dictionary", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>ab_pricing.csv (16,000 visitors)</h3><ul><li><b>variant</b>: Control (₹460) or New price (₹499)</li><li><b>platform</b>: app or web</li><li><b>segment</b>: Returning (has bought before) or New visitor</li><li><b>bought</b> (0/1), <b>price</b>, <b>revenue</b></li></ul>"); } },
        { id: "log", label: "Rollout log", icon: "✎", render(p) { AH.LabTools.html(p, "<h3>How the test was launched</h3>" + AH.LabTools.msg("Eng (Sameer)", "Mar 3", "<p>The assignment flag was only wired into the mobile app for the first week, so most new-price traffic came from the app. Web mostly stayed on the old price. We planned to 'even it out later'.</p>") + AH.LabTools.msg("Growth lead", "Mar 12", "<p>Dashboard shows +37% conversion and +48% revenue per visitor for the new price. Let's ship it! 🚀</p>") + "<p class='muted'>Finance: unit cost is ₹300 per sale, so profit per sale is ₹160 at the old price and ₹199 at the new one.</p>"); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["ab-testing", "groupby-analysis"], files: FILES, ref: REF, nums: ["naive_lift_pct", "naive_rpu_lift_pct"], need: ["rate_by_variant"],
        prompt: "<b>Reproduce the dashboard.</b> Compute the overall conversion rate by variant (<code>rate_by_variant</code>), the relative lift of New price over Control (<code>naive_lift_pct</code>) and the lift in revenue per visitor (<code>naive_rpu_lift_pct</code>).",
        starter: R`import pandas as pd, numpy as np
d = pd.read_csv("ab_pricing.csv")
rate_by_variant = d.groupby("variant")["bought"].mean()
rpu = d.groupby("variant")["revenue"].mean()
naive_lift_pct = (rate_by_variant["New price"] / rate_by_variant["Control"] - 1) * 100
naive_rpu_lift_pct = ...
print(rate_by_variant.round(4).to_dict(), round(naive_lift_pct), round(naive_rpu_lift_pct))
`,
        solution: R`naive_rpu_lift_pct = (rpu["New price"] / rpu["Control"] - 1) * 100`,
        hints: ["Same formula as naive_lift_pct, using rpu.", "(rpu['New price'] / rpu['Control'] - 1) * 100."],
        body: R`_rv = _d.groupby('variant')['bought'].mean(); _rp = _d.groupby('variant')['revenue'].mean()
check(abs(naive_lift_pct - (_rv['New price']/_rv['Control']-1)*100) < 0.5, "naive_lift_pct matches the dashboard.", "naive_lift_pct = (New price rate / Control rate - 1) * 100.")
check(abs(naive_rpu_lift_pct - (_rp['New price']/_rp['Control']-1)*100) < 0.6, "naive_rpu_lift_pct matches the dashboard.", "Use the mean revenue per visitor for each variant.")
info(f"Dashboard reproduced: conversion +{naive_lift_pct:.0f}%, revenue per visitor +{naive_rpu_lift_pct:.0f}%. Aarav's instinct says a higher price should not convert better. Let's see why it does here.")`,
        explain: "Conversion 4.6% versus 6.3% (+37%); revenue per visitor ₹21.3 versus ₹31.5 (+48%). The dashboard is arithmetically right and still misleading." }),
      K.code({ id: "t2", skills: ["ab-testing", "confounding"], files: FILES, ref: REF, nums: ["share_gap_pts"], need: ["returning_share"],
        prompt: "<b>Are the two groups comparable?</b> A fair test gives both arms a similar mix of people. Compute the share of <code>Returning</code> visitors in each variant (<code>returning_share</code>, fractions) and the gap <code>share_gap_pts</code> = New price minus Control, in percentage points.",
        starter: R`returning_share = d.groupby("variant")["segment"].apply(lambda s: (s == ...).mean())
share_gap_pts = ...
print(returning_share.round(3).to_dict(), round(share_gap_pts, 1))
`,
        solution: R`returning_share = d.groupby("variant")["segment"].apply(lambda s: (s == "Returning").mean())
share_gap_pts = (returning_share["New price"] - returning_share["Control"]) * 100`,
        hints: ["Compare each segment value with the string 'Returning'.", "Subtract the two shares and multiply by 100."],
        body: R`_rs = _d.groupby('variant')['segment'].apply(lambda s: (s == 'Returning').mean())
check(hasattr(returning_share, 'index') and abs(returning_share['Control'] - _rs['Control']) < 0.005, "returning_share is right.", "returning_share = share of 'Returning' rows in each variant.")
check(abs(share_gap_pts - (_rs['New price'] - _rs['Control']) * 100) < 0.6, "share_gap_pts is right.", "share_gap_pts = (New price share - Control share) * 100.")
info(f"Only {returning_share['Control']*100:.0f}% of Control visitors are returning customers, versus {returning_share['New price']*100:.0f}% of New price visitors. The arms are not comparable: the new price was shown mostly to people who already like us.")`,
        explain: "31% versus 66%: a 36-point gap. The rollout log explains it: new price ran mostly in the app, where returning customers live." }),
      K.code({ id: "t3", skills: ["confounding", "segmentation"], files: FILES, ref: REF, nums: ["new_lift_pct", "ret_lift_pct"], need: ["seg_rates"],
        prompt: "<b>Compare like with like.</b> Compute conversion for each variant <i>within</i> each segment (<code>seg_rates</code>, a table with variants as rows and segments as columns), then the relative lift of New price within <code>New</code> visitors (<code>new_lift_pct</code>) and within <code>Returning</code> visitors (<code>ret_lift_pct</code>).",
        starter: R`seg_rates = d.groupby(["variant", "segment"])["bought"].mean().unstack()
new_lift_pct = (seg_rates.loc["New price", "New"] / seg_rates.loc["Control", "New"] - 1) * 100
ret_lift_pct = ...
print(seg_rates.round(4)); print(round(new_lift_pct), round(ret_lift_pct))
`,
        solution: R`ret_lift_pct = (seg_rates.loc["New price", "Returning"] / seg_rates.loc["Control", "Returning"] - 1) * 100`,
        hints: ["Copy the new_lift_pct line and swap 'New' for 'Returning'.", "seg_rates.loc['New price', 'Returning'] / seg_rates.loc['Control', 'Returning'] - 1."],
        body: R`check(abs(new_lift_pct - (_r.loc['New price','New']/_r.loc['Control','New']-1)*100) < 0.6, "new_lift_pct is right.", "new_lift_pct compares the two variants within New visitors.")
check(abs(ret_lift_pct - (_r.loc['New price','Returning']/_r.loc['Control','Returning']-1)*100) < 0.6, "ret_lift_pct is right.", "ret_lift_pct compares the two variants within Returning visitors.")
check(new_lift_pct < 0 and ret_lift_pct < 0, "Both are negative: the higher price converts worse in every segment.", "Both should be negative.")
info(f"Inside each segment the new price converts worse (New visitors {new_lift_pct:.0f}%, Returning {ret_lift_pct:.0f}%). The overall 'win' is a mix effect: a Simpson's paradox.")`,
        explain: "New visitors −16%, Returning −15%: worse in both. The overall +37% appears only because returning customers (who convert far more) were concentrated in the new-price arm." }),
      K.code({ id: "t4", skills: ["confounding", "standardisation"], files: FILES, ref: REF, nums: ["adj_rate_a", "adj_rate_b", "adj_lift_pct"], need: ["mix"],
        prompt: "<b>The fair number.</b> Standardise: apply <i>both</i> variants' segment rates to the <b>same</b> visitor mix (the overall share of New and Returning visitors, <code>mix</code>). The adjusted conversion is the sum over segments of mix × rate. Save <code>adj_rate_a</code> (Control), <code>adj_rate_b</code> (New price) and <code>adj_lift_pct</code>.",
        starter: R`mix = d["segment"].value_counts(normalize=True)
adj_rate_a = (seg_rates.loc["Control"] * mix).sum()
adj_rate_b = ...
adj_lift_pct = ...
print(mix.round(3).to_dict(), round(adj_rate_a, 4), round(adj_rate_b, 4), round(adj_lift_pct, 1))
`,
        solution: R`adj_rate_b = (seg_rates.loc["New price"] * mix).sum()
adj_lift_pct = (adj_rate_b / adj_rate_a - 1) * 100`,
        hints: ["Same as adj_rate_a, using the New price row.", "(adj_rate_b / adj_rate_a - 1) * 100."],
        body: R`_aa = float((_r.loc['Control'] * _mix).sum()); _ab = float((_r.loc['New price'] * _mix).sum())
check(abs(adj_rate_a - _aa) < 0.0005 and abs(adj_rate_b - _ab) < 0.0005, "Adjusted rates are right.", "adj_rate = (seg_rates.loc[variant] * mix).sum().")
check(abs(adj_lift_pct - (_ab/_aa-1)*100) < 0.6, "adj_lift_pct is right.", "adj_lift_pct = (adj_rate_b / adj_rate_a - 1) * 100.")
info(f"On a like-for-like visitor mix the new price converts {abs(adj_lift_pct):.0f}% {'worse' if adj_lift_pct<0 else 'better'}, not 37% better. The sign flipped once the comparison was fair.")`,
        explain: "Adjusted conversion 6.0% versus 5.1%: the new price is about 15% worse, not 37% better." }),
      K.code({ id: "t5", skills: ["metrics", "decision-making"], files: FILES, ref: REF, nums: ["adj_profit_a", "adj_profit_b", "profit_change_pct"],
        prompt: "<b>But it earns more per sale.</b> Profit per visitor = conversion × (price − ₹300). Using the same standardised mix, compute <code>adj_profit_a</code> (price 460), <code>adj_profit_b</code> (price 499) and <code>profit_change_pct</code>.",
        starter: R`unit_cost = 300
adj_profit_a = (seg_rates.loc["Control"] * mix).sum() * (460 - unit_cost)
adj_profit_b = ...
profit_change_pct = ...
print(round(adj_profit_a, 2), round(adj_profit_b, 2), round(profit_change_pct, 1))
`,
        solution: R`adj_profit_b = (seg_rates.loc["New price"] * mix).sum() * (499 - unit_cost)
profit_change_pct = (adj_profit_b / adj_profit_a - 1) * 100`,
        hints: ["Same structure as adj_profit_a, with New price and 499.", "(adj_profit_b / adj_profit_a - 1) * 100."],
        body: R`check(abs(adj_profit_a - _prof('Control', 460)) < 0.1 and abs(adj_profit_b - _prof('New price', 499)) < 0.1, "Adjusted profits are right.", "adj_profit = adjusted conversion * (price - 300).")
check(abs(profit_change_pct - (_prof('New price', 499)/_prof('Control', 460)-1)*100) < 0.8, "profit_change_pct is right.", "profit_change_pct = (adj_profit_b / adj_profit_a - 1) * 100.")
info(f"Adjusted profit per visitor: ₹{adj_profit_a:.2f} to ₹{adj_profit_b:.2f} ({profit_change_pct:+.1f}%). Fewer buyers, each worth more: the net effect is small. Is it distinguishable from zero?")`,
        explain: "Profit per visitor rises about 5% (₹9.65 to ₹10.17): fewer buyers, more profit per buyer. The net effect is small, so uncertainty matters." }),
      K.code({ id: "t6", skills: ["bootstrap", "confidence-intervals"], files: FILES, timeout: 150000, ref: REF, nums: ["ci_low", "ci_high"], need: ["includes_zero"],
        prompt: "<b>How sure are we?</b> Bootstrap the <i>difference</i> in adjusted profit per visitor (New price minus Control): resample all 16,000 rows 300 times, recompute segment rates and mix each time, and take the 2.5th and 97.5th percentiles as <code>ci_low</code> and <code>ci_high</code>. Save <code>includes_zero</code> (True if 0 lies inside).",
        starter: R`rng = np.random.default_rng(0)
diffs = []
for _ in range(300):
    b = d.sample(len(d), replace=True, random_state=int(rng.integers(1e9)))
    r = b.groupby(["variant", "segment"])["bought"].mean().unstack()
    m = b["segment"].value_counts(normalize=True)
    diffs.append((r.loc["New price"] * m).sum() * 199 - (r.loc["Control"] * m).sum() * 160)
ci_low, ci_high = np.percentile(diffs, [..., ...])
includes_zero = ...
print(round(ci_low, 2), round(ci_high, 2), includes_zero)
`,
        full: R`rng = np.random.default_rng(0)
diffs = []
for _ in range(300):
    b = d.sample(len(d), replace=True, random_state=int(rng.integers(1e9)))
    r = b.groupby(["variant", "segment"])["bought"].mean().unstack()
    m = b["segment"].value_counts(normalize=True)
    diffs.append((r.loc["New price"] * m).sum() * 199 - (r.loc["Control"] * m).sum() * 160)
ci_low, ci_high = np.percentile(diffs, [2.5, 97.5])
includes_zero = bool(ci_low <= 0 <= ci_high)
print(round(ci_low, 2), round(ci_high, 2), includes_zero)
`,
        hints: ["A 95% interval uses the 2.5th and 97.5th percentiles.", "includes_zero = bool(ci_low <= 0 <= ci_high)."],
        body: R`check(-1.4 < ci_low < -0.2 and 1.4 < ci_high < 2.6, "The interval is in the expected range.", "Use np.percentile(diffs, [2.5, 97.5]).")
check(bool(includes_zero) == bool(ci_low <= 0 <= ci_high), "includes_zero matches your interval.", "includes_zero = bool(ci_low <= 0 <= ci_high).")
info(f"Profit difference per visitor: ₹{ci_low:.2f} to ₹{ci_high:.2f}. The interval {'includes' if includes_zero else 'excludes'} zero, so the data cannot say the new price is more profitable, or less.")`,
        explain: "About −₹0.8 to +₹2.1 per visitor. The interval includes zero: inconclusive on profit. And conversion is clearly lower." }),
      K.choice({ id: "t7", skills: ["decision-making", "ab-testing"],
        prompt: "What should Aarav decide?",
        options: [["a", "Don't ship on this evidence. The dashboard result came from an unbalanced rollout; like-for-like, conversion is lower and profit is inconclusive. Re-run the test with proper randomisation (same mix in both arms), and decide on profit with a planned sample size."], ["b", "Ship: the dashboard shows +37% conversion and +48% revenue, and the numbers are correct."], ["c", "Reject the new price permanently, since conversion is lower in every segment."], ["d", "Ship it only to returning customers, where the lift was biggest."]],
        correct: "a",
        why: { b: "The arithmetic is right, but the comparison is not fair. It measures who saw each price more than what the price did.", c: "Lower conversion does not settle it: the higher margin may offset it, and profit is inconclusive. The test just isn't good enough to decide.", d: "There was no lift in Returning visitors: their conversion was lower with the new price. That idea comes from the mix effect." },
        explain: "A flawed test can't be rescued into a decision: adjust to learn what the data says, then fix the experiment." }),
      K.memo({ id: "t8", skills: ["data-storytelling", "confounding"], minWords: 80,
        prompt: "<b>Deliverable: the note to Aarav.</b> In 6–8 sentences: why the dashboard misleads (with numbers), what like-for-like shows for conversion and profit, how sure you are, and your recommendation.",
        rubric: [["States the dashboard claim (+37% conversion / +48%)", /3[67]\s?%[\s\S]{0,200}48\s?%|48\s?%[\s\S]{0,200}3[67]\s?%|\+?3[67]\s?%/], ["Explains the mix / imbalance (returning share 31% vs 66%, app rollout)", /(returning|app|mix|imbalanc|not comparable|unbalanc)[\s\S]{0,200}(31\s?%|30\s?%|66\s?%|67\s?%|\b3\d\b\s?(pts|points)|app)/i], ["Names Simpson's paradox / confounding / reversal", /simpson|confound|paradox|reversal|flip|mix effect/i], ["Like-for-like conversion is lower (about 15% or lower in both segments)", /(lower|worse|down|drop|fell|-\s?1[0-9]|15\s?%|26\s?%|13\s?%)/i], ["Profit inconclusive (interval includes zero / small / uncertain)", /(inconclusive|includes zero|cannot (tell|say)|can't (tell|say)|uncertain|not (clear|distinguish)|within noise|small)/i], ["Recommends not shipping and re-running with proper randomisation", /(not ship|don'?t ship|hold off|do not ship|re-?run|rerun|randomi[sz]|fair (test|split)|proper)/i]],
        model: "Aarav, the dashboard is arithmetically right but unfair. The new price ran mostly in the app, so 66% of its visitors were returning customers versus 31% of Control, and returning customers convert far more. Inside each segment, the new price converts worse (new visitors −16%, returning −15%), and on a like-for-like visitor mix conversion is about 15% lower, not 37% higher. Because each sale earns ₹199 instead of ₹160, profit per visitor is about 5% higher, but the 95% interval runs from roughly −₹0.8 to +₹2.1, so the data cannot say whether it is better or worse. This is Simpson's paradox. I recommend you do not ship yet: re-run the test with proper randomisation so both arms get the same mix, and decide on profit with a planned sample size." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Check balance <i>first</i>: compare the composition of the arms before reading any result. That would have caught this in a minute.</li><li>Randomise at the user level, across all platforms, and stratify by known big drivers such as returning versus new.</li><li>Fix the sample size and the primary metric (profit per visitor) before launch, so no one is tempted to pick a flattering cut afterwards.</li></ul>"; }
  });
})();
