/* Case ds-3b · Ticket Triage (Level 3, text classification, imbalance, operating points). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["tickets.csv"];
  const PK = ["scikit-learn"];
  const REF = R`import pandas as pd, numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_recall_curve, roc_auc_score
_t = pd.read_csv('tickets.csv'); _tr = _t[_t['created'] < '2025-09-01']; _te = _t[_t['created'] >= '2025-09-01']
_v = TfidfVectorizer(ngram_range=(1, 2), min_df=2); _Xa = _v.fit_transform(_tr['text']); _Xb = _v.transform(_te['text'])
_c = LogisticRegression(max_iter=1000).fit(_Xa, _tr['category']); _pred = _c.predict(_Xb)
_u = LogisticRegression(max_iter=1000, class_weight='balanced').fit(_Xa, _tr['urgent']); _s = _u.predict_proba(_Xb)[:, 1]
_URG = ['urgent', 'immediately', 'chargeback', 'legal notice', 'asap']
_rule = _te['text'].apply(lambda s: any(w in s for w in _URG))
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-3b", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Sana Qureshi", title: "Head of Support, StreamNest",
        subject: "Can a model sort our tickets? Two jobs, one of them critical.",
        body: "<p>Hi,</p><p>We get hundreds of support tickets a week. Today, agents read each one and route it to Billing, Delivery, Product or Account. That is slow. I'd like a model to do the routing.</p><p>Second, and more important: about 1 in 13 tickets is <b>urgent</b> (legal threats, chargebacks, VIPs). An urgent ticket that sits in the queue can cost us a customer or a fine. Right now a keyword rule (\"urgent\", \"chargeback\", ...) catches some of them. Can a model do better?</p><p>Sana</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "notes", label: "Ops notes", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>tickets.csv (2,400 tickets, Jan to Nov 2025)</h3><p>ticket_id, created, <b>text</b> (the customer's message, anonymised), <b>category</b> (routing label assigned by agents), <b>urgent</b> (1 if escalated).</p><h3>Costs, from Sana</h3><ul><li>An urgent ticket missed for a day: roughly a lost customer or a regulator letter.</li><li>A false alarm: an agent reads a ticket they would have read anyway. Cheap, but a queue that is mostly false alarms gets ignored.</li></ul><p class='muted'>We will train on the older tickets and test on the most recent ones, because that is how it will be used.</p>"); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["class-imbalance", "descriptive-stats"], files: FILES, packages: PK, ref: REF, nums: ["urgent_rate", "baseline_acc"], need: ["cat_share"],
        prompt: "<b>Know the base rates.</b> Save <code>cat_share</code> (share of tickets in each category, largest first), <code>urgent_rate</code> (share that are urgent) and <code>baseline_acc</code>: the accuracy you would get by always guessing the most common category.",
        starter: R`import pandas as pd, numpy as np
tk = pd.read_csv("tickets.csv")
cat_share = tk["category"].value_counts(...)
urgent_rate = ...
baseline_acc = ...
print(cat_share.round(3).to_dict(), round(urgent_rate, 3), round(baseline_acc, 3))
`,
        solution: R`cat_share = tk["category"].value_counts(normalize=True)
urgent_rate = tk["urgent"].mean()
baseline_acc = cat_share.iloc[0]`,
        hints: ["value_counts(normalize=True) returns shares instead of counts.", "The always-guess-the-biggest accuracy is the biggest share: cat_share.iloc[0]."],
        body: R`check(abs(urgent_rate - _t['urgent'].mean()) < 0.002, "urgent_rate is right.", "urgent_rate = tk['urgent'].mean().")
check(hasattr(cat_share, 'iloc') and abs(float(cat_share.sum()) - 1) < 0.01, "cat_share sums to 1.", "Use value_counts(normalize=True).")
check(abs(baseline_acc - _t['category'].value_counts(normalize=True).iloc[0]) < 0.005, "baseline_acc is right.", "baseline_acc is the largest category share.")
info(f"Guessing the top category is right {baseline_acc*100:.0f}% of the time, and only {urgent_rate*100:.1f}% of tickets are urgent. A model that says 'never urgent' would be 93% accurate and useless.")`,
        explain: "31% for the top category; 7.4% urgent. A 'never urgent' model scores 92.6% accuracy and catches nothing, which is why accuracy is the wrong yardstick for the urgent problem." }),
      K.code({ id: "t2", skills: ["text-classification", "model-pipeline"], files: FILES, packages: PK, timeout: 120000, ref: REF, nums: ["acc"], need: ["train", "test", "clf"],
        prompt: "<b>Job 1: routing.</b> Split by time: tickets created before <code>2025-09-01</code> train, the rest test. Turn text into <b>TF-IDF</b> features (fit on train only!), fit a logistic regression for <code>category</code>, and record test accuracy as <code>acc</code>.",
        starter: R`from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
train = tk[tk["created"] < "2025-09-01"]
test = tk[tk["created"] >= "2025-09-01"]
vec = TfidfVectorizer(ngram_range=(1, 2), min_df=2)
X_train = vec.fit_transform(train["text"])
X_test = vec.transform(...)
clf = LogisticRegression(max_iter=1000).fit(X_train, train["category"])
pred = clf.predict(X_test)
acc = ...
print(len(train), len(test), round(acc, 3))
`,
        solution: R`X_test = vec.transform(test["text"])
acc = (pred == test["category"]).mean()`,
        hints: ["Use transform (not fit_transform) on the test text, so nothing leaks from test.", "acc = (pred == test['category']).mean()."],
        body: R`check(len(train) == len(_tr) and len(test) == len(_te), "Time split is right (1,768 / 632).", "Split on created < '2025-09-01'.")
check(abs(acc - (_pred == _te['category']).mean()) < 0.01, "acc is right.", "acc = (pred == test['category']).mean().")
info(f"Routing accuracy {acc*100:.1f}% on the newest tickets, against a {_t['category'].value_counts(normalize=True).iloc[0]*100:.0f}% guessing baseline. Routing is the easy job.")`,
        explain: "About 97% on tickets the model has never seen. Routing words (refund, courier, password) are strong signals." }),
      K.code({ id: "t3", skills: ["model-evaluation", "text-classification"], files: FILES, packages: PK, ref: REF, need: ["recall_by_cat", "weakest_cat"],
        prompt: "<b>Where does routing fail?</b> Overall accuracy hides weak spots. Compute <code>recall_by_cat</code>: for each true category, the share of its test tickets routed correctly (lowest first), and <code>weakest_cat</code>.",
        starter: R`ok = (pred == test["category"])
recall_by_cat = ok.groupby(...).mean().sort_values()
weakest_cat = ...
print(recall_by_cat.round(3))
`,
        solution: R`recall_by_cat = ok.groupby(test["category"]).mean().sort_values()
weakest_cat = recall_by_cat.index[0]`,
        hints: ["Group the correct/incorrect flags by the true category: ok.groupby(test['category']).", "weakest_cat = recall_by_cat.index[0]."],
        body: R`_rc = (_pred == _te['category']).groupby(_te['category']).mean().sort_values()
check(hasattr(recall_by_cat, 'index') and len(recall_by_cat) == 4, "recall_by_cat has 4 categories.", "Group by test['category'].")
check(str(weakest_cat) == _rc.index[0], "weakest_cat is right.", "weakest_cat is recall_by_cat.index[0].")
info(f"Weakest: {weakest_cat} at {_rc.iloc[0]*100:.0f}%. Some tickets mention two topics, which is where routing slips.")`,
        explain: "Product (about 95%) and Delivery (96%) are weakest; tickets that mention two topics are the culprits." }),
      K.code({ id: "t4", skills: ["class-imbalance", "model-evaluation"], files: FILES, packages: PK, ref: REF, nums: ["rule_precision", "rule_recall"], need: ["rule_flag"],
        prompt: "<b>Job 2: urgent tickets. Start with today's rule.</b> The current rule flags a ticket if its text contains any of these words: <code>urgent, immediately, chargeback, legal notice, asap</code>. On the <b>test</b> set, compute <code>rule_flag</code> (True/False per ticket), <code>rule_precision</code> (of the flagged, the share truly urgent) and <code>rule_recall</code> (of the truly urgent, the share flagged).",
        starter: R`words = ["urgent", "immediately", "chargeback", "legal notice", "asap"]
rule_flag = test["text"].apply(lambda s: any(w in s for w in words))
tp = (rule_flag & (test["urgent"] == 1)).sum()
rule_precision = ...
rule_recall = ...
print(round(rule_precision, 3), round(rule_recall, 3))
`,
        solution: R`rule_precision = tp / rule_flag.sum()
rule_recall = tp / test["urgent"].sum()`,
        hints: ["Precision = true positives / everything flagged.", "Recall = true positives / everything that is really urgent."],
        body: R`_tp = (_rule & (_te['urgent'] == 1)).sum()
check(abs(rule_precision - _tp / _rule.sum()) < 0.01, "rule_precision is right.", "rule_precision = tp / rule_flag.sum().")
check(abs(rule_recall - _tp / _te['urgent'].sum()) < 0.01, "rule_recall is right.", "rule_recall = tp / test['urgent'].sum().")
info(f"The rule is right {rule_precision*100:.0f}% of the time when it fires, but it catches only {rule_recall*100:.0f}% of urgent tickets. Almost half slip through.")`,
        explain: "Precision 72%, recall 54%. Many urgent customers write angrily without using the magic words." }),
      K.code({ id: "t5", skills: ["class-imbalance", "text-classification"], files: FILES, packages: PK, timeout: 120000, ref: REF, nums: ["urgent_auc"], need: ["scores"],
        prompt: "<b>A model for urgency.</b> Train a logistic regression on the same TF-IDF features for the <code>urgent</code> label. Because urgent tickets are rare, pass <code>class_weight=\"balanced\"</code> so the model does not ignore them. Save the test probabilities as <code>scores</code> and their AUC as <code>urgent_auc</code>.",
        starter: R`from sklearn.metrics import roc_auc_score
urg_clf = LogisticRegression(max_iter=1000, class_weight=...).fit(X_train, train["urgent"])
scores = urg_clf.predict_proba(X_test)[:, 1]
urgent_auc = ...
print(round(urgent_auc, 3))
`,
        solution: R`urg_clf = LogisticRegression(max_iter=1000, class_weight="balanced").fit(X_train, train["urgent"])
urgent_auc = roc_auc_score(test["urgent"], scores)`,
        hints: ["class_weight='balanced' up-weights the rare class.", "roc_auc_score(test['urgent'], scores)."],
        body: R`check(len(scores) == len(_te), "scores has one value per test ticket.", "scores = urg_clf.predict_proba(X_test)[:, 1].")
_a = roc_auc_score(_te['urgent'], _s)
check(abs(urgent_auc - _a) < 0.02, "urgent_auc matches the reference model.", "Fit with class_weight='balanced' on X_train and score X_test.")
info(f"AUC {urgent_auc:.3f}: the model ranks urgent tickets well above others. Now the real question is where to draw the line.")`,
        explain: "The model separates urgent from normal tickets well, and it sees signals beyond the five magic words." }),
      K.code({ id: "t6", skills: ["threshold-tradeoffs", "class-imbalance"], files: FILES, packages: PK, ref: REF, nums: ["model_precision_at_90", "n_flagged_at_90"],
        prompt: "<b>Choose an operating point.</b> Sana wants to catch at least <b>90%</b> of urgent tickets. Using <code>precision_recall_curve</code>, find the best precision you can get while keeping recall at 90% or more (<code>model_precision_at_90</code>), and how many of the 632 test tickets the model would flag at that point (<code>n_flagged_at_90</code>).",
        starter: R`from sklearn.metrics import precision_recall_curve
precision, recall, thresholds = precision_recall_curve(test["urgent"], scores)
mask = recall[:-1] >= ...
model_precision_at_90 = precision[:-1][mask].max()
thr = thresholds[mask][precision[:-1][mask].argmax()]
n_flagged_at_90 = ...     # how many test tickets have score >= thr
print(round(model_precision_at_90, 3), n_flagged_at_90)
`,
        solution: R`mask = recall[:-1] >= 0.90
n_flagged_at_90 = int((scores >= thr).sum())`,
        hints: ["0.90 as a fraction.", "(scores >= thr).sum() counts the flagged tickets."],
        body: R`_pr, _rc, _th = precision_recall_curve(_te['urgent'], _s); _m = _rc[:-1] >= 0.9
_bp = _pr[:-1][_m].max(); _thr = _th[_m][_pr[:-1][_m].argmax()]; _n = int((_s >= _thr).sum())
check(abs(model_precision_at_90 - _bp) < 0.06, "model_precision_at_90 is right.", "Keep only points where recall is at least 0.90 and take the best precision.")
check(abs(int(n_flagged_at_90) - _n) < 0.15 * _n + 3, "n_flagged_at_90 is right.", "n_flagged_at_90 = (scores >= thr).sum().")
info(f"To catch 90% of urgent tickets the model flags about {int(n_flagged_at_90)} of 632 tickets, and only {model_precision_at_90*100:.0f}% of those are truly urgent. The rule cannot reach 90% recall at any setting: it tops out at {_te['urgent'].sum() and (_rule & (_te['urgent']==1)).sum()/_te['urgent'].sum()*100:.0f}%.")`,
        explain: "Catching 90% costs precision of about 56%: about 84 flagged tickets, roughly 47 truly urgent. It is the price of recall." }),
      K.choice({ id: "t7", skills: ["threshold-tradeoffs", "decision-making"],
        prompt: "What should Sana deploy for urgent tickets?",
        options: [["a", "The model at the 90%-recall setting, with urgent flags going to a fast-review queue. Agents will see some false alarms, which is the cheap mistake. Keep the keyword rule as a safety net and monitor the queue."], ["b", "Keep the keyword rule: it is right 72% of the time when it fires, which beats the model's 56%."], ["c", "Use the model at its default 0.5 cut-off, since that is the standard setting."], ["d", "Use whichever has the higher accuracy, since accuracy measures the whole model."]],
        correct: "a",
        why: { b: "Precision alone ignores the cost of misses. The rule lets almost half of urgent tickets through, and a missed ticket is the expensive mistake.", c: "0.5 is a default, not a decision. Choose the threshold from the costs: here, a missed urgent ticket costs far more than a false alarm.", d: "With 93% of tickets non-urgent, almost any model has high accuracy, including one that never flags anything." },
        explain: "Match the operating point to the cost of each error. Here misses are far worse than false alarms, so favour recall, and make false alarms cheap to handle." }),
      K.memo({ id: "t8", skills: ["data-storytelling", "threshold-tradeoffs"], minWords: 65,
        prompt: "<b>Deliverable: the note to Sana.</b> In 5–7 sentences cover both jobs: routing accuracy, what today's rule misses, what the model achieves and at what price, and your recommendation.",
        rubric: [["Routing accuracy about 97% stated", /9[67]\.?\d?\s?%|97\s?%|0\.97/], ["Rule catches only about 54% of urgent", /54\s?%|about half|only half|[Rr]ecall[^.]{0,40}0?\.5|catches? (just |only )?(about )?(half|54)/i], ["Model reaches about 90% recall", /90\s?%|ninety/i], ["States the price (about 56% precision / false alarms / ~80 flagged)", /56\s?%|precision|false (alarm|positive)|about (80|eighty)|\b(7\d|8\d)\b[^.]{0,40}(flag|ticket)/i], ["Recommends deploying with fast-review queue / safety net / monitoring", /queue|review|safety net|monitor|alongside|keep the rule|human/i]],
        model: "Sana, a text model routes tickets with about 97% accuracy on the newest tickets (guessing would give 31%), so routing can be automated with spot checks. Urgency is the harder job: today's keyword rule is right 72% of the time when it fires, but it catches only 54% of urgent tickets. The model can catch 90%, but at that setting only about 56% of what it flags is truly urgent, roughly 80 tickets flagged out of 632. Because a missed urgent ticket is much costlier than a false alarm, I recommend the model at the 90% setting feeding a fast-review queue, keeping the keyword rule as a safety net, and monitoring how many flags agents confirm." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Read a sample of the errors. The misses teach you more than the score does.</li><li>Re-check the threshold monthly: language changes and so does the urgent rate.</li><li>Add non-text signals (customer value, repeat contact) before reaching for a heavier language model.</li></ul>"; }
  });
})();
