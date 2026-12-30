/* WEEK 2 */
const P3 = String.raw;

/* ------------------------------------------------------------------ 2.1 */
COURSE.add({
  id: "2.1", week: 2, type: "theory", title: "Why SQL, and why anomalies are hard", minutes: 25,
  files: ["txn_labels.csv"],
  objectives: [
    "Explain what a relational database is and when SQL beats a single DataFrame",
    "Name the three kinds of anomaly",
    "Explain why accuracy is a misleading score for rare events",
    "Calculate and interpret precision, recall and F1"
  ],
  blocks: [
    { t: "h", text: "When one table stops being enough" },
    { t: "p", html: "In Week 1 you loaded a CSV into memory and worked on it directly. That's fine for thousands of rows on your own machine. But in a real company the data usually lives in a <strong>relational database</strong>: many tables, millions or billions of rows, shared by many people at once, and kept consistent by the database itself. You can't (and shouldn't) copy all of it into a notebook. Instead you ask the database for just what you need, using <strong>SQL</strong> (“sequel”, Structured Query Language), the standard language for talking to databases." },
    { t: "p", html: "SQL is <em>declarative</em>: you describe the result you want, not the steps to compute it, and the database figures out an efficient way. It's one of the most durable skills in data work, because it's been the standard for roughly fifty years." },
    { t: "table", head: ["", "pandas", "SQL"], rows: [
      ["Where the data lives", "In your notebook's memory", "In a database server"],
      ["Best for", "Exploring, cleaning, modelling, charts", "Fetching, filtering and summarising large or shared data"],
      ["A filter", "<code>df[df.amount &gt; 5000]</code>", "<code>SELECT * FROM t WHERE amount &gt; 5000</code>"],
      ["A group summary", "<code>df.groupby('c')['x'].mean()</code>", "<code>SELECT c, AVG(x) FROM t GROUP BY c</code>"]
    ] },
    { t: "callout", kind: "note", title: "They work together", html: "A typical day: use SQL to pull the rows and columns you need out of the company database, then use pandas for the detailed analysis. Next session you'll practise exactly that." },

    { t: "h", text: "This week's data: a payments database" },
    { t: "p", html: "We'll use a small payments database with three linked tables:" },
    { t: "table", head: ["Table", "One row is…", "Columns"], rows: [
      ["<code>customers</code>", "a cardholder", "customer_id, home_country, segment, signup_year"],
      ["<code>merchants</code>", "a shop or service", "merchant_id, merchant_name, category, country"],
      ["<code>transactions</code>", "a single payment", "txn_id, customer_id, merchant_id, amount, hour, txn_country, new_device, txn_date"]
    ] },
    { t: "p", html: "Every transaction points to one customer and one merchant through the <strong>key</strong> columns <code>customer_id</code> and <code>merchant_id</code>, the same idea you met in Session 1.4." },

    { t: "h", text: "What is an anomaly?" },
    { t: "p", html: "An <strong>anomaly</strong> (or outlier) is an observation that doesn't fit the pattern of the rest. Anomaly detection powers fraud screening, equipment-failure alerts, network-intrusion detection and data-quality checks. Anomalies come in three flavours:" },
    { t: "table", head: ["Type", "Meaning", "Example"], rows: [
      ["<strong>Point</strong>", "One value is extreme on its own", "A ₹9,00,000 card payment when most are under ₹5,000"],
      ["<strong>Contextual</strong>", "Normal in general, unusual <em>in context</em>", "A 60-hour delivery is routine for a remote village but alarming within a city"],
      ["<strong>Collective</strong>", "Each item looks fine, but together they're odd", "Fifty ₹100 payments in five minutes"]
    ] },
    { t: "callout", kind: "why", title: "Why it's hard", html: "<p>Anomalies are <strong>rare</strong> (so there's little to learn from), they <strong>change</strong> (fraudsters adapt), and <strong>unusual isn't the same as bad</strong>: a customer on holiday abroad looks just like a stolen card. Every detector trades missed fraud against annoyed customers.</p>" },

    { t: "h", text: "The accuracy trap" },
    { t: "p", html: "Suppose 3.5% of transactions are fraudulent. I build a “detector” that never flags anything. How accurate is it? <strong>96.5%</strong>, because it's right about every legitimate transaction. And it catches zero fraud. <strong>Accuracy is meaningless when one class is rare.</strong> Check it with real data:" },
    { t: "try", id: "t1", title: "Accuracy of a detector that does nothing", files: ["txn_labels.csv"],
      code: P3`import pandas as pd

labels = pd.read_csv("txn_labels.csv")      # is_fraud: 1 = fraud, 0 = legitimate
fraud_rate = labels["is_fraud"].mean()

print(f"Fraud rate:                          {fraud_rate:.1%}")
print(f"Accuracy of a 'flag nothing' rule:   {1 - fraud_rate:.1%}")
print(f"Fraudulent transactions it catches:  0 of {labels['is_fraud'].sum()}")` },

    { t: "h", text: "Four outcomes, three useful scores" },
    { t: "p", html: "Compare what your detector <em>said</em> with what was <em>true</em>. Every transaction lands in one of four boxes (the <strong>confusion matrix</strong>):" },
    { t: "table", head: ["", "Truly fraud", "Truly legitimate"], rows: [
      ["<strong>Flagged</strong>", "<strong>True positive (TP)</strong>: caught it", "<strong>False positive (FP)</strong>: false alarm"],
      ["<strong>Not flagged</strong>", "<strong>False negative (FN)</strong>: missed fraud", "<strong>True negative (TN)</strong>: correctly ignored"]
    ] },
    { t: "ul", items: [
      "<strong>Precision</strong> = TP ÷ (TP + FP). <em>Of everything I flagged, how much was really fraud?</em> Low precision means lots of false alarms.",
      "<strong>Recall</strong> = TP ÷ (TP + FN). <em>Of all the real fraud, how much did I catch?</em> Low recall means fraud slips through.",
      "<strong>F1</strong> = 2 × precision × recall ÷ (precision + recall). A single score that's high only when <em>both</em> are high. It punishes lopsided detectors."
    ] },
    { t: "p", html: "<strong>Worked example.</strong> Of 6,000 transactions, 209 are fraud. Your detector flags 150, of which 100 are really fraud. Then TP = 100, FP = 50, FN = 109. Precision = 100/150 = <strong>0.67</strong>, recall = 100/209 = <strong>0.48</strong>, F1 = <strong>0.56</strong>. Try it yourself:" },
    { t: "try", id: "t2", title: "Compute the scores by hand",
      code: P3`tp = 100     # flagged and really fraud
fp = 50      # flagged but legitimate
fn = 109     # fraud we missed

precision = tp / (tp + fp)
recall = tp / (tp + fn)
f1 = 2 * precision * recall / (precision + recall)

print(f"precision {precision:.2f}   recall {recall:.2f}   F1 {f1:.2f}")

# Now change fp to 500 (flag far more transactions). What happens to precision? To recall?` },
    { t: "widget", kind: "confusion" },
    { t: "callout", kind: "tip", title: "Which matters more?", html: "It depends on the cost. If missing fraud is catastrophic and review is cheap, favour <strong>recall</strong>. If every flag triggers an expensive manual review, or blocks a real customer's card, favour <strong>precision</strong>. F1 weights them equally, which is a sensible default, not a law of nature." },

    { t: "h", text: "Scoring honestly: held-out data" },
    { t: "p", html: "If you design a rule by looking at some transactions and then score it on <em>the same transactions</em>, it will look better than it really is, because you've tailored it to those cases. The fix is simple: <strong>split your data</strong>. Study one part (<em>training</em> data), then score on a part you haven't touched (<em>held-out</em> data). That held-out score is a fair estimate of how the detector will behave tomorrow. You'll do exactly this in the next session." },

    { t: "quiz", id: "q1", q: "A dataset has 1,000 transactions, 10 of them fraud. A detector flags nothing. What's its accuracy, and is it any good?",
      options: ["99%, and it's excellent", "99%, but it catches no fraud at all so it's useless", "1%, because it found no fraud", "0%, because recall is zero"], answer: 1,
      why: "It's correct on all 990 legitimate transactions (99%), yet recall is zero. High accuracy on rare events proves nothing.", hint: "Count how many predictions are right, then ask what it caught." },
    { t: "quiz", id: "q2", q: "In plain words, what does <strong>precision</strong> measure?",
      options: ["The share of all fraud that was caught", "The share of flagged transactions that were really fraud", "The share of all predictions that were correct", "How fast the detector runs"], answer: 1,
      why: "Precision looks at the flagged pile and asks how pure it is. The share of fraud caught is <em>recall</em>.", hint: "Precision is about the flagged group." },
    { t: "quiz", id: "q3", q: "A detector flags 200 transactions and 90 of them are fraud. There are 100 frauds in total. Which is correct?",
      options: ["Precision 90%, recall 45%", "Precision 45%, recall 90%", "Precision 45%, recall 45%", "Precision 90%, recall 90%"], answer: 1,
      why: "Precision = 90/200 = 45%. Recall = 90/100 = 90%. It catches most fraud but raises many false alarms.", hint: "Precision divides by flagged (200); recall divides by actual fraud (100)." },
    { t: "quiz", id: "q4", q: "A bank's review team can only check 50 flagged transactions a day. Which score should they care about most when tuning the detector?",
      options: ["Recall, to catch every fraud", "Precision, so most of those 50 reviews are real fraud", "Accuracy", "None, since review is free"], answer: 1,
      why: "With limited review capacity, every false alarm wastes scarce time, so precision matters. (If missing fraud were hugely costly, you'd weigh recall more. It's always a trade-off.)", hint: "Think about what a false alarm costs when time is limited." },
    { t: "takeaways", items: [
      "SQL fetches and summarises data from databases; pandas analyses what you pull out.",
      "Anomalies come as point, contextual and collective, and <em>unusual ≠ wrong</em>.",
      "Never judge a rare-event detector by accuracy.",
      "<strong>Precision</strong> = purity of what you flagged; <strong>recall</strong> = share of real fraud caught; <strong>F1</strong> balances them.",
      "Always score on held-out data."
    ] }
  ]
});

