/* Case ds-2d · Segment the Customers (Level 2, RFM and clustering). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["transactions.csv"];
  const PK = ["scikit-learn"];
  const REF = R`import pandas as pd, numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score
_t = pd.read_csv('transactions.csv', parse_dates=['txn_date'])
_snap = _t['txn_date'].max() + pd.Timedelta(days=1)
_r = _t.groupby('customer_id').agg(recency=('txn_date', lambda s: (_snap - s.max()).days), frequency=('txn_id', 'count'), monetary=('amount', 'sum'))
_r['log_monetary'] = np.log1p(_r['monetary'])
_X = StandardScaler().fit_transform(_r[['recency', 'frequency', 'log_monetary']])
_km = KMeans(4, random_state=0, n_init=10).fit(_X)
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-2d", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Meera Kapoor", title: "CRM Lead, Paylane Rewards",
        subject: "Can you find our customer groups? We treat everyone the same.",
        body: "<p>Hi,</p><p>Every customer gets the same monthly email. I'm sure we have different kinds of customers: the regulars, the big spenders, people who have drifted away. I don't know how to find them in the data.</p><p>Using the card payments, please build customer segments I can actually write different campaigns for, tell me how many there are and what each looks like, and be honest about how clear-cut they really are.</p><p>Meera</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "rfm", label: "RFM primer", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>RFM in one minute</h3><p>Describe each customer with three numbers: <b>Recency</b> (days since their last payment), <b>Frequency</b> (how many payments), <b>Monetary</b> (how much in total). It is the classic way to segment customers from a transaction log.</p><p>Two practical rules: money is skewed, so take a <b>log</b>; and clustering measures distance, so put all features on the <b>same scale</b> first.</p><p class='muted'>Snapshot date: the day after the last payment in the file.</p>"); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["rfm", "groupby-analysis"], files: FILES, packages: PK, ref: REF, need: ["rfm"],
        prompt: "<b>One row per customer.</b> Build <code>rfm</code>: a table indexed by <code>customer_id</code> with columns <code>recency</code> (days between the snapshot and the customer's latest payment), <code>frequency</code> (number of payments) and <code>monetary</code> (sum of amounts).",
        starter: R`import pandas as pd, numpy as np
t = pd.read_csv("transactions.csv", parse_dates=["txn_date"])
snapshot = t["txn_date"].max() + pd.Timedelta(days=1)
rfm = t.groupby("customer_id").agg(
    recency=("txn_date", lambda s: (snapshot - s.max()).days),
    frequency=("txn_id", ...),
    monetary=("amount", ...),
)
print(rfm.describe().round(0))
`,
        full: R`import pandas as pd, numpy as np
t = pd.read_csv("transactions.csv", parse_dates=["txn_date"])
snapshot = t["txn_date"].max() + pd.Timedelta(days=1)
rfm = t.groupby("customer_id").agg(
    recency=("txn_date", lambda s: (snapshot - s.max()).days),
    frequency=("txn_id", "count"),
    monetary=("amount", "sum"),
)
print(rfm.describe().round(0))
`,
        hints: ["frequency counts payments: 'count'.", "monetary adds up amounts: 'sum'."],
        body: R`if not check(isinstance(rfm, pd.DataFrame) and set(['recency','frequency','monetary']) <= set(rfm.columns), "rfm has the three columns.", "rfm needs columns recency, frequency and monetary."):
    stop()
check(len(rfm) == len(_r), f"One row per customer ({len(rfm)}).", "rfm should have one row per customer_id.")
check(abs(rfm['frequency'].sum() - 6000) < 1, "Frequencies add up to 6,000 payments.", "frequency should count payments with 'count'.")
check(abs(rfm['monetary'].sum() - _t['amount'].sum()) < 5, "Monetary adds up to the total.", "monetary should sum amounts with 'sum'.")
info("Typical customer: about 7 payments, last one about 5 weeks ago, ₹30,000 spent. The spread is wide.")`,
        explain: "800 customers. Frequency 1–19, recency 1–361 days, monetary from under ₹1,000 to nearly ₹3 lakh." }),
      K.code({ id: "t2", skills: ["rfm", "feature-scaling"], files: FILES, packages: PK, ref: REF, need: ["scaled"],
        prompt: "<b>Prepare for clustering.</b> Add <code>log_monetary</code> = <code>np.log1p(monetary)</code> to <code>rfm</code>, then standardise <code>recency</code>, <code>frequency</code> and <code>log_monetary</code> (mean 0, spread 1) into <code>scaled</code> using <code>StandardScaler</code>.",
        starter: R`from sklearn.preprocessing import StandardScaler
rfm["log_monetary"] = ...
features = ["recency", "frequency", "log_monetary"]
scaled = StandardScaler().fit_transform(rfm[...])
print(scaled.shape, scaled.mean(axis=0).round(2), scaled.std(axis=0).round(2))
`,
        solution: R`rfm["log_monetary"] = np.log1p(rfm["monetary"])
scaled = StandardScaler().fit_transform(rfm[features])`,
        hints: ["np.log1p(rfm['monetary']) is a log that is safe for zero.", "Pass the three feature columns: rfm[features]."],
        body: R`if not check(hasattr(scaled, 'shape') and tuple(scaled.shape) == (len(_r), 3), "scaled has 3 columns and one row per customer.", "scaled should have shape (800, 3): fit_transform(rfm[features])."):
    stop()
check(np.allclose(np.asarray(scaled).mean(axis=0), 0, atol=0.01) and np.allclose(np.asarray(scaled).std(axis=0), 1, atol=0.01), "Every column has mean 0 and spread 1.", "StandardScaler should leave mean 0 and std 1 in every column.")
check('log_monetary' in rfm.columns and abs(rfm['log_monetary'].iloc[0] - np.log1p(rfm['monetary'].iloc[0])) < 1e-6, "log_monetary is right.", "rfm['log_monetary'] = np.log1p(rfm['monetary']).")
info("Without scaling, 'monetary' (tens of thousands) would swamp recency and frequency in every distance the clustering computes.")`,
        explain: "Log tames the skew; scaling gives each feature an equal say." }),
      K.code({ id: "t3", skills: ["clustering"], files: FILES, packages: PK, ref: REF, nums: ["inertia"], need: ["km", "sizes"],
        prompt: "<b>Find four groups.</b> Fit <code>KMeans</code> with 4 clusters (<code>random_state=0, n_init=10</code>) on <code>scaled</code>. Save the model as <code>km</code>, add each customer's group to <code>rfm[\"cluster\"]</code>, and save the group sizes as <code>sizes</code> (a value_counts). Also record <code>inertia</code> from the model.",
        starter: R`from sklearn.cluster import KMeans
km = KMeans(n_clusters=..., random_state=0, n_init=10).fit(scaled)
rfm["cluster"] = km.labels_
sizes = rfm["cluster"].value_counts()
inertia = ...
print(sizes.to_dict(), round(inertia))
`,
        solution: R`km = KMeans(n_clusters=4, random_state=0, n_init=10).fit(scaled)
inertia = km.inertia_`,
        hints: ["n_clusters=4.", "km.inertia_ is the total squared distance to each cluster's centre."],
        body: R`check(int(km.n_clusters) == 4, "Four clusters.", "Use n_clusters=4.")
check(abs(inertia - _km.inertia_) / _km.inertia_ < 0.03, "Fit quality matches the reference.", "Fit KMeans on the scaled features with random_state=0, n_init=10.")
check(hasattr(sizes, 'sum') and int(sizes.sum()) == len(_r), "sizes covers every customer.", "sizes = rfm['cluster'].value_counts().")
info("Group sizes: " + ', '.join(f"{i}: {n}" for i, n in sizes.sort_index().items()) + ". The numbering is arbitrary; only the profiles matter.")`,
        explain: "Four groups of roughly 80 to 330 customers. Cluster numbers are arbitrary labels, and they can change with a different random seed." }),
      K.code({ id: "t4", skills: ["clustering", "model-evaluation"], files: FILES, packages: PK, timeout: 120000, ref: REF, nums: ["best_k"], need: ["sil"],
        prompt: "<b>Are four the right number?</b> The <b>silhouette score</b> (−1 to 1; above 0.5 means clear groups, below 0.25 means barely any structure) rates a clustering. Compute it for k = 2 to 6 into a dict <code>sil</code> (k → score), and save the k with the highest score as <code>best_k</code>.",
        starter: R`from sklearn.metrics import silhouette_score
sil = {}
for k in range(2, 7):
    labels = KMeans(n_clusters=k, random_state=0, n_init=10).fit_predict(scaled)
    sil[k] = ...
best_k = max(sil, key=...)
print({k: round(v, 3) for k, v in sil.items()}, best_k)
`,
        full: R`from sklearn.metrics import silhouette_score
sil = {}
for k in range(2, 7):
    labels = KMeans(n_clusters=k, random_state=0, n_init=10).fit_predict(scaled)
    sil[k] = silhouette_score(scaled, labels)
best_k = max(sil, key=sil.get)
print({k: round(v, 3) for k, v in sil.items()}, best_k)
`,
        hints: ["silhouette_score(scaled, labels).", "max(sil, key=sil.get) picks the key with the largest value."],
        body: R`_sil = {}
for _k in range(2, 7):
    _sil[_k] = silhouette_score(_X, KMeans(_k, random_state=0, n_init=10).fit_predict(_X))
check(isinstance(sil, dict) and set(sil) == set(range(2, 7)), "sil covers k = 2 to 6.", "sil needs keys 2, 3, 4, 5, 6.")
check(all(abs(sil[k] - _sil[k]) < 0.01 for k in _sil), "Scores are right.", "sil[k] = silhouette_score(scaled, labels).")
check(best_k == max(_sil, key=_sil.get), "best_k is right.", "best_k = max(sil, key=sil.get).")
info(f"Best k by silhouette is {best_k} at {sil[best_k]:.2f}; at k = 4 it is {sil[4]:.2f}. All are low: customers form a continuous cloud more than distinct islands.")`,
        explain: "k = 2 scores highest (about 0.33), k = 4 about 0.27. All are weak, so the groups are soft lines through a continuum." }),
      K.code({ id: "t5", skills: ["rfm", "segmentation", "groupby-analysis"], files: FILES, packages: PK, ref: REF, need: ["profile", "lapsed_cluster", "champion_cluster"],
        prompt: "<b>Describe the groups.</b> Build <code>profile</code>: the mean <code>recency</code>, <code>frequency</code> and <code>monetary</code> per cluster (use the <b>4-cluster</b> labels already in <code>rfm</code>). Save the cluster with the highest mean recency as <code>lapsed_cluster</code> and the one with the highest mean monetary as <code>champion_cluster</code>.",
        starter: R`profile = rfm.groupby("cluster")[["recency", "frequency", "monetary"]].mean().round(0)
lapsed_cluster = ...
champion_cluster = ...
print(profile)
`,
        solution: R`lapsed_cluster = profile["recency"].idxmax()
champion_cluster = profile["monetary"].idxmax()`,
        hints: ["idxmax() returns the row label of the maximum.", "profile['recency'].idxmax() and profile['monetary'].idxmax()."],
        body: R`_p = rfm.groupby('cluster')[['recency', 'frequency', 'monetary']].mean()
check(int(lapsed_cluster) == int(_p['recency'].idxmax()), "lapsed_cluster is right.", "lapsed_cluster is the cluster with the highest mean recency.")
check(int(champion_cluster) == int(_p['monetary'].idxmax()), "champion_cluster is right.", "champion_cluster is the cluster with the highest mean monetary.")
check(int(lapsed_cluster) != int(champion_cluster), "They are different groups, as they should be.", "Lapsed and champion clusters should differ.")
info(f"Champions: {_p.loc[champion_cluster,'frequency']:.0f} payments, ₹{_p.loc[champion_cluster,'monetary']:,.0f}, last seen {_p.loc[champion_cluster,'recency']:.0f} days ago. Lapsed: last seen {_p.loc[lapsed_cluster,'recency']:.0f} days ago.")`,
        explain: "Four usable personas: champions (frequent, high spend, recent), lapsed (not seen for 5 months), low-spend regulars, and a mid-value core." }),
      K.choice({ id: "t6", skills: ["data-storytelling", "clustering"],
        prompt: "The silhouette score is highest at k = 2 but low everywhere. How should Meera use the four groups?",
        options: [["a", "Use four groups as a practical lens for campaigns, but say plainly they are soft divisions, and judge them by how differently they respond to offers."], ["b", "Use two groups, because the maths says that is correct."], ["c", "Say the clustering failed and recommend no segmentation."], ["d", "Present the four groups as natural, distinct customer types that exist in the data."]],
        correct: "a",
        why: { b: "Silhouette is one lens. Two groups is too coarse to write different campaigns for, and the score is low anyway.", c: "Soft segments can still be useful. Lapsed versus champions is a real, actionable difference.", d: "That overstates it. Customers form a continuum, and a different seed or k would draw the lines elsewhere." },
        explain: "Segments are a tool, not a discovery. Their value is whether they change what you do, and that is tested with campaigns, not with a score." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "segmentation"],
        prompt: "<b>Deliverable: the note to Meera.</b> In 4–6 sentences: the four segments with a short description each, one campaign idea for the lapsed group, and an honest caution about how distinct the segments are.",
        rubric: [["Names a champions / top-spender group with traits", /champion|best customers|high[- ]value|big spender|loyal/i], ["Names a lapsed / dormant group", /lapsed|dormant|inactive|drifted|churn|not (been )?seen|win[- ]?back/i], ["Mentions four segments or groups", /\b(four|4)\b/i], ["Gives a campaign idea for the lapsed group", /win[- ]?back|offer|discount|reactivat|come back|re-?engag|email|voucher|coupon/i], ["Caution: soft / overlapping / low silhouette / test", /soft|overlap|continuum|not (very )?(distinct|clear)|silhouette|weak|blurry|test|validate|A\/B/i]],
        model: "Meera, RFM clustering finds four usable groups: champions (about 11 payments, around ₹61,000 spent, recent), a mid-value core (about 7 payments, ₹44,000), low-spend regulars (about 5 payments, ₹10,000) and lapsed customers who have not paid for about five months. For the lapsed group I'd send a win-back email with a time-limited offer. Caution: the silhouette score is only about 0.27, so these are soft divisions in a continuum rather than distinct types; test the campaigns on each group and see whether they actually respond differently." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Check stability: re-run with other seeds and a slice of the data. Segments that change every run are not segments.</li><li>Name segments by behaviour, and hand marketing rules they can apply without the model (for example, recency over 120 days).</li><li>Measure success by campaign response per segment, not by clustering scores.</li></ul>"; }
  });
})();
