/* Case ds-1e · Trends in Daily Sales (Level 1, dates and time series basics). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["daily_sales.csv"];
  const LOAD = R`import pandas as pd
sales = pd.read_csv("daily_sales.csv")
`;
  const REF = R`import pandas as pd, numpy as np
_s = pd.read_csv('daily_sales.csv', parse_dates=['date'])
_full = pd.date_range('2024-01-01', '2025-12-31')
_d = _s.set_index('date').reindex(_full)
_u = _d['units'].interpolate()
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-1e", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Kabir Mehta", title: "Operations Head, Bean & Brew",
        subject: "When do we sell, and are we really growing?",
        body: "<p>Hi,</p><p>Here are two years of daily sales (units and revenue). My questions: which day of the week is our best, which month is the peak, and <b>how much did we grow in 2025 compared with 2024</b>? Also, we run a promotion on the 10th to 12th of every month. Does it do anything?</p><p>Careful: our system has gaps. A few days are missing entirely and a few have no unit count.</p><p>Kabir</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "notes", label: "Data notes", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>daily_sales.csv</h3><p>date, units, revenue (₹), promo (1 on promotion days). Covers 1 Jan 2024 to 31 Dec 2025, which should be <b>731 days</b>.</p><p class='muted'>Price rose from ₹310 to ₹325 on 1 Jan 2025, so revenue and units grow at slightly different rates.</p>"); } }
      ];
    },
    tasks: [
      K.gap({ id: "t1", skills: ["dates-timeseries"], files: FILES,
        prompt: "<b>Warm-up: make dates real.</b> Right now <code>date</code> is just text.",
        template: LOAD + 'sales["date"] = pd.___(sales["date"])\nprint(sales["date"].dt.day_name().head(3))',
        blanks: [{ q: "Which function turns text into real dates?", options: ["to_datetime", "to_numeric", "to_string", "astype_date"], why: { 1: "to_numeric converts text to numbers, not dates.", 2: "There is no to_string that produces dates.", 3: "astype_date doesn't exist in pandas." } }],
        explain: "Once dates are real, you can use .dt.day_name(), .dt.month, resampling and date arithmetic." }),
      K.code({ id: "t2", skills: ["dates-timeseries", "data-quality"], files: FILES, ref: REF, nums: ["n_missing_days", "n_null_units", "total_units"],
        prompt: "<b>Find the gaps, then fill them.</b> Count the <b>missing days</b> (731 expected minus the rows present) as <code>n_missing_days</code> and the rows with no <code>units</code> as <code>n_null_units</code>. Then build <code>daily</code>: a table with one row for <i>every</i> date (use <code>reindex</code>), and <code>units_filled</code> with the gaps filled by <code>interpolate()</code>. Save <code>total_units</code> = the sum of <code>units_filled</code>.",
        starter: LOAD + R`sales["date"] = pd.to_datetime(sales["date"])
n_missing_days = ...
n_null_units = ...
all_days = pd.date_range("2024-01-01", "2025-12-31")
daily = sales.set_index("date").reindex(all_days)
units_filled = ...      # daily["units"] with gaps interpolated
total_units = ...
print(n_missing_days, n_null_units, round(total_units))
`,
        solution: R`n_missing_days = 731 - len(sales)
n_null_units = int(sales["units"].isna().sum())
units_filled = daily["units"].interpolate()
total_units = units_filled.sum()`,
        hints: ["731 - len(sales) counts missing dates. sales['units'].isna().sum() counts blank units.", "daily['units'].interpolate() fills each gap using its neighbours."],
        body: R`check(int(n_missing_days) == 731 - len(_s), "n_missing_days is right.", "n_missing_days = 731 - len(sales).")
check(int(n_null_units) == int(_s['units'].isna().sum()), "n_null_units is right.", "n_null_units is sales['units'].isna().sum().")
check(abs(total_units - _u.sum()) < 2, "total_units is right.", "total_units should be the sum of daily['units'].interpolate().")
info(f"{int(n_missing_days)} days are missing and {int(n_null_units)} have no unit count. Interpolating fills them with a sensible in-between value, which is better than treating them as zero sales.")`,
        explain: "7 missing days and 4 blank unit counts. Filling with neighbours is a reasonable default; filling with 0 would drag every average down." }),
      K.code({ id: "t3", skills: ["dates-timeseries", "groupby-analysis"], files: FILES, ref: REF, need: ["by_dow", "best_day", "worst_day"],
        prompt: "<b>Best and worst weekday.</b> Using <code>units_filled</code>, compute the mean units for each weekday name as <code>by_dow</code> (largest first), then <code>best_day</code> and <code>worst_day</code> as strings.",
        starter: R`# uses units_filled from the previous checkpoint
by_dow = units_filled.groupby(units_filled.index.day_name()).mean()   # now sort it, largest first
best_day = ...
worst_day = ...
print(by_dow.round(0))
`,
        solution: R`by_dow = units_filled.groupby(units_filled.index.day_name()).mean().sort_values(ascending=False)
best_day = by_dow.index[0]
worst_day = by_dow.index[-1]`,
        hints: ["Finish the chain with .sort_values(ascending=False).", "best_day is by_dow.index[0]; worst_day is by_dow.index[-1]."],
        body: R`_b = _u.groupby(_u.index.day_name()).mean().sort_values(ascending=False)
check(hasattr(by_dow, 'index') and len(by_dow) == 7, "by_dow has 7 weekdays.", "by_dow should have one row per weekday.")
check(str(best_day) == _b.index[0], "best_day is right.", "best_day is the weekday with the highest mean.")
check(str(worst_day) == _b.index[-1], "worst_day is right.", "worst_day is the weekday with the lowest mean.")
info(f"{best_day} sells {_b.iloc[0]/_b.iloc[-1]:.2f}x what {worst_day} does. Weekends matter for staffing and stock.")`,
        explain: "Saturday is the best day and Monday the worst; Saturday sells about 40% more." }),
      K.code({ id: "t4", skills: ["dates-timeseries", "groupby-analysis"], files: FILES, ref: REF, need: ["monthly_rev", "peak_month"],
        prompt: "<b>The peak month.</b> Using the original <code>sales</code> table, total <code>revenue</code> per calendar month (label it like <code>2025-12</code> with <code>dt.strftime(\"%Y-%m\")</code>). Save the totals as <code>monthly_rev</code> and the highest month as <code>peak_month</code>.",
        starter: R`sales["month"] = sales["date"].dt.strftime("%Y-%m")
monthly_rev = ...
peak_month = ...
print(monthly_rev.sort_values(ascending=False).head(3))
`,
        solution: R`monthly_rev = sales.groupby("month")["revenue"].sum()
peak_month = monthly_rev.idxmax()`,
        hints: ["sales.groupby('month')['revenue'].sum() totals each month.", "Series.idxmax() returns the label of the biggest value."],
        body: R`_mr = _s.groupby(_s['date'].dt.strftime('%Y-%m'))['revenue'].sum()
check(hasattr(monthly_rev, 'index') and len(monthly_rev) == 24, "monthly_rev has 24 months.", "monthly_rev should have 24 months (one per month in 2024 and 2025).")
check(str(peak_month) == _mr.idxmax(), "peak_month is right.", "peak_month is monthly_rev.idxmax().")
info("December is the peak in both years: a festive-season bump, plus the 2025 price rise.")`,
        explain: "December 2025 is the top month (about ₹1.1 crore). December 2024 was the peak of the previous year too." }),
      K.code({ id: "t5", skills: ["dates-timeseries", "descriptive-stats"], files: FILES, ref: REF, nums: ["avg_2024", "avg_2025", "yoy_pct"],
        prompt: "<b>Did we grow?</b> Compare the <b>average units per day</b> in 2025 with 2024, using the rows that exist (<code>sales</code>). Save <code>avg_2024</code>, <code>avg_2025</code> and <code>yoy_pct</code>, the percentage growth. (Why an average and not a sum? Because missing days make a 2024 sum and a 2025 sum unfair to compare.)",
        starter: R`avg_2024 = sales[sales["date"].dt.year == 2024]["units"].mean()
avg_2025 = ...
yoy_pct = ...     # (avg_2025 / avg_2024 - 1) * 100
print(round(avg_2024), round(avg_2025), round(yoy_pct, 1))
`,
        solution: R`avg_2025 = sales[sales["date"].dt.year == 2025]["units"].mean()
yoy_pct = (avg_2025 / avg_2024 - 1) * 100`,
        hints: ["Copy the 2024 line and change the year to 2025.", "yoy_pct = (avg_2025 / avg_2024 - 1) * 100."],
        body: R`_a = _s[_s['date'].dt.year == 2024]['units'].mean(); _b = _s[_s['date'].dt.year == 2025]['units'].mean()
check(abs(avg_2025 - _b) < 1, "avg_2025 is right.", "avg_2025 is the mean units for 2025 rows.")
check(abs(yoy_pct - (_b/_a-1)*100) < 0.3, "yoy_pct is right.", "yoy_pct = (avg_2025 / avg_2024 - 1) * 100.")
info(f"Unit volume grew {yoy_pct:.1f}% year on year.")`,
        explain: "Average daily units grew about 28.5% (from about 680 to about 875)." }),
      K.code({ id: "t6", skills: ["descriptive-stats", "experiment-thinking"], files: FILES, ref: REF, nums: ["promo_lift_pct"],
        prompt: "<b>Does the promotion do anything?</b> Compare the mean <code>units</code> on promo days (<code>promo == 1</code>) with other days. Save <code>promo_lift_pct</code>, the percentage by which promo days are higher.",
        starter: R`on = sales[sales["promo"] == 1]["units"].mean()
off = ...
promo_lift_pct = ...
print(round(on), round(off), round(promo_lift_pct, 1))
`,
        solution: R`off = sales[sales["promo"] == 0]["units"].mean()
promo_lift_pct = (on / off - 1) * 100`,
        hints: ["off is the same line with promo == 0.", "promo_lift_pct = (on / off - 1) * 100."],
        body: R`_on = _s[_s['promo'] == 1]['units'].mean(); _off = _s[_s['promo'] == 0]['units'].mean()
check(abs(promo_lift_pct - (_on/_off-1)*100) < 0.3, "promo_lift_pct is right.", "promo_lift_pct = (on / off - 1) * 100.")
info(f"Promo days sell {promo_lift_pct:.0f}% more units. But promos only ever run on the 10th to 12th, and sales also grow over time, so this is a comparison, not proof.")`,
        explain: "About 22% more units on promo days. It is a strong hint, not proof, because nothing randomised which days got the promo." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "dates-timeseries"],
        prompt: "<b>Deliverable: the note to Kabir.</b> In 4–6 sentences: best weekday, peak month, the year-on-year growth figure, the promo result with an honest caveat, and how you handled the data gaps.",
        rubric: [["Best weekday (Saturday) and weak day (Monday)", /saturday/i], ["Peak month is December", /december|dec\b|2025-12/i], ["Growth figure around 28% with digits", /2[78]\.?\d?\s?%|28\s?%|29\s?%|28\.\d/i], ["Promo result about 22%", /2[12]\.?\d?\s?%|22\s?%|22\.\d/i], ["Caveat: promo not proven / not randomised / confounded", /not (a )?proof|cannot prove|can't prove|doesn't prove|not proven|caveat|confound|only (run|ever)|other factors|test|randomi/i], ["Mentions missing days filled/interpolated", /missing|gap|interpolat|filled/i]],
        model: "Kabir, Saturday is your best day and Monday your weakest; Saturday sells about 40% more. December is the peak month in both years. Average daily units grew about 28% in 2025 versus 2024. Promo days sell about 22% more than other days, but the promo only ever runs on the 10th to 12th and sales are trending up, so that is a strong hint rather than proof; a proper test would randomise. Seven missing days and four blank unit counts were filled by interpolation rather than treated as zero." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Plot the series. A line chart shows gaps, spikes and seasonality faster than any table.</li><li>Use a <b>seasonal</b> comparison (same month last year) instead of comparing December with a quiet month.</li><li>The next step up is forecasting. In “Forecast Next Month” (Level 2) you will test methods honestly against held-out data.</li></ul>"; }
  });
})();
