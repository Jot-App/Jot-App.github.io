/* Case ds-3c · Where Should the Marketing Budget Go? (Level 3, regression and multicollinearity). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["marketing_mix.csv"];
  const PK = ["scikit-learn"];
  const REF = R`import pandas as pd, numpy as np
from sklearn.linear_model import LinearRegression
_m = pd.read_csv('marketing_mix.csv')
_A = ['tv_k', 'social_k', 'search_k', 'email_k', 'price_index', 'festive']; _B = [c for c in _A if c != 'social_k']
def _co(d, cols): return LinearRegression().fit(d[cols], d['sales_k']).coef_
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-3c", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Devika Menon", title: "CMO, Kirana Express",
        subject: "Two years of spend and sales. Which channel earns its money?",
        body: "<p>Hi,</p><p>I spend on TV, social, search and email every week and sales go up and down. The agencies each claim their channel is the hero. I have a file with 104 weeks of spend (₹ thousands) and sales, plus our price index and a festive-season flag.</p><p>Please work out what each channel really returns per rupee and what I should do with next quarter's budget. My finance director will check every number, so tell me what you are sure of and what you are not.</p><p>Devika</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "dict", label: "Data dictionary", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>marketing_mix.csv (104 weeks)</h3><ul><li><b>sales_k</b>: weekly sales, ₹ thousands</li><li><b>tv_k, social_k, search_k, email_k</b>: weekly spend by channel, ₹ thousands</li><li><b>price_index</b>: 1.00 = normal price</li><li><b>festive</b>: 1 in Oct to Dec</li></ul><p class='muted'>A regression coefficient on a spend column reads as: <i>extra sales (₹k) for each extra ₹1k spent in that channel, other things equal.</i></p>"); } },
        { id: "agency", label: "Agency decks", icon: "✉", render(p) { AH.LabTools.html(p, "<h3>From the agencies</h3>" + AH.LabTools.msg("Social agency", "Tue", "<p>Our channel drives engagement everywhere. It deserves more budget.</p>") + AH.LabTools.msg("TV agency", "Wed", "<p>TV builds the brand that lifts every other channel. Don't cut it.</p>")); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["correlation", "multicollinearity"], files: FILES, packages: PK, ref: REF, nums: ["corr_tv_social", "corr_tv_search"],
        prompt: "<b>First, look at the inputs.</b> How related are the channel budgets to each other? Save the correlation between TV and social spend as <code>corr_tv_social</code> and between TV and search as <code>corr_tv_search</code>.",
        starter: R`import pandas as pd, numpy as np
mm = pd.read_csv("marketing_mix.csv")
corr_tv_social = mm["tv_k"].corr(...)
corr_tv_search = ...
print(mm[["tv_k", "social_k", "search_k", "email_k"]].corr().round(2))
`,
        solution: R`corr_tv_social = mm["tv_k"].corr(mm["social_k"])
corr_tv_search = mm["tv_k"].corr(mm["search_k"])`,
        hints: ["Series.corr(other) gives the correlation.", "mm['tv_k'].corr(mm['search_k'])."],
        body: R`check(abs(corr_tv_social - _m['tv_k'].corr(_m['social_k'])) < 0.01, "corr_tv_social is right.", "corr_tv_social = mm['tv_k'].corr(mm['social_k']).")
check(abs(corr_tv_search - _m['tv_k'].corr(_m['search_k'])) < 0.01, "corr_tv_search is right.", "corr_tv_search = mm['tv_k'].corr(mm['search_k']).")
info(f"TV and social move almost in lockstep (r = {corr_tv_social:.2f}): whenever TV goes up, so does social. That makes it hard to tell which one is doing the work.")`,
        explain: "TV and social budgets correlate at 0.96: they are planned together. Search is unrelated (0.01)." }),
      K.code({ id: "t2", skills: ["regression", "model-pipeline"], files: FILES, packages: PK, ref: REF, need: ["coefs", "social_coef"], nums: ["social_coef"],
        prompt: "<b>The all-in regression.</b> Regress <code>sales_k</code> on all six inputs with <code>LinearRegression</code>. Save the coefficients as a Series <code>coefs</code> (indexed by column name) and pull out <code>social_coef</code>.",
        starter: R`from sklearn.linear_model import LinearRegression
features = ["tv_k", "social_k", "search_k", "email_k", "price_index", "festive"]
lr = LinearRegression().fit(mm[features], mm["sales_k"])
coefs = pd.Series(..., index=features)
social_coef = ...
print(coefs.round(2))
`,
        solution: R`coefs = pd.Series(lr.coef_, index=features)
social_coef = coefs["social_k"]`,
        hints: ["lr.coef_ holds one coefficient per feature.", "coefs['social_k']."],
        body: R`_c = pd.Series(_co(_m, _A), index=_A)
check(abs(coefs['search_k'] - _c['search_k']) < 0.02 and abs(coefs['email_k'] - _c['email_k']) < 0.05, "coefs match the reference regression.", "Fit LinearRegression on all six features and use lr.coef_.")
check(abs(social_coef - _c['social_k']) < 0.02, "social_coef is right.", "social_coef = coefs['social_k'].")
info(f"Social gets a coefficient of {social_coef:.2f}: roughly zero, even slightly negative. Does social really do nothing, or is TV soaking up its credit? The coefficients cannot tell them apart.")`,
        explain: "TV about 0.55, social about −0.07, search 1.07, email 2.04. The split between TV and social is unreliable because they move together." }),
      K.code({ id: "t3", skills: ["multicollinearity", "bootstrap"], files: FILES, packages: PK, timeout: 150000, ref: REF, nums: ["sd_tv_with", "sd_tv_without"],
        prompt: "<b>How shaky is it?</b> Resample the 104 weeks with replacement 200 times (a <b>bootstrap</b>). Each time refit the regression and record the TV coefficient, once <i>with</i> social in the model and once <i>without</i>. Save the spread (standard deviation) of each list as <code>sd_tv_with</code> and <code>sd_tv_without</code>.",
        starter: R`rng = np.random.default_rng(0)
without_social = [c for c in features if c != "social_k"]
tv_with, tv_without = [], []
for _ in range(200):
    d = mm.sample(len(mm), replace=True, random_state=int(rng.integers(1e9)))
    tv_with.append(LinearRegression().fit(d[features], d["sales_k"]).coef_[0])
    tv_without.append(LinearRegression().fit(d[...], d["sales_k"]).coef_[0])
sd_tv_with = ...
sd_tv_without = ...
print(round(sd_tv_with, 3), round(sd_tv_without, 3))
`,
        solution: R`    tv_without.append(LinearRegression().fit(d[without_social], d["sales_k"]).coef_[0])
sd_tv_with = float(np.std(tv_with))
sd_tv_without = float(np.std(tv_without))`,
        full: R`rng = np.random.default_rng(0)
without_social = [c for c in features if c != "social_k"]
tv_with, tv_without = [], []
for _ in range(200):
    d = mm.sample(len(mm), replace=True, random_state=int(rng.integers(1e9)))
    tv_with.append(LinearRegression().fit(d[features], d["sales_k"]).coef_[0])
    tv_without.append(LinearRegression().fit(d[without_social], d["sales_k"]).coef_[0])
sd_tv_with = float(np.std(tv_with))
sd_tv_without = float(np.std(tv_without))
print(round(sd_tv_with, 3), round(sd_tv_without, 3))
`,
        hints: ["Use without_social as the column list in the second fit.", "np.std(tv_with) and np.std(tv_without)."],
        body: R`check(0.12 < sd_tv_with < 0.4, "sd_tv_with is in the expected range.", "sd_tv_with = np.std(tv_with), the spread of the TV coefficient when social is included.")
check(0.02 < sd_tv_without < 0.12, "sd_tv_without is in the expected range.", "The second fit must drop social_k: use without_social.")
check(sd_tv_with > 2 * sd_tv_without, "The TV coefficient is much shakier with social in the model.", "Expected: the with-social spread is several times larger.")
info(f"With social in the model, the TV estimate wobbles {sd_tv_with/sd_tv_without:.0f}x more from sample to sample. That is multicollinearity: two near-identical inputs fight over the same credit.")`,
        explain: "About 0.22 versus 0.06: four times as unstable. The fix is to model them as one 'broadcast' effect or to drop one and say so." }),
      K.code({ id: "t4", skills: ["regression", "backtesting"], files: FILES, packages: PK, ref: REF, nums: ["mae_model", "mae_baseline"],
        prompt: "<b>Does the simpler model predict?</b> Drop <code>social_k</code>, train on the first 78 weeks, and test on the last 26. Save the model's mean absolute error as <code>mae_model</code> and, for comparison, the error of always predicting the training mean as <code>mae_baseline</code>.",
        starter: R`train, test = mm.iloc[:78], mm.iloc[78:]
lr2 = LinearRegression().fit(train[without_social], train["sales_k"])
pred = lr2.predict(test[without_social])
mae_model = np.mean(np.abs(test["sales_k"] - ...))
mae_baseline = np.mean(np.abs(test["sales_k"] - ...))
print(round(mae_model, 1), round(mae_baseline, 1))
`,
        solution: R`mae_model = np.mean(np.abs(test["sales_k"] - pred))
mae_baseline = np.mean(np.abs(test["sales_k"] - train["sales_k"].mean()))`,
        hints: ["The model's error uses pred; the baseline uses the training mean.", "train['sales_k'].mean()."],
        body: R`_tr, _te = _m.iloc[:78], _m.iloc[78:]
_p = LinearRegression().fit(_tr[_B], _tr['sales_k']).predict(_te[_B])
check(abs(mae_model - np.mean(np.abs(_te['sales_k'] - _p))) < 1, "mae_model is right.", "mae_model = mean absolute difference between test sales and pred.")
check(abs(mae_baseline - np.mean(np.abs(_te['sales_k'] - _tr['sales_k'].mean()))) < 1, "mae_baseline is right.", "mae_baseline uses train['sales_k'].mean() as the prediction.")
info(f"The model is off by about {mae_model:.0f} (₹k) a week on unseen weeks versus {mae_baseline:.0f} for a flat guess, so it explains the data well. Predicting well does not prove each coefficient is causal.")`,
        explain: "About 46 versus 190: a good predictor. But predicting sales and proving 'a rupee of search causes ₹1.07 of sales' are different claims." }),
      K.code({ id: "t5", skills: ["regression", "decision-making"], files: FILES, packages: PK, ref: REF, need: ["channel_return", "best_channel"],
        prompt: "<b>Return per rupee.</b> Refit on <b>all 104 weeks</b> without social. For the three channels tv, search and email, read off the coefficient as the extra sales (₹k) per extra ₹1k of spend. Save them as a Series <code>channel_return</code> for <code>tv_k</code>, <code>search_k</code>, <code>email_k</code> (largest first) and the best one as <code>best_channel</code>.",
        starter: R`lr3 = LinearRegression().fit(mm[without_social], mm["sales_k"])
co = pd.Series(lr3.coef_, index=without_social)
channel_return = co[[...]].sort_values(ascending=False)
best_channel = ...
print(channel_return.round(2))
`,
        solution: R`channel_return = co[["tv_k", "search_k", "email_k"]].sort_values(ascending=False)
best_channel = channel_return.index[0]`,
        hints: ["Pick the three spend columns from co, then sort.", "best_channel = channel_return.index[0]."],
        body: R`_co3 = pd.Series(_co(_m, _B), index=_B)[['tv_k', 'search_k', 'email_k']].sort_values(ascending=False)
check(hasattr(channel_return, 'index') and len(channel_return) == 3, "channel_return has three channels.", "Select tv_k, search_k and email_k from the coefficients.")
check(abs(float(channel_return.iloc[0]) - float(_co3.iloc[0])) < 0.05, "Values are right.", "Fit without social_k on all weeks.")
check(str(best_channel) == _co3.index[0], "best_channel is right.", "best_channel = channel_return.index[0].")
info("Returns per ₹1 of spend: " + ', '.join(f"{k.replace('_k','')} {v:.2f}" for k, v in channel_return.items()) + ". Email looks best, but email spend only ranged from about ₹25k to ₹100k a week. Nobody has tested what happens beyond that.")`,
        explain: "Email about 2.0, search about 1.1, TV about 0.5 extra sales per ₹1 spent. Email spend was small, so extrapolating is risky, and TV may have brand effects the model cannot see." }),
      K.choice({ id: "t6", skills: ["decision-making", "data-storytelling"],
        prompt: "What should Devika do with next quarter's budget?",
        options: [["a", "Shift a modest slice from TV towards search and email, and run a controlled test (for example, regions with and without the change) before making bigger moves. Report social and TV as a combined effect."], ["b", "Cut social to zero and TV by half: the model says social does nothing."], ["c", "Put the entire TV budget into email, since its return is four times higher."], ["d", "Change nothing: regression cannot say anything useful about marketing."]],
        correct: "a",
        why: { b: "The social coefficient is unreliable, not zero: social and TV move together, so the data cannot separate them.", c: "Email spend has only been observed in a narrow range; returns usually diminish as spend grows. A 4x jump is far outside the data.", d: "The model predicts well and gives useful directional signals. It is evidence to act on cautiously, not useless." },
        explain: "Use the regression to choose a sensible experiment, not to make a one-way bet. Correlated inputs and out-of-range extrapolation are the two traps." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "multicollinearity"], minWords: 65,
        prompt: "<b>Deliverable: the note to Devika.</b> In 5–7 sentences: what each channel returns per rupee, what you are unsure about (social vs TV), and your budget recommendation.",
        rubric: [["Gives returns per rupee with digits (e.g. email about 2.0, search about 1.1, TV about 0.5)", /(email|search|tv)[^.]{0,60}\d\.\d|\d\.\d[^.]{0,30}(email|search|tv)/i], ["Says TV and social move together / are correlated", /(tv[\s\S]{0,60}social|social[\s\S]{0,60}tv)[\s\S]{0,120}(together|correlat|lockstep|overlap|same time|hard to (separate|tell)|can'?t (separate|tell))|correlat[\s\S]{0,80}(tv|social)/i], ["Explains why the social estimate is unreliable", /unreliab|unstable|cannot (separate|tell)|can'?t (separate|tell)|not (reliable|trust)|uncertain|shaky|wobbl|not sure/i], ["Recommends a modest shift and a test", /modest|small|gradual|test|experiment|pilot|holdout|regions?/i], ["Warns about extrapolating email beyond observed spend", /range|extrapolat|beyond|diminish|observed|saturat|narrow/i]],
        model: "Devika, for each extra ₹1 of spend, email returns about ₹2.0 in sales, search about ₹1.1 and TV about ₹0.5, and the model predicts unseen weeks well (off by about ₹46k against ₹190k for a flat guess). What I am not sure about is social: its budget moves almost in lockstep with TV (correlation 0.96), so the data cannot separate their effects and the estimate wobbles four times more when both are included. I would not cut social blindly, and I would treat TV and social as one combined effect. I recommend shifting a modest slice of TV towards search and email and running a regional test first, because email has only ever been spent in a narrow range and returns usually diminish." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Model diminishing returns (log or saturation curves) and lagged effects, which are standard in marketing-mix work.</li><li>Calibrate the model with experiments: a geo holdout beats any regression for proving cause.</li><li>Report ranges, not single coefficients.</li></ul>"; }
  });
})();
