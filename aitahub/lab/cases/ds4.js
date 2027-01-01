/* Case ds-4 · The Model That Stopped Working (Level 4, monitoring, data bug vs real drift, delayed labels). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["model_monitor.csv"];
  const REF = R`import pandas as pd, numpy as np
_m = pd.read_csv('model_monitor.csv', parse_dates=['date']).set_index('date')
_cols = ['pct_new_device', 'pct_foreign', 'null_country_pct', 'avg_amount', 'mean_score', 'flag_rate_pct']
_nb = _m.index[_m['null_country_pct'] > 5][0]; _db = _m.index[_m['pct_new_device'] > 15][0]
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-4", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Ishaan Verma", title: "VP Risk, Paylane",
        subject: "Fraud model \"feels off\". Two different people say two different things.",
        body: "<p>Hi,</p><p>Our card-fraud model has run since September. Lately the fraud team says it flags fewer cases, while the growth team says fraud is rising. Engineering says nothing has changed. I'm meeting the board on Monday and I don't know which of them is right.</p><p>Here is the daily monitoring table (120 days). Please work out <b>what actually changed, when, and whether it is a data problem or a real change in the world</b>. The fix is different for each, so get that right. One warning: fraud labels arrive about 30 days late.</p><p>Ishaan</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "dict", label: "Monitor columns", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>model_monitor.csv</h3><ul><li><b>n_txn</b>: payments scored that day</li><li><b>avg_amount</b> (₹), <b>pct_new_device</b>, <b>pct_foreign</b>: shares of payments (%)</li><li><b>null_country_pct</b>: % of payments where the country field was empty</li><li><b>mean_score</b>: average fraud score (0 to 1); <b>flag_rate_pct</b>: % flagged at the fixed threshold</li><li><b>fraud_rate_pct</b> and <b>auc</b>: computed from chargeback labels, which arrive ~30 days late (blank for recent days)</li></ul>"); } },
        { id: "log", label: "Change log", icon: "✎", render(p) { AH.LabTools.html(p, "<h3>Engineering and product change log</h3><ul><li><b>20 Oct, 22:00</b>: payments-gateway v4.2 released. Country field moved to a new schema. <i>No model change.</i></li><li><b>19 Nov</b>: Paylane app 3.0 released with passkey sign-in, plus an onboarding campaign that brought in many first-time users.</li><li><b>Model</b>: unchanged since 1 Sep. Threshold fixed at 0.30.</li></ul>" + AH.LabTools.msg("Growth team", "Tue", "<p>Chargebacks are up. Is the model missing things?</p>") + AH.LabTools.msg("Fraud ops", "Wed", "<p>Our queue is thinner than before. The model is flagging less, so is it safe?</p>")); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["model-monitoring", "descriptive-stats"], files: FILES, ref: REF, need: ["rel_change", "top2"],
        prompt: "<b>What moved?</b> Compare the <b>first 45 days</b> (the baseline) with the <b>last 14 days</b> for these columns: <code>pct_new_device, pct_foreign, null_country_pct, avg_amount, mean_score, flag_rate_pct</code>. Save the relative change in percent as <code>rel_change</code>, and the two columns that changed <i>most</i> (in absolute terms) as the list <code>top2</code>.",
        starter: R`import pandas as pd, numpy as np
m = pd.read_csv("model_monitor.csv", parse_dates=["date"]).set_index("date")
cols = ["pct_new_device", "pct_foreign", "null_country_pct", "avg_amount", "mean_score", "flag_rate_pct"]
baseline = m.iloc[:45][cols].mean()
recent = m.iloc[-14:][cols].mean()
rel_change = ...
top2 = list(rel_change.abs().sort_values(ascending=False).index[:2])
print(rel_change.round(0))
`,
        solution: R`rel_change = (recent / baseline - 1) * 100`,
        hints: ["recent / baseline - 1 gives the fractional change for every column at once.", "Multiply by 100 for percent."],
        body: R`_b = _m.iloc[:45][_cols].mean(); _r = _m.iloc[-14:][_cols].mean(); _rc = (_r / _b - 1) * 100
check(hasattr(rel_change, 'index') and abs(rel_change['pct_new_device'] - _rc['pct_new_device']) < 1, "rel_change is right.", "rel_change = (recent / baseline - 1) * 100.")
check(set(top2) == {'null_country_pct', 'pct_new_device'}, "top2 is right.", "top2 should be the two columns with the largest absolute relative change.")
info("Two inputs moved massively: the country field is now empty far more often, and a much bigger share of payments come from new devices. Average amount did not move at all.")`,
        explain: "null_country_pct (+4,700%) and pct_new_device (+140%) moved; amounts and foreign share did not change much." }),
      K.code({ id: "t2", skills: ["model-monitoring", "time-series-diagnosis"], files: FILES, ref: REF, nums: ["score_drop_pct", "auc_change"], need: ["null_break_date"],
        prompt: "<b>Break 1: the empty country field.</b> Find the first day <code>null_country_pct</code> exceeds 5 (<code>null_break_date</code>, as a 'YYYY-MM-DD' string). Then compare the <b>14 days before</b> with the <b>14 days from</b> that date: how much did <code>mean_score</code> fall (<code>score_drop_pct</code>, positive = a fall), and how did <code>auc</code> change (<code>auc_change</code> = after − before)?",
        starter: R`nb = m.index[m["null_country_pct"] > 5][0]
null_break_date = nb.strftime("%Y-%m-%d")
pre = m.loc[nb - pd.Timedelta(days=14): nb - pd.Timedelta(days=1)]
post = m.loc[nb: nb + pd.Timedelta(days=13)]
score_drop_pct = ...
auc_change = ...
print(null_break_date, round(score_drop_pct, 1), round(auc_change, 3))
`,
        solution: R`score_drop_pct = (1 - post["mean_score"].mean() / pre["mean_score"].mean()) * 100
auc_change = post["auc"].mean() - pre["auc"].mean()`,
        hints: ["A fall of x% is (1 − after/before) × 100.", "auc_change = post['auc'].mean() - pre['auc'].mean()."],
        body: R`_pre = _m.loc[_nb - pd.Timedelta(days=14): _nb - pd.Timedelta(days=1)]; _post = _m.loc[_nb: _nb + pd.Timedelta(days=13)]
check(null_break_date == _nb.strftime('%Y-%m-%d'), "null_break_date is right.", "Use the first date where null_country_pct > 5.")
check(abs(score_drop_pct - (1 - _post['mean_score'].mean() / _pre['mean_score'].mean()) * 100) < 0.5, "score_drop_pct is right.", "score_drop_pct = (1 - post score / pre score) * 100.")
check(abs(auc_change - (_post['auc'].mean() - _pre['auc'].mean())) < 0.003, "auc_change is right.", "auc_change = post auc - pre auc.")
info(f"On {null_break_date} the average score fell {score_drop_pct:.0f}% but AUC did not change ({auc_change:+.3f}). The model still ranks fraud well; its scores just shifted down. That is the fingerprint of a broken input, not a change in fraud.")`,
        explain: "21 October: the day after the gateway release. The score dropped about 22% while AUC stayed flat at about 0.95. Input corrupted, ranking intact." }),
      K.code({ id: "t3", skills: ["model-monitoring", "time-series-diagnosis"], files: FILES, ref: REF, nums: ["auc_before", "auc_after", "auc_drop"], need: ["device_break_date"],
        prompt: "<b>Break 2: the new devices.</b> Find the first day <code>pct_new_device</code> exceeds 15 (<code>device_break_date</code>). Compute the mean <code>auc</code> over the 14 days before it (<code>auc_before</code>), the mean over the days from that date on that <i>have</i> a label (<code>auc_after</code>), and <code>auc_drop</code> = before − after.",
        starter: R`db = m.index[m["pct_new_device"] > 15][0]
device_break_date = db.strftime("%Y-%m-%d")
auc_before = m.loc[db - pd.Timedelta(days=14): db - pd.Timedelta(days=1), "auc"].mean()
auc_after = m.loc[db:, "auc"]...
auc_drop = ...
print(device_break_date, round(auc_before, 3), round(auc_after, 3), round(auc_drop, 3))
`,
        full: R`db = m.index[m["pct_new_device"] > 15][0]
device_break_date = db.strftime("%Y-%m-%d")
auc_before = m.loc[db - pd.Timedelta(days=14): db - pd.Timedelta(days=1), "auc"].mean()
auc_after = m.loc[db:, "auc"].dropna().mean()
auc_drop = auc_before - auc_after
print(device_break_date, round(auc_before, 3), round(auc_after, 3), round(auc_drop, 3))
`,
        hints: ["Blank (NaN) labels are skipped by mean() automatically, but dropna() makes that explicit.", "auc_drop = auc_before - auc_after."],
        body: R`_bef = _m.loc[_db - pd.Timedelta(days=14): _db - pd.Timedelta(days=1), 'auc'].mean(); _aft = _m.loc[_db:, 'auc'].dropna().mean()
check(device_break_date == _db.strftime('%Y-%m-%d'), "device_break_date is right.", "Use the first date where pct_new_device > 15.")
check(abs(auc_before - _bef) < 0.003 and abs(auc_after - _aft) < 0.003, "AUC before and after are right.", "auc_after is the mean of labelled days from the break on.")
check(abs(auc_drop - (_bef - _aft)) < 0.004, "auc_drop is right.", "auc_drop = auc_before - auc_after.")
info(f"AUC fell from {auc_before:.3f} to {auc_after:.3f} after {device_break_date}. This time the model's ranking itself got worse: a real change in who is paying and how fraud looks. And we only have 10 labelled days to see it.")`,
        explain: "20 November: the day after app 3.0. AUC dropped about 0.05. The model is now worse at telling fraud apart, which is real drift." }),
      K.code({ id: "t4", skills: ["model-monitoring", "data-quality"], files: FILES, ref: REF, need: ["last_labelled_date", "n_unlabelled_days"],
        prompt: "<b>How blind are we?</b> Save the last date with a known <code>auc</code> as <code>last_labelled_date</code> (string) and the number of days without one as <code>n_unlabelled_days</code>.",
        starter: R`last_labelled_date = m["auc"].last_valid_index().strftime("%Y-%m-%d")
n_unlabelled_days = ...
print(last_labelled_date, n_unlabelled_days)
`,
        solution: R`n_unlabelled_days = int(m["auc"].isna().sum())`,
        hints: ["isna() marks the blanks; sum() counts them.", "int(m['auc'].isna().sum())."],
        body: R`check(last_labelled_date == _m['auc'].last_valid_index().strftime('%Y-%m-%d'), "last_labelled_date is right.", "Use m['auc'].last_valid_index().")
check(int(n_unlabelled_days) == int(_m['auc'].isna().sum()), "n_unlabelled_days is right.", "n_unlabelled_days = m['auc'].isna().sum().")
info(f"The last 30 days have no labels, so accuracy for the whole period since {last_labelled_date} is unknown. That is why input monitoring (the columns above) is the early-warning system: it needs no labels.")`,
        explain: "Labels stop on 29 Nov: 30 days are unlabelled. Input and score monitoring are the only eyes we have on that window." }),
      K.code({ id: "t5", skills: ["model-monitoring", "decision-making"], files: FILES, ref: REF, nums: ["flags_lost_per_day"],
        prompt: "<b>What did break 1 cost?</b> Between the two breaks (from <code>null_break_date</code> up to, not including, <code>device_break_date</code>) the flag rate fell. Compute the average flag rate before break 1 (<code>flag_before</code>), during the window between the breaks (<code>flag_between</code>) and <code>flags_lost_per_day</code> = average daily <code>n_txn</code> × (flag_before − flag_between) ÷ 100.",
        starter: R`before = m[m.index < nb]
between = m[(m.index >= nb) & (m.index < db)]
flag_before = before["flag_rate_pct"].mean()
flag_between = ...
flags_lost_per_day = ...
print(round(flag_before, 2), round(flag_between, 2), round(flags_lost_per_day))
`,
        solution: R`flag_between = between["flag_rate_pct"].mean()
flags_lost_per_day = m["n_txn"].mean() * (flag_before - flag_between) / 100`,
        hints: ["flag_between uses the 'between' table.", "Average n_txn times the drop in percentage points, divided by 100."],
        body: R`_bf = _m[_m.index < _nb]['flag_rate_pct'].mean(); _bt = _m[(_m.index >= _nb) & (_m.index < _db)]['flag_rate_pct'].mean()
check(abs(flag_between - _bt) < 0.05, "flag_between is right.", "flag_between is the mean flag_rate_pct between the two breaks.")
check(abs(flags_lost_per_day - _m['n_txn'].mean() * (_bf - _bt) / 100) < 6, "flags_lost_per_day is right.", "flags_lost_per_day = mean n_txn * (flag_before - flag_between) / 100.")
info(f"About {flags_lost_per_day:.0f} fewer payments a day reached the fraud queue for a month, with no one noticing: fraud ops' 'thinner queue' was real, and it was the data bug.")`,
        explain: "About 130 payments a day stopped reaching the queue. Fraud ops were right about the symptom." }),
      K.choice({ id: "t6", skills: ["model-monitoring", "decision-making"],
        prompt: "What should Ishaan's team do? Two separate causes need two separate fixes.",
        options: [["a", "Break 1 (country field): fix the gateway mapping, backfill, and re-score the affected weeks. No retraining. Break 2 (new devices): treat as real drift; retrain or recalibrate with fresh labels, add a tighter threshold for new-device payments meanwhile, and watch labels as they arrive."], ["b", "Retrain the model on the last 30 days of data, which fixes both problems."], ["c", "Lower the threshold until the flag rate returns to normal, and close the issue."], ["d", "Do nothing on break 1 because AUC did not change, and assume break 2 is noise until labels arrive."]],
        correct: "a",
        why: { b: "Retraining on data that includes the corrupted country field teaches the model the bug. Fix the input first.", c: "A lower threshold would mask the bug and ignore that the model's ranking got worse after break 2. Treat causes, not symptoms.", d: "Break 1 lost about 130 flags a day, and break 2 already shows an AUC drop on the labels that do exist. Both need action." },
        explain: "Diagnose before you treat: a data bug is fixed upstream; real drift needs new training data and interim controls." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "model-monitoring"], minWords: 80,
        prompt: "<b>Deliverable: the board note for Ishaan.</b> In 6–8 sentences: the two breaks with dates, why one is a data bug and one is real drift (use evidence), what each cost or signals, what you recommend, and what you cannot yet know.",
        rubric: [["Dates both breaks (21 Oct and 20 Nov)", /(21|20)\s?Oct[\s\S]{0,400}(20|19)\s?Nov|2025-10-21[\s\S]{0,400}2025-11-20/i], ["Break 1 called a data / pipeline / schema problem (country field, gateway)", /(country|gateway|schema|pipeline|data (bug|problem|issue)|null|empty)/i], ["Evidence: score fell but AUC flat", /(score|scores)[\s\S]{0,120}(fell|drop|lower|down)[\s\S]{0,200}auc[\s\S]{0,80}(flat|unchanged|same|stayed|did not|didn'?t)|auc[\s\S]{0,60}(flat|unchanged|same|stayed)/i], ["Break 2 called real drift / new devices / AUC dropped", /(drift|new device|app 3|real)[\s\S]{0,250}(auc|0\.9|0\.95|drop)|auc[\s\S]{0,120}(dropp|fell)/i], ["Quantifies impact (about 130 flags a day, or AUC 0.95 to 0.90)", /\b1[23]\d\b[\s\S]{0,40}(flag|payment|a day|per day)|0\.9[0-5][\s\S]{0,30}0\.9[0-5]/i], ["Recommends different fixes and mentions label lag / what is unknown", /(retrain|recalibrat|backfill|re-?score|fix)[\s\S]{0,500}(30 days|label|unknown|lag|late|cannot yet)|(30 days|label lag|late labels)[\s\S]{0,400}(retrain|recalibrat|fix)/i]],
        model: "Ishaan, two separate things changed and they need different fixes. On 21 October, the day after the gateway v4.2 release, the country field started arriving empty (0.3% to 18%); the average score fell 22% and about 130 fewer payments a day reached the fraud queue, yet AUC stayed near 0.95, so the model ranks fine and the input is broken. That is a data bug: fix the mapping, backfill and re-score, no retraining. On 20 November, the day after app 3.0, the share of new-device payments jumped from 9% to 22% and AUC fell from about 0.95 to 0.90 on the labelled days, with fraud rate up from 3.4% to 4.1%, which is real drift: retrain with fresh labels and tighten controls on new-device payments meanwhile. What we cannot yet know is performance for the last 30 days, because chargeback labels lag, so keep watching the input columns." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Set automatic alerts on input health (null rates, category shares, score distribution). Both breaks were visible within a day without any labels.</li><li>Compare the input distributions of each break with the training data (population stability index, PSI).</li><li>Agree in advance who owns a model's inputs. Break 1 happened because a gateway team changed a schema with no one watching the model.</li></ul>"; }
  });
})();
