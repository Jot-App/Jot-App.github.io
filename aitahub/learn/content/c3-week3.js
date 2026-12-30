/* WEEK 3 */
const P4 = String.raw;

/* shared setup snippet for the fraud-model sessions */
const W3_SETUP = P4`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score, f1_score

data = pd.read_csv('transactions_enriched.csv').merge(pd.read_csv('txn_labels.csv'), on='txn_id')
data['foreign'] = (data['txn_country'] != data['home_country']).astype(int)
data['night'] = (data['hour'] < 6).astype(int)

features = ['amount', 'hour', 'new_device', 'foreign', 'night', 'merchant_category']
X = pd.get_dummies(data[features], columns=['merchant_category'], dtype=int)
y = data['is_fraud']
`;

/* ------------------------------------------------------------------ 3.1 */
COURSE.add({
  id: "3.1", week: 3, type: "theory", title: "From rules to learning: how models work", minutes: 25,
  packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
  objectives: [
    "Explain what a machine-learning model is, and how it differs from a hand-written rule",
    "Describe features, labels, training and prediction",
    "Explain why data is split into train and test sets, and what data leakage is",
    "Explain how logistic regression turns features into a probability"
  ],
  blocks: [
    { t: "h", text: "A rule you didn't have to write" },
    { t: "p", html: "Last week you wrote a fraud rule by studying labelled examples, spotting patterns and encoding them by hand. <strong>Machine learning automates that step.</strong> You supply examples with the right answers; an algorithm searches for the pattern; and the result, a <strong>model</strong>, can then make predictions on new cases." },
    { t: "table", head: ["Term", "Meaning", "In our fraud data"], rows: [
      ["<strong>Features</strong> (X)", "The input columns the model sees", "amount, hour, new_device, foreign, night, merchant category"],
      ["<strong>Label / target</strong> (y)", "The answer we want to predict", "<code>is_fraud</code> (0 or 1)"],
      ["<strong>Training</strong>", "Letting the algorithm fit itself to examples with known answers", "<code>model.fit(X_train, y_train)</code>"],
      ["<strong>Prediction</strong>", "Using the trained model on new rows", "<code>model.predict(X_test)</code>"]
    ] },
    { t: "callout", kind: "note", title: "Supervised learning", html: "Learning from examples that come with correct answers is called <strong>supervised learning</strong>. Predicting a category (fraud / not fraud, churn / stay) is <strong>classification</strong>; predicting a number (next month's sales) is <strong>regression</strong>." },

    { t: "h", text: "The most important habit: train/test split" },
    { t: "p", html: "A model can score perfectly on data it has already seen simply by memorising it. What matters is performance on <em>new</em> data. So before training, set aside a portion that the model never sees until the end:" },
    { t: "ul", items: [
      "<strong>Training set</strong> (typically 70 to 80%): the model learns from this.",
      "<strong>Test set</strong> (20 to 30%): the model is scored on this, once, at the end. It stands in for the future."
    ] },
    { t: "p", html: "Because fraud is rare, we also use <strong>stratified</strong> splitting (<code>stratify=y</code>), which keeps the fraud share the same in both parts. Otherwise a test set might get by chance almost no fraud at all." },
    { t: "code", code: P4`from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.3,       # 30% held out for testing
    stratify=y,          # keep the fraud share equal in both parts
    random_state=42      # makes the shuffle repeatable
)` },
    { t: "callout", kind: "warn", title: "Overfitting", html: "A model that is too closely tailored to its training data (it has learned the noise, not just the pattern) is <strong>overfit</strong>: great on training data, disappointing on test data. A big gap between the two scores is the warning sign." },

    { t: "h", text: "Data leakage: the silent score-inflator" },
    { t: "p", html: "<strong>Data leakage</strong> is when information that wouldn't be available at prediction time sneaks into the features. The model looks brilliant in testing and fails in the real world. Classic examples:" },
    { t: "ul", items: [
      "Including the <strong>label itself</strong> (or something derived from it) as a feature.",
      "Including an <strong>ID</strong> column. IDs can hide patterns such as “fraud IDs were issued in a batch”.",
      "Building features using <strong>information from the future</strong> (for example, using next month's orders to predict who will churn next month).",
      "Learning from the <strong>test set</strong> (for example, scaling using the mean of all the data, test rows included)."
    ] },
    { t: "callout", kind: "tip", title: "The smell test", html: "If a model's score looks <strong>too good to be true</strong> (say 99% on a hard problem), suspect leakage first. You'll meet exactly this in Session 3.4." },
    { t: "quiz", id: "q1", q: "You're building a model to predict which customers will cancel <em>next month</em>. Which feature would leak the future?",
      options: ["Number of orders last quarter", "Customer's age", "Number of support calls <em>next month</em>", "Months since signup"], answer: 2,
      why: "Next month's calls aren't known when you make the prediction. They'd also be caused by the thing you're predicting. Always ask: <em>would I have this at prediction time?</em>", hint: "Which one isn't available yet?" },

    { t: "h", text: "Start with a baseline" },
    { t: "p", html: "Before trying anything clever, compare against something simple. Last week's rule is your <strong>baseline</strong>; a model is only worth its complexity if it beats it on the same test data. Baselines keep you honest: a fancy model that barely beats a one-line rule rarely justifies itself." },

    { t: "h", text: "Logistic regression: a first model" },
    { t: "p", html: "Despite the name, <strong>logistic regression</strong> is a classifier. It's the workhorse of the field because it's fast, reliable and <em>explainable</em>. Here's the idea in three steps:" },
    { t: "steps", items: [
      { title: "Weigh the features", html: "It computes a score = (weight₁ × feature₁) + (weight₂ × feature₂) + … The weights are what training learns: a big positive weight on <code>new_device</code> means “a new device pushes the score towards fraud”." },
      { title: "Squash to a probability", html: "The score is passed through an S-shaped “sigmoid” function that converts any number into a value between 0 and 1, interpretable as a <strong>probability of fraud</strong>." },
      { title: "Apply a threshold", html: "Convert the probability into a decision: flag it if the probability is at least the <strong>threshold</strong> (default 0.5). Moving the threshold trades precision against recall, which you'll explore in Session 3.3." }
    ] },
    { t: "callout", kind: "note", title: "Scale your features", html: "Logistic regression learns better when numeric features are on similar scales (an <code>amount</code> of 20,000 next to an <code>hour</code> of 3 confuses it). A <code>StandardScaler</code> rescales each column to mean 0 and spread 1. We bundle it with the model in a <strong>pipeline</strong> so the scaler is only ever fitted on training data (avoiding the leakage mentioned above)." },
    { t: "code", code: P4`from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)            # learn the weights
pred = model.predict(X_test)           # 0 / 1 decisions
prob = model.predict_proba(X_test)[:, 1]   # probability of fraud` },
    { t: "p", html: "Here's the whole thing on a toy example, so you can see the moving parts before you apply them to the real data:" },
    { t: "try", id: "t1", title: "A tiny model, end to end", packages: ["scikit-learn"],
      code: P4`import pandas as pd
from sklearn.linear_model import LogisticRegression

# Hours of study vs pass (1) / fail (0)
df = pd.DataFrame({"hours": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                   "passed": [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]})

model = LogisticRegression().fit(df[["hours"]], df["passed"])

new = pd.DataFrame({"hours": [2, 5, 8]})
print("Probability of passing:")
for h, p in zip(new["hours"], model.predict_proba(new)[:, 1]):
    print(f"  {h} hours of study -> {p:.0%}")` },
    { t: "quiz", id: "q2", q: "Why do we score a model on the <strong>test</strong> set instead of the training set?",
      options: ["The test set is bigger", "The model has already seen the training rows, so its score there is overly optimistic", "Training data is always dirty", "It makes the model train faster"], answer: 1,
      why: "A model can memorise its training data. Only data it hasn't seen shows how it will behave on future cases.", hint: "Which data stands in for the future?" },
    { t: "quiz", id: "q3", q: "A model scores 99.8% accuracy on a hard prediction problem. Your first reaction should be…",
      options: ["Ship it", "Celebrate", "Suspect data leakage and investigate", "Train it for longer"], answer: 2,
      why: "Real-world problems are rarely that easy. Suspiciously perfect results usually mean the answer leaked into the features.", hint: "Too good to be true?" },
    { t: "takeaways", items: [
      "A model <strong>learns a rule from labelled examples</strong>: features in, prediction out.",
      "Always <strong>split</strong> into train and test, and use <code>stratify</code> for rare classes.",
      "<strong>Leakage</strong> (IDs, labels, the future, the test set) inflates scores. Suspicious results deserve suspicion.",
      "Compare against a <strong>baseline</strong> before celebrating.",
      "Logistic regression outputs a <strong>probability</strong>; a <strong>threshold</strong> turns it into a decision."
    ] }
  ]
});

