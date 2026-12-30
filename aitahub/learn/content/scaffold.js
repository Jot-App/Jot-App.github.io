/* Scaffolding overlay.
   Weeks 0-2: "Try it" cells become fill-the-gap (choose the one option that fits, then Run).
   Week 3:    "Try it" cells become gap exercises with a hint ladder (no options; last hint = the answer).
   The full working code stays in each block's `code`; this file only adds gaps/hints on top. */
(function () {
  const R = String.raw;
  const blk = (sid, bid) => COURSE.byId(sid).blocks.find((b) => b.id === bid);
  const O = (c, why) => ({ c, why });

  /* ---------- fill-the-gap (Weeks 1-2) ---------- */
  function gapChoice(sid, bid, template, blanks) {
    const b = blk(sid, bid);
    // sanity: filling every blank with its answer must give back the original code
    let t = template; blanks.forEach((bl) => { t = t.replace("___", bl.options[bl.answer].c); });
    const ws = (x) => x.replace(/\s+/g, " ").trim();
    if (ws(t) !== ws(b.code)) console.warn("scaffold mismatch", sid, bid);
    b.template = template; b.blank = blanks; b.code = template;
    b._orig = t;
  }

  /* 1.1 */
  gapChoice("1.1", "t1", R`# Press Run (or Ctrl+Enter). Then change something and run it again.
print("Hello, data!")

prices = [499, 1299, 250, 3100]
print("Number of items:", len(prices))
print("Average price:", ___)

# The last line of a cell is displayed automatically
max(prices)`, [
    { q: "Complete the average: the <strong>sum</strong> of the prices divided by <strong>how many</strong> there are.",
      options: [
        O("sum(prices) * len(prices)", "Multiplying the total by the count gives a much bigger number, not an average."),
        O("max(prices) / len(prices)", "That uses only the biggest price, not the total."),
        O("sum(prices) / len(prices)", "Total ÷ count is the definition of the mean."),
        O("len(prices) / sum(prices)", "That's upside down: count ÷ total.")
      ], answer: 2 }]);

  gapChoice("1.1", "t2", R`import pandas as pd

# Load a real (synthetic) table of 4,000+ e-commerce orders
orders = pd.___("orders.csv")

# The last expression of the cell is shown as a table
orders.___()`, [
    { q: "Which pandas function reads a CSV file into a table?",
      options: [
        O("load_csv", "pandas has no function with that name."),
        O("read_csv", "pandas uses <code>read_</code> for loading: <code>read_csv</code>, <code>read_excel</code>, …"),
        O("open_csv", "pandas has no function with that name."),
        O("import_csv", "<code>import</code> is a Python keyword, not a pandas function.")
      ], answer: 1 },
    { q: "Now show just the <strong>first few rows</strong> of the table.",
      options: [
        O("top", "A DataFrame has no <code>top()</code> method."),
        O("first", "<code>first()</code> exists for time series with an offset, but it's not the quick-peek method."),
        O("show", "A DataFrame has no <code>show()</code> method (that's Spark)."),
        O("head", "<code>head()</code> shows the first 5 rows by default.")
      ], answer: 3 }]);

  /* 1.2 */
  gapChoice("1.2", "t1", R`import pandas as pd

orders = pd.read_csv("orders.csv")

print("shape:", orders.___)      # (rows, columns)
orders.___()                     # column types + non-null counts`, [
    { q: "<code>shape</code> is an <em>attribute</em> (a stored value), not a method. Which one gives <code>(rows, columns)</code>?",
      options: [
        O("shape()", "Because <code>shape</code> is an attribute, adding <code>()</code> raises “tuple is not callable”."),
        O("shape", "Attributes are written without brackets: <code>orders.shape</code>."),
        O("size", "<code>size</code> is the total number of cells (rows × columns), one number."),
        O("len", "<code>len</code> is a function you'd write as <code>len(orders)</code>, and it gives rows only.")
      ], answer: 1 },
    { q: "Which method lists every column with its data type and how many values are <em>not</em> missing?",
      options: [
        O("describe", "<code>describe()</code> gives statistics (mean, min, max) for numeric columns."),
        O("types", "A DataFrame has no <code>types()</code> method (the attribute is <code>dtypes</code>)."),
        O("info", "<code>info()</code> prints types and non-null counts per column."),
        O("columns", "<code>columns</code> is an attribute listing the names only.")
      ], answer: 2 }]);

  gapChoice("1.2", "t2", R`import pandas as pd
orders = pd.read_csv("orders.csv")

# Notice the 'count' row: amount has fewer values than the other columns?
orders.___()`, [
    { q: "Which method gives count, mean, standard deviation, min, quartiles and max for the numeric columns?",
      options: [
        O("info", "<code>info()</code> shows types and non-null counts but no mean/min/max."),
        O("summary", "A DataFrame has no <code>summary()</code> method (that's R)."),
        O("stats", "A DataFrame has no <code>stats()</code> method."),
        O("describe", "<code>describe()</code> is the one-call statistical summary.")
      ], answer: 3 }]);

  gapChoice("1.2", "t3", R`import pandas as pd
orders = pd.read_csv("orders.csv")

# How many orders per status?
print(orders["status"].___())
print()

# The 5 largest delivered orders
delivered = orders[orders["status"] == "delivered"]
delivered.sort_values("amount", ascending=___).head(5)`, [
    { q: "Count how many times <strong>each distinct</strong> status appears.",
      options: [
        O("count", "<code>count()</code> gives one number: how many non-missing values there are in total."),
        O("unique", "<code>unique()</code> lists the distinct values but doesn't count them."),
        O("value_counts", "<code>value_counts()</code> returns each value with its frequency."),
        O("sum", "<code>sum()</code> on text would just glue the strings together.")
      ], answer: 2 },
    { q: "We want the <strong>largest</strong> amounts first. Which setting of <code>ascending</code>?",
      options: [
        O("True", "Ascending order puts the <em>smallest</em> first."),
        O("False", "Descending order puts the largest first."),
        O('"desc"', "<code>ascending</code> expects True or False, not text."),
        O("None", "<code>None</code> isn't a valid choice here.")
      ], answer: 1 }]);

  /* 1.3 */
  gapChoice("1.3", "t1", R`import pandas as pd
customers = pd.read_csv("customers_raw.csv")

print("shape:", customers.shape)
print("duplicate rows:", customers.___().sum())
print()
print(customers["city"].value_counts())
print()
print(customers["segment"].value_counts(dropna=___))
print()
customers[["age"]].describe().T`, [
    { q: "Flag rows that are exact copies of an earlier row, so <code>.sum()</code> can count them.",
      options: [
        O("isnull", "<code>isnull()</code> flags <em>missing values</em>, not duplicates."),
        O("unique", "<code>unique()</code> is a Series method that lists distinct values."),
        O("duplicates", "A DataFrame has no <code>duplicates()</code> method."),
        O("duplicated", "<code>duplicated()</code> gives True for each repeated row; summing counts them.")
      ], answer: 3 },
    { q: "We want the count of <strong>missing</strong> segments to appear in the table too. What should <code>dropna</code> be?",
      options: [
        O("True", "<code>dropna=True</code> is the default and <em>hides</em> missing values."),
        O("False", "Not dropping NaN means missing values are counted as their own row."),
        O('"all"', "That's an option for <code>DataFrame.dropna</code>, not for <code>value_counts</code>."),
        O("0", "Zero is falsy but unusual: write <code>False</code> so the intent is clear.")
      ], answer: 1 }]);

  /* 1.4 */
  gapChoice("1.4", "t1", R`import pandas as pd

customers = pd.DataFrame({"customer_id": ["C1", "C2", "C3"],
                          "city": ["Pune", "Delhi", "Mumbai"]})
orders = pd.DataFrame({"order_id": [10, 11, 12, 13],
                       "customer_id": ["C1", "C1", "C3", "C9"],   # C9 is not a known customer!
                       "amount": [500, 700, 300, 900]})

for how in ___:
    print(f"--- how='{how}' ---")
    print(orders.merge(customers, on="customer_id", how=how))
    print()`, [
    { q: "<code>merge</code> accepts exactly four join types. Which list contains valid ones?",
      options: [
        O('["inner", "left", "right", "both"]', "<code>\"both\"</code> isn't a join type; merge would raise an error."),
        O('["join", "merge", "left", "right"]', "<code>\"join\"</code> and <code>\"merge\"</code> aren't join types."),
        O('["inner", "left", "right", "outer"]', "These are the four: inner (matches only), left, right, and outer (everything)."),
        O('["inner", "full", "left", "union"]', "<code>\"full\"</code> and <code>\"union\"</code> aren't valid in pandas (<code>outer</code> is the full join).")
      ], answer: 2 }]);

  gapChoice("1.4", "t2", R`import pandas as pd
orders = pd.read_csv("orders.csv")
customers = pd.read_csv("customers_clean.csv")

m = orders.merge(customers, on="customer_id", how=___, validate=___, indicator=True)
print("orders:", len(orders), " merged:", len(m))
print()
print(m["_merge"].value_counts())
m.head()`, [
    { q: "We must <strong>keep every order</strong>, even the ones whose customer isn't in the clean list. Which join?",
      options: [
        O('"inner"', "An inner join would silently drop the orphan orders."),
        O('"right"', "A right join keeps all <em>customers</em>, and drops unmatched orders."),
        O('"left"', "A left join keeps every row of <code>orders</code> (the left table)."),
        O('"outer"', "Outer keeps unmatched rows from both sides, which would add customers with no orders.")
      ], answer: 2 },
    { q: "Many orders belong to one customer. Which <code>validate</code> setting checks that the customer table has <em>no duplicate IDs</em>?",
      options: [
        O('"1:1"', "That would also demand unique <code>customer_id</code>s in orders, and customers place many orders."),
        O('"1:m"', "That's the reverse: unique on the left, many on the right."),
        O('"m:m"', "That checks nothing, since many-to-many allows anything."),
        O('"m:1"', "Many orders (left) to one customer (right): it errors if the right side has duplicate IDs.")
      ], answer: 3 }]);

  /* 1.5 */
  gapChoice("1.5", "t1", R`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv")
a = orders["amount"].___()

print("mean:  ", round(a.mean(), 1))
print("median:", round(a.___(), 1), "  <- lower than the mean: a long right tail")
print("std:   ", round(a.std(), 1))

fig, ax = plt.subplots(figsize=(8, 3.5))
ax.hist(a, bins=60, color="#5F49E7")
ax.set_title("Most orders are small; a few are very large")
ax.set_xlabel("Order amount (₹)")
ax.set_ylabel("Number of orders")`, [
    { q: "66 orders have no amount. For a histogram we want to <strong>leave those out</strong>. Which call removes missing values from a Series?",
      options: [
        O("fillna(0)", "That would turn the 66 missing amounts into zeros and distort the histogram."),
        O("drop", "<code>drop()</code> removes rows by <em>label</em>, not missing values."),
        O("dropna", "<code>dropna()</code> returns the Series without missing values."),
        O("isnull", "<code>isnull()</code> returns True/False flags, not the cleaned data.")
      ], answer: 2 },
    { q: "Which method gives the <strong>middle</strong> value when the amounts are sorted?",
      options: [
        O("mode", "<code>mode()</code> is the most <em>frequent</em> value."),
        O("middle", "pandas has no <code>middle()</code>."),
        O("mid", "pandas has no <code>mid()</code>."),
        O("median", "<code>median()</code> is the 50th percentile.")
      ], answer: 3 }]);

  gapChoice("1.5", "t2", R`import pandas as pd
orders = pd.read_csv("orders.csv")

summary = (orders[orders["status"] != "cancelled"]
           .groupby("___")["amount"]
           .agg(["count", "mean", ___])
           .round(0)
           .sort_values("sum", ascending=False))
summary`, [
    { q: "We want one row <strong>per product category</strong>. Which column do we group by?",
      options: [
        O("amount", "Grouping by amount would give one group per distinct price."),
        O("status", "That gives one row per status, not per category."),
        O("category", "One group per category, then we summarise <code>amount</code> within each."),
        O("mean", "<code>mean</code> isn't a column.")
      ], answer: 2 },
    { q: "The next line sorts by a column called <code>\"sum\"</code>. Which aggregate must we add so that column exists?",
      options: [
        O('"total"', "There's no aggregate named <code>total</code>; pandas would raise an error."),
        O('"max"', "That would run, but then <code>sort_values(\"sum\")</code> fails with a KeyError."),
        O('"median"', "That runs, but there'd be no <code>sum</code> column to sort by."),
        O('"sum"', "The aggregate name becomes the column name, so <code>\"sum\"</code> gives a <code>sum</code> column.")
      ], answer: 3 }]);

  gapChoice("1.5", "t3", R`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
counts = orders.groupby(orders["order_date"].dt.___)["order_id"].count()

fig, ax = plt.subplots(figsize=(8, 3.8))
ax.plot(counts.index, counts.values, marker="o", color="#5F49E7")
ax.set_title("Order volume falls through the year")
ax.set_xlabel("Month (1 = January)")
ax.set_ylabel("Orders placed")
ax.set_xticks(range(1, ___))`, [
    { q: "Pull the <strong>month number</strong> (1 to 12) out of each date. Another attribute, so no brackets.",
      options: [
        O("month()", "<code>month</code> is an attribute, so <code>month()</code> raises an error."),
        O("months", "There's no <code>.dt.months</code>."),
        O("strftime", "<code>strftime</code> is a method that needs a format string."),
        O("month", "<code>.dt.month</code> gives 1 to 12.")
      ], answer: 3 },
    { q: "We want ticks at 1, 2, … 12. <code>range(1, N)</code> stops <em>before</em> N. What should N be?",
      options: [
        O("12", "That would stop at 11 and December would have no tick."),
        O("13", "<code>range(1, 13)</code> runs 1 to 12."),
        O("14", "That would add a pointless tick at 13."),
        O("11", "That would stop at 10.")
      ], answer: 1 }]);

  /* 2.1 */
  gapChoice("2.1", "t1", R`import pandas as pd

labels = pd.read_csv("txn_labels.csv")      # is_fraud: 1 = fraud, 0 = legitimate
fraud_rate = labels["is_fraud"].___()

print(f"Fraud rate:                          {fraud_rate:.1%}")
print(f"Accuracy of a 'flag nothing' rule:   {1 - fraud_rate:.1%}")
print(f"Fraudulent transactions it catches:  0 of {labels['is_fraud'].sum()}")`, [
    { q: "<code>is_fraud</code> is 1 for fraud and 0 otherwise. Which summary gives the <strong>share</strong> of fraud?",
      options: [
        O("sum", "The sum is the <em>number</em> of frauds, not the share."),
        O("count", "<code>count()</code> is the number of rows."),
        O("mean", "The mean of 0s and 1s is the fraction of 1s."),
        O("max", "The max is simply 1 if there's any fraud at all.")
      ], answer: 2 }]);

  gapChoice("2.1", "t2", R`tp = 100     # flagged and really fraud
fp = 50      # flagged but legitimate
fn = 109     # fraud we missed

precision = tp / (tp + ___)
recall = tp / (tp + ___)
f1 = 2 * precision * recall / (precision + recall)

print(f"precision {precision:.2f}   recall {recall:.2f}   F1 {f1:.2f}")

# Now change fp to 500 (flag far more transactions). What happens to precision? To recall?`, [
    { q: "<strong>Precision</strong>: of everything flagged, how much was real fraud? The flagged pile is TP plus which other group?",
      options: [
        O("fn", "FN is fraud you <em>didn't</em> flag, so it isn't in the flagged pile."),
        O("fp", "Flagged = true positives + false positives."),
        O("tp", "That would double count TP."),
        O("tn", "TN are legitimate transactions you didn't flag.")
      ], answer: 1 },
    { q: "<strong>Recall</strong>: of all the real fraud, how much did we catch? All real fraud = TP plus which group?",
      options: [
        O("fp", "FP are legitimate transactions, so they aren't real fraud."),
        O("tp", "That would double count TP."),
        O("fn", "Real fraud = caught (TP) + missed (FN)."),
        O("tn", "TN are legitimate transactions.")
      ], answer: 2 }]);

  /* 2.2 */
  gapChoice("2.2", "t1", R`# Which tables are in the database?
sql("SELECT name FROM ___ WHERE type = 'table'")`, [
    { q: "SQLite keeps a built-in catalogue of everything in the database. What's it called?",
      options: [
        O("tables", "There's no built-in table with that name."),
        O("information_schema", "That's the catalogue in PostgreSQL and MySQL; SQLite doesn't have it."),
        O("sqlite_master", "SQLite's catalogue lists tables, indexes and views."),
        O("sqlite_tables", "There's no table with that name.")
      ], answer: 2 }]);

  gapChoice("2.2", "t2", R`print(sql("SELECT * FROM customers LIMIT 3"))
print()
print(sql("SELECT * FROM merchants ___ 3"))
print()
sql("SELECT * FROM transactions LIMIT 5")`, [
    { q: "Return only the first 3 rows. Which keyword does SQLite use?",
      options: [
        O("TOP", "<code>TOP</code> is SQL Server syntax; SQLite doesn't accept it."),
        O("HEAD", "<code>HEAD</code> is a pandas idea, not SQL."),
        O("FIRST", "<code>FIRST</code> isn't SQL syntax in SQLite."),
        O("LIMIT", "<code>LIMIT n</code> at the end of the query caps the rows returned.")
      ], answer: 3 }]);

  gapChoice("2.2", "t3", R`sql("""
SELECT txn_id, amount, hour, txn_country
FROM transactions
WHERE hour ___ 0 AND 5 AND new_device = 1
ORDER BY amount ___
LIMIT 8
""")`, [
    { q: "Keep hours from 0 up to 5 <em>inclusive</em>. Which operator takes a low value, <code>AND</code>, and a high value?",
      options: [
        O("IN", "<code>IN</code> needs a bracketed list, like <code>IN (0, 1, 2)</code>."),
        O("LIKE", "<code>LIKE</code> matches text patterns."),
        O("BETWEEN", "<code>x BETWEEN a AND b</code> is inclusive at both ends."),
        O("=", "<code>=</code> compares to a single value.")
      ], answer: 2 },
    { q: "Biggest amounts first. Which sort keyword?",
      options: [
        O("ASC", "<code>ASC</code> is ascending, smallest first."),
        O("DOWN", "SQL has no <code>DOWN</code> keyword."),
        O("REVERSE", "SQL has no <code>REVERSE</code> keyword for sorting."),
        O("DESC", "<code>DESC</code> sorts from largest to smallest.")
      ], answer: 3 }]);

  gapChoice("2.2", "t4", R`sql("""
SELECT m.category,
       COUNT(*)         AS n_txns,
       ROUND(AVG(t.amount), 0) AS avg_amount
FROM transactions AS t
JOIN merchants    AS m ___ t.merchant_id = m.merchant_id
GROUP BY ___
ORDER BY avg_amount DESC
""")`, [
    { q: "Which keyword introduces the <strong>matching rule</strong> of a JOIN?",
      options: [
        O("USING", "<code>USING</code> expects a column name in brackets, not an equality."),
        O("MATCH", "<code>MATCH</code> is for full-text search."),
        O("EQUALS", "SQL has no <code>EQUALS</code> keyword."),
        O("ON", "<code>JOIN … ON condition</code> says which rows pair up.")
      ], answer: 3 },
    { q: "We want one result row <strong>per category</strong>. What do we group by?",
      options: [
        O("t.amount", "That makes one group per distinct amount."),
        O("m.merchant_id", "That makes one group per merchant, not per category."),
        O("COUNT(*)", "Aggregates aren't allowed in <code>GROUP BY</code>."),
        O("m.category", "Grouping by the category column matches the <code>SELECT</code>.")
      ], answer: 3 }]);

  /* 2.3 */
  gapChoice("2.3", "t1", R`import pandas as pd

data = pd.read_csv("transactions_enriched.csv")
labels = pd.read_csv("txn_labels.csv")
train = data.iloc[:3000].merge(labels, on="txn_id")      # labelled history

train["foreign"] = (train["txn_country"] != train["home_country"]).astype(int)
train["night"] = (train["hour"] ___ 6).astype(int)

print("Overall fraud rate:", round(train["is_fraud"].mean(), 3))
print()
for col in ["new_device", "foreign", "night"]:
    print(train.groupby(col)["is_fraud"].___().round(3).rename(f"fraud rate by {col}"))
    print()
print(train.groupby("merchant_category")["is_fraud"].agg(["mean", "count"]).round(3).sort_values("mean", ascending=False))`, [
    { q: "“Night” means the hours <strong>before 6am</strong> (0 to 5). Which comparison?",
      options: [
        O(">", "That would flag daytime hours 7 to 23."),
        O(">=", "That would flag hours 6 to 23."),
        O("<", "<code>hour &lt; 6</code> is True for hours 0 to 5."),
        O("==", "That flags only hour 6 exactly.")
      ], answer: 2 },
    { q: "Within each group we want the <strong>fraud rate</strong>. With 0/1 labels, which aggregate gives it?",
      options: [
        O("sum", "That's the number of frauds, which depends on how big the group is."),
        O("count", "That's how many transactions are in the group."),
        O("max", "That's 1 whenever the group has any fraud."),
        O("mean", "The mean of 0/1 is the share that are 1.")
      ], answer: 3 }]);

  /* 2.4 */
  gapChoice("2.4", "t1", R`import pandas as pd
import matplotlib.pyplot as plt

d = pd.read_csv("deliveries.csv")
print(d.groupby("___")["delivery_hours"].describe().round(1))

fig, axes = plt.subplots(1, ___, figsize=(10, 3.6))
axes[0].hist(d["delivery_hours"], bins=80, color="#5F49E7")
axes[0].set_title("All deliveries: long right tail")
axes[0].set_xlabel("Delivery time (hours)")
d.boxplot(column="delivery_hours", by="route", ax=axes[1])
axes[1].set_title("Each route has its own normal")
axes[1].set_xlabel("Route"); axes[1].set_ylabel("Hours")
fig.suptitle("")`, [
    { q: "We want the delivery-time summary <strong>for each type of route</strong> (Metro, Regional, Remote). Which column groups them?",
      options: [
        O("delivery_id", "Each delivery has its own ID, which would make 1,500 groups."),
        O("delivery_hours", "That's the value being summarised, not the grouping."),
        O("route", "Grouping by route gives three groups."),
        O("distance_km", "Distances are numeric and nearly unique, so that gives hundreds of groups.")
      ], answer: 2 },
    { q: "The code draws on <code>axes[0]</code> and <code>axes[1]</code>. How many panels must <code>subplots(1, N)</code> create?",
      options: [
        O("1", "With one panel, <code>axes[1]</code> would raise an IndexError."),
        O("3", "That would leave an empty third panel."),
        O("2", "Two panels give <code>axes[0]</code> and <code>axes[1]</code>."),
        O("4", "That would leave two empty panels.")
      ], answer: 2 }]);

  /* ---------- hint ladder (Week 3): no options, last hint is the answer ---------- */
  function gap(sid, bid, from, to, hints) {
    const b = blk(sid, bid);
    if (!b.code.includes(from)) { console.warn("scaffold gap not found", sid, bid); return; }
    b.solution = b.code;
    b.starter = b.code.replace(from, to);
    b.hints = hints;
    b.prompt = "<p><strong>Your turn:</strong> one part of this code has been replaced with <code>...</code>. Write it yourself, then press Run. Hints are available, and the last one shows the answer.</p>";
  }

  gap("3.1", "t1", R`model = LogisticRegression().fit(df[["hours"]], df["passed"])`, R`model = LogisticRegression().fit(..., ...)`,
    ["<code>.fit(X, y)</code> takes the <em>inputs</em> first and the <em>answers</em> second. Here the input is hours of study and the answer is pass/fail.",
     "Scikit-learn wants the inputs as a <strong>table</strong> (2-D), so select the column with <em>double</em> brackets: <code>df[[\"hours\"]]</code>."]);

  gap("3.2", "t1", R`X = pd.get_dummies(data[features], columns=['merchant_category'], dtype=int)`, R`X = ...`,
    ["The model needs numbers, but <code>merchant_category</code> is text. Which pandas function turns a text column into 0/1 columns?",
     "<code>pd.get_dummies(data[features], columns=[...])</code>: list the text column you want encoded, and add <code>dtype=int</code> for 0/1 values."]);

  gap("3.2", "t2", R`weights = pd.Series(model[-1].coef_[0], index=X.columns).sort_values(ascending=False)`, R`weights = ...`,
    ["The learned weights live in the <em>last</em> step of the pipeline, which you reach with <code>model[-1]</code>. Its weights are in <code>.coef_</code>.",
     "<code>.coef_</code> is a 2-D array with one row; take <code>[0]</code>, label each value with <code>X.columns</code> using <code>pd.Series(..., index=...)</code>, then sort from largest to smallest."]);

  gap("3.3", "t1", R`scores = model.predict_proba(X_test)[:, 1]     # P(fraud) for each test row`, R`scores = ...     # P(fraud) for each test row`,
    ["<code>predict_proba</code> returns <em>two</em> columns per row: P(not fraud) and P(fraud). You want just one of them.",
     "Select a column from the array with <code>[:, column_number]</code>. Column 0 is class 0 (not fraud), so fraud is column 1."]);

  gap("3.3", "t2", R`"Model @ 0.20": scores >= 0.20}`, R`"Model @ 0.20": ...}`,
    ["Look at the line above: <code>scores &gt;= 0.50</code> flags a transaction when its probability reaches 0.50.",
     "Do the same with a threshold of 0.20."]);

  gap("3.4", "t1", R`future = orders[orders["order_date"] >= cutoff]       # what we want to predict`, R`future = ...       # what we want to predict`,
    ["Mirror the <code>past</code> line above, but keep the orders <em>on or after</em> the cut-off.",
     "Filter with <code>orders[orders[\"order_date\"] &gt;= cutoff]</code>."]);

  gap("3.4", "t2", R`m = make_pipeline(StandardScaler(), LogisticRegression()).fit(Xtr, ytr)`, R`m = ...`,
    ["You built this same pipeline in Session 3.2: a scaler followed by a logistic regression, chained together.",
     "<code>make_pipeline(StandardScaler(), LogisticRegression())</code>, then call <code>.fit(Xtr, ytr)</code> on it."]);

  gap("3.5", "t1", R`print("Duplicated txn_ids:", raw["txn_id"].duplicated().sum())`, R`print("Duplicated txn_ids:", int(...))`,
    ["You used <code>.duplicated()</code> in Session 1.3. It gives True for each repeated value.",
     "Count the True values by chaining <code>.sum()</code> onto <code>raw[\"txn_id\"].duplicated()</code>."]);
})();