/* ------------------------------------------------------------------ 2.2 */
COURSE.add({
  id: "2.2", week: 2, type: "skill", title: "SQL fundamentals", minutes: 45,
  files: ["transactions.csv", "txn_customers.csv", "merchants.csv"],
  objectives: [
    "Write SELECT queries with WHERE, ORDER BY and LIMIT",
    "Summarise with COUNT, SUM, AVG, GROUP BY and HAVING",
    "Combine tables with INNER and LEFT JOINs",
    "Read a query in the order the database runs it"
  ],
  blocks: [
    { t: "h", text: "Running SQL here" },
    { t: "p", html: "In this course the database is a small in-memory <strong>SQLite</strong> database (the same SQL dialect runs on a phone, in a browser, and underneath countless apps). You send a query with the helper <code>sql(\"...\")</code>; it returns the result as a pandas DataFrame, so SQL and pandas flow together. Triple quotes let you spread a query over several lines." },
    { t: "try", id: "t1", title: "Your first query",
      code: P3`# Which tables are in the database?
sql("SELECT name FROM sqlite_master WHERE type = 'table'")` },
    { t: "try", id: "t2", title: "Peek at each table",
      code: P3`print(sql("SELECT * FROM customers LIMIT 3"))
print()
print(sql("SELECT * FROM merchants LIMIT 3"))
print()
sql("SELECT * FROM transactions LIMIT 5")` },

    { t: "h", text: "SELECT … FROM … WHERE" },
    { t: "p", html: "Every query has the same backbone: <code>SELECT</code> the columns you want, <code>FROM</code> a table, and optionally <code>WHERE</code> to keep only rows that match a condition." },
    { t: "code", code: P3`SELECT txn_id, amount, hour          -- which columns (use * for all)
FROM transactions                  -- which table
WHERE amount > 20000 AND new_device = 1   -- which rows
ORDER BY amount DESC               -- sort (DESC = biggest first)
LIMIT 10;                          -- only the first 10` },
    { t: "ul", items: [
      "Comparisons: <code>=</code> (single equals!), <code>&lt;&gt;</code> or <code>!=</code>, <code>&gt;</code>, <code>&gt;=</code>, <code>&lt;</code>, <code>&lt;=</code>",
      "Combine with <code>AND</code>, <code>OR</code>, <code>NOT</code>; use brackets when mixing them",
      "Sets and ranges: <code>country IN ('US', 'GB')</code>, <code>hour BETWEEN 0 AND 5</code>",
      "Text patterns: <code>merchant_name LIKE 'Fuel%'</code> (<code>%</code> = anything)",
      "<strong>Text values use single quotes</strong>: <code>'Electronics'</code>. Double quotes are for column names."
    ] },
    { t: "callout", kind: "note", title: "Comments", html: "<code>--</code> starts a comment in SQL, the way <code>#</code> does in Python." },
    { t: "try", id: "t3", title: "Filter and sort",
      code: P3`sql("""
SELECT txn_id, amount, hour, txn_country
FROM transactions
WHERE hour BETWEEN 0 AND 5 AND new_device = 1
ORDER BY amount DESC
LIMIT 8
""")` },

    { t: "h", text: "Summarising: aggregates and GROUP BY" },
    { t: "p", html: "Aggregate functions collapse many rows into one number: <code>COUNT(*)</code>, <code>SUM(x)</code>, <code>AVG(x)</code>, <code>MIN(x)</code>, <code>MAX(x)</code>. Add <code>GROUP BY</code> to get one result per group, the SQL twin of pandas' <code>groupby</code>. Give results readable names with <code>AS</code>." },
    { t: "code", code: P3`SELECT txn_country,
       COUNT(*)    AS n_txns,
       AVG(amount) AS avg_amount
FROM transactions
GROUP BY txn_country
ORDER BY n_txns DESC;` },
    { t: "callout", kind: "warn", title: "The GROUP BY rule", html: "Every column in <code>SELECT</code> must either be inside an aggregate (<code>AVG(amount)</code>) or listed in <code>GROUP BY</code>. Otherwise the database doesn't know which value to show for each group." },
    { t: "h", text: "WHERE vs HAVING" },
    { t: "p", html: "<code>WHERE</code> filters <strong>rows before</strong> grouping. <code>HAVING</code> filters <strong>groups after</strong> aggregating. To keep only countries whose <em>average</em> amount is over 3,000 you need <code>HAVING</code>, because the average doesn't exist until the groups are formed:" },
    { t: "code", code: P3`SELECT txn_country, AVG(amount) AS avg_amount
FROM transactions
GROUP BY txn_country
HAVING AVG(amount) > 3000;` },
    { t: "quiz", id: "q1", q: "You want the merchant categories where the <em>average</em> transaction is above 5,000. Which clause holds that condition?",
      options: ["<code>WHERE AVG(amount) &gt; 5000</code>", "<code>HAVING AVG(amount) &gt; 5000</code> (after GROUP BY)", "<code>ORDER BY AVG(amount) &gt; 5000</code>", "<code>LIMIT 5000</code>"], answer: 1,
      why: "WHERE runs before grouping, when no averages exist yet. Conditions on aggregates belong in HAVING.", hint: "Which clause filters after the groups are formed?" },

    { t: "h", text: "JOIN: combining tables" },
    { t: "p", html: "A transaction row only has <code>merchant_id</code>, not the merchant's category. To get the category you <strong>join</strong> to the <code>merchants</code> table on the shared key. This is the same idea as <code>pd.merge</code>:" },
    { t: "code", code: P3`SELECT t.txn_id, t.amount, m.category        -- t. and m. say which table
FROM transactions AS t
INNER JOIN merchants AS m
        ON t.merchant_id = m.merchant_id      -- the matching rule
WHERE m.category = 'Jewelry';` },
    { t: "ul", items: [
      "<code>INNER JOIN</code> keeps only rows with a match on both sides.",
      "<code>LEFT JOIN</code> keeps every row from the left table, with NULL (blank) where there's no match.",
      "Short <strong>aliases</strong> (<code>t</code>, <code>m</code>) save typing and remove ambiguity when two tables share a column name."
    ] },
    { t: "try", id: "t4", title: "Join and summarise",
      code: P3`sql("""
SELECT m.category,
       COUNT(*)         AS n_txns,
       ROUND(AVG(t.amount), 0) AS avg_amount
FROM transactions AS t
JOIN merchants    AS m ON t.merchant_id = m.merchant_id
GROUP BY m.category
ORDER BY avg_amount DESC
""")` },
    { t: "h", text: "The order queries are written vs the order they run" },
    { t: "table", head: ["You write", "The database runs"], rows: [
      ["SELECT … ", "3rd to last. Picks columns after everything else"],
      ["FROM / JOIN", "1st. Builds the combined table"],
      ["WHERE", "2nd. Filters rows"],
      ["GROUP BY", "Then forms groups"],
      ["HAVING", "Then filters groups"],
      ["ORDER BY / LIMIT", "Last. Sorts and trims"]
    ] },
    { t: "p", html: "Written order: <code>SELECT → FROM → JOIN → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT</code>. Knowing the run order explains the errors: you can't use a <code>SELECT</code> alias inside <code>WHERE</code> in most databases, because WHERE ran earlier." },
    { t: "quiz", id: "q2", q: "A <code>LEFT JOIN</code> of transactions (left) to merchants returns how many rows, compared with the transactions table, if every transaction has exactly one matching merchant?",
      options: ["Fewer", "The same number", "More", "It depends on the column names"], answer: 1,
      why: "A left join keeps every left row, and a unique match adds no extra rows, so the count is unchanged. (Same logic as the pandas check in Session 1.4.)", hint: "Left keeps all left rows; each has exactly one match." },

    { t: "h", text: "Your turn: four queries" },
    { t: "ex", id: "e1", title: "Query 1: the biggest transactions", files: ["transactions.csv", "txn_customers.csv", "merchants.csv"],
      prompt: "<p>Return the 10 largest transactions by amount: columns <code>txn_id</code> and <code>amount</code>, biggest first.</p>",
      starter: P3`q1 = sql("""
SELECT ...
""")
q1`,
      check: P3`need('q1')
import pandas as pd
t = pd.read_csv('transactions.csv')
if not check(isinstance(q1, pd.DataFrame), "[[q1]] holds a query result.", "[[q1]] should be the DataFrame returned by sql(...)."):
    stop()
check({'txn_id','amount'} <= set(q1.columns), "Has the columns txn_id and amount.", "Select the columns [[txn_id]] and [[amount]].")
check(len(q1) == 10, "Exactly 10 rows.", f"Expected 10 rows; got {len(q1)}. Use LIMIT.")
if 'amount' in q1.columns:
    exp = t.nlargest(10, 'amount')['amount'].round(2).tolist()
    check([round(x,2) for x in q1['amount'].tolist()] == exp, "These are the 10 largest amounts, in order.", "The amounts aren't the top 10 in descending order. Use ORDER BY amount DESC.")`,
      hints: ["<code>SELECT txn_id, amount FROM transactions</code>", "Add <code>ORDER BY amount DESC LIMIT 10</code>"],
      solution: P3`q1 = sql("""
SELECT txn_id, amount
FROM transactions
ORDER BY amount DESC
LIMIT 10
""")
q1` },
    { t: "ex", id: "e2", title: "Query 2: category summary (needs a join)", files: ["transactions.csv", "txn_customers.csv", "merchants.csv"],
      prompt: "<p>For each merchant <code>category</code>, return the number of transactions (<code>n_txns</code>) and the average amount (<code>avg_amount</code>). The category lives in <code>merchants</code>, so you'll need a join. Columns exactly: <code>category</code>, <code>n_txns</code>, <code>avg_amount</code>.</p>",
      starter: P3`q2 = sql("""
SELECT ...
""")
q2`,
      check: P3`need('q2')
import pandas as pd, numpy as np
t = pd.read_csv('transactions.csv'); m = pd.read_csv('merchants.csv')
j = t.merge(m, on='merchant_id'); exp = j.groupby('category')['amount'].agg(n_txns='count', avg_amount='mean').reset_index()
if not check(isinstance(q2, pd.DataFrame), "[[q2]] holds a query result.", "[[q2]] should be the DataFrame returned by sql(...)."):
    stop()
if not check(list(q2.columns) == ['category','n_txns','avg_amount'], "Columns are category, n_txns, avg_amount.", f"Columns should be exactly category, n_txns, avg_amount (in that order). You have {list(q2.columns)}. Use AS to name them."):
    stop()
check(len(q2) == len(exp), f"{len(exp)} categories.", f"Expected {len(exp)} rows (one per category); got {len(q2)}. Did you GROUP BY category?")
got = q2.set_index('category').sort_index(); e = exp.set_index('category').sort_index()
if list(got.index) == list(e.index):
    check((got['n_txns'].values == e['n_txns'].values).all(), "Counts per category are right.", "The counts don't match. Check the JOIN and COUNT(*).")
    check(np.allclose(got['avg_amount'].astype(float).values, e['avg_amount'].values, atol=0.02), "Averages are right.", "The averages don't match. Use AVG(t.amount).")`,
      hints: ["<code>FROM transactions AS t JOIN merchants AS m ON t.merchant_id = m.merchant_id</code>", "<code>SELECT m.category, COUNT(*) AS n_txns, AVG(t.amount) AS avg_amount ... GROUP BY m.category</code>"],
      solution: P3`q2 = sql("""
SELECT m.category,
       COUNT(*)        AS n_txns,
       AVG(t.amount)   AS avg_amount
FROM transactions AS t
JOIN merchants    AS m ON t.merchant_id = m.merchant_id
GROUP BY m.category
""")
q2` },
    { t: "ex", id: "e3", title: "Query 3: top 5 customers by spend", files: ["transactions.csv", "txn_customers.csv", "merchants.csv"],
      prompt: "<p>Find the 5 customers with the highest <strong>total</strong> spend. Return <code>customer_id</code>, their <code>segment</code> (from <code>customers</code>) and <code>total_spent</code>, highest first.</p>",
      starter: P3`q3 = sql("""
SELECT ...
""")
q3`,
      check: P3`need('q3')
import pandas as pd, numpy as np
t = pd.read_csv('transactions.csv'); c = pd.read_csv('txn_customers.csv')
exp = t.groupby('customer_id')['amount'].sum().reset_index(name='total_spent').merge(c[['customer_id','segment']], on='customer_id').sort_values('total_spent', ascending=False).head(5)
if not check(isinstance(q3, pd.DataFrame), "[[q3]] holds a query result.", "[[q3]] should be the DataFrame returned by sql(...)."):
    stop()
if not check({'customer_id','segment','total_spent'} <= set(q3.columns), "Has customer_id, segment and total_spent.", f"Columns needed: customer_id, segment, total_spent. You have {list(q3.columns)}."):
    stop()
check(len(q3) == 5, "5 rows.", f"Expected 5 rows; got {len(q3)}. Use LIMIT 5.")
check(q3['customer_id'].tolist() == exp['customer_id'].tolist(), "The right customers, in the right order.", "The customers don't match. Group by customer, SUM the amount, ORDER BY total_spent DESC.")
if q3['customer_id'].tolist() == exp['customer_id'].tolist():
    check(np.allclose(q3['total_spent'].astype(float).values, exp['total_spent'].values, atol=0.05), "Totals are right.", "The totals don't match.")`,
      hints: ["Join <code>transactions</code> to <code>customers</code> on <code>customer_id</code>.", "<code>GROUP BY t.customer_id, c.segment</code> (both are non-aggregated columns!), then <code>ORDER BY total_spent DESC LIMIT 5</code>."],
      solution: P3`q3 = sql("""
SELECT t.customer_id, c.segment, SUM(t.amount) AS total_spent
FROM transactions AS t
JOIN customers    AS c ON t.customer_id = c.customer_id
GROUP BY t.customer_id, c.segment
ORDER BY total_spent DESC
LIMIT 5
""")
q3` },
    { t: "ex", id: "e4", title: "Query 4: HAVING in action", files: ["transactions.csv", "txn_customers.csv", "merchants.csv"],
      prompt: "<p>Which merchant categories have an <strong>average transaction amount above 5,000</strong>? Return <code>category</code> and <code>avg_amount</code>, highest average first.</p>",
      starter: P3`q4 = sql("""
SELECT ...
""")
q4`,
      check: P3`need('q4')
import pandas as pd, numpy as np
t = pd.read_csv('transactions.csv'); m = pd.read_csv('merchants.csv')
a = t.merge(m, on='merchant_id').groupby('category')['amount'].mean()
exp = a[a > 5000].sort_values(ascending=False)
if not check(isinstance(q4, pd.DataFrame), "[[q4]] holds a query result.", "[[q4]] should be the DataFrame returned by sql(...)."):
    stop()
if not check({'category','avg_amount'} <= set(q4.columns), "Has category and avg_amount.", f"Columns needed: category, avg_amount. You have {list(q4.columns)}."):
    stop()
check(set(q4['category']) == set(exp.index), f"The right categories: {', '.join(exp.index)}.", f"Expected {len(exp)} categories but got {len(q4)}. A condition on an average belongs in HAVING.")
check(q4['category'].tolist() == exp.index.tolist(), "Highest average first.", "Order by avg_amount DESC.")`,
      hints: ["Same join as Query 2, but group, then filter groups with <code>HAVING AVG(t.amount) &gt; 5000</code>."],
      solution: P3`q4 = sql("""
SELECT m.category, AVG(t.amount) AS avg_amount
FROM transactions AS t
JOIN merchants    AS m ON t.merchant_id = m.merchant_id
GROUP BY m.category
HAVING AVG(t.amount) > 5000
ORDER BY avg_amount DESC
""")
q4` },
    { t: "takeaways", items: [
      "Query skeleton: <code>SELECT … FROM … JOIN … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT</code>.",
      "<code>WHERE</code> filters rows <em>before</em> grouping; <code>HAVING</code> filters groups <em>after</em>.",
      "Every non-aggregated column in <code>SELECT</code> must appear in <code>GROUP BY</code>.",
      "Joins link tables on keys. Use aliases, and check row counts."
    ] }
  ]
});