/* ------------------------------------------------------------------ 3.2 */
COURSE.add({
  id: "3.2", week: 3, type: "skill", title: "Your first model with scikit-learn", minutes: 45,
  packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
  objectives: [
    "Prepare features (one-hot encoding) and avoid leaking IDs and labels",
    "Do a stratified train/test split",
    "Fit a logistic-regression pipeline and predict on the test set",
    "Evaluate with precision, recall and F1 and compare with the rule baseline"
  ],
  blocks: [
    { t: "p", html: "Same 6,000 transactions as Week 2, but this time the computer finds the pattern. Four steps: <strong>prepare → split → fit → evaluate</strong>." },
    { t: "h", text: "Step 1: prepare the features" },
    { t: "p", html: "Models need numbers. The <code>merchant_category</code> column is text, so we <strong>one-hot encode</strong> it: one 0/1 column per category (<code>pd.get_dummies</code>). We also build the two signals from last week, <code>foreign</code> and <code>night</code>, and keep <strong>only</strong> real predictive columns: <code>txn_id</code>, <code>customer_id</code> and <code>is_fraud</code> must <em>not</em> be features." },
    { t: "try", id: "t1", title: "Build X and y", packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
      code: W3_SETUP + P4`
print("Feature matrix:", X.shape)
print("Fraud rate:", round(y.mean(), 3))
X.head()` },
    { t: "callout", kind: "warn", title: "Leakage check", html: "Look at the columns of <code>X</code>. There's no <code>txn_id</code>, no <code>customer_id</code>, and certainly no <code>is_fraud</code>. If any of those were in <code>X</code>, the score would be meaningless." },

    { t: "ex", id: "e1", title: "Split the data", files: ["transactions_enriched.csv", "txn_labels.csv"], packages: ["scikit-learn"],
      prompt: "<p>Using <code>train_test_split</code>, create <code>X_train, X_test, y_train, y_test</code> with a <strong>30% test set</strong>, <strong>stratified</strong> on <code>y</code>, and <code>random_state=42</code>.</p>",
      starter: W3_SETUP + P4`
X_train, X_test, y_train, y_test = ...

print(len(X_train), 'training rows,', len(X_test), 'test rows')`,
      check: P4`need('X_train','X_test','y_train','y_test','X')
if not check(len(X_train) + len(X_test) == len(X), "Train + test cover all rows.", "Train and test together should contain every row of X."):
    stop()
check(len(X_test) == round(0.3 * len(X)), f"Test set has {len(X_test)} rows (30%).", f"Test set should be 30% of the rows (1800); you have {len(X_test)}. Use test_size=0.3.")
rt, ro = y_train.mean(), y_test.mean()
check(abs(rt - ro) < 0.004, f"Stratified: fraud share is {rt:.1%} in train and {ro:.1%} in test.", f"Fraud share differs between train ({rt:.1%}) and test ({ro:.1%}). Add stratify=y.")
bad = [c for c in X_train.columns if c in ('txn_id','customer_id','is_fraud')]
check(not bad, "No ID or label columns among the features.", f"These columns must not be features: {bad}.")
check(len(set(X_train.index) & set(X_test.index)) == 0, "No row is in both sets.", "Some rows appear in both train and test.")`,
      hints: ["<code>train_test_split(X, y, test_size=0.3, ...)</code> returns four things, in the order X_train, X_test, y_train, y_test.", "Add <code>stratify=y, random_state=42</code>."],
      solution: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)

print(len(X_train), 'training rows,', len(X_test), 'test rows')` },

    { t: "h", text: "Step 2 and 3: fit and evaluate" },
    { t: "p", html: "A pipeline chains the scaler and the classifier into one object. <code>.fit()</code> learns, <code>.predict()</code> decides. The three metrics come from <code>sklearn.metrics</code>: <code>precision_score(y_true, y_pred)</code>, <code>recall_score(...)</code>, <code>f1_score(...)</code>." },
    { t: "ex", id: "e2", title: "Fit a logistic-regression pipeline", timeout: 60000, files: ["transactions_enriched.csv", "txn_labels.csv"], packages: ["scikit-learn"],
      prompt: "<p>Create <code>model</code> as a pipeline of <code>StandardScaler()</code> followed by <code>LogisticRegression()</code>, fit it on the training data, and store the test predictions in <code>pred</code>. <strong>To pass:</strong> F1 ≥ 0.60 on the test set. (Last week's rule scored about 0.60 on comparable data.)</p>",
      starter: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)

model = ...                    # make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)

pred = model.predict(X_test)
print('precision', round(precision_score(y_test, pred), 2))
print('recall   ', round(recall_score(y_test, pred), 2))
print('F1       ', round(f1_score(y_test, pred), 2))`,
      check: P4`need('model','X_test','y_test')
from sklearn.metrics import precision_score, recall_score, f1_score
try:
    p = model.predict(X_test)
except Exception as e:
    check(False, "", f"The model can't predict yet: {str(e)[:120]}. Did you call model.fit(X_train, y_train)?")
    stop()
pr, rc, f1 = precision_score(y_test, p, zero_division=0), recall_score(y_test, p, zero_division=0), f1_score(y_test, p, zero_division=0)
info(f"Test scores: precision {pr:.2f}, recall {rc:.2f}, F1 {f1:.2f}")
check(f1 >= 0.60, f"F1 {f1:.2f} beats the 0.60 bar.", f"F1 {f1:.2f} is below 0.60. Make sure you used StandardScaler and fitted on the training data.")`,
      hints: ["<code>from sklearn.pipeline import make_pipeline</code> is already imported.", "<code>model = make_pipeline(StandardScaler(), LogisticRegression())</code>"],
      solution: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)

pred = model.predict(X_test)
print('precision', round(precision_score(y_test, pred), 2))
print('recall   ', round(recall_score(y_test, pred), 2))
print('F1       ', round(f1_score(y_test, pred), 2))` },
    { t: "p", html: "Notice the shape of the result: the model is very <em>precise</em> (when it flags, it's nearly always right) but its <em>recall</em> is lower: it misses some fraud. Why? At the default threshold of 0.5 it only flags a transaction when it's more than 50% sure. In rare-event problems that's often too cautious. That's the subject of Session 3.3." },

    { t: "h", text: "What did it learn?" },
    { t: "p", html: "A big advantage of logistic regression is that you can read its weights. A positive weight pushes towards fraud; a negative one away from it (features are scaled, so weights are comparable)." },
    { t: "try", id: "t2", title: "Inspect the learned weights", packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
      code: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)

weights = pd.Series(model[-1].coef_[0], index=X.columns).sort_values(ascending=False)
print(weights.round(2).to_string())` },
    { t: "quiz", id: "q1", q: "The weights print-out shows <code>new_device</code> with a large positive weight. What does that mean?",
      options: ["A new device <em>causes</em> fraud", "Transactions from a new device are scored as more likely to be fraud, all else equal", "New devices are always fraudulent", "The feature should be removed"], answer: 1,
      why: "A positive weight means the feature raises the model's fraud probability. It describes an association in the data, not a proven cause, and it's not an absolute rule.", hint: "Association, not causation." },
    { t: "quiz", id: "q2", q: "Your model scores F1 = 0.71 on the training set but 0.45 on the test set. This suggests…",
      options: ["Underfitting", "Overfitting", "Perfect generalisation", "A typo in the data"], answer: 1,
      why: "A big drop from train to test means the model has fitted quirks of the training rows that don't hold for new ones.", hint: "Great on seen data, worse on unseen data." },
    { t: "takeaways", items: [
      "Workflow: <strong>prepare → split → fit → evaluate</strong>.",
      "One-hot encode text categories; drop IDs and labels from the features.",
      "Fit on training data only; judge on test data.",
      "Check the weights to see what the model relies on."
    ] }
  ]
});

