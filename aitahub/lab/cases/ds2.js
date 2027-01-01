/* Case ds-2 · Why Customers Leave (Level 2, churn model, leakage). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["subscribers.csv"];
  const PK = ["scikit-learn"];
  const REF = R`import pandas as pd, numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
_s = pd.read_csv('subscribers.csv')
_feat = ['tenure_months','monthly_spend','logins_30d','support_tickets_90d','last_login_days','discount_pct','auto_renew']
_X = pd.get_dummies(_s[_feat + ['plan']], columns=['plan']); _y = _s['churned']
_Xa, _Xb, _ya, _yb = train_test_split(_X, _y, test_size=0.3, random_state=0, stratify=_y)
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-2", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Tara Bose", title: "Head of Growth, StreamNest (subscription video app)",
        subject: "Who is about to cancel? We need a model by Friday.",
        body: "<p>Hi,</p><p>We lose about 18% of subscribers every quarter and nobody can tell me why. I want three things: (1) what the churn picture looks like, (2) a model that predicts who will leave so we can send them an offer, and (3) an honest view of how good that model is.</p><p>Our data team already pulled a table of 3,000 subscribers, including everything we know about them. Use whatever helps.</p><p>Tara</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "dict", label: "Data dictionary", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>subscribers.csv (3,000 rows)</h3><ul><li><b>plan</b>: Basic, Plus or Pro</li><li><b>tenure_months</b>, <b>monthly_spend</b> (₹)</li><li><b>logins_30d</b>, <b>support_tickets_90d</b>, <b>last_login_days</b></li><li><b>discount_pct</b>: current discount</li><li><b>auto_renew</b>: 1 if card is on auto-renew</li><li><b>cancel_requested_days_ago</b>: days since the customer pressed 'Cancel' (blank if they haven't)</li><li><b>churned</b>: 1 if the subscription ended this quarter. <i>This is the target.</i></li></ul>"); } },
        { id: "chat", label: "Thread", icon: "✉", render(p) { AH.LabTools.html(p, "<h3>Thread: churn project</h3>" + AH.LabTools.msg("Tara Bose", "Mon 10:02", "<p>Our last 'predictive' model scored 99% and then did nothing in production. I do not want a repeat.</p>") + AH.LabTools.msg("Dev (Data Eng)", "Mon 10:20", "<p>FYI the columns come from a snapshot taken at the end of the quarter, after renewals were processed.</p>")); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["churn-analysis", "groupby-analysis"], files: FILES, ref: REF, nums: ["churn_rate"], need: ["by_plan", "worst_plan"],
        prompt: "<b>The picture.</b> Save the overall <code>churn_rate</code> (a fraction, 0 to 1), the churn rate per plan as <code>by_plan</code> (largest first) and the plan with the highest churn as <code>worst_plan</code>.",
        starter: R`import pandas as pd
subs = pd.read_csv("subscribers.csv")
churn_rate = ...
by_plan = ...
worst_plan = ...
print(round(churn_rate, 3)); print(by_plan.round(3))
`,
        solution: R`churn_rate = subs["churned"].mean()
by_plan = subs.groupby("plan")["churned"].mean().sort_values(ascending=False)
worst_plan = by_plan.index[0]`,
        hints: ["The mean of a 0/1 column is the share of ones.", "subs.groupby('plan')['churned'].mean().sort_values(ascending=False); worst_plan = by_plan.index[0]."],
        body: R`check(abs(churn_rate - _s['churned'].mean()) < 0.002, "churn_rate is right.", "churn_rate is subs['churned'].mean().")
_bp = _s.groupby('plan')['churned'].mean().sort_values(ascending=False)
check(hasattr(by_plan, 'index') and len(by_plan) == 3, "by_plan has 3 plans.", "by_plan should be a groupby mean per plan.")
check(str(worst_plan) == _bp.index[0], "worst_plan is right.", "worst_plan is the first index entry of by_plan.")
info("Plus has the highest churn and Pro the lowest, but the gaps between plans are small. Plan is not the main story.")`,
        explain: "Overall churn is 17.8%. Plus (19.4%) and Basic (18.3%) churn more than Pro (13.9%), but the differences are modest." }),
      K.code({ id: "t2", skills: ["churn-analysis"], files: FILES, ref: REF, nums: ["auto_gap_pts"], need: ["by_auto"],
        prompt: "<b>A first driver.</b> Compare churn for subscribers with <code>auto_renew</code> = 0 and 1. Save the two rates as <code>by_auto</code> (indexed 0 and 1) and <code>auto_gap_pts</code>, the gap in <b>percentage points</b> (rate without auto-renew minus rate with it, times 100).",
        starter: R`by_auto = subs.groupby(...)["churned"].mean()
auto_gap_pts = ...
print(by_auto.round(3), round(auto_gap_pts, 1))
`,
        solution: R`by_auto = subs.groupby("auto_renew")["churned"].mean()
auto_gap_pts = (by_auto[0] - by_auto[1]) * 100`,
        hints: ["Group by 'auto_renew'.", "auto_gap_pts = (by_auto[0] - by_auto[1]) * 100."],
        body: R`_ba = _s.groupby('auto_renew')['churned'].mean()
check(hasattr(by_auto, 'index') and len(by_auto) == 2, "by_auto has two groups.", "by_auto should group by auto_renew.")
check(abs(auto_gap_pts - (_ba[0] - _ba[1]) * 100) < 0.3, "auto_gap_pts is right.", "auto_gap_pts = (by_auto[0] - by_auto[1]) * 100.")
info(f"Without auto-renew, churn is {by_auto[0]*100:.0f}% versus {by_auto[1]*100:.0f}% with it. Auto-renew is a big lever, but it may also be a symptom: people who plan to leave may switch it off first.")`,
        explain: "28.4% versus 14.0%: a 14-point gap. Note the caution: correlation, not necessarily cause." }),
      K.code({ id: "t3", skills: ["model-pipeline"], files: FILES, packages: PK, ref: REF, need: ["X_train", "X_test", "y_train", "y_test"],
        prompt: "<b>Split before you model.</b> Keep 30% of subscribers aside as a test set the model never sees. Use <code>random_state=0</code> and <b>stratify</b> on the target so both sides have the same churn share.",
        starter: R`from sklearn.model_selection import train_test_split
features = ["tenure_months", "monthly_spend", "logins_30d", "support_tickets_90d", "last_login_days", "discount_pct", "auto_renew"]
X = pd.get_dummies(subs[features + ["plan"]], columns=["plan"])
y = subs["churned"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=..., random_state=0, stratify=...)
print(X_train.shape, X_test.shape)
`,
        solution: R`X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)`,
        hints: ["30% as a fraction is 0.3.", "stratify=y keeps the churn share equal in both parts."],
        body: R`if not check(len(X_test) == len(_Xb) and len(X_train) == len(_Xa), "Split sizes are right (2,100 / 900).", "Use test_size=0.3 so the test set has 900 rows."):
    stop()
check(abs(float(y_test.mean()) - float(_yb.mean())) < 0.003, "Churn share matches the reference split (stratified).", "Pass stratify=y so both sets have the same churn share.")
info(f"Train churn {y_train.mean():.3f}, test churn {y_test.mean():.3f}: same share, as it should be.")`,
        explain: "2,100 to train, 900 to test, both at 17.8% churn thanks to stratify." }),
      K.code({ id: "t4", skills: ["model-pipeline", "model-evaluation"], files: FILES, packages: PK, timeout: 150000, ref: REF, nums: ["auc"], need: ["model"],
        prompt: "<b>Train and grade honestly.</b> Fit a <code>RandomForestClassifier</code> on the training set and score it on the <b>test</b> set with <b>AUC</b> (1.0 is perfect, 0.5 is a coin toss). Save the fitted model as <code>model</code> and the test AUC as <code>auc</code>.",
        starter: R`from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score
model = RandomForestClassifier(n_estimators=100, min_samples_leaf=5, random_state=0)
model.fit(..., ...)
auc = roc_auc_score(y_test, model.predict_proba(...)[:, 1])
print(round(auc, 3))
`,
        solution: R`model.fit(X_train, y_train)
auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])`,
        hints: ["Fit on the training rows: model.fit(X_train, y_train).", "Score on the test rows: model.predict_proba(X_test)."],
        body: R`_a = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
check(abs(auc - _a) < 0.002, "auc matches your model on the test set.", "auc should be roc_auc_score(y_test, model.predict_proba(X_test)[:, 1]).")
check(0.6 < auc < 0.8, "A realistic score.", "An AUC this far from 0.6 to 0.8 suggests something is off. Did you score on the test set?")
info(f"Test AUC {auc:.3f}. Better than a coin toss (0.5), but modest. Churn is partly unpredictable from this data, and that is a finding too.")`,
        explain: "About 0.68. Useful for ranking who to target first, but far from a crystal ball." }),
      K.code({ id: "t5", skills: ["data-leakage", "model-evaluation"], files: FILES, packages: PK, timeout: 150000, ref: REF, nums: ["auc_leak"], need: ["model_leak"],
        prompt: "<b>A tempting extra column.</b> The data team says <code>cancel_requested_days_ago</code> is available. Add it (blank means they never pressed Cancel, so fill with -1), repeat the split (same settings) and the fit, and record the test AUC as <code>auc_leak</code>. Keep your honest <code>model</code>; put the new one in <code>model_leak</code>.",
        starter: R`X_leak = X.assign(cancel_requested_days_ago=subs["cancel_requested_days_ago"].fillna(-1))
XL_train, XL_test, yL_train, yL_test = train_test_split(X_leak, y, test_size=0.3, random_state=0, stratify=y)
model_leak = RandomForestClassifier(n_estimators=100, min_samples_leaf=5, random_state=0)
model_leak.fit(..., ...)
auc_leak = roc_auc_score(yL_test, model_leak.predict_proba(...)[:, 1])
print(round(auc_leak, 3))
`,
        solution: R`model_leak.fit(XL_train, yL_train)
auc_leak = roc_auc_score(yL_test, model_leak.predict_proba(XL_test)[:, 1])`,
        hints: ["Same as before, but use the XL_ versions of train and test.", "Fit on XL_train, yL_train; predict on XL_test."],
        body: R`check(auc_leak > 0.95, "The score jumped to near-perfect.", "auc_leak should be near 1.0. Fit model_leak on XL_train and score on XL_test.")
info(f"AUC {auc_leak:.3f}. A perfect score from a churn model should make you suspicious, not happy.")`,
        explain: "AUC of 1.0. Something is wrong with the question, not the model." }),
      K.choice({ id: "t6", skills: ["data-leakage"],
        prompt: "Why did the AUC jump to about 1.0 once <code>cancel_requested_days_ago</code> was added?",
        options: [["a", "It is a leak: the value only exists for people who already cancelled, so it contains the answer. It would not be available when you need to predict."], ["b", "Random forests get more accurate with more columns, so it is a real improvement."], ["c", "The test set was too small, so the score is just noise."], ["d", "The model overfit the training data, so it needs a lower max depth."]],
        correct: "a",
        why: { b: "More columns can help, but not to a perfect score. Look at what the column means.", c: "900 rows is not that small, and the score was perfect, not noisy.", d: "Overfitting shows as a gap between train and test scores. This column simply reveals the outcome." },
        explain: "Leakage: a feature that encodes the outcome, or is only known after it. The model was graded on a future it would never see in production. Drop it." }),
      K.code({ id: "t7", skills: ["model-evaluation", "feature-importance"], files: FILES, packages: PK, ref: REF, need: ["importances", "top_features"],
        prompt: "<b>What the honest model relies on.</b> From your honest <code>model</code> (not the leaky one) build <code>importances</code>, a Series of <code>feature_importances_</code> indexed by column name (largest first), and save the names of the top three as the list <code>top_features</code>.",
        starter: R`importances = pd.Series(..., index=X_train.columns).sort_values(ascending=False)
top_features = ...
print(importances.head(5).round(3))
`,
        solution: R`importances = pd.Series(model.feature_importances_, index=X_train.columns).sort_values(ascending=False)
top_features = list(importances.index[:3])`,
        hints: ["model.feature_importances_ holds one number per column.", "list(importances.index[:3]) gives the top three names."],
        body: R`_imp = pd.Series(model.feature_importances_, index=X_train.columns).sort_values(ascending=False)
check(hasattr(importances, 'index') and abs(float(importances.sum()) - 1) < 0.01, "importances is a proper Series that sums to 1.", "importances should be built from model.feature_importances_.")
check(list(importances.index[:3]) == list(_imp.index[:3]), "importances come from your honest model.", "Use the honest model (not model_leak).")
check(list(top_features) == list(_imp.index[:3]), "top_features is right.", "top_features = list(importances.index[:3]).")
info("Top drivers: " + ', '.join(top_features) + ". Importances are spread across many columns, which matches a modest AUC: no single smoking gun.")`,
        explain: "Spend, tenure and recent logins lead, but importance is spread out. Auto-renew matters less than the simple table suggested once other columns are included." }),
      K.memo({ id: "t8", skills: ["data-storytelling", "data-leakage"], minWords: 70,
        prompt: "<b>Deliverable: the note to Tara.</b> In 5–7 sentences: the churn rate and the auto-renew finding, the honest model's AUC and what it means for using it, and why you did <i>not</i> use the near-perfect model.",
        rubric: [["Churn rate about 18%", /17\.?8?\s?%|18\s?%|about 18|eighteen/i], ["Auto-renew finding with digits (about 28% vs 14%)", /auto[- ]?renew[\s\S]{0,160}\d|\d[\s\S]{0,120}auto[- ]?renew/i], ["Honest AUC about 0.68 stated", /0?\.6[5-9]|68\s?%|AUC[^.]{0,40}0?\.6/i], ["Says the honest model is only moderate", /moderate|modest|limited|not (very )?(strong|high|accurate)|partial|rank|prioriti[sz]e|useful but/i], ["Explains the leak (cancel request column / near-perfect score)", /leak|cancel_requested|cancel request|after the fact|already cancel|contains the answer|too good/i], ["Recommends excluding it / using only data known before the outcome", /exclud|drop|not use|didn'?t use|did not use|remove|only (use )?(data|features)|known (at|before)/i]],
        model: "Tara, about 18% of subscribers churn, and those without auto-renew churn at 28% versus 14% for those with it, so auto-renew is a strong lever (though it may also be a symptom). My honest model, graded on 900 held-out subscribers, reaches an AUC of about 0.68: useful for ranking who to target first, but only moderate, so expect plenty of misses. A version using the cancel-request column scored a perfect 1.0, but that column only exists for people who have already pressed Cancel, so it is a leak and I excluded it. Use the 0.68 model, and only data you would know before the customer leaves." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Ask of every column: <i>would I know this at the moment I need the prediction?</i> That single question catches most leakage.</li><li>Turn the model into a decision: pick a threshold using the cost of an offer versus the value of a saved subscriber (you'll do exactly this in the fraud case).</li><li>Check calibration, and re-test on next quarter's data before trusting it.</li></ul>"; }
  });
})();
