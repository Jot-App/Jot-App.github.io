/* Case ds-3e · Peeking at the Experiment (Level 3, A/B analysis: sample ratio, peeking, novelty). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw, S = K.S;
  const FILES = ["ab_peek.csv"];
  const REF = R`import pandas as pd, numpy as np, math
_a = pd.read_csv('ab_peek.csv')
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)
def _t(x):
    a = x[x.variant == 'A'].converted; b = x[x.variant == 'B'].converted
    pa, pb = a.mean(), b.mean(); po = x.converted.mean()
    z = (pb - pa) / math.sqrt(po * (1 - po) * (1 / len(a) + 1 / len(b)))
    return pb / pa - 1, math.erfc(abs(z) / math.sqrt(2))
_na = int((_a.variant == 'A').sum()); _nb = int((_a.variant == 'B').sum()); _chi = (_na - _nb) ** 2 / (_na + _nb)`;
  AH.registerCase({
    id: "ds-3e", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Nisha Kapoor", title: "Growth Product Manager, Kirana Express",
        subject: "The new home screen 'won' on day 5. Why did you ask me to wait?",
        body: "<p>Hi,</p><p>We ran the new home screen (<b>B</b>) against the current one (<b>A</b>) for 28 days. Our dashboard flagged B as a <b>statistically significant win on day 5</b>, and the team wants to ship it. The trouble is that the same dashboard now shows a much smaller lift.</p><p>You have the user-level log. I don't need the answer to 'which is bigger'. I need to know <b>whether this test can be trusted</b>, what the dashboard did to us, and what to do on Monday.</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "plan", label: "Test plan", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>Experiment HS-21 (test plan)</h3><p>Randomise each new user 50/50 to <b>A</b> (current home screen) or <b>B</b> (new). Run 28 days. Primary metric: <b>conversion</b> (purchased within the session). Devices: iOS, Android, Desktop.</p><h3>ab_peek.csv (one row per user)</h3><ul><li><b>user_id</b>, <b>day</b> (0 to 27), <b>variant</b>, <b>device</b></li><li><b>converted</b> (0/1), <b>revenue</b> (₹, 0 if not converted)</li></ul>"); } },
        { id: "dash", label: "Dashboard note", icon: "✎", render(p) { AH.LabTools.html(p, "<h3>From the experiment dashboard</h3>" + AH.LabTools.msg("Dashboard", "Day 5", "<p>🟢 <b>B is winning.</b> p &lt; 0.05. Recommend: ship.</p>") + AH.LabTools.msg("Dashboard", "Day 28", "<p>Result: p above 0.05. Lift smaller than earlier.</p>")); } }
      ];
    },
    tasks: [
      K.plan([S("a", "Check the split against the plan (sample ratio) before reading any result"), S("b", "Find where the split broke, if it did"), S("c", "Reconstruct the day-by-day p-value the dashboard showed"), S("d", "Simulate A/A tests to see what peeking does to false positives"), S("e", "Read the lift week by week"), S("f", "Re-analyse without the broken segment, and say so"), S("g", "Write the recommendation with the limits"), S("x1", "Ship at the first day the p-value dipped under 0.05"), S("x2", "Ignore the split problem because the p-value is small")],
        { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "b"], ["b", "f"], ["c", "d"], ["e", "g"], ["f", "g"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f", "g"] },
        "The split check comes first: if randomisation is broken nothing downstream is clean. Peeking and novelty are separate problems you measure separately."),
      K.code({ id: "t1", skills: ["srm-check", "hypothesis-testing"], files: FILES, ref: REF, nums: ["n_a", "n_b", "share_b", "chi2", "p_srm"],
        prompt: "<b>Sample ratio check.</b> Save n_a and n_b (users per variant), share_b (B's share of all users), chi2 = (n_a − n_b)² / (n_a + n_b) and p_srm = math.erfc(math.sqrt(chi2 / 2)).",
        ask: "Before reading any result, test the 50/50 split. Save n_a, n_b, share_b (B's share of all users), chi2 = (n_a − n_b)² / (n_a + n_b) and p_srm = math.erfc(math.sqrt(chi2 / 2)).",
        starter: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
`,
        full: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
n_a = int((ab["variant"] == "A").sum())
n_b = int((ab["variant"] == "B").sum())
share_b = n_b / (n_a + n_b)
chi2 = (n_a - n_b) ** 2 / (n_a + n_b)
p_srm = math.erfc(math.sqrt(chi2 / 2))
print(n_a, n_b, round(share_b, 4), round(chi2, 1), p_srm)`,
        hints: ["Count the rows where variant is 'A' and 'B'.", "chi2 = (n_a - n_b) ** 2 / (n_a + n_b).", "p_srm = math.erfc(math.sqrt(chi2 / 2))"],
        body: R`check(int(n_a) == _na and int(n_b) == _nb, "Group sizes are right.", "n_a and n_b count the users in each variant.")
check(abs(share_b - _nb / (_na + _nb)) < 1e-4, "share_b is right.", "share_b = n_b / (n_a + n_b).")
check(abs(chi2 - _chi) < 0.05, "chi2 is right.", "chi2 = (n_a - n_b)**2 / (n_a + n_b).")
check(p_srm < 1e-6, "p_srm is right (tiny).", "p_srm = math.erfc(math.sqrt(chi2 / 2)). It should be extremely small here.")
info(f"B has {share_b*100:.1f}% of users against a planned 50%. A gap this size arises by chance less than once in a trillion times. The split is broken.")`,
        explain: "B got about 47.7% of users. The chi-square p-value is essentially zero: this is a sample ratio mismatch, a smoke alarm for a broken experiment." }),
      K.code({ id: "t2", skills: ["srm-check", "groupby-analysis"], files: FILES, ref: REF, need: ["share_by_device", "bad_device"],
        prompt: "<b>Where did the split break?</b> Save share_by_device (B's share of users per device, a Series) and bad_device (the device whose share is furthest from 0.5, as a string).",
        ask: "Find where the split broke. Save share_by_device (B's share of users for each device) and bad_device (the device furthest from 0.5).",
        starter: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
`,
        full: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
share_by_device = ab.groupby("device")["variant"].apply(lambda s: (s == "B").mean())
bad_device = (share_by_device - 0.5).abs().idxmax()
print(share_by_device.round(3).to_dict(), bad_device)`,
        hints: ["Group by device and take the mean of (variant == 'B').", "The broken device has a share clearly below 0.5.", "bad_device = (share_by_device - 0.5).abs().idxmax()"],
        body: R`_sd = _a.groupby('device')['variant'].apply(lambda s: (s == 'B').mean())
check(set(share_by_device.index) == set(_sd.index) and all(abs(share_by_device[k] - _sd[k]) < 1e-3 for k in _sd.index), "share_by_device is right.", "Per device: the share of users whose variant is 'B'.")
check(bad_device == 'Android', "bad_device is right.", "Look for the device whose B share is far below 0.5.")
info(f"{bad_device}: {share_by_device[bad_device]*100:.1f}% in B. iOS and Desktop sit at 50%. The assignment bug lives in one place.")`,
        explain: "Android has 44% of its users in B; the other devices are at 50%. About a fifth of the Android users who should have been in B are missing. Who is missing matters, because they are not a random sample." }),
      K.code({ id: "t3", skills: ["peeking-stops", "hypothesis-testing"], files: FILES, ref: REF, need: ["daily_p"], nums: ["first_sig_day", "final_p"],
        prompt: "<b>Rebuild the dashboard.</b> For each d from 1 to 28, test A against B using only users with day &lt; d. Save the p-values as daily_p (a Series indexed 1 to 28), first_sig_day (first d with p &lt; 0.05) and final_p (the p at d = 28).",
        ask: "Rebuild what the dashboard showed: the two-proportion p-value for the users seen so far, at every day from 1 to 28. Save daily_p (a Series indexed 1 to 28), first_sig_day (the first day with p below 0.05) and final_p (the last day's p).",
        starter: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
`,
        full: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
def p_upto(d):
    x = ab[ab["day"] < d]
    a = x[x["variant"] == "A"]["converted"]; b = x[x["variant"] == "B"]["converted"]
    pooled = x["converted"].mean()
    z = (b.mean() - a.mean()) / math.sqrt(pooled * (1 - pooled) * (1 / len(a) + 1 / len(b)))
    return math.erfc(abs(z) / math.sqrt(2))
daily_p = pd.Series({d: p_upto(d) for d in range(1, 29)})
first_sig_day = int(daily_p[daily_p < 0.05].index[0])
final_p = float(daily_p.loc[28])
print(first_sig_day, round(final_p, 3))`,
        hints: ["Write a function that takes d, filters ab[ab['day'] < d] and returns the p-value.", "Pooled z-test: z = (pb - pa) / sqrt(pooled*(1-pooled)*(1/na + 1/nb)), p = math.erfc(abs(z)/math.sqrt(2)).", "first_sig_day = int(daily_p[daily_p < 0.05].index[0])"],
        body: R`def _pu(d):
    return _t(_a[_a.day < d])[1]
_dp = pd.Series({d: _pu(d) for d in range(1, 29)})
check(len(daily_p) == 28 and all(abs(float(daily_p.loc[k]) - _dp[k]) < 2e-3 for k in range(1, 29)), "daily_p is right.", "daily_p[d] is the p-value using users with day < d, for d from 1 to 28.")
check(int(first_sig_day) == int(_dp[_dp < .05].index[0]), "first_sig_day is right.", "first_sig_day is the first d where daily_p < 0.05.")
check(abs(final_p - _dp[28]) < 2e-3, "final_p is right.", "final_p is daily_p at d = 28.")
info(f"The dashboard first showed p < 0.05 on day {int(first_sig_day)}. By day 28 the p-value was {final_p:.2f}. Shipping on day {int(first_sig_day)} would have been shipping on a passing blip.")`,
        explain: "Day 5 looked significant; by day 28 the p-value is about 0.09. Checking every day and stopping at the first green light is a procedure with a much higher false-positive rate than 5%." }),
      K.code({ id: "t4", skills: ["peeking-stops", "simulation"], files: FILES, ref: REF, nums: ["peek_fp", "fixed_fp"],
        prompt: "<b>What does peeking cost?</b> Simulate 2,000 A/A tests (no real difference, 3.8% conversion, 1,300 users per arm per day, 28 days). Save peek_fp (share of simulated tests that reach |z| &gt; 1.96 on <i>any</i> day) and fixed_fp (share that do at day 28 only).",
        ask: "Measure what daily peeking does to the false-positive rate. Simulate 2,000 A/A tests (true rate 0.038 for both arms, 1,300 users per arm per day, 28 days, np.random.default_rng(0)). Save peek_fp (share that ever reach |z| > 1.96 on any day) and fixed_fp (share that do so at day 28 only).",
        starter: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
`,
        full: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
rng = np.random.default_rng(0)
sims, days, per_arm, p0 = 2000, 28, 1300, 0.038
ca = rng.binomial(per_arm, p0, size=(sims, days)).cumsum(axis=1)
cb = rng.binomial(per_arm, p0, size=(sims, days)).cumsum(axis=1)
n = per_arm * np.arange(1, days + 1)
pa, pb = ca / n, cb / n
pooled = (ca + cb) / (2 * n)
z = (pb - pa) / np.sqrt(pooled * (1 - pooled) * 2 / n)
peek_fp = float((np.abs(z) > 1.96).any(axis=1).mean())
fixed_fp = float((np.abs(z[:, -1]) > 1.96).mean())
print(peek_fp, fixed_fp)`,
        hints: ["Draw counts with rng.binomial(per_arm, p0, size=(sims, days)) and take a cumulative sum over days.", "Compute z for every simulation and every day, then ask whether |z| > 1.96 on any day.", "peek_fp = (np.abs(z) > 1.96).any(axis=1).mean(); fixed_fp uses only the last column."],
        body: R`check(0.15 <= peek_fp <= 0.42, "peek_fp is in the right range.", "peek_fp should be the share of simulated A/A tests where |z| > 1.96 on ANY of the 28 days. It is far above 5%.")
check(0.035 <= fixed_fp <= 0.07, "fixed_fp is in the right range.", "fixed_fp is the share significant at day 28 only, which should be close to 5%.")
info(f"Looking once, at the end: {fixed_fp*100:.1f}% false positives, as designed. Looking every day and stopping at the first green light: {peek_fp*100:.0f}%. Same data, same test, very different error rate.")`,
        explain: "A fixed-horizon test keeps its 5% false-positive promise. Checking daily and stopping at the first significant day pushes the error rate to roughly a quarter." }),
      K.code({ id: "t5", skills: ["novelty-decay", "groupby-analysis"], files: FILES, ref: REF, need: ["weekly_lift"], nums: ["decay_pts"],
        prompt: "<b>Did the lift last?</b> Add week = day // 7 + 1. Save weekly_lift (relative lift of B over A in conversion, in %, Series indexed 1 to 4) and decay_pts (week-1 lift minus week-4 lift, in percentage points).",
        ask: "Did the lift last? Split the test into four weeks (week = day // 7 + 1). Save weekly_lift (B's relative lift over A in conversion, in %, as a Series indexed 1 to 4) and decay_pts (week-1 lift minus week-4 lift).",
        starter: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
`,
        full: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
ab["week"] = ab["day"] // 7 + 1
r = ab.groupby(["week", "variant"])["converted"].mean().unstack()
weekly_lift = (r["B"] / r["A"] - 1) * 100
decay_pts = float(weekly_lift.loc[1] - weekly_lift.loc[4])
print(weekly_lift.round(1).to_dict(), round(decay_pts, 1))`,
        hints: ["Group by week and variant, take the mean of converted, and unstack.", "Relative lift = B / A - 1, times 100.", "decay_pts = weekly_lift.loc[1] - weekly_lift.loc[4]"],
        body: R`_b = _a.copy(); _b['week'] = _b.day // 7 + 1
_r = _b.groupby(['week', 'variant'])['converted'].mean().unstack(); _wl = (_r['B'] / _r['A'] - 1) * 100
check(len(weekly_lift) == 4 and all(abs(float(weekly_lift.loc[k]) - _wl[k]) < 0.3 for k in range(1, 5)), "weekly_lift is right.", "weekly_lift[w] = (B rate / A rate - 1) * 100 for each week w.")
check(abs(decay_pts - (_wl[1] - _wl[4])) < 0.5, "decay_pts is right.", "decay_pts = weekly_lift[1] - weekly_lift[4].")
info(f"Week 1: {weekly_lift.loc[1]:+.1f}%. Week 4: {weekly_lift.loc[4]:+.1f}%. The lift fades by about {decay_pts:.0f} points. New screens attract curiosity clicks that do not last.")`,
        explain: "About +16% in week 1 falling to about 0% by week 4. The day-5 'win' was mostly novelty." }),
      K.code({ id: "t6", skills: ["srm-check", "hypothesis-testing"], files: FILES, ref: REF, nums: ["clean_lift_pct", "clean_p"],
        prompt: "<b>A cleaner read.</b> Drop the broken device (bad_device) and run the full 28-day pooled test on the rest. Save clean_lift_pct (relative lift, %) and clean_p (two-sided p-value).",
        ask: "Re-analyse without the broken device. On the remaining users, run the pooled two-proportion test over the whole 28 days. Save clean_lift_pct (relative lift in %) and clean_p (two-sided p-value).",
        starter: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
`,
        full: R`import pandas as pd, numpy as np, math
ab = pd.read_csv("ab_peek.csv")
bad_device = "Android"
clean = ab[ab["device"] != bad_device]
a = clean[clean["variant"] == "A"]["converted"]; b = clean[clean["variant"] == "B"]["converted"]
pooled = clean["converted"].mean()
z = (b.mean() - a.mean()) / math.sqrt(pooled * (1 - pooled) * (1 / len(a) + 1 / len(b)))
clean_lift_pct = (b.mean() / a.mean() - 1) * 100
clean_p = math.erfc(abs(z) / math.sqrt(2))
print(round(clean_lift_pct, 1), round(clean_p, 3))`,
        hints: ["Filter with ab[ab['device'] != 'Android'].", "Same pooled z-test as before, on the filtered users.", "clean_p = math.erfc(abs(z) / math.sqrt(2))"],
        body: R`_l, _p = _t(_a[_a.device != 'Android'])
check(abs(clean_lift_pct - _l * 100) < 0.4, "clean_lift_pct is right.", "Relative lift on the non-Android users over all 28 days.")
check(abs(clean_p - _p) < 0.01, "clean_p is right.", "Pooled two-sided p-value on the non-Android users.")
info(f"Without the broken device: {clean_lift_pct:+.1f}% lift, p = {clean_p:.2f}. No reliable effect over 28 days.")`,
        explain: "On the clean devices the 28-day lift is about +4% with p ≈ 0.37: no reliable win." }),
      K.hypo("t7", "Nisha must decide on Monday. Which statements survive your analysis?", [["a", "B's early lead proves it is clearly better", "r"], ["b", "The 28-day comparison is not a clean test because the split is broken on one device", "s"], ["c", "Stopping at the first significant day would have overstated B's benefit", "s"], ["d", "B's long-run lift is about what week 1 showed", "r"], ["e", "By week 4 the lift was indistinguishable from zero", "s"], ["f", "B raised revenue per visitor", "u"]],
        "The early lead was novelty and a broken split (a and d wrong). Stopping early overstated it (c). By week 4 the lift was gone (e). Revenue was never measured against a plan, so that stays open (f).", ["hypothesis-testing", "novelty-decay"]),
      K.memo({ id: "t8", skills: ["data-storytelling", "experiment-design"], minWords: 70,
        prompt: "<b>Deliverable: the note to Nisha.</b> State whether the test can be trusted and why, what the dashboard's day-5 win really was, what the lift looks like over time, and what to do next.",
        rubric: [["Reports the sample-ratio problem (B share about 47.7%, Android)", /sample[- ]ratio|srm|split (was|is) (broken|wrong)|android[\s\S]{0,80}(44|under|fewer|missing)|47\.\d\s?%/i], ["Explains that peeking or stopping at the first significant day inflates false positives", /peek|first (significant|green)|stop(ped|ping)? (early|at the first)|false[- ]positive/i], ["Describes the novelty decay (week 1 versus week 4)", /novelty|week (1|one)[\s\S]{0,80}week (4|four)|fad(e|ed|es|ing)|wore off|decay/i], ["Says the clean result shows no reliable win", /clean|without android|excluding android|no (reliable|clear|significant)|not significant|p\s?(=|≈|~)\s?0\.3/i], ["Recommends fixing the assignment and re-running with a fixed length", /re-?run|fix(ing)? the (split|assignment|bug)|fixed (length|horizon|duration)|pre-?(register|commit)|don'?t ship/i]],
        model: "Nisha, the test cannot be trusted as it stands. B received only 47.7% of users against a planned 50%, and the shortfall is entirely on Android (44% in B): a sample ratio mismatch, which means randomisation failed. The dashboard's day-5 win was a peek: checking daily and stopping at the first p below 0.05 gives roughly a 25% false-positive rate in simulation, not 5%. The lift also faded: about +16% in week 1 and about zero by week 4, which is a novelty effect. On the clean devices the 28-day result is about +4% with p ≈ 0.37, not a reliable win. I recommend we do not ship now, fix the assignment bug, and re-run with a fixed length of four weeks agreed in advance." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Run the sample ratio check automatically on every experiment, before anyone looks at a result.</li><li>Fix the test length in advance, or use a sequential method designed for peeking.</li><li>Look at the lift over time. A decaying lift is a novelty effect until proven otherwise.</li></ul>"; }
  });
})();
