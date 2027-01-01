/* Case ds-2c · Forecast Next Month (Level 2, baselines and backtesting). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["daily_sales.csv"];
  const SETUP = R`import pandas as pd, numpy as np
s = pd.read_csv("daily_sales.csv", parse_dates=["date"]).set_index("date")
y = s["units"].reindex(pd.date_range("2024-01-01", "2025-12-31")).interpolate()
train = y[:"2025-11-30"]          # what we knew
test = y["2025-12-01":]           # December: the month we pretend not to know
def mae(actual, forecast):
    return float(np.mean(np.abs(np.asarray(actual) - np.asarray(forecast))))
`;
  const REF = R`import pandas as pd, numpy as np
_s = pd.read_csv('daily_sales.csv', parse_dates=['date']).set_index('date')
_y = _s['units'].reindex(pd.date_range('2024-01-01', '2025-12-31')).interpolate()
_train = _y[:'2025-11-30']; _test = _y['2025-12-01':]
def _mae(a, f): return float(np.mean(np.abs(np.asarray(a) - np.asarray(f))))
_naive = _mae(_test, np.repeat(_train.iloc[-1], len(_test)))
_weekly = _mae(_test, np.tile(_train.iloc[-7:].values, 5)[:len(_test)])
_sh = _y.shift(364)
_g = _train.iloc[-28:].mean() / _sh[_train.index].iloc[-28:].mean()
_yoy = _mae(_test, _sh[_test.index].values * _g)
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-2c", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Kabir Mehta", title: "Operations Head, Bean & Brew",
        subject: "How many units should we stock for December?",
        body: "<p>Hi,</p><p>Last December we ran out of stock on the busiest weekend. This year I want a forecast I can trust for the whole month. I do not want a fancy model I can't explain.</p><p>Please try a few simple forecasting methods, <b>test each one on a month where we already know the answer</b>, and tell me which is the most accurate. Be honest about how much to trust it.</p><p>Kabir</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "notes", label: "Method notes", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>Backtesting</h3><p>To judge a forecast, hide the last month, forecast it from the earlier data, and compare with what really happened. <b>MAE</b> (mean absolute error) is the average size of the miss, in units per day. Lower is better.</p><h3>Three baselines</h3><ol><li><b>Naive:</b> tomorrow equals today.</li><li><b>Weekly naive:</b> repeat the last 7 days.</li><li><b>Last year, scaled:</b> use the same dates last year (364 days back keeps weekdays aligned), multiplied by how much bigger we are now.</li></ol><p class='muted'>Any fancy model has to beat these before it deserves a place in the plan.</p>"); } }
      ];
    },
    tasks: [
      K.gap({ id: "t1", skills: ["backtesting"], files: FILES,
        prompt: "<b>Warm-up: why hide data?</b> The setup splits the data so the forecast can be graded fairly.",
        template: SETUP + 'print(len(train), len(test))\n# A method is judged on ___ it has never seen.',
        blanks: [{ q: "On what should a forecast be graded?", options: ["data it has never seen", "the data it was built from", "a random sample of both", "whichever month looks best"], why: { 1: "Grading on the training data rewards memorising, not forecasting.", 2: "Mixing seen and unseen data leaks the answer into the test.", 3: "Choosing the month after seeing results is cherry-picking." } }],
        explain: "A forecast must be judged on months it could not see. That is what 'backtesting' means." }),
      K.code({ id: "t2", skills: ["backtesting", "forecasting-baselines"], files: FILES, ref: REF, nums: ["mae_naive"],
        prompt: "<b>Baseline 1: naive.</b> Forecast every December day as the last day of <code>train</code>. Save the forecast as <code>naive_fc</code> (an array as long as <code>test</code>) and its error as <code>mae_naive</code> using the <code>mae()</code> helper.",
        starter: SETUP + R`
naive_fc = np.repeat(..., len(test))
mae_naive = mae(test, naive_fc)
print(round(mae_naive, 1))
`,
        solution: R`naive_fc = np.repeat(train.iloc[-1], len(test))
mae_naive = mae(test, naive_fc)`,
        hints: ["The last known day is train.iloc[-1].", "np.repeat(train.iloc[-1], len(test))."],
        body: R`check(abs(mae_naive - _naive) < 1, "mae_naive is right.", "naive_fc should repeat train.iloc[-1] for every test day.")
info(f"The naive forecast misses by about {mae_naive:.0f} units a day. That's the bar to beat.")`,
        explain: "About 265 units a day off. Naive ignores both the weekly rhythm and the December bump." }),
      K.code({ id: "t3", skills: ["backtesting", "forecasting-baselines"], files: FILES, ref: REF, nums: ["mae_weekly"],
        prompt: "<b>Baseline 2: repeat the last week.</b> Take the last 7 days of <code>train</code> and repeat them to cover December (<code>np.tile</code>, then cut to <code>len(test)</code>). Save <code>weekly_fc</code> and <code>mae_weekly</code>.",
        starter: R`last_week = train.iloc[-7:].values
weekly_fc = np.tile(last_week, 5)[:...]
mae_weekly = ...
print(round(mae_weekly, 1))
`,
        solution: R`weekly_fc = np.tile(last_week, 5)[:len(test)]
mae_weekly = mae(test, weekly_fc)`,
        hints: ["Five copies of 7 days is 35 days, more than December needs, so cut to len(test).", "mae_weekly = mae(test, weekly_fc)."],
        body: R`check(abs(mae_weekly - _weekly) < 1, "mae_weekly is right.", "weekly_fc = np.tile(last_week, 5)[:len(test)], and mae_weekly = mae(test, weekly_fc).")
info(f"Respecting the weekly rhythm cuts the miss to {mae_weekly:.0f} units a day.")`,
        explain: "Error falls to about 116 a day: weekly rhythm matters." }),
      K.code({ id: "t4", skills: ["forecasting-baselines", "seasonality"], files: FILES, ref: REF, nums: ["growth", "mae_yoy"],
        prompt: "<b>Baseline 3: same dates last year, scaled.</b> <code>y.shift(364)</code> gives each date's value from 364 days earlier. Compute <code>growth</code> = mean of the last 28 days of <code>train</code> divided by the mean of <i>their</i> year-ago values. Forecast December as last year's December times <code>growth</code>. Save <code>yoy_fc</code> and <code>mae_yoy</code>.",
        starter: R`ly = y.shift(364)
growth = train.iloc[-28:].mean() / ly[train.index].iloc[-28:].mean()
yoy_fc = ly[test.index].values * ...
mae_yoy = ...
print(round(growth, 3), round(mae_yoy, 1))
`,
        solution: R`yoy_fc = ly[test.index].values * growth
mae_yoy = mae(test, yoy_fc)`,
        hints: ["yoy_fc multiplies last year's December values by growth.", "mae_yoy = mae(test, yoy_fc)."],
        body: R`check(abs(growth - _g) < 0.01, "growth is right.", "growth = mean of last 28 train days / mean of their year-ago values.")
check(abs(mae_yoy - _yoy) < 1, "mae_yoy is right.", "yoy_fc = ly[test.index].values * growth, then mae(test, yoy_fc).")
info(f"Using last year's shape and scaling it lifts accuracy: the miss falls to {mae_yoy:.0f} units a day.")`,
        explain: "About 102 a day. It captures December's seasonal bump, which the short-memory methods cannot." }),
      K.code({ id: "t5", skills: ["backtesting"], files: FILES, ref: REF, nums: [], need: ["results", "best_method"],
        prompt: "<b>Pick the winner.</b> Put your three errors in a dict <code>results</code> with keys <code>\"naive\"</code>, <code>\"weekly\"</code>, <code>\"yoy\"</code>, then save the name with the smallest error as <code>best_method</code>.",
        starter: R`results = {"naive": mae_naive, "weekly": ..., "yoy": ...}
best_method = min(results, key=...)
print(results, best_method)
`,
        solution: R`results = {"naive": mae_naive, "weekly": mae_weekly, "yoy": mae_yoy}
best_method = min(results, key=results.get)`,
        hints: ["Fill in mae_weekly and mae_yoy.", "min(results, key=results.get) returns the key with the smallest value."],
        body: R`_best = min({'naive': _naive, 'weekly': _weekly, 'yoy': _yoy}.items(), key=lambda kv: kv[1])[0]
check(isinstance(results, dict) and set(results) == {'naive', 'weekly', 'yoy'}, "results has the three methods.", "results needs keys 'naive', 'weekly' and 'yoy'.")
check(str(best_method) == _best, "best_method is right.", "best_method is the key with the smallest error.")
info(f"Winner: {best_method}. Even the best method is about 100 units a day off, on December volumes of roughly 1,000 a day.")`,
        explain: "yoy wins, but only slightly ahead of weekly (102 vs 116)." }),
      K.choice({ id: "t6", skills: ["backtesting", "data-storytelling"],
        prompt: "Kabir will order stock from the winning method. What is the most honest way to describe how far to trust it?",
        options: [["a", "It won on one December test month, and the weekly method was close. Re-test on several past months before relying on it, and keep a safety buffer."], ["b", "It won, so it is right. Order exactly the forecast."], ["c", "Every forecast is a guess, so the test tells us nothing."], ["d", "Its error on training data was tiny, so it will be just as accurate next year."]],
        correct: "a",
        why: { b: "One test window can flatter a method by luck. And a forecast is a central estimate, not a guarantee.", c: "A backtest measures real error on unseen data. It is evidence, just not proof.", d: "Error on training data says nothing about the future. That is the point of the backtest." },
        explain: "One month is a small sample. Repeat the backtest on several months and add a buffer sized by the typical error." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "forecasting-baselines"],
        prompt: "<b>Deliverable: the note to Kabir.</b> In 4–6 sentences: the three methods and their errors, which one you recommend, and how cautious he should be.",
        rubric: [["Mentions the three methods (naive, weekly/last week, last year)", /(naive|yesterday|last day)[\s\S]*week[\s\S]*(last[- ]year|year[- ]ago|same dates|yoy|year[- ]on[- ]year)|(last[- ]year|year[- ]ago|yoy)[\s\S]*week[\s\S]*(naive|yesterday)/i], ["Gives error numbers with digits", /\b(1\d\d|2\d\d)\b/], ["Recommends last year's pattern scaled (yoy)", /(recommend|use|go with|choose|best)[^.]{0,120}(last[- ]year|year[- ]ago|yoy|seasonal)|(last[- ]year|year[- ]ago|yoy|seasonal)[^.]{0,80}(best|wins|most accurate|lowest)/i], ["Says it was tested on held-out data", /(test|backtest|held[- ]out|hidden|pretend|unseen)/i], ["Adds a caution (one month, buffer, close margin)", /buffer|caution|one month|single month|close|re-?test|several months|uncertain|safety/i]],
        model: "Kabir, I tested three simple methods on December 2025 using only data up to November. Repeating yesterday missed by about 265 units a day, repeating the last week by about 116, and last year's December scaled for growth by about 102, so I recommend the last-year method because it captures the December bump. Caution: this is one test month and the weekly method was close, so I'd re-test on several past months and keep a safety buffer on your order." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Backtest on <i>rolling</i> windows (several past months) rather than one.</li><li>Give a range, not a single number, using the typical error as the band.</li><li>Only then reach for a model such as Holt-Winters or Prophet, and keep it only if it beats these baselines.</li></ul>"; }
  });
})();