/* ------------------------------------------------------------------ 2.3 */
COURSE.add({
  id: "2.3", week: 2, type: "sandbox", title: "Build a rule-based fraud detector", minutes: 50,
  files: ["transactions_enriched.csv", "txn_labels.csv"],
  objectives: [
    "Discover fraud signals by comparing fraud and legitimate transactions",
    "Combine several weak signals into one rule",
    "Score a detector with precision, recall and F1 on held-out data",
    "Tune a rule for fewer false alarms or fewer misses"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The scenario", html: "<p>You're the first analyst on a payments company's fraud team. There are <strong>6,000 transactions</strong>. The fraud team has reviewed and labelled the first <strong>3,000</strong> (<code>is_fraud</code> = 1 or 0). The other 3,000 are unlabelled, as they would be when they arrive tomorrow. Build a rule that flags the fraudulent ones, and you'll be scored on those unseen 3,000.</p>" },
    { t: "h", text: "The data" },
    { t: "table", head: ["Column", "Meaning"], rows: [
      ["<code>txn_id</code>", "Unique transaction ID (this is what you'll flag)"],
      ["<code>merchant_category</code>", "Grocery, Fuel, Dining, Pharmacy, Electronics, Travel, Jewelry, Online Gaming"],
      ["<code>amount</code>", "Transaction amount in ₹"],
      ["<code>hour</code>", "Hour of day (0 to 23)"],
      ["<code>txn_country</code> / <code>home_country</code>", "Where the purchase happened / where the cardholder lives"],
      ["<code>new_device</code>", "1 if the purchase came from a device never used before"]
    ] },
    { t: "h", text: "Step 1: study the labelled half" },
    { t: "p", html: "You can't write a good rule by guessing. Compare fraud with legitimate transactions on every signal and see which ones separate them. The pattern is <code>groupby(...)['is_fraud'].mean()</code>, the <strong>fraud rate</strong> within each group." },
    { t: "try", id: "t1", title: "Which signals separate fraud from legitimate?", files: ["transactions_enriched.csv", "txn_labels.csv"],
      code: P3`import pandas as pd

data = pd.read_csv("transactions_enriched.csv")
labels = pd.read_csv("txn_labels.csv")
train = data.iloc[:3000].merge(labels, on="txn_id")      # labelled history

train["foreign"] = (train["txn_country"] != train["home_country"]).astype(int)
train["night"] = (train["hour"] < 6).astype(int)

print("Overall fraud rate:", round(train["is_fraud"].mean(), 3))
print()
for col in ["new_device", "foreign", "night"]:
    print(train.groupby(col)["is_fraud"].mean().round(3).rename(f"fraud rate by {col}"))
    print()
print(train.groupby("merchant_category")["is_fraud"].agg(["mean", "count"]).round(3).sort_values("mean", ascending=False))` },
    { t: "p", html: "Read that output carefully. A signal is useful when the fraud rate is <strong>much higher</strong> in one group than the overall rate. Which two or three signals stand out? Is any one of them enough alone? (Hint: if it flags hundreds of legitimate transactions, it isn't.)" },
    { t: "callout", kind: "note", title: "Why combine signals?", html: "A single signal catches fraud but also flags many honest customers: plenty of people legitimately use a new phone, or shop abroad. But <em>a new device and a foreign country and 3am</em> together is rare among honest customers. Combining signals with <code>&amp;</code> (and) raises precision; combining with <code>|</code> (or) raises recall." },
    { t: "quiz", id: "q1", q: "Your rule flags 800 of 3,000 transactions and catches most fraud, but 700 flags are false alarms. Which change moves in the right direction?",
      options: ["Loosen the rule: replace an AND with an OR", "Tighten the rule: require more signals together", "Flag every transaction instead", "Do nothing, since recall is high"], answer: 1,
      why: "Many false alarms means <em>low precision</em>. Requiring more signals together (AND) shrinks the flagged pile to the most suspicious cases. The price is that some fraud may be missed.", hint: "Which makes the flagged pile smaller and purer?" },

    { t: "h", text: "Step 2: write your detector" },
    { t: "p", html: "Write a True/False expression that is True for every holdout transaction you want to flag, then collect their IDs into a list called <code>flagged</code>. The checker computes precision, recall and F1 on the unseen half." },
    { t: "callout", kind: "warn", title: "No peeking", html: "<code>txn_labels.csv</code> also contains the labels for the second half. Using them would defeat the point: you'd be scoring yourself on answers you've seen. The exercise is practice at honest evaluation, so make a rule from the first half only." },
    { t: "ex", id: "e1", title: "Sandbox: build and score your detector", timeout: 60000, files: ["transactions_enriched.csv", "txn_labels.csv"],
      prompt: "<p>Set <code>is_suspicious</code> to a True/False value for each <code>holdout</code> row. <strong>To pass:</strong> precision ≥ 0.40 <em>and</em> F1 ≥ 0.55 on the held-out transactions. You can run as many times as you like, and the checker shows your scores every time so you can tune.</p>",
      starter: P3`import pandas as pd

data = pd.read_csv('transactions_enriched.csv')
labels = pd.read_csv('txn_labels.csv')

# First 3,000 rows: labelled history to study. Last 3,000: your test set.
train = data.iloc[:3000].merge(labels, on='txn_id')
holdout = data.iloc[3000:].copy()

# Handy derived signals (applied to both halves)
for df in (train, holdout):
    df['foreign'] = (df['txn_country'] != df['home_country']).astype(int)
    df['night'] = (df['hour'] < 6).astype(int)

# --- explore 'train' here if you want (groupby ... ['is_fraud'].mean()) ---


# --- your rule: True where a holdout transaction looks fraudulent ---
is_suspicious = ...      # e.g. (holdout['new_device'] == 1) & (...)

flagged = list(holdout.loc[is_suspicious, 'txn_id'])
print(len(flagged), 'transactions flagged')`,
      check: P3`need('flagged')
import pandas as pd
data = pd.read_csv('transactions_enriched.csv'); lab = pd.read_csv('txn_labels.csv')
hold = data.iloc[3000:].merge(lab, on='txn_id')
try:
    f = set(flagged)
except TypeError:
    f = None
if not check(f is not None, "[[flagged]] is a collection of IDs.", "[[flagged]] should be a list of txn_id values."):
    stop()
ids = set(hold['txn_id'])
check(len(f - ids) == 0, "Every flagged ID is a holdout transaction.", f"{len(f - ids)} flagged IDs are not holdout transactions. Flag only rows of [[holdout]].")
f = f & ids
if not check(len(f) > 0, f"{len(f)} transactions flagged.", "Nothing flagged. Your rule is too strict (or still the placeholder)."):
    stop()
check(len(f) <= 0.15 * len(ids), "Flagging a sensible share of transactions.", "You flagged more than 15% of all transactions. A review team can't check that many.")
fraud_ids = set(hold.loc[hold['is_fraud'] == 1, 'txn_id'])
tp = len(f & fraud_ids); prec = tp / len(f); rec = tp / len(fraud_ids); f1 = 2*prec*rec/(prec+rec) if tp else 0.0
info(f"Held-out score: precision {prec:.2f}, recall {rec:.2f}, F1 {f1:.2f}  ({len(f)} flagged; {tp} of {len(fraud_ids)} fraudulent caught)")
check(prec >= 0.40, f"Precision {prec:.2f} is high enough (needs ≥ 0.40).", f"Precision {prec:.2f} is below 0.40: too many false alarms. Tighten the rule (require more signals together).")
check(f1 >= 0.55, f"F1 {f1:.2f} clears the bar (needs ≥ 0.55).", f"F1 {f1:.2f} is below 0.55. " + ("Recall is the weak side: loosen a condition or add another signal." if rec < prec else "Precision is the weak side: require more signals together."))`,
      hints: ["Look at your exploration output: <code>new_device</code>, <code>foreign</code> and <code>night</code> all raise the fraud rate a lot.", "Try requiring <code>new_device == 1</code> <strong>and</strong> at least one of the other signals: <code>(holdout['foreign'] == 1) | (holdout['night'] == 1)</code>.", "If precision is fine but recall is weak, add another condition joined with <code>|</code>, such as a risky merchant category."],
      solution: P3`import pandas as pd

data = pd.read_csv('transactions_enriched.csv')
labels = pd.read_csv('txn_labels.csv')

train = data.iloc[:3000].merge(labels, on='txn_id')
holdout = data.iloc[3000:].copy()

for df in (train, holdout):
    df['foreign'] = (df['txn_country'] != df['home_country']).astype(int)
    df['night'] = (df['hour'] < 6).astype(int)

# A new device combined with either a foreign country or a night-time purchase
is_suspicious = (holdout['new_device'] == 1) & ((holdout['foreign'] == 1) | (holdout['night'] == 1))

flagged = list(holdout.loc[is_suspicious, 'txn_id'])
print(len(flagged), 'transactions flagged')` },
    { t: "quiz", id: "q2", q: "You tune your rule until it scores F1 = 0.80 on the <strong>labelled</strong> first half, but only 0.45 on the unseen second half. What most likely happened?",
      options: ["The second half is easier", "The rule was tailored to the first half (overfitting), so it doesn't generalise", "F1 isn't a valid metric", "The checker is broken"], answer: 1,
      why: "Tuning against the same data you score on bakes that data's quirks into the rule. The unseen half is the honest estimate, which is why we always hold data out.", hint: "Which half gives the trustworthy score?" },
    { t: "reflect", id: "r1", min: 80, prompt: "Describe your detector in two or three sentences: which signals did you combine, and what was the trade-off you chose between false alarms and missed fraud? What would you try next?",
      placeholder: "My rule flags transactions where…, which gave precision … and recall …. Next I would…" },
    { t: "takeaways", items: [
      "Find signals by comparing the fraud rate across groups on <strong>labelled</strong> data.",
      "AND-ing signals raises precision; OR-ing raises recall.",
      "Score on held-out data, never on the data you designed the rule from.",
      "There's no free lunch: every rule trades false alarms against missed fraud."
    ] }
  ]
});

