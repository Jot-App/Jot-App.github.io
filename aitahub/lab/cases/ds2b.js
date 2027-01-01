/* Case ds-2b · Did the New Checkout Win? (Level 2, A/B test statistics). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["ab_checkout.csv"];
  const REF = R`import pandas as pd, numpy as np, math
_a = pd.read_csv('ab_checkout.csv')
_g = _a.groupby('variant')['converted'].agg(['mean', 'sum', 'count'])
_pa, _pb = _g.loc['A', 'mean'], _g.loc['B', 'mean']; _na, _nb = int(_g.loc['A', 'count']), int(_g.loc['B', 'count'])
_pool = (_g['sum'].sum()) / (_na + _nb)
_z = (_pb - _pa) / math.sqrt(_pool * (1 - _pool) * (1 / _na + 1 / _nb))
_p = math.erfc(abs(_z) / math.sqrt(2))
_se = math.sqrt(_pa * (1 - _pa) / _na + _pb * (1 - _pb) / _nb)
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-2b", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Rohan Iyer", title: "Product Manager, Checkout, Kirana Express",
        subject: "New checkout test finished. Ship it or not?",
        body: "<p>Hi,</p><p>We ran the new one-page checkout (<b>B</b>) against the old one (<b>A</b>) for two weeks. Users were split at random. The file has one row per user: did they buy, and how much.</p><p>Engineering wants to ship B to everyone on Monday. Before I say yes: is the difference real or just noise, how big could it realistically be, does it hold on mobile <i>and</i> desktop, and is it making us more money per visitor?</p><p>Rohan</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "plan", label: "Test plan", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>Experiment CHK-14</h3><p>Users randomly assigned to A or B at first visit. Primary metric: <b>conversion</b> (bought = 1). Secondary: revenue per visitor.</p><h3>Columns</h3><p>user_id, variant (A/B), device (Mobile/Desktop), converted (0/1), order_value (₹, 0 if no purchase).</p><h3>Formulas you need</h3><p class='muted'>pooled p = total buyers / total users. SE = √(p(1−p)(1/nA + 1/nB)). z = (pB − pA) / SE. Two-sided p-value = erfc(|z| / √2).</p>"); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["ab-testing", "groupby-analysis"], files: FILES, ref: REF, nums: ["rate_a", "rate_b", "lift_pct"],
        prompt: "<b>The headline.</b> Compute the conversion rate of each variant (<code>rate_a</code>, <code>rate_b</code>, as fractions) and the <b>relative</b> lift <code>lift_pct</code> = (rate_b / rate_a − 1) × 100.",
        starter: R`import pandas as pd, math
ab = pd.read_csv("ab_checkout.csv")
rate_a = ab[ab["variant"] == "A"]["converted"].mean()
rate_b = ...
lift_pct = ...
print(round(rate_a, 4), round(rate_b, 4), round(lift_pct, 1))
`,
        solution: R`rate_b = ab[ab["variant"] == "B"]["converted"].mean()
lift_pct = (rate_b / rate_a - 1) * 100`,
        hints: ["Copy the rate_a line and change 'A' to 'B'.", "lift_pct = (rate_b / rate_a - 1) * 100."],
        body: R`check(abs(rate_a - _pa) < 1e-4 and abs(rate_b - _pb) < 1e-4, "Conversion rates are right.", "rate_b is the mean of converted where variant == 'B'.")
check(abs(lift_pct - (_pb / _pa - 1) * 100) < 0.2, "lift_pct is right.", "lift_pct = (rate_b / rate_a - 1) * 100.")
info(f"A converts at {rate_a*100:.2f}%, B at {rate_b*100:.2f}%: a {lift_pct:.0f}% relative lift. But is it more than luck?")`,
        explain: "3.91% versus 4.76%: a 21.9% relative lift (0.85 percentage points)." }),
      K.code({ id: "t2", skills: ["ab-testing", "hypothesis-testing"], files: FILES, ref: REF, nums: ["n_a", "n_b", "pooled", "z", "p_value"],
        prompt: "<b>Is it noise?</b> Run a two-proportion z-test by hand. Save the group sizes <code>n_a</code>, <code>n_b</code>, the pooled rate <code>pooled</code>, the statistic <code>z</code> and the two-sided <code>p_value</code> (use <code>math.erfc</code>; the formulas are in the Test plan tool).",
        starter: R`n_a = (ab["variant"] == "A").sum()
n_b = (ab["variant"] == "B").sum()
pooled = ab["converted"].mean()
se = math.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))
z = ...
p_value = math.erfc(abs(z) / math.sqrt(2))
print(n_a, n_b, round(z, 2), round(p_value, 4))
`,
        solution: R`z = (rate_b - rate_a) / se`,
        hints: ["z compares the difference in rates with its standard error.", "z = (rate_b - rate_a) / se."],
        body: R`check(int(n_a) == _na and int(n_b) == _nb, "Group sizes are right.", "n_a and n_b count the rows of each variant.")
check(abs(pooled - _pool) < 1e-4, "Pooled rate is right.", "pooled = all buyers / all users = ab['converted'].mean().")
check(abs(z - _z) < 0.02, "z is right.", "z = (rate_b - rate_a) / se.")
check(abs(p_value - _p) < 0.0005, "p_value is right.", "p_value = math.erfc(abs(z) / math.sqrt(2)).")
info(f"z = {z:.2f}, p = {p_value:.4f}. If B were really no better than A, a gap this large would show up by luck about {p_value*100:.1f}% of the time.")`,
        explain: "z = 3.26, p ≈ 0.001. The p-value is the chance of seeing a gap this large if there were no real difference. It is not the probability that B is better." }),
      K.code({ id: "t3", skills: ["ab-testing", "confidence-intervals"], files: FILES, ref: REF, nums: ["se_diff", "ci_low_pts", "ci_high_pts"],
        prompt: "<b>How big could the effect be?</b> A p-value says 'real', not 'how much'. Build a 95% confidence interval for the <i>difference</i> in conversion (B minus A). Use the unpooled standard error <code>se_diff</code> = √(pA(1−pA)/nA + pB(1−pB)/nB) and report the interval in <b>percentage points</b> as <code>ci_low_pts</code> and <code>ci_high_pts</code> (difference ± 1.96 × se_diff, times 100).",
        starter: R`diff = rate_b - rate_a
se_diff = ...
ci_low_pts = ...
ci_high_pts = ...
print(round(ci_low_pts, 2), round(ci_high_pts, 2))
`,
        solution: R`se_diff = math.sqrt(rate_a * (1 - rate_a) / n_a + rate_b * (1 - rate_b) / n_b)
ci_low_pts = (diff - 1.96 * se_diff) * 100
ci_high_pts = (diff + 1.96 * se_diff) * 100`,
        hints: ["se_diff = sqrt(pA(1-pA)/nA + pB(1-pB)/nB).", "Multiply the final interval ends by 100 to get percentage points."],
        body: R`check(abs(se_diff - _se) < 2e-4, "se_diff is right.", "se_diff = math.sqrt(rate_a*(1-rate_a)/n_a + rate_b*(1-rate_b)/n_b).")
_d = _pb - _pa
check(abs(ci_low_pts - (_d - 1.96 * _se) * 100) < 0.03 and abs(ci_high_pts - (_d + 1.96 * _se) * 100) < 0.03, "The interval is right.", "ci ends = (diff ± 1.96 * se_diff) * 100.")
info(f"95% CI for the lift: {ci_low_pts:.2f} to {ci_high_pts:.2f} percentage points. B is very likely better, but the gain could be under half a point or over a full point.")`,
        explain: "About +0.34 to +1.37 points. The interval excludes zero (matching the small p-value) and shows how uncertain the size is." }),
      K.code({ id: "t4", skills: ["ab-testing", "segmentation"], files: FILES, ref: REF, nums: ["mobile_lift_pct", "desktop_lift_pct"],
        prompt: "<b>Does it hold everywhere?</b> Compute the relative lift separately for <code>Mobile</code> and <code>Desktop</code> users: <code>mobile_lift_pct</code> and <code>desktop_lift_pct</code>.",
        starter: R`rates = ab.groupby(["device", "variant"])["converted"].mean().unstack()
mobile_lift_pct = (rates.loc["Mobile", "B"] / rates.loc["Mobile", "A"] - 1) * 100
desktop_lift_pct = ...
print(rates.round(4)); print(round(mobile_lift_pct), round(desktop_lift_pct))
`,
        solution: R`desktop_lift_pct = (rates.loc["Desktop", "B"] / rates.loc["Desktop", "A"] - 1) * 100`,
        hints: ["Copy the mobile line and change Mobile to Desktop.", "(rates.loc['Desktop','B'] / rates.loc['Desktop','A'] - 1) * 100."],
        body: R`_r = _a.groupby(['device', 'variant'])['converted'].mean().unstack()
check(abs(mobile_lift_pct - (_r.loc['Mobile','B']/_r.loc['Mobile','A']-1)*100) < 0.3, "mobile_lift_pct is right.", "mobile_lift_pct compares B and A on Mobile.")
check(abs(desktop_lift_pct - (_r.loc['Desktop','B']/_r.loc['Desktop','A']-1)*100) < 0.3, "desktop_lift_pct is right.", "desktop_lift_pct compares B and A on Desktop.")
info(f"Mobile +{mobile_lift_pct:.0f}%, Desktop +{desktop_lift_pct:.0f}%. The direction is the same on both. Desktop has fewer users, so its estimate is noisier.")`,
        explain: "Mobile +28%, Desktop +11%. Both positive, so no reversal; the difference between them is within what noise could produce at these sample sizes." }),
      K.code({ id: "t5", skills: ["ab-testing", "metrics"], files: FILES, ref: REF, nums: ["rpv_a", "rpv_b", "rpv_lift_pct"],
        prompt: "<b>Money per visitor.</b> Conversion can rise while order values fall. Compute the <b>revenue per visitor</b> (mean of <code>order_value</code> over <i>all</i> users, buyers or not) for each variant, <code>rpv_a</code> and <code>rpv_b</code>, and <code>rpv_lift_pct</code>.",
        starter: R`rpv_a = ab[ab["variant"] == "A"]["order_value"].mean()
rpv_b = ...
rpv_lift_pct = ...
print(round(rpv_a, 1), round(rpv_b, 1), round(rpv_lift_pct, 1))
`,
        solution: R`rpv_b = ab[ab["variant"] == "B"]["order_value"].mean()
rpv_lift_pct = (rpv_b / rpv_a - 1) * 100`,
        hints: ["Same pattern as the conversion rates, with order_value.", "rpv_lift_pct = (rpv_b / rpv_a - 1) * 100."],
        body: R`_ra = _a[_a['variant'] == 'A']['order_value'].mean(); _rb = _a[_a['variant'] == 'B']['order_value'].mean()
check(abs(rpv_a - _ra) < 0.2 and abs(rpv_b - _rb) < 0.2, "Revenue per visitor is right.", "Average order_value over all users of each variant.")
check(abs(rpv_lift_pct - (_rb / _ra - 1) * 100) < 0.4, "rpv_lift_pct is right.", "rpv_lift_pct = (rpv_b / rpv_a - 1) * 100.")
info(f"Revenue per visitor: A ₹{rpv_a:.1f}, B ₹{rpv_b:.1f}. It rises {rpv_lift_pct:.0f}%, about the same as conversion. Revenue is noisier than conversion, so treat the exact figure with care.")`,
        explain: "₹59.8 versus ₹72.8 per visitor (+22%). Money per visitor moves with conversion and with basket size; it is a noisier metric, so we did not test it formally here." }),
      K.choice({ id: "t6", skills: ["ab-testing", "decision-making"],
        prompt: "What should Rohan do on Monday?",
        options: [["a", "Ship B: the lift is statistically clear, positive on both devices, and money per visitor is up. Tell the team the true gain may be smaller than 22%, and keep watching the numbers after launch."], ["b", "Don't ship: a p-value of 0.001 means there is a 0.1% chance B is better."], ["c", "Keep running the test until the p-value gets even smaller, then ship."], ["d", "Ship B only on mobile, where the lift is biggest, since desktop is not proven."]],
        correct: "a",
        why: { b: "That misreads the p-value. It is the chance of such a gap if there were no difference, so a small p-value supports B.", c: "Running until a result looks good inflates false positives. The test was designed with a fixed duration.", d: "Desktop was also positive and there is no sign of harm. Splitting after the fact on small groups is over-reading noise." },
        explain: "Clear evidence, consistent direction, a sensible secondary metric, and honest uncertainty about size. That is a good basis for a decision." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "ab-testing"],
        prompt: "<b>Deliverable: the recommendation to Rohan.</b> In 4–6 sentences: the conversion rates and lift, whether it is real (p-value), the range of plausible gains, whether it holds on both devices, and your recommendation.",
        rubric: [["Gives both conversion rates (3.9% / 4.8%) with digits", /3\.9\d?\s?%[\s\S]{0,80}4\.[78]\d?\s?%|4\.[78]\d?\s?%[\s\S]{0,80}3\.9\d?\s?%/], ["States the relative lift (about 22%)", /2[12]\.?\d?\s?%|22\s?%|22\.\d/], ["Reports significance / p-value around 0.001", /p\s?[=≈<]\s?0?\.00\d|p-value|significan|unlikely (to be|by) (chance|luck|noise)/i], ["Gives the interval (about 0.3 to 1.4 points)", /0\.3\d?[\s\S]{0,30}1\.[34]|confidence interval|range of/i], ["Says it holds on mobile and desktop", /mobile[\s\S]{0,120}desktop|both (devices|mobile)|desktop[\s\S]{0,120}mobile/i], ["Recommends shipping", /ship|roll ?out|launch|go ahead|recommend B|adopt/i]],
        model: "Rohan, B converts at 4.76% versus 3.91% for A, a 22% relative lift. The difference is very unlikely to be luck (z = 3.3, p ≈ 0.001), and the 95% confidence interval runs from about +0.3 to +1.4 percentage points, so the true gain could be smaller than the headline. The lift is positive on both mobile (+28%) and desktop (+11%), and revenue per visitor is up about 22% as well. I recommend shipping B to everyone and monitoring conversion after launch." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Check the <b>sample ratio</b> before trusting any test: A had 12,000 users and B 12,090, which is fine. A big imbalance means the split was broken.</li><li>Decide sample size and duration <i>before</i> starting, and never peek and stop on the first good-looking number.</li><li>Use <code>scipy.stats</code> or <code>statsmodels</code> in real work. Doing it by hand once shows what they are computing.</li></ul>"; }
  });
})();
