/* Case ds-1b · First Look: SQL on Payments (Level 1, warehouse SQL from Python). */
(function () {
  "use strict";
  const AH = window.AH, M = () => AH.LabTools, R = String.raw;
  const FILES = ["transactions.csv", "merchants.csv", "txn_customers.csv"];
  const TABLES = [
    { name: "transactions", cols: ["txn_id", "customer_id", "merchant_id", "amount", "hour", "txn_country", "new_device", "txn_date"] },
    { name: "merchants", cols: ["merchant_id", "merchant_name", "category", "country"] },
    { name: "customers", cols: ["customer_id", "home_country", "segment", "signup_year"] }
  ];
  const REF = R`import pandas as pd, numpy as np
_t = pd.read_csv('transactions.csv'); _m = pd.read_csv('merchants.csv')
_t['month'] = _t['txn_date'].str[:7]
_d = _t.merge(_m, on='merchant_id')
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)
`;
  AH.registerCase({
    id: "ds-1b", files: FILES,
    setup() { return {}; },
    brief() {
      return {
        from: "Ravi Nair", title: "Head of Payments Analytics, Paylane",
        subject: "I keep asking engineering for numbers. Can you just query the warehouse?",
        body: "<p>Hi,</p><p>Welcome to the team. Our card payments for 2025 live in the warehouse. I need a first look: how big is it, which months and merchant categories matter, and how many of our payments are the risky kind (large, from a new device).</p><p>Please use <b>SQL</b>. It's the language every analyst here reads, and I want to be able to re-run your queries next quarter. Send me a short summary at the end.</p><p>Ravi</p>"
      };
    },
    tools() {
      return [
        { id: "catalog", label: "Data catalog", icon: "▦", render(p) {
          M().html(p, "<h3>transactions</h3><p>One row per card payment, Jan–Dec 2025 (6,000 rows): txn_id, customer_id, merchant_id, <b>amount</b> (₹), hour, txn_country, <b>new_device</b> (1 = first time this customer used the device), <b>txn_date</b> (text, YYYY-MM-DD).</p><h3>merchants</h3><p>merchant_id, merchant_name, <b>category</b>, country.</p><h3>customers</h3><p>customer_id, home_country, segment, signup_year.</p><h3>Tip</h3><p>Dates are stored as text, so <code>substr(txn_date, 1, 7)</code> gives the month, like <code>2025-03</code>. The warehouse speaks SQLite.</p>"); } },
        { id: "warehouse", label: "Warehouse (SQL)", icon: "⛁", render(p) { AH.LabTools.sql(p, TABLES, FILES); } }
      ];
    },
    tasks: [
      {
        id: "t1", type: "gap", skills: ["sql-basics"], files: FILES,
        prompt: "<b>Warm-up: how big is it?</b> Count the rows in <code>transactions</code>.",
        template: 'df = sql("SELECT ___(*) AS n FROM transactions")\nprint(df)',
        blanks: [{ q: "Which function counts the rows?", options: ["COUNT", "SUM", "AVG", "MAX"], answer: 0, why: { 1: "SUM adds up the values of a column. It needs a column, not *.", 2: "AVG averages a column.", 3: "MAX finds the largest value." } }],
        explain: "6,000 payments. COUNT(*) counts rows; it is the first query to run on any table."
      },
      {
        id: "t2", type: "gap", skills: ["sql-basics", "sql-groupby"], files: FILES,
        prompt: "<b>Warm-up: where are the payments made?</b> Count payments per country.",
        template: 'df = sql("SELECT txn_country, COUNT(*) AS n FROM transactions ___ txn_country ORDER BY n DESC")\nprint(df)',
        blanks: [{ q: "Which clause makes COUNT work separately for each country?", options: ["GROUP BY", "ORDER BY", "WHERE", "LIMIT"], answer: 0, why: { 1: "ORDER BY only sorts the rows. It does not group them.", 2: "WHERE filters rows before counting. It does not split them into groups.", 3: "LIMIT caps the number of rows returned." } }],
        explain: "GROUP BY turns one big count into one count per group."
      },
      {
        id: "t3", type: "code", skills: ["sql-basics"], files: FILES,
        prompt: "<b>How big is the business?</b> Write one query that returns a single row with three columns: <code>n</code> (number of payments), <code>total</code> (sum of <code>amount</code>) and <code>avg</code> (average <code>amount</code>). Save the result as <code>totals</code>.",
        starter: 'totals = sql("""\nSELECT ... AS n,\n       ... AS total,\n       ... AS avg\nFROM transactions\n""")\nprint(totals)\n',
        check: REF + R`need('totals')
if not check(isinstance(totals, pd.DataFrame) and len(totals) == 1, "totals has one row.", "[[totals]] should be the result of one SQL query returning a single row."):
    stop()
for c in ('n', 'total', 'avg'):
    if not check(c in totals.columns, f"Column {c} is there.", f"Name the column [[{c}]] using AS {c}."):
        stop()
check(int(totals.loc[0, 'n']) == len(_t), "n is right.", "n should be the number of rows: COUNT(*).")
check(abs(float(totals.loc[0, 'total']) - _t['amount'].sum()) < 1, "total is right.", "total should be SUM(amount).")
check(abs(float(totals.loc[0, 'avg']) - _t['amount'].mean()) < 0.5, "avg is right.", "avg should be AVG(amount).")
info("Remember the average: about ₹5,140 per payment. You'll revisit whether that is a typical payment.")`,
        hints: ["COUNT(*) counts rows, SUM(amount) adds them, AVG(amount) averages them.", "SELECT COUNT(*) AS n, SUM(amount) AS total, AVG(amount) AS avg FROM transactions", R`<code>SELECT COUNT(*) AS n, SUM(amount) AS total, AVG(amount) AS avg FROM transactions</code>`],
        explain: "6,000 payments worth about ₹3.08 crore, averaging about ₹5,140."
      },
      {
        id: "t4", type: "code", skills: ["sql-groupby"], files: FILES,
        prompt: "<b>Which months matter?</b> Return one row per month with columns <code>month</code> (<code>substr(txn_date, 1, 7)</code>) and <code>total</code> (sum of amount), highest first. Save as <code>monthly</code>, and store the best month's text (like <code>2025-03</code>) in <code>best_month</code>.",
        starter: 'monthly = sql("""\nSELECT substr(txn_date, 1, 7) AS month,\n       ... AS total\nFROM transactions\nGROUP BY ...\nORDER BY ... DESC\n""")\nbest_month = ...\nprint(monthly.head())\n',
        check: REF + R`need('monthly', 'best_month')
if not check(isinstance(monthly, pd.DataFrame) and {'month', 'total'} <= set(monthly.columns), "monthly has month and total.", "[[monthly]] needs the columns month and total."):
    stop()
_g = _t.groupby('month')['amount'].sum().sort_values(ascending=False)
check(len(monthly) == 12, "Twelve months.", f"Expected 12 rows, one per month; you have {len(monthly)}.")
check(abs(float(monthly['total'].iloc[0]) - _g.iloc[0]) < 1, "Highest month first, total is right.", "The first row should be the biggest month with its total. Check SUM(amount) and ORDER BY total DESC.")
check(str(best_month) == _g.index[0], "best_month is right.", "best_month should be the text of the top month, e.g. " + _g.index[0][:5] + "..")
info("The best month is only slightly ahead of the next two: seasonality here is mild.")`,
        hints: ["Use SUM(amount) for total, and GROUP BY the same month expression.", "GROUP BY month works in SQLite because it allows the alias. ORDER BY total DESC.", R`<code>SUM(amount)</code>, <code>GROUP BY month</code>, <code>ORDER BY total DESC</code>, then <code>best_month = monthly["month"].iloc[0]</code>`],
        explain: "Grouping by a derived month is the bread and butter of reporting. The winning month is October, but only narrowly."
      },
      {
        id: "t5", type: "code", skills: ["sql-joins", "sql-groupby"], files: FILES,
        prompt: "<b>Which kinds of merchants matter?</b> Join <code>transactions</code> to <code>merchants</code> and return <code>category</code> and <code>total</code> (sum of amount), highest first. Save as <code>by_cat</code> and the top category's name in <code>top_category</code>.",
        starter: 'by_cat = sql("""\nSELECT m.category, SUM(t.amount) AS total\nFROM transactions t\nJOIN merchants m ON ...\nGROUP BY ...\nORDER BY total DESC\n""")\ntop_category = ...\nprint(by_cat)\n',
        check: REF + R`need('by_cat', 'top_category')
if not check(isinstance(by_cat, pd.DataFrame) and {'category', 'total'} <= set(by_cat.columns), "by_cat has category and total.", "[[by_cat]] needs columns category and total."):
    stop()
_g = _d.groupby('category')['amount'].sum().sort_values(ascending=False)
check(len(by_cat) == len(_g), f"{len(_g)} categories, none lost in the join.", f"Expected {len(_g)} rows; you have {len(by_cat)}.")
check(abs(float(by_cat['total'].sum()) - _t['amount'].sum()) < 1, "Every payment is counted once.", "The totals don't add up to all payments. Check the join condition (merchant_id).")
check(str(top_category) == _g.index[0], "top_category is right.", "top_category should be the name at the top of your sorted result.")
info("Two categories make most of the money: that is a concentration worth telling Ravi about.")`,
        hints: ["Join on the shared key: t.merchant_id = m.merchant_id.", "GROUP BY m.category, then ORDER BY total DESC. top_category = by_cat['category'].iloc[0].", R`<code>JOIN merchants m ON t.merchant_id = m.merchant_id</code> <code>GROUP BY m.category</code>`],
        explain: "Electronics and Jewellery together make up about two-thirds of all money moved, far more than their share of payments."
      },
      {
        id: "t6", type: "code", skills: ["sql-basics"], files: FILES,
        prompt: "<b>How many risky payments?</b> Ravi defines risky as <b>amount above ₹5,000 from a new device</b> (<code>new_device = 1</code>). Count them with <code>WHERE</code> and save the number as <code>n_risky</code> (a plain number), and what share of all payments that is, as a percentage, in <code>pct_risky</code>.",
        starter: 'risky = sql("""\nSELECT COUNT(*) AS n\nFROM transactions\nWHERE ... AND ...\n""")\nn_risky = int(risky.loc[0, "n"])\npct_risky = ...\nprint(n_risky, pct_risky)\n',
        check: REF + R`need('n_risky', 'pct_risky')
if not (_isnum(n_risky) and _isnum(pct_risky)):
    check(False, '', "[[n_risky]] and [[pct_risky]] must be numbers. Replace the ... with code.")
    stop()
_n = int(((_t['amount'] > 5000) & (_t['new_device'] == 1)).sum())
check(int(n_risky) == _n, "n_risky is right.", "n_risky should count rows with amount > 5000 AND new_device = 1.")
check(abs(float(pct_risky) - _n / len(_t) * 100) < 0.05, "pct_risky is right.", "pct_risky = n_risky / 6000 * 100 (as a percentage, e.g. 3.7).")
info("Only a few percent of payments are risky by this definition, but they're the ones that matter for fraud.")`,
        hints: ["WHERE amount > 5000 AND new_device = 1.", "The share is n_risky divided by the total number of payments (6000), times 100.", R`<code>WHERE amount > 5000 AND new_device = 1</code>, <code>pct_risky = n_risky / 6000 * 100</code>`],
        explain: "220 payments, about 3.7% of all payments, match the rule."
      },
      {
        id: "t7", type: "choice", skills: ["sql-basics", "data-storytelling"],
        prompt: "The average payment is about ₹5,140, but many customers say their typical card payment is nearer ₹1,000–1,500. What is the best explanation?",
        options: [
          { id: "a", text: "A small number of very large payments (electronics, jewellery, travel) pull the average up, so the average overstates a typical payment." },
          { id: "b", text: "The average is wrong, so the query must have a bug." },
          { id: "c", text: "Customers are misremembering what they spend." },
          { id: "d", text: "SQL averages are always inflated." }
        ],
        correct: () => "a",
        why: (v) => ({ b: "The query is right. A skewed distribution can have an average far from the typical value.", c: "Customers are about right: the middle payment is a lot smaller than the average.", d: "AVG is exact. It is just sensitive to very large values." }[v]),
        hints: ["Think about what a few huge payments do to an average.", "Compare the biggest categories by money in your previous answer.", "Statement <b>a</b>."],
        explain: "Right. The average is dragged upward by a few big tickets. In the next challenge in this track you will measure that properly with the median and outlier fences."
      },
      {
        id: "t8", type: "memo", skills: ["data-storytelling", "sql-basics"], minWords: 55, rows: 8,
        prompt: "<b>Deliverable: the summary for Ravi.</b> In 4–6 sentences, give the size of the business, the best month, the top category, the number of risky payments, and one caution about the average.",
        rubric: () => [
          { id: "n", label: "Gives the number of payments (6,000)", test: (t) => /6,?000/.test(t) },
          { id: "m", label: "Names the best month (October / 2025-10)", test: (t) => /oct/i.test(t) || /2025-10/.test(t) },
          { id: "c", label: "Names the top category (Electronics)", test: (t) => /electronics/i.test(t) },
          { id: "r", label: "Gives the risky count (220)", test: (t) => /\b220\b/.test(t) },
          { id: "a", label: "Cautions that the average is skewed by large payments", test: (t) => /average|mean/i.test(t) && /skew|large|big|outlier|median|pull|inflat/i.test(t) }
        ],
        model: () => "<p><i>Ravi, the 2025 warehouse holds 6,000 card payments worth about ₹3.08 crore. October was the biggest month (about ₹31 lakh), though only narrowly ahead of July and August, so seasonality is mild. Electronics is the largest merchant category (about ₹1.04 crore), with Jewellery next, together about two-thirds of the money. 220 payments, about 3.7%, are above ₹5,000 from a new device. One caution: the average payment is about ₹5,140 but the typical payment is far lower, because a few very large tickets pull the average up, so I'd report the median too.</i></p>"
      }
    ],
    debrief() {
      return "<p><b>What a senior analyst would also do:</b></p><ul><li>Save the queries as views so the report can be re-run without retyping.</li><li>Check whether the best month is driven by a single large merchant.</li><li>Reconcile the total against finance's ledger before anyone quotes it.</li></ul>";
    }
  });
})();