/* ------------------------------------------------------------------ 2.4 */
COURSE.add({
  id: "2.4", week: 2, type: "case", title: "z-score and IQR in practice", minutes: 50,
  files: ["deliveries.csv"], packages: ["matplotlib"],
  objectives: [
    "Calculate z-scores and IQR fences and say when each works",
    "Explain why skewed data and mixed groups break the simple rules",
    "Use a log transform and per-group baselines to detect contextual outliers",
    "Choose and justify a method by comparing its results"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The brief", html: "<p>A logistics company logs how long each parcel takes to deliver. Operations has confirmed that some deliveries are wrong: <strong>logging errors</strong> (delivered in minutes, which is impossible) and <strong>lost or stuck parcels</strong> (hundreds of hours). The rest are genuine, including slow-but-normal remote-area deliveries. Find the bad ones without flooding the team with false alarms.</p>" },
    { t: "h", text: "Method 1: the z-score" },
    { t: "p", html: "A <strong>z-score</strong> says how many standard deviations a value sits from the mean:" },
    { t: "code", code: P3`z = (x - mean) / std` },
    { t: "p", html: "The classic rule flags anything with <code>|z| &gt; 3</code>. For a bell-shaped (normal) distribution that's about 0.3% of values, so a flagged value really is rare. The method has two weaknesses:" },
    { t: "ul", items: [
      "<strong>Outliers distort the very mean and standard deviation used to find them.</strong> A few enormous values inflate the std, which makes <em>everything</em> look less extreme (“masking”).",
      "<strong>It assumes a symmetrical, bell-shaped distribution.</strong> Durations, prices and incomes are usually skewed with a long right tail, so the rule misfires."
    ] },
    { t: "h", text: "Method 2: the IQR rule (Tukey fences)" },
    { t: "p", html: "Sort the data. <strong>Q1</strong> is the 25th percentile, <strong>Q3</strong> the 75th, and <strong>IQR = Q3 − Q1</strong> is the spread of the middle half. Flag anything outside the “fences”:" },
    { t: "code", code: P3`lower = Q1 - 1.5 * IQR
upper = Q3 + 1.5 * IQR        # flag x < lower or x > upper` },
    { t: "p", html: "Because quartiles ignore the extremes, outliers can't distort them. That's why this is a <strong>robust</strong> method, and it's what a box plot draws. But on a heavily skewed variable, the upper fence can still sit too low, and it flags lots of legitimate large values." },
    { t: "h", text: "Two upgrades for messy real data" },
    { t: "steps", items: [
      { title: "Log-transform skewed values", html: "Taking <code>np.log(x)</code> pulls in a long right tail and often makes the data roughly symmetrical, so z-scores and IQR behave. (Only valid for positive values.)" },
      { title: "Use a baseline per group", html: "A 60-hour delivery is normal for a remote area and extreme for a city. Compute the mean/std (or quartiles) <em>within each route type</em> with <code>groupby(...).transform(...)</code>, and judge each delivery against its own peers. This is catching <strong>contextual</strong> anomalies." }
    ] },
    { t: "try", id: "t1", title: "Look at the data first",
      code: P3`import pandas as pd
import matplotlib.pyplot as plt

d = pd.read_csv("deliveries.csv")
print(d.groupby("route")["delivery_hours"].describe().round(1))

fig, axes = plt.subplots(1, 2, figsize=(10, 3.6))
axes[0].hist(d["delivery_hours"], bins=80, color="#5F49E7")
axes[0].set_title("All deliveries: long right tail")
axes[0].set_xlabel("Delivery time (hours)")
d.boxplot(column="delivery_hours", by="route", ax=axes[1])
axes[1].set_title("Each route has its own normal")
axes[1].set_xlabel("Route"); axes[1].set_ylabel("Hours")
fig.suptitle("")` },
    { t: "p", html: "Notice the three routes have clearly different typical times. Any single global cut-off will be wrong for at least one of them." },
    { t: "quiz", id: "q1", q: "Why can a handful of extreme outliers make the z-score rule <em>miss</em> them?",
      options: ["z-scores can't be negative", "The outliers inflate the standard deviation, so their own z-scores shrink", "z-scores only work on integers", "They don't, since z-scores always work"], answer: 1,
      why: "The standard deviation is itself computed using the outliers. Big outliers make it bigger, which reduces every value's z-score. This is called masking.", hint: "What is the outlier doing to the std?" },

    { t: "h", text: "The case: three tasks" },
    { t: "ex", id: "e1", title: "Task 1: global z-score", files: ["deliveries.csv"],
      prompt: "<p>Create <code>flag_z</code>: a list of <code>delivery_id</code>s whose <code>delivery_hours</code> has |z| &gt; 3, using the <strong>global</strong> mean and standard deviation (pandas' <code>.std()</code>).</p>",
      starter: P3`import pandas as pd
d = pd.read_csv('deliveries.csv')
h = d['delivery_hours']

z = ...
flag_z = ...

print(len(flag_z), 'flagged by global z-score')`,
      check: P3`need('flag_z')
import pandas as pd
d = pd.read_csv('deliveries.csv'); h = d['delivery_hours']
exp = set(d.loc[((h - h.mean()) / h.std()).abs() > 3, 'delivery_id'])
got = set(flag_z)
check(got == exp, f"{len(exp)} deliveries have |z| > 3 ✓", f"Expected {len(exp)} flagged deliveries; you have {len(got)}. z = (x - mean) / std, flag where |z| > 3 (both tails).")`,
      hints: ["<code>z = (h - h.mean()) / h.std()</code>", "<code>flag_z = list(d.loc[z.abs() &gt; 3, 'delivery_id'])</code>"],
      solution: P3`import pandas as pd
d = pd.read_csv('deliveries.csv')
h = d['delivery_hours']

z = (h - h.mean()) / h.std()
flag_z = list(d.loc[z.abs() > 3, 'delivery_id'])
print(len(flag_z), 'flagged by global z-score')` },
    { t: "ex", id: "e2", title: "Task 2: global IQR fences", files: ["deliveries.csv"],
      prompt: "<p>Create <code>flag_iqr</code>: <code>delivery_id</code>s outside the fences <code>Q1 − 1.5·IQR</code> and <code>Q3 + 1.5·IQR</code>, computed globally with <code>.quantile()</code>. Then compare the two counts. Why might they differ so much?</p>",
      starter: P3`import pandas as pd
d = pd.read_csv('deliveries.csv')
h = d['delivery_hours']

q1 = ...
q3 = ...
iqr = ...
flag_iqr = ...

print(len(flag_iqr), 'flagged by global IQR')`,
      check: P3`need('flag_iqr')
import pandas as pd
d = pd.read_csv('deliveries.csv'); h = d['delivery_hours']
q1, q3 = h.quantile(0.25), h.quantile(0.75); i = q3 - q1
exp = set(d.loc[(h < q1 - 1.5*i) | (h > q3 + 1.5*i), 'delivery_id'])
got = set(flag_iqr)
check(got == exp, f"{len(exp)} deliveries fall outside the IQR fences ✓", f"Expected {len(exp)} flagged; you have {len(got)}. Fences: Q1 - 1.5*IQR and Q3 + 1.5*IQR, flagging both sides.")
info("Compare: the IQR rule flags far more deliveries than the z-score rule. Many are slow but legitimate (remote routes).")`,
      hints: ["<code>q1, q3 = h.quantile(0.25), h.quantile(0.75)</code>", "<code>iqr = q3 - q1</code>, then <code>(h &lt; q1 - 1.5*iqr) | (h &gt; q3 + 1.5*iqr)</code>."],
      solution: P3`import pandas as pd
d = pd.read_csv('deliveries.csv')
h = d['delivery_hours']

q1 = h.quantile(0.25)
q3 = h.quantile(0.75)
iqr = q3 - q1
flag_iqr = list(d.loc[(h < q1 - 1.5 * iqr) | (h > q3 + 1.5 * iqr), 'delivery_id'])
print(len(flag_iqr), 'flagged by global IQR')` },
    { t: "ex", id: "e3", title: "Task 3: find the bad parcels", timeout: 60000, files: ["deliveries.csv"],
      prompt: "<p>Both global methods have problems. Build a <strong>better</strong> detector and put the <code>delivery_id</code>s it flags in <code>flagged</code>. Operations confirms there are 20 genuinely bad deliveries. <strong>To pass:</strong> catch at least 15 of them (recall ≥ 0.75) with at least 60% of your flags being truly bad (precision ≥ 0.60).</p><p>Think about the two upgrades: <em>log transform</em> and <em>per-route baselines</em>.</p>",
      starter: P3`import numpy as np
import pandas as pd

d = pd.read_csv('deliveries.csv')

# Idea: work on log(hours) and judge each delivery against its own route's mean/std
d['log_hours'] = np.log(d['delivery_hours'])
g = d.groupby('route')['log_hours']

d['z_route'] = ...        # (log_hours - route mean) / route std   (hint: transform)

flagged = list(d.loc[..., 'delivery_id'])
print(len(flagged), 'flagged')`,
      check: P3`need('flagged')
import pandas as pd
d = pd.read_csv('deliveries.csv')
bad = set(d.loc[(d['delivery_hours'] < 0.5) | (d['delivery_hours'] > 250), 'delivery_id'])
try:
    f = set(flagged)
except TypeError:
    f = None
if not check(f is not None, "[[flagged]] is a collection of IDs.", "[[flagged]] should be a list of delivery_id values."):
    stop()
if not check(len(f) > 0, f"{len(f)} deliveries flagged.", "Nothing flagged yet."):
    stop()
tp = len(f & bad); prec = tp / len(f); rec = tp / len(bad)
info(f"Score: flagged {len(f)}; {tp} of the {len(bad)} bad deliveries caught  →  precision {prec:.2f}, recall {rec:.2f}")
check(rec >= 0.75, f"Recall {rec:.2f}: you found most of the bad deliveries.", f"Recall {rec:.2f} is below 0.75. You're missing bad deliveries. Is your threshold too strict, or a baseline distorted?")
check(prec >= 0.60, f"Precision {prec:.2f}: your flags are mostly genuinely bad.", f"Precision {prec:.2f} is below 0.60. You're flagging normal-but-slow deliveries. Try per-route baselines and/or a log transform.")`,
      hints: ["Compare each delivery with others on <em>its own route</em>: <code>g.transform('mean')</code> and <code>g.transform('std')</code> give per-row group statistics.", "<code>d['z_route'] = (d['log_hours'] - g.transform('mean')) / g.transform('std')</code>", "Flag <code>d['z_route'].abs() &gt; 3</code>. (A per-route IQR on the log scale also works.)"],
      solution: P3`import numpy as np
import pandas as pd

d = pd.read_csv('deliveries.csv')
d['log_hours'] = np.log(d['delivery_hours'])
g = d.groupby('route')['log_hours']

d['z_route'] = (d['log_hours'] - g.transform('mean')) / g.transform('std')

flagged = list(d.loc[d['z_route'].abs() > 3, 'delivery_id'])
print(len(flagged), 'flagged')` },
    { t: "reflect", id: "r1", min: 100, prompt: "Compare the three approaches in a few sentences: how many deliveries did the global z-score, global IQR and your final method flag, and <em>why</em> did the global IQR flag so many more than the others?",
      placeholder: "The global z-score flagged … while the global IQR flagged …, because the data is … and routes differ …" },
    { t: "quiz", id: "q2", q: "A 55-hour delivery is flagged by a global rule. It's on a Remote route, where typical times are 50 to 90 hours. This is a…",
      options: ["True positive", "False positive caused by ignoring context", "True negative", "Data entry error"], answer: 1,
      why: "55 hours is normal for a Remote route. A global rule ignores that context and raises a false alarm. Per-group baselines fix it.", hint: "Is 55 hours normal for that route?" },
    { t: "takeaways", items: [
      "<strong>z-score</strong> assumes bell-shaped data and is itself distorted by outliers; <strong>IQR</strong> is robust but can over-flag skewed data.",
      "Skewed positive data: <strong>log-transform</strong> first.",
      "Mixed populations need <strong>per-group baselines</strong> to catch contextual anomalies.",
      "Compare methods by what they flag, not just how many. Count and quality both matter."
    ] }
  ]
});

