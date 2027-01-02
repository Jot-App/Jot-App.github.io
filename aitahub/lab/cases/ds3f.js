/* Case ds-3f · Forty-Three Segments, Two Winners (Level 3, multiple comparisons and segment effects). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw, S = K.S;
  const FILES = ["ab_segments.csv"];
  const REF = R`import pandas as pd, numpy as np, math
_s = pd.read_csv('ab_segments.csv')
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)
def _t(x):
    a = x[x.variant == 'A'].converted; b = x[x.variant == 'B'].converted
    pa, pb = a.mean(), b.mean(); po = x.converted.mean()
    z = (pb - pa) / math.sqrt(po * (1 - po) * (1 / len(a) + 1 / len(b)))
    return pb / pa - 1, math.erfc(abs(z) / math.sqrt(2))
_cols = ['device', 'tier', 'source', 'plan', 'new_user', 'hour_band', 'browser', 'city', 'signup_month', 'app_version']
_rows = [(c, str(l)) + _t(x) for c in _cols for l, x in _s.groupby(c)]`;
  const HEAD = R`import pandas as pd, numpy as np, math
sb = pd.read_csv("ab_segments.csv")
`;
  AH.registerCase({
    id: "ds-3f", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Tanvi Shah", title: "Ecommerce Manager, Kirana Express",
        subject: "Flat overall, but the segment table is full of winners",
        body: "<p>Hi,</p><p>We tested a redesigned product page (<b>B</b>) against today's (<b>A</b>) on 60,000 visitors. The overall result is flat. But our analytics tool also splits every test by ten attributes, and it is <b>lit up with significant segments</b>. One colleague wants to ship to whoever is green. Another says 'it is just noise'.</p><p>Please work out which segments are real, which are luck, and what we should actually do. The file has every visitor with ten attributes.</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "dict", label: "Data dictionary", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>ab_segments.csv (one row per visitor)</h3><ul><li><b>variant</b>: A or B (random 50/50)</li><li><b>converted</b>: 0 or 1</li><li>Ten attributes: <b>device, tier, source, plan, new_user, hour_band, browser, city, signup_month, app_version</b></li></ul><p>There are 43 segments in total (every level of every attribute).</p>"); } }
      ];
    },
    tasks: [
      K.plan([S("a", "Read the overall result first"), S("b", "Scan every segment and record its effect and p-value"), S("c", "Count how many look significant without correction"), S("d", "Correct for the number of tests you ran"), S("e", "Shuffle the variant labels to see how many false winners pure noise produces"), S("f", "Work out what targeting only the surviving segment would earn"), S("g", "Write the recommendation and say it needs a follow-up test"), S("x1", "Ship to every segment that shows p < 0.05"), S("x2", "Pick the three best-looking segments and report only those")],
        { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "b"], ["b", "c"], ["c", "d"], ["b", "e"], ["d", "g"], ["f", "g"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f", "g"] },
        "Read the overall result, scan everything you will look at, then correct for how much you looked. The shuffle test shows the false-win rate that the correction protects against."),
      K.code({ id: "t1", skills: ["ab-testing", "hypothesis-testing"], files: FILES, ref: REF, nums: ["rate_a", "rate_b", "lift_pct", "p_overall"],
        prompt: "<b>The headline.</b> Save the conversion rate of each variant (rate_a, rate_b), the relative lift lift_pct (%) and the pooled two-sided p-value p_overall.",
        ask: "What does the overall test say? Save rate_a, rate_b (conversion per variant), lift_pct (relative lift in %) and p_overall (pooled two-proportion, two-sided).",
        starter: HEAD,
        full: HEAD + R`a = sb[sb["variant"] == "A"]["converted"]; b = sb[sb["variant"] == "B"]["converted"]
rate_a, rate_b = a.mean(), b.mean()
lift_pct = (rate_b / rate_a - 1) * 100
pooled = sb["converted"].mean()
z = (rate_b - rate_a) / math.sqrt(pooled * (1 - pooled) * (1 / len(a) + 1 / len(b)))
p_overall = math.erfc(abs(z) / math.sqrt(2))
print(round(rate_a, 4), round(rate_b, 4), round(lift_pct, 1), round(p_overall, 3))`,
        hints: ["Mean of converted for each variant.", "lift_pct = (rate_b / rate_a - 1) * 100", "p_overall = math.erfc(abs(z) / math.sqrt(2))"],
        body: R`_l, _p = _t(_s); _ra = _s[_s.variant == 'A'].converted.mean(); _rb = _s[_s.variant == 'B'].converted.mean()
check(abs(rate_a - _ra) < 1e-4 and abs(rate_b - _rb) < 1e-4, "Rates are right.", "Mean of converted for each variant.")
check(abs(lift_pct - _l * 100) < 0.2, "lift_pct is right.", "lift_pct = (rate_b / rate_a - 1) * 100.")
check(abs(p_overall - _p) < 0.005, "p_overall is right.", "Pooled two-proportion test, two-sided.")
info(f"Overall: {lift_pct:+.1f}% lift, p = {p_overall:.2f}. Flat. That is the starting point, and one number that is easy to overread.")`,
        explain: "B and A convert at almost the same rate. The overall test is flat (p ≈ 0.48)." }),
      K.code({ id: "t2", skills: ["subgroup-effects", "hypothesis-testing"], files: FILES, ref: REF, need: ["seg"], nums: ["n_tests", "n_sig_raw"],
        prompt: "<b>The segment scan.</b> For every level of the ten attributes, compute the relative lift and the pooled p-value. Save them in a DataFrame seg with columns column, level (as text), n, lift_pct and p. Save n_tests (rows) and n_sig_raw (rows with p &lt; 0.05).",
        ask: "Scan every segment. For each level of each of the ten attributes (column, level as text), compute the user count n, the relative lift lift_pct (%) and the pooled two-sided p. Save them as a DataFrame seg. Save n_tests (number of rows) and n_sig_raw (rows with p < 0.05).",
        starter: HEAD,
        full: HEAD + R`cols = ["device", "tier", "source", "plan", "new_user", "hour_band", "browser", "city", "signup_month", "app_version"]
rows = []
for c in cols:
    for lvl, x in sb.groupby(c):
        a = x[x["variant"] == "A"]["converted"]; b = x[x["variant"] == "B"]["converted"]
        pooled = x["converted"].mean()
        z = (b.mean() - a.mean()) / math.sqrt(pooled * (1 - pooled) * (1 / len(a) + 1 / len(b)))
        rows.append({"column": c, "level": str(lvl), "n": len(x), "lift_pct": (b.mean() / a.mean() - 1) * 100, "p": math.erfc(abs(z) / math.sqrt(2))})
seg = pd.DataFrame(rows)
n_tests = len(seg)
n_sig_raw = int((seg["p"] < 0.05).sum())
print(n_tests, n_sig_raw)
print(seg[seg["p"] < 0.05].round(4))`,
        hints: ["Loop over the ten columns, then over sb.groupby(column).", "Inside the loop run the same pooled z-test as for the overall result.", "seg = pd.DataFrame(rows); n_sig_raw = int((seg['p'] < 0.05).sum())"],
        body: R`check(len(seg) == len(_rows) and int(n_tests) == len(_rows), "seg has one row per segment.", "There are 43 segments: every level of every attribute.")
check(all(c in seg.columns for c in ['column', 'level', 'n', 'lift_pct', 'p']), "seg has the right columns.", "seg needs the columns column, level, n, lift_pct and p.")
_rp = sorted(r[3] for r in _rows); _mp = sorted(float(v) for v in seg['p'])
check(len(_mp) == len(_rp) and max(abs(a - b) for a, b in zip(_rp, _mp)) < 1e-3, "The p-values are right.", "Each p is the pooled two-sided test for that segment.")
check(int(n_sig_raw) == sum(1 for r in _rows if r[3] < .05), "n_sig_raw is right.", "n_sig_raw counts rows with p < 0.05.")
info(f"{int(n_sig_raw)} of {int(n_tests)} segments look significant at 5%, in a test whose overall result was flat. If you ran only this scan you might ship to all of them.")`,
        explain: "Four of 43 segments are 'significant' at 5%. But with 43 looks you expect about two false positives even if nothing is going on." }),
      K.code({ id: "t3", skills: ["subgroup-effects", "multiple-comparisons"], files: FILES, ref: REF, need: ["survivors"], nums: ["bonf_alpha"],
        prompt: "<b>Correct for looking 43 times.</b> Apply a Bonferroni correction: bonf_alpha = 0.05 / n_tests. Save survivors as a list of strings like 'column=level' for the segments with p below bonf_alpha.",
        ask: "Correct for the number of looks. Apply a Bonferroni threshold: bonf_alpha = 0.05 / n_tests. Save survivors, a list of 'column=level' strings for the segments whose p is below it.",
        starter: HEAD,
        full: HEAD + R`cols = ["device", "tier", "source", "plan", "new_user", "hour_band", "browser", "city", "signup_month", "app_version"]
rows = []
for c in cols:
    for lvl, x in sb.groupby(c):
        a = x[x["variant"] == "A"]["converted"]; b = x[x["variant"] == "B"]["converted"]
        pooled = x["converted"].mean()
        z = (b.mean() - a.mean()) / math.sqrt(pooled * (1 - pooled) * (1 / len(a) + 1 / len(b)))
        rows.append({"column": c, "level": str(lvl), "n": len(x), "lift_pct": (b.mean() / a.mean() - 1) * 100, "p": math.erfc(abs(z) / math.sqrt(2))})
seg = pd.DataFrame(rows); n_tests = len(seg)
bonf_alpha = 0.05 / n_tests
survivors = [r["column"] + "=" + r["level"] for _, r in seg[seg["p"] < bonf_alpha].iterrows()]
print(round(bonf_alpha, 5), survivors)`,
        hints: ["bonf_alpha = 0.05 / n_tests.", "Filter seg for p < bonf_alpha.", "Build each label as column + '=' + level."],
        body: R`check(abs(bonf_alpha - 0.05 / len(_rows)) < 1e-5, "bonf_alpha is right.", "bonf_alpha = 0.05 / n_tests.")
_sv = {r[0] + '=' + r[1] for r in _rows if r[3] < 0.05 / len(_rows)}
check(set(survivors) == _sv, "survivors is right.", "Keep the segments whose p is below bonf_alpha, as 'column=level'.")
info(f"Threshold {bonf_alpha:.5f}. Surviving segments: {', '.join(survivors)}. The rest of the 'winners' do not survive the correction.")`,
        explain: "Only the new and the returning visitors survive the correction. The other 'significant' segments are consistent with luck." }),
      K.code({ id: "t4", skills: ["multiple-comparisons", "simulation"], files: FILES, ref: REF, nums: ["fp_mean"],
        prompt: "<b>How many false winners does noise make?</b> Shuffle the variant labels at random (np.random.default_rng(1), 100 shuffles), re-run the 43 segment tests each time and count how many have p &lt; 0.05. Save fp_mean, the average count.",
        ask: "Measure how many segments look significant from pure noise. Randomly shuffle the variant labels (np.random.default_rng(1), 100 shuffles), redo the 43 segment tests on each shuffle and count those with p < 0.05. Save fp_mean, the average count across shuffles.",
        starter: HEAD,
        full: HEAD + R`cols = ["device", "tier", "source", "plan", "new_user", "hour_band", "browser", "city", "signup_month", "app_version"]
conv = sb["converted"].to_numpy(); isb0 = (sb["variant"] == "B").to_numpy()
masks = [(sb[c].astype(str) == str(l)).to_numpy() for c in cols for l in sorted(sb[c].astype(str).unique())]
rng = np.random.default_rng(1)
hits = []
for _ in range(100):
    isb = rng.permutation(isb0); k = 0
    for m in masks:
        a = conv[m & ~isb]; b = conv[m & isb]; pooled = conv[m].mean()
        z = (b.mean() - a.mean()) / math.sqrt(pooled * (1 - pooled) * (1 / len(a) + 1 / len(b)))
        k += math.erfc(abs(z) / math.sqrt(2)) < 0.05
    hits.append(k)
fp_mean = float(np.mean(hits))
print(len(masks), fp_mean)`,
        hints: ["Precompute a boolean mask for every segment once; shuffling then only permutes the variant array.", "Use rng.permutation(isb0) for each shuffle.", "fp_mean = float(np.mean(hits))"],
        body: R`check(1.0 <= fp_mean <= 3.6, "fp_mean is in the right range.", "With 43 tests at 5%, about 2 significant segments are expected from noise. Count p < 0.05 per shuffle and average.")
info(f"On average {fp_mean:.1f} segments come out 'significant' even when the variant labels are random. Four looked significant in the real data, so a couple of them are exactly what luck predicts.")`,
        explain: "About two segments per shuffle: 43 tests × 5%. That is the noise floor your four raw winners have to beat." }),
      K.code({ id: "t5", skills: ["subgroup-effects", "decision-making"], files: FILES, ref: REF, nums: ["targeted_rate", "targeted_lift_pct"],
        prompt: "<b>What is targeting worth?</b> Suppose B is shown only to new visitors and everyone else stays on A. Using each group's observed rate, save targeted_rate (expected overall conversion) and targeted_lift_pct (relative to rate_a, the all-A rate).",
        ask: "What would targeting earn? Suppose B is shown only to new visitors (new_user == 'new') and everyone else stays on A. Using the observed rates, save targeted_rate (expected overall conversion) and targeted_lift_pct (relative to the all-A conversion rate).",
        starter: HEAD,
        full: HEAD + R`rate_a = sb[sb["variant"] == "A"]["converted"].mean()
new = sb["new_user"] == "new"
rate_b_new = sb[new & (sb["variant"] == "B")]["converted"].mean()
rate_a_ret = sb[~new & (sb["variant"] == "A")]["converted"].mean()
targeted_rate = new.mean() * rate_b_new + (1 - new.mean()) * rate_a_ret
targeted_lift_pct = (targeted_rate / rate_a - 1) * 100
print(round(targeted_rate, 4), round(targeted_lift_pct, 1))`,
        hints: ["Weight each group's rate by its share of visitors.", "New visitors get B's new-visitor rate; returning visitors get A's returning rate.", "targeted_lift_pct = (targeted_rate / rate_a - 1) * 100"],
        body: R`_n = _s.new_user == 'new'; _ra = _s[_s.variant == 'A'].converted.mean()
_tr = _n.mean() * _s[_n & (_s.variant == 'B')].converted.mean() + (1 - _n.mean()) * _s[~_n & (_s.variant == 'A')].converted.mean()
check(abs(targeted_rate - _tr) < 2e-4, "targeted_rate is right.", "Weight the new-visitor B rate and the returning-visitor A rate by the visitor shares.")
check(abs(targeted_lift_pct - (_tr / _ra - 1) * 100) < 0.4, "targeted_lift_pct is right.", "Compare targeted_rate with the all-A rate.")
info(f"Targeting new visitors lifts overall conversion by about {targeted_lift_pct:.0f}%: a real gain that the flat average was hiding. Confirm it with a follow-up test before building it.")`,
        explain: "About +8%: B helps new visitors a lot and hurts returning visitors, so showing it only to new ones keeps the gain and avoids the loss." }),
      K.hypo("t6", "Tanvi must decide. Which statements survive your analysis?", [["a", "B helps new visitors", "s"], ["b", "B hurts returning visitors", "s"], ["c", "The dips seen in the Afternoon and in October are established effects worth acting on", "r"], ["d", "A flat overall result means B does nothing", "r"], ["e", "Showing B only to new visitors is supported by the data and should be confirmed with a follow-up test", "s"]],
        "The two segments that survive the correction are real and opposite (a, b). The others sit at the noise floor (c). A flat average is a sum of opposite effects (d). Targeting is supported, but a segment found by scanning deserves a confirming test (e).", ["subgroup-effects", "multiple-comparisons"]),
      K.memo({ id: "t7", skills: ["data-storytelling", "subgroup-effects"], minWords: 70,
        prompt: "<b>Deliverable: the note to Tanvi.</b> Say what the overall test showed, how many segments look significant and why most cannot be trusted, which ones survive and what to do next.",
        rubric: [["Says the overall result was flat / not significant", /flat|no (overall )?(effect|difference)|not significant|p\s?(=|≈|~)\s?0\.4/i], ["Explains that many looks produce false positives (about 2 of 43 by chance)", /multiple (comparison|test)|43|many (looks|tests|segments)|false[- ]positive|by chance|noise/i], ["Names the surviving segments (new and returning)", /new[\s\S]{0,80}returning|returning[\s\S]{0,80}new/i], ["Mentions the correction (Bonferroni)", /bonferroni|correct(ion|ed)|adjust/i], ["Recommends targeting new visitors and confirming with a follow-up test", /target|new visitors only|follow-?up|confirm|re-?test|replicat/i]],
        model: "Tanvi, overall B made no difference (p ≈ 0.48). Four of the 43 segments look significant at 5%, but with 43 looks about two false positives are expected from noise alone (a shuffle test confirmed it). After a Bonferroni correction only two survive: new visitors (about +29%) and returning visitors (about −14%), and they point in opposite directions, which is why the average is flat. I would not ship to every green segment. I recommend showing B to new visitors only, which is worth roughly +8% conversion, and confirming it with a follow-up test before building it." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Choose a handful of segments for a reason before looking, and state how many looks you took.</li><li>Use a correction (Bonferroni, or Benjamini-Hochberg for many tests) when scanning.</li><li>Treat a segment found by scanning as a hypothesis, and confirm it in a fresh test.</li></ul>"; }
  });
})();
