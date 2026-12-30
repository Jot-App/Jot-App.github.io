/* WEEK 1, sessions 1.4 and 1.5 */
const P2 = String.raw;

/* ------------------------------------------------------------------ 1.4 */
COURSE.add({
  id: "1.4", week: 1, type: "case", title: "Merging real sources", minutes: 45,
  files: ["orders.csv", "customers_clean.csv"],
  objectives: [
    "Explain keys and one-to-many relationships between tables",
    "Choose between inner, left, right and outer joins",
    "Diagnose key mismatches and unexpected row counts after a merge",
    "Answer a business question that needs two tables"
  ],
  blocks: [
    { t: "callout", kind: "why", title: "The brief", html: "<p>The product team messages you: <em>“Which customer segment spends the most per order, and do returns differ by city? Orders and customers are in different exports. Can you combine them?”</em></p><p>You have <code>orders.csv</code> (4,051 orders) and <code>customers_clean.csv</code> (the 500 customers you cleaned in Session 1.3, provided so everyone starts from the same place).</p>" },
    { t: "h", text: "Keys: how tables point at each other" },
    { t: "p", html: "In real organisations data is split into tables: one row per customer in one, one row per order in another. The tables are linked by a <strong>key</strong>, a column that identifies the same thing in both. Here it's <code>customer_id</code>:" },
    { t: "ul", items: [
      "In <code>customers</code>, <code>customer_id</code> is <strong>unique</strong>. Each customer appears once.",
      "In <code>orders</code>, <code>customer_id</code> <strong>repeats</strong>. One customer can place many orders.",
      "That's a <strong>one-to-many</strong> relationship: one customer, many orders."
    ] },
    { t: "h", text: "The four joins" },
    { t: "p", html: "When you merge two tables on a key, the question is what to do with rows that have <em>no match</em> on the other side. The join type decides:" },
    { t: "table", head: ["how=", "Keeps", "Use when"], rows: [
      ["<code>'inner'</code>", "Only rows whose key exists in <strong>both</strong> tables", "You only care about complete matches"],
      ["<code>'left'</code>", "<strong>Every</strong> row of the left table; right-side columns are NaN where there's no match", "The left table is your “main” list and you must not lose rows (most common)"],
      ["<code>'right'</code>", "Every row of the right table", "Same as left, mirrored. Rarely needed"],
      ["<code>'outer'</code>", "Every row from <strong>both</strong>", "Auditing what doesn't match on either side"]
    ] },
    { t: "try", id: "t1", title: "See the four joins on a tiny example", code: P2`import pandas as pd

customers = pd.DataFrame({"customer_id": ["C1", "C2", "C3"],
                          "city": ["Pune", "Delhi", "Mumbai"]})
orders = pd.DataFrame({"order_id": [10, 11, 12, 13],
                       "customer_id": ["C1", "C1", "C3", "C9"],   # C9 is not a known customer!
                       "amount": [500, 700, 300, 900]})

for how in ["inner", "left", "right", "outer"]:
    print(f"--- how='{how}' ---")
    print(orders.merge(customers, on="customer_id", how=how))
    print()` },
    { t: "p", html: "Notice <code>C9</code>: an order from a customer who isn't in the customers table (an <strong>orphan</strong>), and <code>C2</code>: a customer with no orders. Which joins keep which? Run it and compare." },
    { t: "quiz", id: "q1", q: "You merge orders (left) with customers (right) using <code>how='inner'</code>. An order's customer_id isn't in the customers table. What happens to that order?",
      options: ["It's kept, with blank customer details", "It's silently dropped from the result", "pandas raises an error", "It's matched to the nearest customer"], answer: 1,
      why: "An inner join keeps only matched rows, so orphan orders vanish <em>without a warning</em>. That can quietly shrink your revenue totals, which is why you should always compare row counts before and after a merge.", hint: "Inner means “only if it's in both”." },
    { t: "h", text: "Three habits that prevent merge disasters" },
    { t: "steps", items: [
      { title: "Count rows before and after", html: "A left join of orders onto customers must return exactly as many rows as <code>orders</code>, because each order has at most one customer. If the count grows, your key isn't unique on the right (duplicates are multiplying rows). If it shrinks, you used an inner join."},
      { title: "Ask pandas to verify", html: "<code>orders.merge(customers, on='customer_id', how='left', validate='m:1')</code> raises an error if customers has duplicate keys, catching the problem immediately."},
      { title: "Use indicator=True to see the mismatches", html: "Adding <code>indicator=True</code> creates a <code>_merge</code> column saying <code>both</code>, <code>left_only</code> or <code>right_only</code> for every row, so you can inspect exactly what didn't match."}
    ] },
    { t: "try", id: "t2", title: "Merge the real tables and inspect",
      code: P2`import pandas as pd
orders = pd.read_csv("orders.csv")
customers = pd.read_csv("customers_clean.csv")

m = orders.merge(customers, on="customer_id", how="left", validate="m:1", indicator=True)
print("orders:", len(orders), " merged:", len(m))
print()
print(m["_merge"].value_counts())
m.head()` },
    { t: "p", html: "You'll see a few percent of orders are <code>left_only</code>: orders from customer IDs that aren't in the customers table. That's a real data-quality finding you'll need to handle and report, not hide." },

    { t: "h", text: "Case study tasks" },
    { t: "ex", id: "e1", title: "Task 1: combine the tables", files: ["orders.csv", "customers_clean.csv"],
      prompt: "<p>Create <code>merged</code>: every order, plus the customer's details. <strong>No order may be lost.</strong></p>",
      starter: P2`import pandas as pd
orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

# Combine them so every order keeps its row and gains the customer's details
merged = ...

print(len(orders), 'orders ->', len(merged), 'rows')`,
      check: P2`need('merged')
import pandas as pd
o = pd.read_csv('orders.csv'); c = pd.read_csv('customers_clean.csv')
if not check(isinstance(merged, pd.DataFrame), "[[merged]] is a DataFrame.", "[[merged]] should be a DataFrame."):
    stop()
check(len(merged) == len(o), f"Every order kept its row ({len(o)}).", f"Expected {len(o)} rows (one per order) but got {len(merged)}. Which join type keeps every row of the left table?")
check({'segment','city'} <= set(merged.columns), "Customer columns were added.", "The merged table should include customer columns such as [[segment]] and [[city]].")
orph = int((~o['customer_id'].isin(c['customer_id'])).sum())
check(int(merged['city'].isna().sum()) == orph, f"The {orph} orphan orders are present with blank customer details.", "Orphan orders should be kept, with NaN in the customer columns.")`,
      hints: ["Left table = orders. You want every order, so <code>how='left'</code>.", "<code>orders.merge(customers, on='customer_id', how='left')</code>"],
      solution: P2`import pandas as pd
orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

merged = orders.merge(customers, on='customer_id', how='left')
print(len(orders), 'orders ->', len(merged), 'rows')` },
    { t: "ex", id: "e2", title: "Task 2: find the orphans", files: ["orders.csv", "customers_clean.csv"],
      prompt: "<p>Some orders belong to a <code>customer_id</code> that doesn't exist in the customers table. Work out <code>n_orphans</code> (how many <em>orders</em>) and <code>orphan_ids</code> (a sorted list of the distinct unknown customer IDs).</p>",
      starter: P2`import pandas as pd
orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

n_orphans = ...
orphan_ids = ...

print(n_orphans, 'orphan orders from', len(orphan_ids), 'unknown customers')`,
      check: P2`need('n_orphans','orphan_ids')
import pandas as pd
o = pd.read_csv('orders.csv'); c = pd.read_csv('customers_clean.csv')
mask = ~o['customer_id'].isin(c['customer_id'])
check(int(n_orphans) == int(mask.sum()), f"n_orphans = {int(mask.sum())} ✓", f"[[n_orphans]] should be {int(mask.sum())}; you have {n_orphans}.")
exp = sorted(o.loc[mask, 'customer_id'].unique())
check(list(orphan_ids) == exp, f"orphan_ids lists the {len(exp)} unknown customers ✓", f"[[orphan_ids]] should be a sorted list of the {len(exp)} distinct unknown IDs. Hint: unique(), then sorted().")`,
      hints: ["<code>~orders['customer_id'].isin(customers['customer_id'])</code> is True for orphans (<code>~</code> means “not”).", "Sum of that mask is the count. <code>orders.loc[mask, 'customer_id'].unique()</code> gives the IDs."],
      solution: P2`import pandas as pd
orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

is_orphan = ~orders['customer_id'].isin(customers['customer_id'])
n_orphans = int(is_orphan.sum())
orphan_ids = sorted(orders.loc[is_orphan, 'customer_id'].unique())` },
    { t: "ex", id: "e3", title: "Task 3: answer the business question", files: ["orders.csv", "customers_clean.csv"],
      prompt: "<p>Which segment spends the most <em>per order</em>? Create <code>aov_by_segment</code> (average order value), a Series indexed by segment, <strong>highest first</strong>, rounded to 2 decimals. Rules: only orders from <em>known</em> customers, and <strong>exclude cancelled orders</strong> (no money changed hands).</p>",
      starter: P2`import pandas as pd
orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

# Average amount per order, by customer segment.
#  - known customers only (drop orphans)
#  - exclude cancelled orders
#  - round to 2 decimals, highest first
aov_by_segment = ...

aov_by_segment`,
      check: P2`need('aov_by_segment')
import pandas as pd, numpy as np
o = pd.read_csv('orders.csv'); c = pd.read_csv('customers_clean.csv')
m = o.merge(c, on='customer_id', how='inner')
exp = m[m['status'] != 'cancelled'].groupby('segment')['amount'].mean().round(2).sort_values(ascending=False)
if not check(isinstance(aov_by_segment, pd.Series), "It's a Series.", "[[aov_by_segment]] should be a pandas Series (group by segment, then take the mean of amount)."):
    stop()
check(set(aov_by_segment.index) == set(exp.index), "Right segments.", f"Expected segments {sorted(exp.index)}; got {sorted(map(str, aov_by_segment.index))}. Did you drop the orphans (inner join)?")
if set(aov_by_segment.index) == set(exp.index):
    check(np.allclose(aov_by_segment.reindex(exp.index).values.astype(float), exp.values, atol=0.011), "Values are correct.", "The averages don't match. Check you excluded cancelled orders and only used known customers.")
    check(list(aov_by_segment.index) == list(exp.index), f"Sorted highest first, so the top segment is {exp.index[0]}.", "Sort from highest to lowest (sort_values(ascending=False)).")`,
      hints: ["Start with <code>m = orders.merge(customers, on='customer_id', how='inner')</code>, which both combines and drops orphans.", "Filter <code>m[m['status'] != 'cancelled']</code>, then <code>.groupby('segment')['amount'].mean()</code>."],
      solution: P2`import pandas as pd
orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

m = orders.merge(customers, on='customer_id', how='inner')   # known customers only
m = m[m['status'] != 'cancelled']
aov_by_segment = (m.groupby('segment')['amount'].mean()
                   .round(2).sort_values(ascending=False))
aov_by_segment` },
    { t: "reflect", id: "r1", min: 100, prompt: "Write the reply to the product team in 3 to 4 sentences: which segment has the highest average order value, how many customers are in that group, and how much should the <em>unmatched orders</em> and the <em>Unknown</em> group change your confidence?",
      placeholder: "The highest average order value is…, but that group only contains…" },
    { t: "takeaways", items: [
      "Tables link through <strong>keys</strong>; a customer can have many orders (one-to-many).",
      "<code>how='left'</code> keeps every row of the left table; inner silently drops non-matches.",
      "Always compare row counts before and after a merge, and use <code>validate</code> and <code>indicator</code> to catch problems.",
      "Unmatched keys are a finding. Report them instead of hiding them."
    ] }
  ]
});