/* ------------------------------------------------------------------ 2.5 */
COURSE.add({
  id: "2.5", week: 2, type: "synth", title: "Weekly project: the detection report", minutes: 60,
  files: ["transactions.csv", "txn_customers.csv", "merchants.csv", "txn_labels.csv"],
  objectives: [
    "Pull a modelling table out of a database with a multi-table SQL query",
    "Build a transparent risk score from several signals",
    "Rank transactions and measure how good the top of the ranking is",
    "Write a short, clear rationale for the most suspicious cases"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The brief", html: "<p>The fraud team's reviewers can only look at about <strong>20 transactions a day</strong>. Your job: from the full payments database, produce a <strong>ranked list of the 20 most suspicious transactions</strong> and a short written rationale for the top five.</p><p>You'll combine this week's skills: SQL to pull the data, pandas to score it, and judgement to explain it.</p>" },
    { t: "p", html: "A <strong>risk score</strong> is a simple, transparent alternative to a yes/no rule: count how many warning signs a transaction shows. More signs, more suspicious, and you can rank. Ranking suits limited review capacity: you take the top <em>N</em> instead of arguing about a threshold." },
    { t: "table", head: ["Signal", "+1 point when…"], rows: [
      ["New device", "<code>new_device = 1</code>"],
      ["Foreign", "<code>txn_country</code> differs from the customer's <code>home_country</code>"],
      ["Night-time", "<code>hour &lt; 6</code>"],
      ["Risky category", "merchant category is Electronics, Jewelry, Travel or Online Gaming"],
      ["High amount", "<code>amount &gt; 8000</code>"]
    ] },
    { t: "ex", id: "a1", title: "Step 1: build the table with SQL", files: ["transactions.csv", "txn_customers.csv", "merchants.csv", "txn_labels.csv"],
      prompt: "<p>Write one SQL query that returns every transaction (6,000 rows) with these columns: <code>txn_id</code>, <code>amount</code>, <code>hour</code>, <code>txn_country</code>, <code>new_device</code>, <code>home_country</code> (from <code>customers</code>) and <code>category</code> (from <code>merchants</code>). Store it in <code>txns</code>.</p>",
      starter: P3`txns = sql("""
SELECT ...
FROM transactions AS t
JOIN ...
JOIN ...
""")
print(txns.shape)
txns.head()`,
      check: P3`need('txns')
import pandas as pd
t = pd.read_csv('transactions.csv'); c = pd.read_csv('txn_customers.csv'); m = pd.read_csv('merchants.csv')
if not check(isinstance(txns, pd.DataFrame), "[[txns]] is a DataFrame.", "[[txns]] should be the result of sql(...)."):
    stop()
need_cols = ['txn_id','amount','hour','txn_country','new_device','home_country','category']
missing = [x for x in need_cols if x not in txns.columns]
if not check(not missing, "All 7 columns present.", f"Missing columns: {missing}."):
    stop()
check(len(txns) == len(t), f"All {len(t)} transactions kept.", f"Expected {len(t)} rows; got {len(txns)}. Did a join drop or duplicate rows?")
check(txns['txn_id'].is_unique, "No duplicated transactions.", "Some transactions appear twice. Check your join keys.")
exp = t.merge(c[['customer_id','home_country']], on='customer_id').merge(m[['merchant_id','category']], on='merchant_id').set_index('txn_id')
got = txns.set_index('txn_id')
ok = got.index.isin(exp.index).all() and (got['category'] == exp.loc[got.index, 'category']).all() and (got['home_country'] == exp.loc[got.index, 'home_country']).all()
check(ok, "Category and home country match the source tables.", "Category or home_country values don't match the source tables. Check the join conditions.")`,
      hints: ["Join <code>customers AS c ON t.customer_id = c.customer_id</code> and <code>merchants AS m ON t.merchant_id = m.merchant_id</code>.", "Select <code>t.txn_id, t.amount, t.hour, t.txn_country, t.new_device, c.home_country, m.category</code>."],
      solution: P3`txns = sql("""
SELECT t.txn_id, t.amount, t.hour, t.txn_country, t.new_device,
       c.home_country, m.category
FROM transactions AS t
JOIN customers AS c ON t.customer_id = c.customer_id
JOIN merchants AS m ON t.merchant_id = m.merchant_id
""")
print(txns.shape)
txns.head()` },
    { t: "ex", id: "a2", title: "Step 2: score every transaction", files: ["transactions.csv", "txn_customers.csv", "merchants.csv", "txn_labels.csv"],
      prompt: "<p>Add a <code>risk</code> column to <code>txns</code>: the number of the five signals above (0 to 5) that each transaction shows.</p>",
      starter: P3`txns = sql("""
SELECT t.txn_id, t.amount, t.hour, t.txn_country, t.new_device,
       c.home_country, m.category
FROM transactions AS t
JOIN customers AS c ON t.customer_id = c.customer_id
JOIN merchants AS m ON t.merchant_id = m.merchant_id
""")

risky = ['Electronics', 'Jewelry', 'Travel', 'Online Gaming']

txns['risk'] = ...      # add up five 0/1 signals

txns['risk'].value_counts().sort_index()`,
      check: P3`need('txns')
import pandas as pd
if not check('risk' in txns.columns, "[[risk]] column exists.", "Add a [[risk]] column to [[txns]]."):
    stop()
r = ((txns['new_device'] == 1).astype(int) + (txns['txn_country'] != txns['home_country']).astype(int)
     + (txns['hour'] < 6).astype(int) + txns['category'].isin(['Electronics','Jewelry','Travel','Online Gaming']).astype(int)
     + (txns['amount'] > 8000).astype(int))
check((txns['risk'] == r).all(), "Risk scores are correct for every row.", f"{int((txns['risk'] != r).sum())} rows have the wrong score. Add exactly the five signals (each 0 or 1).")
check(txns['risk'].between(0, 5).all(), "All scores are between 0 and 5.", "Scores should range from 0 to 5.")`,
      hints: ["Booleans add up: <code>(txns['new_device'] == 1).astype(int) + ...</code>", "Foreign: <code>txns['txn_country'] != txns['home_country']</code>. Risky: <code>txns['category'].isin(risky)</code>."],
      solution: P3`txns = sql("""
SELECT t.txn_id, t.amount, t.hour, t.txn_country, t.new_device,
       c.home_country, m.category
FROM transactions AS t
JOIN customers AS c ON t.customer_id = c.customer_id
JOIN merchants AS m ON t.merchant_id = m.merchant_id
""")

risky = ['Electronics', 'Jewelry', 'Travel', 'Online Gaming']

txns['risk'] = ((txns['new_device'] == 1).astype(int)
                + (txns['txn_country'] != txns['home_country']).astype(int)
                + (txns['hour'] < 6).astype(int)
                + txns['category'].isin(risky).astype(int)
                + (txns['amount'] > 8000).astype(int))

txns['risk'].value_counts().sort_index()` },
    { t: "ex", id: "a3", title: "Step 3: the review list", files: ["transactions.csv", "txn_customers.csv", "merchants.csv", "txn_labels.csv"],
      prompt: "<p>Create <code>top20</code>: the 20 highest-<code>risk</code> transactions, with ties broken by larger <code>amount</code> first. Keep the columns <code>txn_id</code>, <code>risk</code> and <code>amount</code> (at least). The checker then reveals how many were truly fraudulent. A good ranking should have at least 15.</p>",
      starter: P3`txns = sql("""
SELECT t.txn_id, t.amount, t.hour, t.txn_country, t.new_device,
       c.home_country, m.category
FROM transactions AS t
JOIN customers AS c ON t.customer_id = c.customer_id
JOIN merchants AS m ON t.merchant_id = m.merchant_id
""")
risky = ['Electronics', 'Jewelry', 'Travel', 'Online Gaming']
txns['risk'] = ((txns['new_device'] == 1).astype(int)
                + (txns['txn_country'] != txns['home_country']).astype(int)
                + (txns['hour'] < 6).astype(int)
                + txns['category'].isin(risky).astype(int)
                + (txns['amount'] > 8000).astype(int))

# 20 highest risk; ties -> larger amount first
top20 = ...

top20`,
      check: P3`need('top20')
import pandas as pd
lab = pd.read_csv('txn_labels.csv')
if not check(isinstance(top20, pd.DataFrame) and {'txn_id','risk','amount'} <= set(top20.columns), "[[top20]] has txn_id, risk and amount.", "[[top20]] should be a DataFrame with at least txn_id, risk and amount."):
    stop()
check(len(top20) == 20, "20 rows.", f"Expected 20 rows; got {len(top20)}. Use head(20) or nlargest(20, ...).")
srt = top20.sort_values(['risk','amount'], ascending=False)
check(list(top20['txn_id']) == list(srt['txn_id']), "Sorted by risk, then amount (highest first).", "Sort by risk descending, then amount descending.")
fr = int(lab.set_index('txn_id').loc[top20['txn_id'], 'is_fraud'].sum())
info(f"Reveal: {fr} of your top 20 were confirmed fraud.")
check(fr >= 15, f"{fr} of 20 are real fraud. That's a strong review list.", f"Only {fr} of 20 are real fraud (need 15). Check your risk scores and the tie-break.")`,
      hints: ["<code>txns.sort_values(['risk', 'amount'], ascending=[False, False]).head(20)</code>"],
      solution: P3`txns = sql("""
SELECT t.txn_id, t.amount, t.hour, t.txn_country, t.new_device,
       c.home_country, m.category
FROM transactions AS t
JOIN customers AS c ON t.customer_id = c.customer_id
JOIN merchants AS m ON t.merchant_id = m.merchant_id
""")
risky = ['Electronics', 'Jewelry', 'Travel', 'Online Gaming']
txns['risk'] = ((txns['new_device'] == 1).astype(int)
                + (txns['txn_country'] != txns['home_country']).astype(int)
                + (txns['hour'] < 6).astype(int)
                + txns['category'].isin(risky).astype(int)
                + (txns['amount'] > 8000).astype(int))

top20 = txns.sort_values(['risk', 'amount'], ascending=[False, False]).head(20)
top20` },
    { t: "reflect", id: "r1", min: 150, prompt: "Write the findings note to the fraud team (about 5 sentences). Describe your five-signal score and how it ranks transactions, name the characteristics shared by your top five, and say honestly what this approach <em>can't</em> do (what kinds of fraud would it miss, and which honest customers might it wrongly flag?).",
      placeholder: "I ranked transactions by counting five warning signs… My top five all show… A limitation is…" },
    { t: "checklist", id: "k1", title: "Project checklist", items: [
      "I pulled my data with a SQL join rather than loading raw files",
      "I can explain each of the five signals in plain language",
      "I measured the quality of my ranking, not just produced it",
      "I named at least one limitation of a counting-signals approach"
    ] },
    { t: "takeaways", items: [
      "SQL gets exactly the data you need from multiple tables; pandas does the analysis.",
      "A <strong>risk score</strong> (count of warning signs) is transparent, and ranking suits limited review capacity.",
      "Measure the top of your ranking: of the first 20, how many are real?",
      "Always state what your method can't catch. That's part of the finding."
    ] }
  ]
});