/* ------------------------------------------------------------------ 3.3 */
COURSE.add({
  id: "3.3", week: 3, type: "sandbox", title: "Threshold tuning: choosing your trade-off", minutes: 40,
  packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
  objectives: [
    "Get probabilities from a model and apply your own threshold",
    "See how threshold moves precision and recall in opposite directions",
    "Choose a threshold to meet a business requirement",
    "Compare the model with the Week 2 rule on the same test rows"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The scenario", html: "<p>The fraud team likes your model, but says: <em>“We catch too little fraud. Get us <strong>at least 65% of it</strong>, but keep at least <strong>65% of our flags genuine</strong> or the reviewers will revolt.”</em></p><p>The model gives a probability for each transaction; <strong>you choose the cut-off</strong> above which a transaction is flagged.</p>" },
    { t: "p", html: "A classifier doesn't really output “fraud / not fraud”. Underneath, <code>predict_proba</code> gives each row a fraud probability, and <code>.predict()</code> just applies the default cut-off of 0.5. Lower the cut-off and you flag more (recall rises, precision falls); raise it and you flag less." },
    { t: "try", id: "t1", title: "Probabilities and the threshold explorer", packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
      code: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)

scores = model.predict_proba(X_test)[:, 1]     # P(fraud) for each test row
print("Five test transactions:")
print(pd.DataFrame({"P(fraud)": scores[:5].round(3), "truth": y_test.values[:5]}))

explore_thresholds(y_test, scores)             # interactive slider` },
    { t: "p", html: "Drag the slider in the explorer above. Watch precision and recall move in opposite directions, and look for the zone where both clear 65%." },
    { t: "ex", id: "e1", title: "Pick the threshold", timeout: 60000, files: ["transactions_enriched.csv", "txn_labels.csv"], packages: ["scikit-learn"],
      prompt: "<p>Set <code>threshold</code> so that, on the test set, <strong>recall ≥ 0.65 and precision ≥ 0.65</strong>. Flag a row when its probability is <code>&gt;= threshold</code>. You can loop over candidate thresholds to find the ones that work.</p>",
      starter: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
scores = model.predict_proba(X_test)[:, 1]

# Try a range of thresholds and look at the trade-off
for t in [0.1, 0.2, 0.3, 0.4, 0.5]:
    flag = scores >= t
    print(t, 'precision', round(precision_score(y_test, flag), 2),
             'recall', round(recall_score(y_test, flag), 2))

threshold = ...        # your choice`,
      check: P4`need('threshold','scores','y_test')
import numpy as np
from sklearn.metrics import precision_score, recall_score, f1_score
try:
    t = float(threshold)
except Exception:
    check(False, "", "[[threshold]] should be a number between 0 and 1.")
    stop()
flag = np.asarray(scores) >= t
if not check(flag.sum() > 0, f"Threshold {t:.2f} flags {int(flag.sum())} transactions.", "That threshold flags nothing. Lower it."):
    stop()
pr, rc = precision_score(y_test, flag), recall_score(y_test, flag)
info(f"At threshold {t:.2f}: precision {pr:.2f}, recall {rc:.2f}, F1 {f1_score(y_test, flag):.2f}  ({int(flag.sum())} flagged)")
check(rc >= 0.65, f"Recall {rc:.2f} meets the 65% target.", f"Recall {rc:.2f} is below 0.65. Lower the threshold to catch more fraud.")
check(pr >= 0.65, f"Precision {pr:.2f} meets the 65% target.", f"Precision {pr:.2f} is below 0.65. Raise the threshold to cut false alarms.")`,
      hints: ["Both targets can only be met in a narrow window. The default 0.5 gives high precision but recall of about 0.6.", "Try thresholds between 0.15 and 0.30 in steps of 0.025."],
      solution: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
scores = model.predict_proba(X_test)[:, 1]

for t in [0.15, 0.2, 0.25, 0.3]:
    flag = scores >= t
    print(t, 'precision', round(precision_score(y_test, flag), 2),
             'recall', round(recall_score(y_test, flag), 2))

threshold = 0.2` },

    { t: "h", text: "Model vs the Week 2 rule" },
    { t: "p", html: "Is the extra machinery worth it? Compare the model at your threshold with last week's rule (<em>new device AND (foreign OR night)</em>) on <strong>the same test rows</strong>." },
    { t: "try", id: "t2", title: "Head-to-head on the test rows", packages: ["scikit-learn"], files: ["transactions_enriched.csv", "txn_labels.csv"],
      code: W3_SETUP + P4`
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
scores = model.predict_proba(X_test)[:, 1]

rule = (X_test['new_device'] == 1) & ((X_test['foreign'] == 1) | (X_test['night'] == 1))
rows = {"Week 2 rule": rule,
        "Model @ 0.50": scores >= 0.50,
        "Model @ 0.20": scores >= 0.20}
out = pd.DataFrame({name: {"flagged": int(f.sum()),
                           "precision": precision_score(y_test, f),
                           "recall": recall_score(y_test, f),
                           "F1": f1_score(y_test, f)} for name, f in rows.items()}).T
out.round(2)` },
    { t: "reflect", id: "r1", min: 100, prompt: "Which would you deploy: the rule, the model at 0.50, or the model at your chosen threshold? Explain your choice in terms of what a false alarm and a missed fraud each cost the business, and say what extra information you'd want before deciding.",
      placeholder: "I would deploy … because a false alarm costs … while a missed fraud costs …. I'd also want to know …" },
    { t: "quiz", id: "q1", q: "You <em>lower</em> the threshold from 0.5 to 0.2. What happens?",
      options: ["More transactions are flagged; recall tends to rise and precision to fall", "Fewer transactions are flagged; both rise", "Nothing changes", "The model is retrained"], answer: 0,
      why: "A lower cut-off lets less-certain cases through: you catch more fraud (recall up) but also flag more honest transactions (precision down).", hint: "A lower bar lets more through." },
    { t: "takeaways", items: [
      "Models output <strong>probabilities</strong>; the <strong>threshold</strong> is a business decision, not a technical one.",
      "Lower threshold → higher recall, lower precision (and vice versa).",
      "Choose the threshold from the costs of each kind of error.",
      "Always compare with your baseline on the <em>same</em> rows."
    ] }
  ]
});

/* ------------------------------------------------------------------ 3.4 */
COURSE.add({
  id: "3.4", week: 3, type: "case", title: "Case study: predicting customer churn", minutes: 55,
  packages: ["scikit-learn"], files: ["orders.csv", "customers_clean.csv"],
  objectives: [
    "Define a prediction problem with a clear cut-off date",
    "Engineer features (recency, frequency, spend) from raw order history",
    "Use AUC to evaluate a probability model",
    "Recognise and fix data leakage"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The brief", html: "<p>The e-commerce company from Week 1 wants to know <strong>which customers are about to stop buying</strong>, so marketing can reach out first. You have a year of orders (<code>orders.csv</code>) and the cleaned customer list. Define “churn”, build features, train a model, and say how good it is.</p>" },
    { t: "h", text: "Step 1: define the problem carefully" },
    { t: "p", html: "Real projects fail more often from a muddled problem definition than from a bad algorithm. We fix a <strong>cut-off date</strong>, <code>2025-10-01</code>:" },
    { t: "ul", items: [
      "<strong>Features</strong> come only from orders <em>before</em> the cut-off (what we'd know on 1 October).",
      "<strong>Label</strong>: <code>churned = 1</code> if the customer placed <em>no</em> order at all between 1 October and the end of December; otherwise 0.",
      "<strong>Population</strong>: customers who ordered at least once before the cut-off."
    ] },
    { t: "callout", kind: "warn", title: "The time boundary is sacred", html: "A feature that touches data on or after the cut-off is <strong>leakage</strong>: you'd be giving the model the answer. Keep the past and the future in separate DataFrames so you can't mix them up by accident." },
    { t: "h", text: "Step 2: RFM features" },
    { t: "p", html: "Marketers summarise customer behaviour with <strong>RFM</strong>:" },
    { t: "table", head: ["Letter", "Feature", "Question it answers"], rows: [
      ["<strong>R</strong>ecency", "Days since last order", "How recently were they active?"],
      ["<strong>F</strong>requency", "Number of orders", "How often do they buy?"],
      ["<strong>M</strong>onetary", "Total spend", "How much do they spend?"]
    ] },
    { t: "p", html: "We'll add <em>tenure</em> (days since first order) too. Build per-customer features with <code>groupby('customer_id').agg(...)</code>." },
    { t: "try", id: "t1", title: "Explore the orders", packages: ["scikit-learn"], files: ["orders.csv", "customers_clean.csv"],
      code: P4`import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
cutoff = pd.Timestamp("2025-10-01")

past = orders[orders["order_date"] < cutoff]          # what we know
future = orders[orders["order_date"] >= cutoff]       # what we want to predict

print("Orders before cut-off:", len(past), "from", past["customer_id"].nunique(), "customers")
print("Orders after cut-off: ", len(future), "from", future["customer_id"].nunique(), "customers")
orders.sort_values("order_date").head()` },
    { t: "ex", id: "e1", title: "Build the features and the label", files: ["orders.csv", "customers_clean.csv"], packages: ["scikit-learn"],
      prompt: "<p>Create a DataFrame <code>feats</code>, one row per customer who ordered before the cut-off, <strong>indexed by <code>customer_id</code></strong>, with columns <code>n_orders</code> (count), <code>total_spend</code> (sum of <code>amount</code>), <code>recency</code> (days from their last pre-cut-off order to the cut-off) and <code>tenure</code> (days from their first order to the cut-off). Create the label <code>y</code>: a Series on the same index, 1 if the customer has <strong>no</strong> order on/after the cut-off.</p>",
      starter: P4`import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
cutoff = pd.Timestamp("2025-10-01")
past = orders[orders["order_date"] < cutoff]
future = orders[orders["order_date"] >= cutoff]

g = past.groupby("customer_id")
feats = pd.DataFrame({
    "n_orders": ...,
    "total_spend": ...,
    "recency": ...,       # (cutoff - last order date).dt.days
    "tenure": ...,        # (cutoff - first order date).dt.days
})

y = ...                   # 1 if customer_id is NOT among future customers
print(feats.shape, 'churn rate', round(y.mean(), 3))`,
      check: P4`need('feats','y')
import pandas as pd
o = pd.read_csv('orders.csv', parse_dates=['order_date']); cut = pd.Timestamp('2025-10-01')
past = o[o.order_date < cut]; fut = o[o.order_date >= cut]; g = past.groupby('customer_id')
exp = pd.DataFrame({'n_orders': g.size(), 'total_spend': g['amount'].sum(),
                    'recency': (cut - g['order_date'].max()).dt.days, 'tenure': (cut - g['order_date'].min()).dt.days})
ey = (~exp.index.isin(fut.customer_id)).astype(int)
if not check(isinstance(feats, pd.DataFrame), "[[feats]] is a DataFrame.", "[[feats]] should be a DataFrame."):
    stop()
missing = [c for c in exp.columns if c not in feats.columns]
if not check(not missing, "All four feature columns exist.", f"Missing columns: {missing}."):
    stop()
check(len(feats) == len(exp), f"{len(exp)} customers.", f"Expected {len(exp)} customers (those with an order before the cut-off); got {len(feats)}.")
if not check(set(feats.index) == set(exp.index), "Indexed by customer_id.", "[[feats]] should be indexed by customer_id (use the groupby result's index)."):
    stop()
f = feats.loc[exp.index]
for c in exp.columns:
    check(abs(f[c].astype(float) - exp[c].astype(float)).max() < 0.01, f"[[{c}]] is correct.", f"[[{c}]] doesn't match. " + {'n_orders':'Count the rows per customer (g.size()).','total_spend':"Sum amount per customer.",'recency':'(cutoff - last order date).dt.days','tenure':'(cutoff - first order date).dt.days'}[c])
yy = pd.Series(y).reindex(exp.index)
check(yy.notna().all() and (yy.astype(int).values == ey).all(), f"Labels are right (churn rate {ey.mean():.1%}).", "The labels don't match. churned = 1 when the customer has NO order on/after 2025-10-01, and make sure y is indexed by customer_id.")`,
      hints: ["<code>g.size()</code> gives order counts; <code>g['amount'].sum()</code> gives spend. These are Series indexed by customer_id.", "<code>(cutoff - g['order_date'].max()).dt.days</code> for recency; use <code>.min()</code> for tenure.", "<code>y = (~feats.index.isin(future['customer_id'])).astype(int)</code>, then wrap in <code>pd.Series(y, index=feats.index)</code>."],
      solution: P4`import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
cutoff = pd.Timestamp("2025-10-01")
past = orders[orders["order_date"] < cutoff]
future = orders[orders["order_date"] >= cutoff]

g = past.groupby("customer_id")
feats = pd.DataFrame({
    "n_orders": g.size(),
    "total_spend": g["amount"].sum(),
    "recency": (cutoff - g["order_date"].max()).dt.days,
    "tenure": (cutoff - g["order_date"].min()).dt.days,
})

y = pd.Series((~feats.index.isin(future["customer_id"])).astype(int), index=feats.index)
print(feats.shape, 'churn rate', round(y.mean(), 3))` },

    { t: "h", text: "Step 3: train and evaluate with AUC" },
    { t: "p", html: "For a churn model we care about <em>ranking</em>: do the customers who truly churn get higher scores than those who stay? <strong>AUC</strong> (area under the ROC curve) measures exactly that. It's the probability that a randomly chosen churner is scored higher than a randomly chosen non-churner. <strong>0.5 is a coin flip; 1.0 is perfect ranking.</strong> It doesn't depend on any threshold." },
    { t: "ex", id: "e2", title: "Train a churn model", timeout: 60000, files: ["orders.csv", "customers_clean.csv"], packages: ["scikit-learn"],
      prompt: "<p>Split <code>feats</code> and <code>y</code> (30% test, stratified, <code>random_state=42</code>) into <code>X_train, X_test, y_train, y_test</code>, fit a scaled logistic regression named <code>model</code>, and let it predict the test set. <strong>To pass:</strong> test AUC ≥ 0.72. <em>(A suspiciously high AUC will be flagged. Read the message.)</em></p>",
      starter: P4`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
cutoff = pd.Timestamp("2025-10-01")
past = orders[orders["order_date"] < cutoff]
future = orders[orders["order_date"] >= cutoff]
g = past.groupby("customer_id")
feats = pd.DataFrame({"n_orders": g.size(), "total_spend": g["amount"].sum(),
                      "recency": (cutoff - g["order_date"].max()).dt.days,
                      "tenure": (cutoff - g["order_date"].min()).dt.days})
y = pd.Series((~feats.index.isin(future["customer_id"])).astype(int), index=feats.index)

X_train, X_test, y_train, y_test = ...

model = ...
model.fit(X_train, y_train)

auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
print('Test AUC:', round(auc, 3))`,
      check: P4`need('model','X_test','y_test')
import pandas as pd
from sklearn.metrics import roc_auc_score
o = pd.read_csv('orders.csv', parse_dates=['order_date']); cut = pd.Timestamp('2025-10-01')
fut = o[o.order_date >= cut]; truth = ~pd.Index(X_test.index).isin(fut.customer_id)
if not check(len(y_test) >= 100 and len(y_test) == len(X_test), f"Test set has {len(y_test)} customers.", "X_test and y_test should be the held-out 30% of customers (about 148)."):
    stop()
if not check((pd.Series(y_test).astype(int).values == truth.astype(int)).all(), "Test labels match the real churn outcomes.", "y_test doesn't line up with customer churn. Check that feats and y share the customer_id index."):
    stop()
try:
    auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
except Exception as e:
    check(False, "", f"The model can't predict yet: {str(e)[:120]}. Did you call model.fit?")
    stop()
info(f"Test AUC: {auc:.3f}")
if auc > 0.95:
    check(False, "", f"AUC {auc:.2f} is suspiciously high. This smells like data leakage. Make sure no feature uses orders on or after 2025-10-01.")
else:
    check(auc >= 0.72, f"AUC {auc:.2f} clears the 0.72 bar.", f"AUC {auc:.2f} is below 0.72. Are all four features included, and is the pipeline fitted on the training data?")`,
      hints: ["<code>train_test_split(feats, y, test_size=0.3, stratify=y, random_state=42)</code>", "<code>model = make_pipeline(StandardScaler(), LogisticRegression())</code>"],
      solution: P4`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
cutoff = pd.Timestamp("2025-10-01")
past = orders[orders["order_date"] < cutoff]
future = orders[orders["order_date"] >= cutoff]
g = past.groupby("customer_id")
feats = pd.DataFrame({"n_orders": g.size(), "total_spend": g["amount"].sum(),
                      "recency": (cutoff - g["order_date"].max()).dt.days,
                      "tenure": (cutoff - g["order_date"].min()).dt.days})
y = pd.Series((~feats.index.isin(future["customer_id"])).astype(int), index=feats.index)

X_train, X_test, y_train, y_test = train_test_split(
    feats, y, test_size=0.3, stratify=y, random_state=42)

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)

auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
print('Test AUC:', round(auc, 3))` },

    { t: "h", text: "Which feature matters? An experiment" },
    { t: "p", html: "Remove <code>recency</code> and refit. The result shows how much of the predictive power comes from one simple idea: <em>customers who haven't ordered recently are the ones who stop</em>." },
    { t: "try", id: "t2", title: "Ablation: with and without recency", packages: ["scikit-learn"], files: ["orders.csv", "customers_clean.csv"],
      code: P4`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
cutoff = pd.Timestamp("2025-10-01")
past = orders[orders["order_date"] < cutoff]
future = orders[orders["order_date"] >= cutoff]
g = past.groupby("customer_id")
feats = pd.DataFrame({"n_orders": g.size(), "total_spend": g["amount"].sum(),
                      "recency": (cutoff - g["order_date"].max()).dt.days,
                      "tenure": (cutoff - g["order_date"].min()).dt.days})
y = pd.Series((~feats.index.isin(future["customer_id"])).astype(int), index=feats.index)

for cols in (["n_orders", "total_spend", "recency", "tenure"],
             ["n_orders", "total_spend", "tenure"]):
    Xtr, Xte, ytr, yte = train_test_split(feats[cols], y, test_size=0.3, stratify=y, random_state=42)
    m = make_pipeline(StandardScaler(), LogisticRegression()).fit(Xtr, ytr)
    print(f"{'with' if 'recency' in cols else 'without':>8} recency: AUC = {roc_auc_score(yte, m.predict_proba(Xte)[:, 1]):.2f}")` },
    { t: "callout", kind: "tip", title: "What if AUC were 1.0?", html: "Add a column counting each customer's orders <em>after</em> the cut-off, and the AUC jumps to about 1.0: the model has been handed the answer. It would look like a miracle in testing and be useless in real life, because on 1 October that column doesn't exist yet. This is leakage in action." },
    { t: "reflect", id: "r1", min: 120, prompt: "Summarise the churn project for a marketing manager in a few sentences: how is churn defined, which feature mattered most and why does that make sense, and what would you do with the model's scores (who would you contact first, and what's the risk of getting it wrong)?",
      placeholder: "We define churn as … The most predictive signal was … which makes sense because … Marketing could use the scores to …" },
    { t: "quiz", id: "q1", q: "An AUC of 0.85 means…",
      options: ["85% of predictions are correct", "A randomly chosen churner gets a higher score than a randomly chosen non-churner about 85% of the time", "The model flags 85% of customers", "15% of customers will churn"], answer: 1,
      why: "AUC is a ranking measure. It isn't accuracy, and it doesn't depend on a threshold.", hint: "It's about ranking." },
    { t: "takeaways", items: [
      "Define the problem first: <strong>cut-off date, label, population</strong>.",
      "<strong>RFM</strong> (recency, frequency, monetary) is a powerful starting set of features.",
      "<strong>AUC</strong> measures how well scores rank positives above negatives, without a threshold.",
      "Features must only use information from <strong>before</strong> the cut-off. Suspiciously high scores signal leakage."
    ] }
  ]
});

/* ------------------------------------------------------------------ 3.5 */
COURSE.add({
  id: "3.5", week: 3, type: "capstone", title: "Capstone: the fraud-detection engine", minutes: 90,
  packages: ["scikit-learn"], files: ["capstone_transactions.csv", "capstone_labels.csv"],
  objectives: [
    "Clean a realistically messy dataset",
    "Engineer features, split, train and evaluate a model",
    "Produce predictions in a required format",
    "Communicate results and limitations honestly"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The brief", html: "<p>You've been handed a month's raw export from a payment processor: <strong>20,000 transactions</strong>, straight from the source and not pretty. Build the fraud-detection engine end to end: clean the data, build a model, produce a flag for every transaction, and write up what you found.</p>" },
    { t: "p", html: "Everything you've learned comes together: Week 1's cleaning, Week 2's signals and metrics, Week 3's modelling. There's no hand-holding in the starter code beyond the file names. If you get stuck, the hints will point back to earlier sessions." },
    { t: "h", text: "Step 1: look at the data" },
    { t: "try", id: "t1", title: "First look", files: ["capstone_transactions.csv", "capstone_labels.csv"],
      code: P4`import pandas as pd

raw = pd.read_csv("capstone_transactions.csv")
print(raw.shape)
print()
print(raw.isna().sum().to_string())
print()
print("Duplicated txn_ids:", raw["txn_id"].duplicated().sum())
print("merchant_category spellings:", raw["merchant_category"].nunique())
print("txn_country values:", sorted(raw["txn_country"].unique()))
print("\nSome amounts:", raw["amount"].dropna().sample(8, random_state=1).tolist())` },
    { t: "p", html: "What you should have found: <strong>duplicate transactions</strong>, inconsistent <strong>capitalisation and spaces</strong> in categories and countries, <strong>amounts stored as text</strong> (<code>\"₹1,234.50\"</code> and <code>\"Rs. 1250\"</code>), and <strong>missing</strong> amounts and hours. Compare with the cleaning you did in Session 1.3." },
    { t: "ex", id: "e1", title: "Step 2: clean it", timeout: 60000, files: ["capstone_transactions.csv", "capstone_labels.csv"], packages: ["scikit-learn"],
      prompt: "<p>Create a DataFrame <code>clean</code> with: <strong>one row per <code>txn_id</code></strong> (20,000 rows); <code>merchant_category</code> in consistent Title Case with no stray spaces (8 categories); <code>txn_country</code> and <code>home_country</code> upper-case (5 countries); <code>amount</code> as a <strong>number</strong> (strip the ₹, commas and “Rs.”); and no missing values in <code>amount</code> or <code>hour</code> (fill with the median).</p>",
      starter: P4`import pandas as pd

raw = pd.read_csv("capstone_transactions.csv")

clean = raw.drop_duplicates(...).copy()

clean["merchant_category"] = ...
clean["txn_country"] = ...
clean["home_country"] = ...

# amount: watch out for 'Rs. 1250' (that full stop is not a decimal point!), then convert
clean["amount"] = ...
clean["amount"] = clean["amount"].fillna(...)
clean["hour"] = clean["hour"].fillna(...)

print(clean.shape)`,
      check: P4`need('clean')
import pandas as pd
if not check(isinstance(clean, pd.DataFrame), "[[clean]] is a DataFrame.", "[[clean]] should be a DataFrame."):
    stop()
check(len(clean) == 20000 and clean['txn_id'].is_unique, "20,000 unique transactions.", f"Expected 20,000 unique txn_ids; got {len(clean)} rows ({clean['txn_id'].nunique()} unique). Drop duplicates on txn_id.")
check(clean['merchant_category'].nunique() == 8 and clean['merchant_category'].eq(clean['merchant_category'].str.strip().str.title()).all(), "8 clean categories.", f"Categories aren't clean: {clean['merchant_category'].nunique()} variants. Use .str.strip().str.title().")
check(set(clean['txn_country']) == {'IN','US','AE','GB','SG'} and set(clean['home_country']) == {'IN','US','AE','GB','SG'}, "Countries are upper-case and consistent.", "Countries should be upper-case: IN, US, AE, GB, SG. Use .str.strip().str.upper().")
if not check(pd.api.types.is_numeric_dtype(clean['amount']), "[[amount]] is numeric.", "[[amount]] is still text. Remove ₹, commas and 'Rs.' with str.replace(r'[^0-9.]', '', regex=True) then pd.to_numeric."):
    stop()
check(clean['amount'].notna().all() and clean['hour'].notna().all(), "No missing amounts or hours.", "There are still missing values in amount or hour. Fill them with the median.")
check(clean['amount'].between(1, 500000).all(), "Amounts look sensible.", "Some amounts look wrong. Did the text cleaning leave stray characters (like the '.' from 'Rs.')?")`,
      hints: ["<code>raw.drop_duplicates('txn_id')</code>", "<code>clean['amount'] = pd.to_numeric(clean['amount'].astype(str).str.replace('Rs.', '', regex=False).str.replace(r'[^0-9.]', '', regex=True), errors='coerce')</code>. Careful: <code>&quot;Rs. 1250&quot;</code> contains a full stop that is <em>not</em> a decimal point. Remove the text <code>Rs.</code> first, then strip other characters, or you'll get 0.1250.", "<code>.fillna(clean['amount'].median())</code>"],
      solution: P4`import pandas as pd

raw = pd.read_csv("capstone_transactions.csv")

clean = raw.drop_duplicates("txn_id").copy()

clean["merchant_category"] = clean["merchant_category"].str.strip().str.title()
clean["txn_country"] = clean["txn_country"].str.strip().str.upper()
clean["home_country"] = clean["home_country"].str.strip().str.upper()

clean["amount"] = pd.to_numeric(
    clean["amount"].astype(str).str.replace("Rs.", "", regex=False).str.replace(r"[^0-9.]", "", regex=True), errors="coerce")
clean["amount"] = clean["amount"].fillna(clean["amount"].median())
clean["hour"] = clean["hour"].fillna(clean["hour"].median())

print(clean.shape)` },

    { t: "h", text: "Step 3: model and predict" },
    { t: "p", html: "Now the main event. Build features (the same signals as before work well, plus the model can use <code>amount</code>, <code>hour</code>, <code>new_device</code> and category), <strong>split</strong> your data to measure honestly, and fit a model. Then fit/predict so that every transaction gets a 0/1 flag. Put the result in a DataFrame <code>predictions</code> with columns <code>txn_id</code> and <code>fraud_flag</code>." },
    { t: "callout", kind: "warn", title: "Report honest numbers", html: "Print the <strong>held-out test</strong> precision, recall and F1 from your split. The checker scores <code>predictions</code> against all 20,000 labels (including rows the model trained on, so its number will look a little rosier than the test number). Quote the <em>test</em> numbers in your write-up." },
    { t: "ex", id: "e2", title: "Step 4: the engine", timeout: 120000, files: ["capstone_transactions.csv", "capstone_labels.csv"], packages: ["scikit-learn"],
      prompt: "<p>Build <code>predictions</code>: a DataFrame with <code>txn_id</code> (all 20,000 unique IDs) and <code>fraud_flag</code> (0 or 1). <strong>To pass:</strong> F1 ≥ 0.55 against the real labels and no more than 8% of transactions flagged. Your cleaned <code>clean</code> DataFrame from Step 2 is rebuilt for you here.</p>",
      starter: P4`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score, f1_score

# --- cleaning from Step 2 (rebuilt so this cell stands alone) ---
raw = pd.read_csv("capstone_transactions.csv")
clean = raw.drop_duplicates("txn_id").copy()
clean["merchant_category"] = clean["merchant_category"].str.strip().str.title()
clean["txn_country"] = clean["txn_country"].str.strip().str.upper()
clean["home_country"] = clean["home_country"].str.strip().str.upper()
clean["amount"] = pd.to_numeric(clean["amount"].astype(str).str.replace("Rs.", "", regex=False).str.replace(r"[^0-9.]", "", regex=True), errors="coerce")
clean["amount"] = clean["amount"].fillna(clean["amount"].median())
clean["hour"] = clean["hour"].fillna(clean["hour"].median())

labels = pd.read_csv("capstone_labels.csv")
data = clean.merge(labels, on="txn_id")

# --- 1. features ---
data["foreign"] = ...
data["night"] = ...
X = ...            # features only: NO txn_id, customer_id, txn_date or is_fraud
y = data["is_fraud"]

# --- 2. split and measure honestly ---
...

# --- 3. final model and a 0/1 flag for EVERY transaction ---
model = make_pipeline(StandardScaler(), LogisticRegression())
...
predictions = pd.DataFrame({"txn_id": data["txn_id"], "fraud_flag": ...})
print(predictions["fraud_flag"].mean(), 'share flagged')`,
      check: P4`need('predictions')
import pandas as pd
lab = pd.read_csv('capstone_labels.csv')
if not check(isinstance(predictions, pd.DataFrame) and {'txn_id','fraud_flag'} <= set(predictions.columns), "[[predictions]] has txn_id and fraud_flag.", "[[predictions]] should be a DataFrame with columns txn_id and fraud_flag."):
    stop()
check(len(predictions) == 20000 and predictions['txn_id'].is_unique, "One row for each of the 20,000 transactions.", f"Expected 20,000 unique txn_ids; got {len(predictions)} rows, {predictions['txn_id'].nunique()} unique.")
check(set(predictions['fraud_flag'].unique()) <= {0, 1}, "fraud_flag contains only 0 and 1.", "fraud_flag must be 0 or 1 (convert booleans/probabilities with .astype(int)).")
m = predictions.merge(lab, on='txn_id', how='inner')
if not check(len(m) == 20000, "All IDs match the label file.", "Some txn_ids don't match the labels. Use the cleaned data's IDs."):
    stop()
flag = m['fraud_flag'].astype(int); tr = m['is_fraud'].astype(int)
tp = int(((flag == 1) & (tr == 1)).sum()); fp = int(((flag == 1) & (tr == 0)).sum()); fn = int(((flag == 0) & (tr == 1)).sum())
pr = tp / (tp + fp) if tp + fp else 0.0; rc = tp / (tp + fn) if tp + fn else 0.0; f1 = 2*pr*rc/(pr+rc) if pr + rc else 0.0
info(f"Scores on all 20,000: precision {pr:.2f}, recall {rc:.2f}, F1 {f1:.2f}; {int(flag.sum())} flagged ({flag.mean():.1%})")
check(flag.mean() <= 0.08, "Flagging a workable share.", f"You flagged {flag.mean():.1%} of transactions: too many for a review team.")
check(f1 >= 0.55, f"F1 {f1:.2f} clears the 0.55 bar.", f"F1 {f1:.2f} is below 0.55. Check your features (foreign, night, new_device, category), the scaler and the threshold.")`,
      hints: ["<code>data['foreign'] = (data['txn_country'] != data['home_country']).astype(int)</code> and <code>data['night'] = (data['hour'] &lt; 6).astype(int)</code>", "<code>X = pd.get_dummies(data[['amount','hour','new_device','foreign','night','merchant_category']], columns=['merchant_category'], dtype=int)</code>", "Split with <code>train_test_split(X, y, test_size=0.3, stratify=y, random_state=42)</code>, fit on train, print the test precision/recall/F1. Then refit on all of X, y and <code>model.predict(X)</code> for the flags."],
      solution: P4`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score, f1_score

raw = pd.read_csv("capstone_transactions.csv")
clean = raw.drop_duplicates("txn_id").copy()
clean["merchant_category"] = clean["merchant_category"].str.strip().str.title()
clean["txn_country"] = clean["txn_country"].str.strip().str.upper()
clean["home_country"] = clean["home_country"].str.strip().str.upper()
clean["amount"] = pd.to_numeric(clean["amount"].astype(str).str.replace("Rs.", "", regex=False).str.replace(r"[^0-9.]", "", regex=True), errors="coerce")
clean["amount"] = clean["amount"].fillna(clean["amount"].median())
clean["hour"] = clean["hour"].fillna(clean["hour"].median())

labels = pd.read_csv("capstone_labels.csv")
data = clean.merge(labels, on="txn_id")

data["foreign"] = (data["txn_country"] != data["home_country"]).astype(int)
data["night"] = (data["hour"] < 6).astype(int)
X = pd.get_dummies(data[["amount", "hour", "new_device", "foreign", "night", "merchant_category"]],
                   columns=["merchant_category"], dtype=int)
y = data["is_fraud"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)
p = model.predict(X_test)
print("TEST  precision", round(precision_score(y_test, p), 2),
      " recall", round(recall_score(y_test, p), 2), " F1", round(f1_score(y_test, p), 2))

model.fit(X, y)
predictions = pd.DataFrame({"txn_id": data["txn_id"], "fraud_flag": model.predict(X).astype(int)})
print(predictions["fraud_flag"].mean(), 'share flagged')` },

    { t: "h", text: "Step 5: the write-up" },
    { t: "p", html: "A model nobody understands or trusts doesn't get used. Write a short note for the head of risk. Cover: <strong>what you did</strong> (cleaning, features, model), <strong>how well it works on held-out data</strong> (precision, recall, F1), <strong>what trade-off you chose</strong> and why, and <strong>what it can't do</strong>." },
    { t: "reflect", id: "r1", min: 200, prompt: "Write your findings note (about 6 to 8 sentences). Include your held-out precision, recall and F1; the trade-off you chose between false alarms and missed fraud; the biggest data-quality problems you had to fix; and at least two limitations or risks of deploying this in real life (think: fraudsters adapting, the legitimate customers who'd be wrongly flagged, data that changes over time).",
      placeholder: "We cleaned the 20,000-row export by … Our logistic-regression model scored precision … recall … F1 … on held-out data. We chose … because … Limitations include …" },
    { t: "checklist", id: "k1", title: "Capstone checklist", items: [
      "I cleaned duplicates, inconsistent text, text-formatted numbers and missing values",
      "My features contain no IDs, labels or other leaked information",
      "I reported <em>held-out</em> test scores, not just in-sample scores",
      "I compared my model with a simple baseline (the Week 2 rule or the 'flag nothing' accuracy)",
      "I explained what the model cannot do, and who could be hurt by its mistakes"
    ] },
    { t: "takeaways", items: [
      "Real projects are mostly <strong>cleaning and problem definition</strong>; the model is the shortest step.",
      "Honest evaluation: split first, report <strong>test</strong> numbers, compare with a baseline.",
      "Every threshold is a trade-off between <strong>false alarms</strong> and <strong>missed fraud</strong>. Make it explicit.",
      "A good analyst always says what the model <strong>can't</strong> do."
    ] }
  ]
});