/* ------------------------------------------------------------------ 1.5 */
COURSE.add({
  id: "1.5", week: 1, type: "synth", title: "Weekly project: the EDA report", minutes: 60,
  files: ["orders.csv", "customers_clean.csv"], packages: ["matplotlib"],
  objectives: [
    "Summarise data with descriptive statistics and <code>groupby</code>",
    "Choose the right chart for the question",
    "Build clear charts in matplotlib with titles that state the takeaway",
    "Explain why correlation is not causation"
  ],
  blocks: [
    { t: "h", text: "Exploratory data analysis (EDA)" },
    { t: "p", html: "EDA is the stage where you get to know your data: its typical values, its spread, its oddities, and the relationships that might be worth acting on. You aren't proving anything yet. You're looking for what to ask next. Today you'll learn the three tools that do most of the work: <strong>summary statistics</strong>, <strong>groupby</strong> and <strong>charts</strong>." },

    { t: "h", text: "1. Describing a column" },
    { t: "p", html: "For a numeric column you usually want three things: the <strong>centre</strong> (mean or median), the <strong>spread</strong> (standard deviation, or the range between the 25th and 75th percentile), and the <strong>shape</strong> (is it symmetrical, or does it have a long tail?). Money amounts are almost always right-skewed: lots of small values and a few huge ones, so the mean sits above the median." },
    { t: "try", id: "t1", title: "Centre, spread and shape of order amounts",
      code: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv")
a = orders["amount"].dropna()

print("mean:  ", round(a.mean(), 1))
print("median:", round(a.median(), 1), "  <- lower than the mean: a long right tail")
print("std:   ", round(a.std(), 1))

fig, ax = plt.subplots(figsize=(8, 3.5))
ax.hist(a, bins=60, color="#5F49E7")
ax.set_title("Most orders are small; a few are very large")
ax.set_xlabel("Order amount (₹)")
ax.set_ylabel("Number of orders")` },

    { t: "h", text: "2. groupby: split, apply, combine" },
    { t: "p", html: "<code>groupby</code> is the pandas pivot table. It <strong>splits</strong> the rows into groups by a column, <strong>applies</strong> a calculation to each group, and <strong>combines</strong> the results into a new table. It's the workhorse of analysis:" },
    { t: "code", code: P2`orders.groupby('category')['amount'].mean()                       # one stat
orders.groupby('category')['amount'].agg(['count', 'mean', 'sum']) # several at once
orders.groupby(['category', 'status'])['amount'].sum()             # group by two columns` },
    { t: "try", id: "t2", title: "Group and compare",
      code: P2`import pandas as pd
orders = pd.read_csv("orders.csv")

summary = (orders[orders["status"] != "cancelled"]
           .groupby("category")["amount"]
           .agg(["count", "mean", "sum"])
           .round(0)
           .sort_values("sum", ascending=False))
summary` },
    { t: "p", html: "Always ask yourself <em>“compared to what?”</em> A mean of ₹1,800 means nothing alone, but ₹1,800 for Fashion versus ₹9,000 for Electronics tells a story." },

    { t: "h", text: "3. Correlation is not causation" },
    { t: "p", html: "<code>df.corr()</code> measures how strongly two numeric columns move together, from −1 (opposite) through 0 (unrelated) to +1 (in lockstep). It's useful, but beware: two things moving together doesn't mean one <em>causes</em> the other. Ice-cream sales and drowning deaths rise together in summer, because <strong>both</strong> are driven by hot weather (a “confounder”)." },
    { t: "callout", kind: "warn", title: "How analyses go wrong", html: "“Customers who use the mobile app spend more, so we should push everyone to the app.” But maybe your most loyal customers simply use both. Before acting on a correlation, ask: <em>what else could explain it?</em>" },
    { t: "quiz", id: "q1", q: "Data shows cities with more ice-cream shops also have more sunburn cases. What's the best interpretation?",
      options: ["Ice cream causes sunburn", "A confounder (like hot sunny weather) probably drives both", "Sunburn causes people to open ice-cream shops", "The data must be wrong"], answer: 1,
      why: "Sunny weather increases both ice-cream sales and sun exposure. When two things correlate, look for a shared cause before assuming one causes the other.", hint: "What might drive both?" },

    { t: "h", text: "4. Choosing the right chart" },
    { t: "table", head: ["Your question", "Chart", "matplotlib"], rows: [
      ["How does a value change over time?", "Line chart", "<code>ax.plot(x, y)</code>"],
      ["How do categories compare?", "Bar chart", "<code>ax.bar(names, values)</code> or <code>ax.barh</code>"],
      ["How is one numeric column distributed?", "Histogram", "<code>ax.hist(values, bins=30)</code>"],
      ["Are two numeric columns related?", "Scatter plot", "<code>ax.scatter(x, y)</code>"],
      ["What share does each part have of a whole?", "Usually a bar, rarely a pie", "<code>ax.bar</code>"]
    ] },
    { t: "h", text: "5. Charts that communicate" },
    { t: "p", html: "A default chart shows data; a good chart makes a <strong>point</strong>. Three habits get you most of the way:" },
    { t: "ol", items: [
      "<strong>Make the title the takeaway.</strong> “Revenue fell 30% in Q4” beats “Revenue by month”.",
      "<strong>Label axes with units.</strong> “₹”, “orders”, “%”.",
      "<strong>Remove what doesn't help.</strong> Skip 3D, heavy gridlines and rainbow colours. Sort bars by value."
    ] },
    { t: "code", code: P2`import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(8, 4))     # create a canvas
ax.bar(names, values, color="#EB4757")      # draw
ax.set_title("Fashion has the highest return rate")   # the takeaway
ax.set_xlabel("Category")
ax.set_ylabel("Return rate (%)")` },
    { t: "try", id: "t3", title: "A chart with a point",
      code: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["order_date"])
counts = orders.groupby(orders["order_date"].dt.month)["order_id"].count()

fig, ax = plt.subplots(figsize=(8, 3.8))
ax.plot(counts.index, counts.values, marker="o", color="#5F49E7")
ax.set_title("Order volume falls through the year")
ax.set_xlabel("Month (1 = January)")
ax.set_ylabel("Orders placed")
ax.set_xticks(range(1, 13))` },

    { t: "h", text: "Weekly project: three charts, three takeaways" },
    { t: "p", html: "Now put the week together. You'll produce a short EDA report answering three questions about the e-commerce business. For each chart the checker verifies your <strong>numbers</strong> and that your chart has a title and labelled axes. You supply the interpretation." },
    { t: "ex", id: "c1", title: "Chart 1: revenue by month", timeout: 60000, files: ["orders.csv"],
      prompt: "<p>Create <code>monthly_revenue</code>: total <code>amount</code> of <strong>delivered</strong> orders per month (index 1 to 12). Then draw a <strong>line chart</strong> with a title that states what you see, and labelled axes.</p>",
      starter: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv('orders.csv', parse_dates=['order_date'])
delivered = orders[orders['status'] == 'delivered']

# total revenue per month (month number 1-12) -> a Series
monthly_revenue = ...

# draw a line chart; title = the takeaway, plus axis labels
fig, ax = plt.subplots(figsize=(8, 4))
`,
      check: P2`need('monthly_revenue')
import pandas as pd, numpy as np
import matplotlib.pyplot as plt
o = pd.read_csv('orders.csv', parse_dates=['order_date'])
d = o[o['status']=='delivered']
exp = d.groupby(d['order_date'].dt.month)['amount'].sum()
if not check(isinstance(monthly_revenue, pd.Series) and len(monthly_revenue) == 12, "[[monthly_revenue]] has 12 monthly totals.", "[[monthly_revenue]] should be a Series with 12 values (one per month). Group delivered orders by order_date.dt.month."):
    stop()
check(np.allclose(monthly_revenue.sort_index().values.astype(float), exp.sort_index().values, rtol=1e-6), "Monthly totals are correct.", "The monthly totals don't match. Use only delivered orders and sum the amount.")
if not check(len(plt.get_fignums()) > 0, "A chart was drawn.", "No chart found. Create one with plt.subplots() and ax.plot(...)."):
    stop()
ax = plt.gcf().axes[0]
check(len(ax.lines) >= 1, "It's a line chart.", "Draw the series with ax.plot(...) to make a line chart.")
check(len(ax.get_title().strip()) >= 8, f"Title: “{ax.get_title()}”", "Add a descriptive title with ax.set_title('...'). Make it the takeaway.")
check(ax.get_xlabel().strip() != '' and ax.get_ylabel().strip() != '', "Both axes are labelled.", "Label both axes with ax.set_xlabel(...) and ax.set_ylabel(...).")`,
      hints: ["<code>delivered.groupby(delivered['order_date'].dt.month)['amount'].sum()</code>", "<code>ax.plot(monthly_revenue.index, monthly_revenue.values, marker='o')</code>"],
      solution: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv('orders.csv', parse_dates=['order_date'])
delivered = orders[orders['status'] == 'delivered']

monthly_revenue = delivered.groupby(delivered['order_date'].dt.month)['amount'].sum()

fig, ax = plt.subplots(figsize=(8, 4))
ax.plot(monthly_revenue.index, monthly_revenue.values, marker='o', color='#EB4757')
ax.set_title('Monthly revenue has fallen by almost two-thirds since January')
ax.set_xlabel('Month (1 = January)')
ax.set_ylabel('Delivered revenue (₹)')
ax.set_xticks(range(1, 13))` },
    { t: "ex", id: "c2", title: "Chart 2: return rate by category", timeout: 60000, files: ["orders.csv"],
      prompt: "<p>Create <code>return_rate</code>: for each category, the <strong>share of non-cancelled orders that were returned</strong> (a number between 0 and 1), sorted highest first. Draw a <strong>bar chart</strong> (title + labelled axes).</p>",
      starter: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv('orders.csv')
fulfilled = orders[orders['status'] != 'cancelled']

# share of fulfilled orders that were 'returned', per category, highest first
return_rate = ...

fig, ax = plt.subplots(figsize=(8, 4))
`,
      check: P2`need('return_rate')
import pandas as pd, numpy as np
import matplotlib.pyplot as plt
o = pd.read_csv('orders.csv'); f = o[o['status']!='cancelled']
exp = f.groupby('category')['status'].apply(lambda s: (s=='returned').mean()).sort_values(ascending=False)
if not check(isinstance(return_rate, pd.Series), "It's a Series.", "[[return_rate]] should be a Series indexed by category."):
    stop()
ok = set(return_rate.index) == set(exp.index) and np.allclose(return_rate.reindex(exp.index).values.astype(float), exp.values, atol=0.001)
check(ok, "Return rates are correct.", "The rates don't match. Rate = (returned orders) / (non-cancelled orders) in each category, as a fraction between 0 and 1.")
check(list(return_rate.index) == list(exp.index), f"Sorted highest first ({exp.index[0]} on top).", "Sort from highest to lowest.")
if not check(len(plt.get_fignums()) > 0, "A chart was drawn.", "No chart found."):
    stop()
ax = plt.gcf().axes[0]
check(len(ax.patches) >= 5, "It's a bar chart.", "Use ax.bar(...) to draw bars.")
check(len(ax.get_title().strip()) >= 8, f"Title: “{ax.get_title()}”", "Add a descriptive title with ax.set_title('...').")
check(ax.get_xlabel().strip() != '' and ax.get_ylabel().strip() != '', "Both axes are labelled.", "Label both axes.")`,
      hints: ["<code>fulfilled.groupby('category')['status'].apply(lambda s: (s == 'returned').mean())</code>", "Chain <code>.sort_values(ascending=False)</code>, then <code>ax.bar(return_rate.index, return_rate.values)</code>."],
      solution: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv('orders.csv')
fulfilled = orders[orders['status'] != 'cancelled']

return_rate = (fulfilled.groupby('category')['status']
               .apply(lambda s: (s == 'returned').mean())
               .sort_values(ascending=False))

fig, ax = plt.subplots(figsize=(8, 4))
ax.bar(return_rate.index, return_rate.values, color='#5F49E7')
ax.set_title('Return rates are similar in every category (about 8 to 10%)')
ax.set_xlabel('Category')
ax.set_ylabel('Share of orders returned')` },
    { t: "ex", id: "c3", title: "Chart 3: order value by city", timeout: 60000, files: ["orders.csv", "customers_clean.csv"],
      prompt: "<p>Create <code>aov_city</code>: <strong>average order value per city</strong>, using non-cancelled orders from known customers (merge with the customers table), rounded to 2 decimals, highest first. Draw a <strong>horizontal bar chart</strong> (<code>ax.barh</code>) with title and axis labels.</p>",
      starter: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

# average order value per city: known customers, non-cancelled orders
aov_city = ...

fig, ax = plt.subplots(figsize=(8, 4))
`,
      check: P2`need('aov_city')
import pandas as pd, numpy as np
import matplotlib.pyplot as plt
o = pd.read_csv('orders.csv'); c = pd.read_csv('customers_clean.csv')
m = o.merge(c, on='customer_id', how='inner'); m = m[m['status']!='cancelled']
exp = m.groupby('city')['amount'].mean().round(2).sort_values(ascending=False)
if not check(isinstance(aov_city, pd.Series), "It's a Series.", "[[aov_city]] should be a Series indexed by city."):
    stop()
ok = set(aov_city.index) == set(exp.index) and np.allclose(aov_city.reindex(exp.index).values.astype(float), exp.values, atol=0.011)
check(ok, "City averages are correct.", "The averages don't match. Merge with customers (inner), drop cancelled orders, group by city, take the mean of amount, round to 2.")
check(list(aov_city.index) == list(exp.index), f"Sorted highest first ({exp.index[0]} on top).", "Sort from highest to lowest.")
if not check(len(plt.get_fignums()) > 0, "A chart was drawn.", "No chart found."):
    stop()
ax = plt.gcf().axes[0]
check(len(ax.patches) >= 5, "It's a bar chart.", "Use ax.barh(...) to draw horizontal bars.")
check(len(ax.get_title().strip()) >= 8, f"Title: “{ax.get_title()}”", "Add a descriptive title with ax.set_title('...').")
check(ax.get_xlabel().strip() != '' and ax.get_ylabel().strip() != '', "Both axes are labelled.", "Label both axes.")`,
      hints: ["Same pattern as Session 1.4, Task 3, but group by <code>'city'</code>.", "For horizontal bars: <code>ax.barh(aov_city.index, aov_city.values)</code>. Add <code>ax.invert_yaxis()</code> to put the highest on top."],
      solution: P2`import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv('orders.csv')
customers = pd.read_csv('customers_clean.csv')

m = orders.merge(customers, on='customer_id', how='inner')
m = m[m['status'] != 'cancelled']
aov_city = m.groupby('city')['amount'].mean().round(2).sort_values(ascending=False)

fig, ax = plt.subplots(figsize=(8, 4))
ax.barh(aov_city.index, aov_city.values, color='#EB9439')
ax.invert_yaxis()
ax.set_title('Hyderabad spends the most per order; Pune the least')
ax.set_xlabel('Average order value (₹)')
ax.set_ylabel('City')` },
    { t: "reflect", id: "r1", min: 150, prompt: "Write one takeaway sentence for each of your three charts, then one sentence on what you'd investigate next. Be honest about charts that show <em>no</em> big difference. “No meaningful difference” is a valid finding.",
      placeholder: "1. Revenue…  2. Return rates…  3. Order value by city…  Next I would…" },
    { t: "checklist", id: "k1", title: "Report checklist", items: [
      "Every chart has a title that states the takeaway, not just a description",
      "Every axis is labelled, with units where relevant",
      "I compared like with like (e.g. excluded cancelled orders) and know why",
      "I noted where the data was incomplete (e.g. orphan orders, missing amounts)"
    ] },
    { t: "takeaways", items: [
      "EDA means getting to know your data: centre, spread, shape, relationships and oddities.",
      "<code>groupby</code> splits, applies a calculation, and combines, and answers most “which group…” questions.",
      "Correlation isn't causation. Look for confounders before acting.",
      "A good chart has the takeaway as its title and labelled axes, and sometimes the answer is “no real difference”."
    ] }
  ]
});
