/* Case ds-3 · Fraud: From Rules to Model (Level 3: warehouse + notebook + catalog + ticket thread). */
(function () {
  "use strict";
  const AH = window.AH, M = () => AH.LabTools;
  const R = String.raw;
  const FILES = ["transactions.csv", "merchants.csv", "txn_customers.csv", "chargebacks.csv"];
  const TABLES = [
    { name: "transactions", cols: ["txn_id", "customer_id", "merchant_id", "amount", "hour", "txn_country", "new_device", "txn_date"] },
    { name: "merchants", cols: ["merchant_id", "merchant_name", "category", "country"] },
    { name: "customers", cols: ["customer_id", "home_country", "segment", "signup_year"] },
    { name: "chargebacks", cols: ["txn_id", "is_fraud"] }
  ];

  /* Reference data for checkers (built from the CSVs with pandas, independent of the learner's SQL). */
  const REF = R`import pandas as pd, numpy as np
_t = pd.read_csv('transactions.csv'); _m = pd.read_csv('merchants.csv'); _c = pd.read_csv('txn_customers.csv'); _cb = pd.read_csv('chargebacks.csv')
_df = _t.merge(_m[['merchant_id', 'category']], on='merchant_id').merge(_c[['customer_id', 'home_country', 'segment']], on='customer_id').merge(_cb, on='txn_id')
_train = _df[_df['txn_date'] < '2025-09-01']; _test = _df[_df['txn_date'] >= '2025-09-01']
def _rule(d): return ((d['amount'] > 5000) & (d['new_device'] == 1)).values
`;

  AH.registerCase({
    id: "ds-3", files: FILES,
    setup() { return {}; },
    brief() {
      return {
        from: "Dev Malhotra", title: "Head of Risk, Paylane",
        subject: "Our fraud rule is blocking good customers. Can a model do better?",
        body: "<p>Hi,</p><p>Our card-decline rule catches some fraud but support is drowning in angry customers whose genuine payments were declined. I want to know whether a model beats the rule, and <b>what threshold we can actually afford</b> given what mistakes cost us.</p><p>Everything is in the warehouse. Read the ticket thread and the catalog first: there is a trap in the labels, and I would rather you find it than our CFO.</p><p>I need a recommendation I can take to the risk committee on Friday.</p><p>Dev</p>"
      };
    },
    tools() {
      return [
        { id: "ticket", label: "Ticket thread", icon: "✉", render(p) {
          M().html(p, "<h3>Ticket RISK-88 · Fraud decline model</h3>" +
            M().msg("Dev Malhotra", "Mon 10:02", "<p>Current production rule: <b>decline when amount &gt; ₹5,000 AND it is a new device for the customer</b>. It catches some fraud but annoys a lot of good customers.</p>") +
            M().msg("Dev Malhotra", "Mon 10:05", "<p>For the money side, use these: a <b>missed fraud</b> costs us the transaction amount plus <b>₹400</b> in chargeback handling. A <b>false decline</b> costs <b>₹250</b> (support time and lost goodwill).</p>") +
            M().msg("Priya (Data Eng)", "Mon 11:30", "<p>Heads up: chargebacks take up to 30 days to arrive, so labels are only complete <b>through 30 Nov 2025</b>. December transactions are in <code>transactions</code> but have <b>no row in <code>chargebacks</code></b> yet. Do not treat “no row” as “not fraud”.</p>") +
            M().msg("Dev Malhotra", "Mon 11:42", "<p>Also: split by <b>time</b>, not randomly. We deploy into the future, not into a shuffled past. Train on transactions before <b>1 Sep 2025</b>, test on 1 Sep onward.</p>")); } },
        { id: "catalog", label: "Data catalog", icon: "▦", render(p) {
          M().html(p, "<h3>transactions</h3><p>One row per card payment, Jan–Dec 2025 (6,000 rows).</p><table><tr><th>column</th><th>meaning</th></tr><tr><td>txn_id</td><td>unique id</td></tr><tr><td>customer_id</td><td>links to customers</td></tr><tr><td>merchant_id</td><td>links to merchants</td></tr><tr><td>amount</td><td>₹</td></tr><tr><td>hour</td><td>0–23, local time</td></tr><tr><td>txn_country</td><td>country of the transaction</td></tr><tr><td>new_device</td><td>1 if first time this customer used the device</td></tr><tr><td>txn_date</td><td>YYYY-MM-DD (text)</td></tr></table>" +
            "<h3>merchants</h3><p>merchant_id, merchant_name, <b>category</b>, country (the merchant's country, not the customer's).</p>" +
            "<h3>customers</h3><p>customer_id, <b>home_country</b>, <b>segment</b>, signup_year.</p>" +
            "<h3>chargebacks</h3><p>txn_id, is_fraud (1 = confirmed fraud, 0 = no chargeback received). <b>Only complete for txn_date up to 2025-11-30.</b></p>" +
            "<h3>Known issues</h3><ul><li>Recent labels are incomplete (see ticket). Keep only transactions that have a chargebacks row.</li><li>Fraud is rare (about 3–4% of labelled rows), so accuracy is a misleading metric.</li></ul>"); } },
        { id: "warehouse", label: "Warehouse (SQL)", icon: "⛁", render(p) { AH.LabTools.sql(p, TABLES, FILES); } },
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } }
      ];
    },
    tasks: [
      {
        id: "t1", type: "code", skills: ["sql-joins"], files: FILES, timeout: 90000,
        prompt: "<b>1. Build the modelling table in SQL.</b> Join <code>transactions</code> to <code>merchants</code> (for <code>category</code>), <code>customers</code> (for <code>home_country</code> and <code>segment</code>) and <code>chargebacks</code> (for <code>is_fraud</code>). Keep <b>only labelled transactions</b>.",
        starter: R`df = sql("""
SELECT t.txn_id, t.amount, t.hour, t.txn_country, t.new_device, t.txn_date,
       m.category,
       c.home_country, c.segment,
       cb.is_fraud
FROM transactions t
JOIN merchants m    ON ...
JOIN customers c    ON ...
JOIN chargebacks cb ON ...
""")
print(df.shape, "fraud rate:", round(df["is_fraud"].mean(), 4))
`,
        check: REF + R`need('df')
if not check(isinstance(df, pd.DataFrame), "df is a table.", "[[df]] should be the result of sql(...)."):
    stop()
need_cols = ['txn_id', 'amount', 'hour', 'txn_country', 'new_device', 'txn_date', 'category', 'home_country', 'segment', 'is_fraud']
missing = [c for c in need_cols if c not in df.columns]
if not check(not missing, "All required columns are present.", "Missing columns: " + ", ".join(missing)):
    stop()
if len(df) > len(_df):
    check(False, "", f"[[df]] has {len(df)} rows but only {len(_df)} transactions have labels. Did you keep December rows with a LEFT JOIN? Those have no chargeback data yet.")
    stop()
check(len(df) == len(_df), f"{len(df)} labelled transactions.", f"Expected {len(_df)} labelled transactions, you have {len(df)}. Check each join is on the right key, and that you keep only rows that have a chargebacks row.")
check(df['txn_id'].is_unique, "One row per transaction.", "Some transactions appear more than once. Check your join keys (for example merchant_id).")
check(bool(df['is_fraud'].notna().all()) and set(df['is_fraud'].unique()) <= {0, 1}, "Labels are clean (0 or 1).", "is_fraud has gaps. Unlabelled transactions must be excluded, not filled with 0.")
check(df['txn_date'].max() <= '2025-11-30', "No transaction after the label cut-off (30 Nov).", "Transactions after 2025-11-30 are still in the table. Their labels are incomplete.")
check(int(df['is_fraud'].sum()) == int(_df['is_fraud'].sum()), f"{int(df['is_fraud'].sum())} confirmed frauds.", "The number of fraud rows doesn't match. Re-check the joins.")`,
        hints: ["Each JOIN needs an ON: the key that appears in both tables (merchant_id, customer_id, txn_id). A plain JOIN is an inner join, which drops transactions without a match.", "Using an inner join to chargebacks is what removes the December transactions that have no label yet. A LEFT JOIN would keep them with is_fraud empty.", R`<code>JOIN merchants m ON m.merchant_id = t.merchant_id</code><br><code>JOIN customers c ON c.customer_id = t.customer_id</code><br><code>JOIN chargebacks cb ON cb.txn_id = t.txn_id</code>`],
        explain: "5,527 labelled transactions, 195 of them fraud (3.5%). The inner join to chargebacks quietly solved the December label trap."
      },
      {
        id: "t2", type: "code", skills: ["baseline-rules"], files: FILES,
        prompt: "<b>2. Measure the rule you are trying to beat.</b> The rule declines when <code>amount &gt; 5000</code> <b>and</b> <code>new_device == 1</code>. On all of <code>df</code>, what share of what it declines is really fraud (<b>precision</b>), and what share of all fraud does it catch (<b>recall</b>)?",
        starter: R`# production rule: decline when amount > 5000 AND new_device == 1
rule_flag = ...           # True where the rule declines, one value per row of df
rule_precision = ...      # of the declined, the share that were fraud
rule_recall = ...         # of all fraud, the share that was declined
print(round(rule_precision, 3), round(rule_recall, 3))
`,
        check: REF + R`need('df', 'rule_flag', 'rule_precision', 'rule_recall')
f = np.asarray(_ns['rule_flag'])
if not check(f.shape == (len(df),), "rule_flag has one value per row.", "[[rule_flag]] should have one True/False per row of [[df]]."):
    stop()
y = df['is_fraud'].values == 1
f = f.astype(bool)
ep = float((f & y).sum() / max(1, f.sum())); er = float((f & y).sum() / max(1, y.sum()))
check(bool((f == ((df['amount'] > 5000) & (df['new_device'] == 1)).values).all()), "The rule is applied correctly.", "The flags don't match the rule. It needs BOTH conditions at once: (amount > 5000) & (new_device == 1), with brackets.")
check(abs(float(rule_precision) - ep) < 0.002, f"Precision is {ep:.3f}.", "[[rule_precision]] should be (flagged AND fraud) divided by flagged.")
check(abs(float(rule_recall) - er) < 0.002, f"Recall is {er:.3f}.", "[[rule_recall]] should be (flagged AND fraud) divided by all fraud.")
info(f"Roughly {1-ep:.0%} of what the rule declines is genuine customers, and it misses {1-er:.0%} of the fraud.")`,
        hints: ["Combine two conditions with & and put each in brackets: (df['amount'] > 5000) & (df['new_device'] == 1).", "Precision = true positives ÷ flagged. Recall = true positives ÷ all fraud. A true positive is flagged AND fraud.", R`<code>rule_flag = (df["amount"] &gt; 5000) &amp; (df["new_device"] == 1)</code><br><code>tp = (rule_flag &amp; (df["is_fraud"] == 1)).sum()</code><br><code>rule_precision = tp / rule_flag.sum()</code><br><code>rule_recall = tp / df["is_fraud"].sum()</code>`],
        explain: "Precision is around 0.44 and recall about 0.46: more than half of what it declines is genuine, and it misses more than half of the fraud. That is the bar to beat."
      },
      {
        id: "t3", type: "code", skills: ["train-test-discipline"], files: FILES,
        prompt: "<b>3. Split by time.</b> Put transactions before <code>cutoff</code> in <code>train</code> and the rest in <code>test</code>. Dev deploys into the future, so the test months must come after the training months.",
        starter: R`cutoff = "2025-09-01"
train = ...    # txn_date before the cutoff
test = ...     # txn_date on or after the cutoff
print(len(train), len(test), "frauds in test:", int(test["is_fraud"].sum()))
`,
        check: REF + R`need('df', 'train', 'test', 'cutoff')
check(str(cutoff) == '2025-09-01', "Cutoff is 1 Sep 2025.", "Keep cutoff = '2025-09-01' as Dev asked.")
if not check(isinstance(train, pd.DataFrame) and isinstance(test, pd.DataFrame), "train and test are tables.", "[[train]] and [[test]] should be DataFrames filtered from [[df]]."):
    stop()
check(len(train) == len(_train) and len(test) == len(_test), f"Sizes are right: {len(train)} train, {len(test)} test.", f"Expected {len(_train)} train and {len(_test)} test rows. You have {len(train)} and {len(test)}.")
check(train['txn_date'].max() < test['txn_date'].min() if len(train) and len(test) else False, "Every training row is earlier than every test row.", "Training and test dates overlap. Filter with df['txn_date'] < cutoff and df['txn_date'] >= cutoff.")
check(len(set(train['txn_id']) & set(test['txn_id'])) == 0, "No transaction is in both sets.", "Some transactions appear in both train and test.")
info(f"The test months contain {int(test['is_fraud'].sum())} frauds, so results will be noisy: a useful caveat for the committee.")`,
        hints: ["Dates are ISO text (YYYY-MM-DD), so comparing strings compares dates correctly.", "Use boolean filtering: df[df['txn_date'] < cutoff] and df[df['txn_date'] >= cutoff].", R`<code>train = df[df["txn_date"] &lt; cutoff]</code><br><code>test = df[df["txn_date"] &gt;= cutoff]</code>`],
        explain: "3,981 training rows and 1,546 test rows, with 54 frauds in the test months. A shuffled split would have let the model see the future."
      },
      {
        id: "t4", type: "code", skills: ["model-pipeline"], files: FILES, packages: ["scikit-learn"], timeout: 150000,
        prompt: "<b>4. Train a model.</b> Build a pipeline that one-hot encodes the text columns and fits a classifier on <code>train</code> only. Score every row in <code>test</code> with the probability of fraud.",
        starter: R`from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier

cat_cols = ["category", "txn_country", "home_country", "segment"]
num_cols = ["amount", "hour", "new_device"]
features = cat_cols + num_cols

prep = ColumnTransformer([("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols)], remainder="passthrough")
model = Pipeline([("prep", prep), ("clf", ...)])      # choose a classifier

model.fit(..., ...)                                    # learn from the training rows only
scores = model.predict_proba(...)[:, 1]                # fraud probability for each test row
y_test = test["is_fraud"].values

from sklearn.metrics import roc_auc_score, average_precision_score
print("AUC", round(roc_auc_score(y_test, scores), 3), "Average precision", round(average_precision_score(y_test, scores), 3))
`,
        check: REF + R`from sklearn.metrics import roc_auc_score, average_precision_score
need('test', 'features', 'scores', 'y_test')
bad = [c for c in ('is_fraud', 'txn_id', 'txn_date') if c in list(features)]
if not check(not bad, "No leaking or id columns in the features.", "Remove " + ", ".join(bad) + " from [[features]]: the label, ids and dates must not be inputs to the model."):
    stop()
s = np.asarray(scores, dtype=float).ravel()
if not check(len(s) == len(test), f"{len(s)} scores, one per test row.", f"[[scores]] should have one value per test row ({len(test)}). Predict on the test rows, not the training rows."):
    stop()
check(float(s.min()) >= 0 and float(s.max()) <= 1, "Scores are probabilities.", "[[scores]] should be probabilities between 0 and 1: use predict_proba(...)[:, 1].")
yt = test['is_fraud'].values
check(np.array_equal(np.asarray(y_test), yt), "y_test matches the test labels.", "[[y_test]] should be test['is_fraud'].values.")
auc = roc_auc_score(yt, s); ap = average_precision_score(yt, s)
if auc > 0.995:
    check(False, "", f"AUC {auc:.3f} is too good to be true. Look for leakage: is the label in the features, or did you fit on test rows?")
    stop()
check(auc >= 0.90, f"AUC {auc:.3f} (1.0 is perfect, 0.5 is a coin flip).", f"AUC is {auc:.3f}; a sensible model on these features reaches 0.90+. Check the pipeline is fitted on train and scored on test.")
check(ap >= 0.50, f"Average precision {ap:.3f}. For a 3% fraud rate that is strong.", f"Average precision is {ap:.3f}; aim for 0.50+. Try a different classifier or check your encoding.")`,
        hints: ["Pick a classifier such as RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=0) or LogisticRegression(max_iter=2000).", "Fit with model.fit(train[features], train['is_fraud']). Score with model.predict_proba(test[features])[:, 1].", R`<code>model = Pipeline([("prep", prep), ("clf", RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=0))])</code><br><code>model.fit(train[features], train["is_fraud"])</code><br><code>scores = model.predict_proba(test[features])[:, 1]</code>`],
        explain: "AUC around 0.95 and average precision around 0.65, on months the model never saw. Far better than a coin flip, but accuracy metrics alone don't tell Dev what it will cost."
      },
      {
        id: "t5", type: "code", skills: ["threshold-tradeoffs"], files: FILES, packages: ["scikit-learn"],
        prompt: "<b>5. Compare like with like.</b> Measure the rule on the <b>test months only</b>. Then find the model's best precision among thresholds that catch <b>at least as much fraud as the rule does</b>. This is the fair comparison: same recall, so who makes fewer mistakes?",
        starter: R`from sklearn.metrics import precision_recall_curve

rule_test_flag = ...          # the rule applied to the test rows (True = decline)
rule_test_precision = ...
rule_test_recall = ...

precision, recall, thresholds = precision_recall_curve(y_test, scores)
model_precision_at_rule_recall = ...    # best precision among points with recall >= rule_test_recall
print(round(rule_test_precision, 3), round(rule_test_recall, 3), round(model_precision_at_rule_recall, 3))
`,
        check: REF + R`from sklearn.metrics import precision_recall_curve
need('test', 'scores', 'y_test', 'rule_test_flag', 'rule_test_precision', 'rule_test_recall', 'model_precision_at_rule_recall')
yt = test['is_fraud'].values == 1
f = np.asarray(rule_test_flag).astype(bool)
if not check(f.shape == (len(test),), "rule_test_flag has one value per test row.", "[[rule_test_flag]] needs one True/False per row of [[test]]."):
    stop()
ep = float((f & yt).sum() / max(1, f.sum())); er = float((f & yt).sum() / max(1, yt.sum()))
check(bool((f == ((test['amount'] > 5000) & (test['new_device'] == 1)).values).all()), "Rule applied to the test rows.", "Apply the same rule to [[test]]: (test['amount'] > 5000) & (test['new_device'] == 1).")
check(abs(float(rule_test_precision) - ep) < 0.002 and abs(float(rule_test_recall) - er) < 0.002, f"Rule on test: precision {ep:.3f}, recall {er:.3f}.", "The rule's precision and recall on [[test]] don't match. Use true positives ÷ flagged, and ÷ all fraud.")
pr, rc, th = precision_recall_curve(np.asarray(y_test).astype(int), np.asarray(scores, dtype=float))
mask = rc[:-1] >= er - 1e-12
exp = float(pr[:-1][mask].max())
check(abs(float(model_precision_at_rule_recall) - exp) < 0.02, f"Model precision at the rule's recall: {exp:.3f}.", "[[model_precision_at_rule_recall]] doesn't match. Keep only the points where recall >= rule_test_recall, then take the max precision.")
check(exp > ep, f"At the same recall, the model is right {exp:.0%} of the time it declines, versus {ep:.0%} for the rule.", "Your model is no more precise than the rule at equal recall; revisit the model.")`,
        hints: ["Rule on test: flag = (test['amount'] > 5000) & (test['new_device'] == 1), then the same precision and recall formulas as before but on test rows.", "precision and recall from precision_recall_curve have one more entry than thresholds. Use precision[:-1] and recall[:-1] together, with a boolean mask recall[:-1] >= rule_test_recall.", R`<code>rule_test_flag = (test["amount"] &gt; 5000) &amp; (test["new_device"] == 1)</code><br><code>tp = (rule_test_flag &amp; (test["is_fraud"] == 1)).sum()</code><br><code>rule_test_precision = tp / rule_test_flag.sum(); rule_test_recall = tp / test["is_fraud"].sum()</code><br><code>mask = recall[:-1] &gt;= rule_test_recall</code><br><code>model_precision_at_rule_recall = precision[:-1][mask].max()</code>`],
        explain: "At the rule's recall the model is right roughly 70% of the time it declines, versus about 46% for the rule. Same fraud caught, far fewer good customers declined."
      },
      {
        id: "t6", type: "code", skills: ["cost-aware-decisions"], files: FILES, packages: ["scikit-learn"],
        prompt: "<b>6. Pick the threshold the business can afford.</b> Use Dev's costs: a missed fraud costs <b>amount + ₹400</b>, a false decline costs <b>₹250</b>. Compute the total cost on the test months for the rule, then search thresholds for the model and pick the cheapest.",
        starter: R`import numpy as np
MISSED_FEE, FALSE_DECLINE = 400, 250

def total_cost(flagged):
    """flagged: True where we decline. Returns rupees lost on the test months."""
    y = test["is_fraud"].values == 1
    amounts = test["amount"].values
    missed = ...        # fraud we did NOT decline
    false_dec = ...     # genuine transactions we DID decline
    return ...          # sum of (amount + MISSED_FEE) over missed fraud, plus FALSE_DECLINE for each false decline

rule_cost = total_cost(np.asarray(rule_test_flag))

grid = np.linspace(0.01, 0.99, 99)
costs = [total_cost(scores >= g) for g in grid]
best_threshold = ...    # the threshold with the lowest cost
best_cost = ...
print("rule cost", round(rule_cost), "| model cost", round(best_cost), "at threshold", round(best_threshold, 2))
`,
        check: REF + R`need('test', 'scores', 'rule_test_flag', 'rule_cost', 'best_threshold', 'best_cost')
y = test['is_fraud'].values == 1
a = test['amount'].values
s = np.asarray(scores, dtype=float).ravel()
def cost(flag):
    flag = np.asarray(flag).astype(bool)
    missed = (~flag) & y; fd = flag & (~y)
    return float((a[missed] + 400).sum() + 250 * fd.sum())
rc_ref = cost(((test['amount'] > 5000) & (test['new_device'] == 1)).values)
check(abs(float(rule_cost) - rc_ref) < 1.0, f"Rule cost on test: ₹{rc_ref:,.0f}.", "[[rule_cost]] doesn't match. A missed fraud costs amount + 400; a false decline costs 250.")
grid = np.linspace(0.01, 0.99, 99)
costs = [cost(s >= g) for g in grid]
mn = min(costs)
check(abs(cost(s >= float(best_threshold)) - float(best_cost)) < 1.0, "best_cost is the true cost at your best_threshold.", "[[best_cost]] should be the cost at [[best_threshold]]. Recompute total_cost(scores >= best_threshold).")
check(float(best_cost) <= mn * 1.02 + 1, f"Your threshold is within 2% of the cheapest one on the grid (₹{mn:,.0f}).", f"A cheaper threshold exists on the grid (₹{mn:,.0f}). Look for the smallest value in costs.")
check(float(best_cost) < rc_ref, f"The model saves about ₹{rc_ref - float(best_cost):,.0f} ({(1 - float(best_cost) / rc_ref):.0%}) on the test months versus the rule.", "Your best model cost is not below the rule's cost. Check the direction of the comparison and the cost formula.")
info(f"Note the winning threshold is low: missed fraud is far costlier than a false decline, so the model should decline eagerly.")`,
        hints: ["Missed fraud: y & ~flagged. False decline: flagged & ~y. Use numpy boolean arrays and a mask to select amounts.", "Cost = (amounts[missed] + MISSED_FEE).sum() + FALSE_DECLINE * false_dec.sum(). Then np.argmin(costs) finds the cheapest grid point.", R`<code>missed = (~flagged) &amp; y</code><br><code>false_dec = flagged &amp; (~y)</code><br><code>return (amounts[missed] + MISSED_FEE).sum() + FALSE_DECLINE * false_dec.sum()</code><br><code>i = int(np.argmin(costs)); best_threshold = grid[i]; best_cost = costs[i]</code>`],
        explain: "The cheapest threshold is low (around 0.2): missing fraud costs far more than annoying a customer once. The model costs a fraction of what the rule does on the test months."
      },
      {
        id: "t7", type: "memo", skills: ["ds-memo"], minWords: 90, rows: 11,
        prompt: "<b>7. The recommendation for the risk committee.</b> Choose your recommendation, then write 5–8 sentences for Dev: how the model compares with the rule (use your numbers), the threshold and the cost assumptions behind it, the caveats, and what happens next.",
        decision: {
          q: "What do you recommend?",
          options: [
            { id: "a", text: "Run the model in shadow mode beside the rule for two weeks at the cost-optimal threshold, compare real outcomes, then switch if it holds." },
            { id: "b", text: "Replace the rule today. The test results are conclusive." },
            { id: "c", text: "Set the threshold very low so that no fraud is ever missed." },
            { id: "d", text: "Retrain on the December transactions too, since they are the most recent." }
          ],
          correct: () => "a"
        },
        rubric: () => [
          { id: "num", label: "Quantifies the improvement (a saving, precision, recall or cost figure)", test: (t) => /(₹|rs\.?\s?\d|lakh|\d+\s?%|\d+\.\d+)/i.test(t) },
          { id: "thr", label: "States the threshold you chose", test: (t) => /threshold/i.test(t) },
          { id: "cost", label: "Explains the cost assumptions behind it (missed fraud vs false decline)", test: (t) => /(cost|fee|chargeback|false decline)/i.test(t) },
          { id: "lbl", label: "Flags the label delay (chargebacks, December)", test: (t) => /december|chargeback|label|mature|lag|delay/i.test(t) },
          { id: "cav", label: "Names a limitation (small test set, few frauds, drift or uncertainty)", test: (t) => /small|few (frauds|cases)|only \d+|uncertain|limitation|caveat|noisy|drift|risk/i.test(t) },
          { id: "nxt", label: "Proposes a safe rollout (shadow, pilot or monitoring)", test: (t) => /shadow|pilot|monitor|a\/b|canary|gradual|roll ?out/i.test(t) }
        ],
        model: () => "<p><i>Dev, on the September–November test months the model catches the same share of fraud as the current rule but is right about 70% of the time it declines, against roughly 46% for the rule, so far fewer genuine customers are blocked. Using your costs (amount plus ₹400 per missed fraud, ₹250 per false decline) the cheapest threshold is about 0.2 and it cuts total cost by roughly three quarters versus the rule. Three caveats: the test months contain only 54 frauds, so the numbers are noisy; chargeback labels lag by up to 30 days, so I excluded December and the model has never seen the newest fraud patterns; and the costs are estimates, so the threshold should be revisited if they change. I recommend running the model in shadow mode next to the rule for two weeks at this threshold, comparing real outcomes, and only then switching, with weekly monitoring of the decline rate.</i></p>"
      }
    ],
    debrief() {
      return "<p><b>What a lead data scientist would do next:</b></p><ul><li>Re-estimate the cost assumptions with finance. The best threshold moves when the fee or the goodwill cost changes.</li><li>Use calibration: check that a score of 0.2 really means about a 20% chance of fraud before anyone writes policy around it.</li><li>Plan for drift: fraud tactics change, so monitor the decline rate and the fraud rate by week and retrain on schedule.</li><li>Report uncertainty: with 54 frauds in the test window, a confidence interval around the saving is worth more than a single number.</li></ul>";
    }
  });
})();
