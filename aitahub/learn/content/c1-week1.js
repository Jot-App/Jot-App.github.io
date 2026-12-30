/* WEEK 1, sessions 1.1 to 1.3 */
const P = String.raw;

/* ------------------------------------------------------------------ 1.1 */
COURSE.add({
  id: "1.1", week: 1, type: "theory", title: "How data scientists actually work", minutes: 20,
  objectives: [
    "Describe the six-step data science workflow and where most of the effort goes",
    "Turn a vague request into a question data can actually answer",
    "Say what Python, pandas, SQL, notebooks and scikit-learn are each for",
    "Run your first Python in the browser"
  ],
  blocks: [
    { t: "h", text: "What data science actually is" },
    { t: "p", html: "Data science is the practice of <strong>turning data into decisions</strong>. A company has thousands of orders, a hospital has years of readings, a bank has millions of transactions. None of that helps anyone until a person asks a sharp question, wrangles the data into shape, finds the answer, and explains it clearly enough that someone acts on it." },
    { t: "p", html: "People use several job titles for overlapping work. The boundaries blur between companies, but a useful rough map is:" },
    { t: "table", head: ["Role", "Main question", "Typical output"], rows: [
      ["Data analyst", "What happened, and why?", "Dashboards, reports, ad-hoc analysis"],
      ["Data scientist", "What will happen, or what should we do?", "Models, experiments, decision support"],
      ["ML engineer", "How do we run this reliably at scale?", "Deployed, monitored model services"]
    ] },
    { t: "p", html: "This course sits in the middle: you'll do real analysis <em>and</em> build and evaluate real models, which is the foundation for all three." },

    { t: "h", text: "The workflow: six steps, one loop" },
    { t: "html", html: `<div class="flow">
      <div class="fs"><i style="background:#EB4757"></i><b>Ask</b><span>Define the question</span></div>
      <div class="fs"><i style="background:#5F49E7"></i><b>Collect</b><span>Find and load the data</span></div>
      <div class="fs"><i style="background:#EB9439"></i><b>Clean</b><span>Fix what's broken</span></div>
      <div class="fs"><i style="background:#EB4757"></i><b>Explore</b><span>Look for patterns</span></div>
      <div class="fs"><i style="background:#5F49E7"></i><b>Model</b><span>Predict or flag</span></div>
      <div class="fs"><i style="background:#EB9439"></i><b>Communicate</b><span>Make it actionable</span></div></div>` },
    { t: "steps", items: [
      { title: "Ask", html: "Everything starts with a question someone cares about. “Why are returns rising?” is a question. “Analyse the data” is not." },
      { title: "Collect", html: "Find where the data lives (files, databases, APIs) and load it. In the real world this alone can take days." },
      { title: "Clean", html: "Real data has missing values, duplicates, inconsistent spellings and impossible numbers. Fixing these is unglamorous and essential, because every later step trusts this one." },
      { title: "Explore", html: "Summarise and chart the data. You're looking for patterns, surprises and problems that send you back to cleaning." },
      { title: "Model", html: "When the question calls for prediction or automatic flagging, you train a model and measure honestly how good it is." },
      { title: "Communicate", html: "A finding that nobody understands changes nothing. You turn results into a recommendation and tell it clearly." }
    ] },
    { t: "callout", kind: "why", title: "Why Week 1 is almost all cleaning and exploring", html: "Practitioner surveys consistently report that preparing data takes up the largest share of a data scientist's time, far more than modelling. The course is built to match: you'll spend Week 1 on steps 2 to 4, and you'll be better at modelling later precisely because of it." },
    { t: "p", html: "The arrows also loop backwards. Exploring often reveals a cleaning problem; modelling often reveals that you asked the wrong question. Expect to go round more than once." },

    { t: "h", text: "Worked example: “Returns are up”" },
    { t: "p", html: "Imagine a manager says: <em>“Returns are up, can you look into it?”</em> Here is the workflow applied:" },
    { t: "table", head: ["Step", "What you'd actually do"], rows: [
      ["Ask", "Sharpen it: “Has the <strong>return rate</strong> (returned ÷ delivered orders) risen month over month, and is it concentrated in one category or city?”"],
      ["Collect", "Export orders and customers; check the date range covers the period."],
      ["Clean", "Remove duplicate orders, standardise city names, deal with missing amounts."],
      ["Explore", "Chart the return rate by month, then split by category and city."],
      ["Model", "Probably unnecessary here. A good analyst knows when <em>not</em> to model."],
      ["Communicate", "“Returns rose from 6% to 9%, almost entirely in Fashion. Sizing complaints are the likely cause.” Plus a recommended next step."]
    ] },

    { t: "h", text: "Asking a good question" },
    { t: "p", html: "A good question is <strong>specific, measurable, and tied to a decision</strong>. Compare:" },
    { t: "table", head: ["Vague", "Sharper"], rows: [
      ["“Look at our customers.”", "“Which customer segment places the most orders per year, and does that differ by city?”"],
      ["“Is our app good?”", "“Has the share of 1-star reviews risen since the March release?”"],
      ["“Find fraud.”", "“Which transactions in the last week look most unlike a customer's normal behaviour, and how many can the review team check per day?”"]
    ] },
    { t: "quiz", id: "q1", q: "Which of these is the best-formed analytics question?",
      options: ["“Tell me about our sales.”", "“Which product category had the biggest drop in revenue between Q2 and Q3, and by how much?”", "“Use AI on our data.”", "“Are our customers happy?”"], answer: 1,
      why: "It names a measurable quantity (revenue), a comparison (Q2 vs Q3), and gives a clear shape for the answer (a category and a number).", hint: "Look for the one with a measurable quantity and a defined comparison." },

    { t: "h", text: "The toolkit" },
    { t: "table", head: ["Tool", "What it is", "Where you'll use it"], rows: [
      ["<strong>Python</strong>", "The general-purpose programming language almost all data science is done in", "Everywhere"],
      ["<strong>Notebook</strong> (Jupyter / Colab)", "A document where you write a little code, run it, and see the result right below", "This course's cells behave just like notebook cells"],
      ["<strong>pandas</strong>", "A Python library for tables of data (“DataFrames”): load, filter, group, join, clean", "Weeks 1 to 3"],
      ["<strong>SQL</strong>", "The language databases speak. You describe the data you want and the database fetches it", "Week 2"],
      ["<strong>matplotlib</strong>", "Python's core charting library", "Week 1 onwards"],
      ["<strong>scikit-learn</strong>", "A library of machine-learning models and evaluation tools", "Week 3"]
    ] },
    { t: "callout", kind: "note", title: "Where does Excel fit?", html: "Excel is superb for small, one-off analysis and for sharing numbers with non-technical colleagues. Python becomes the better tool when data is large, when you need to repeat the analysis, or when you want models. Everything you can do in a spreadsheet has a pandas equivalent, and we'll point out the parallel as we go." },
    { t: "quiz", id: "q2", q: "You have a 200,000-row CSV of orders and need to summarise revenue by city. Which tool is the best fit?",
      options: ["Retype the data into a chart tool", "pandas (or SQL), because grouping and summing is what they're built for", "scikit-learn, because it's the most advanced", "Open it in a text editor"], answer: 1,
      why: "Group-and-aggregate on tabular data is pandas' bread and butter. scikit-learn is for models, which you don't need to simply total things up.", hint: "Which tool is built for tables of data?" },

    { t: "h", text: "How this course works" },
    { t: "p", html: "Every week follows the same five-session rhythm, so you always know what kind of day it is: <strong>Theory</strong> (like this one), <strong>Skill-building</strong> (guided practice), <strong>Sandbox</strong> (an auto-checked exercise), <strong>Case study</strong> (messier and closer to real life) and a <strong>Weekly project</strong> that pulls it together." },
    { t: "p", html: "Wherever you see a code editor, that's real Python running <strong>in your browser</strong>. Nothing to install. Yellow <span style='background:#EB9439;color:#fff;border-radius:20px;padding:1px 9px;font-size:11px;font-weight:700'>TRY IT</span> cells are for experimenting. Purple <span style='background:#5F49E7;color:#fff;border-radius:20px;padding:1px 9px;font-size:11px;font-weight:700'>EXERCISE</span> cells are checked automatically, and the checker tells you exactly which parts are right or wrong." },
    { t: "callout", kind: "tip", title: "The first run is slower", html: "The very first time you press Run, your browser downloads Python and pandas (a few seconds to a minute, depending on your connection). After that it's cached and runs instantly. The grey chip at the top right shows its status." },
    { t: "try", id: "t1", title: "Your first cells",
      code: P`# Press Run (or Ctrl+Enter). Then change something and run it again.
print("Hello, data!")

prices = [499, 1299, 250, 3100]
print("Number of items:", len(prices))
print("Average price:", sum(prices) / len(prices))

# The last line of a cell is displayed automatically
max(prices)` },
    { t: "try", id: "t2", title: "A first look at real data",
      files: ["orders.csv"],
      code: P`import pandas as pd

# Load a real (synthetic) table of 4,000+ e-commerce orders
orders = pd.read_csv("orders.csv")

# The last expression of the cell is shown as a table
orders.head()` },
    { t: "p", html: "That table is a pandas <strong>DataFrame</strong>. Each row is one order; each column is one property of an order. Next session is entirely about learning to work with it." },

    { t: "quiz", id: "q3", q: "A teammate says: “We'll spend a week on the model, and clean the data on Friday afternoon.” What's the main flaw?",
      options: ["Models can't be built in a week", "Cleaning is usually the biggest and most important step, and the model's results depend on it", "Friday afternoons are unproductive", "Data never needs cleaning"], answer: 1,
      why: "A model trained on messy data gives messy answers. Cleaning typically takes the largest share of the effort and should come first.", hint: "Which step does everything after it depend on?" },
    { t: "takeaways", items: [
      "The workflow is <strong>ask, collect, clean, explore, model, communicate</strong>, and you'll loop back often.",
      "Most effort goes into preparing data, not modelling.",
      "A good question is specific, measurable and tied to a decision.",
      "Python + pandas handle tables, SQL queries databases, matplotlib draws charts, scikit-learn builds models."
    ] }
  ]
});

/* ------------------------------------------------------------------ 1.2 */
COURSE.add({
  id: "1.2", week: 1, type: "skill", title: "pandas fundamentals", minutes: 35,
  files: ["orders.csv"],
  objectives: [
    "Load a CSV and inspect it with <code>head</code>, <code>shape</code>, <code>info</code> and <code>describe</code>",
    "Select columns and filter rows with conditions",
    "Sort data and summarise with <code>value_counts</code> and simple aggregates",
    "Avoid the three most common beginner errors"
  ],
  blocks: [
    { t: "h", text: "A DataFrame is a table with superpowers" },
    { t: "p", html: "A <strong>DataFrame</strong> is pandas' version of a spreadsheet: rows and columns, where every column has a name and a single data type. A single column pulled out of a DataFrame is called a <strong>Series</strong>. Every row has a label too, called the <strong>index</strong> (by default 0, 1, 2, …)." },
    { t: "table", head: ["In Excel you…", "In pandas you…"], rows: [
      ["Open a file", "<code>pd.read_csv('file.csv')</code>"],
      ["Look at the first rows", "<code>df.head()</code>"],
      ["Count rows and columns", "<code>df.shape</code>"],
      ["Click a column letter", "<code>df['amount']</code>"],
      ["Filter on a column", "<code>df[df['amount'] &gt; 1000]</code>"],
      ["Sort A to Z", "<code>df.sort_values('amount')</code>"],
      ["Average of a column", "<code>df['amount'].mean()</code>"]
    ] },

    { t: "h", text: "Loading and inspecting" },
    { t: "p", html: "The first thing you do with any new dataset is <em>look at it</em>. Four commands cover 90% of that first look:" },
    { t: "ul", items: [
      "<code>df.head()</code> shows the first five rows, so you can see what the columns contain.",
      "<code>df.shape</code> gives <code>(rows, columns)</code>.",
      "<code>df.info()</code> lists every column with its data type and how many values are <em>not</em> missing. This is how you spot missing data.",
      "<code>df.describe()</code> gives count, mean, min, max and quartiles for numeric columns, which is a fast way to spot impossible values."
    ] },
    { t: "try", id: "t1", title: "Load and inspect",
      code: P`import pandas as pd

orders = pd.read_csv("orders.csv")

print("shape:", orders.shape)      # (rows, columns)
orders.info()                      # column types + non-null counts` },
    { t: "try", id: "t2", title: "Summary statistics",
      code: P`import pandas as pd
orders = pd.read_csv("orders.csv")

# Notice the 'count' row: amount has fewer values than the other columns?
orders.describe()` },
    { t: "callout", kind: "note", title: "Reading info()", html: "Look at the <code>Non-Null Count</code> column. If one column has fewer non-null values than the number of rows, it has missing data. You'll deal with that properly in Session 1.3." },

    { t: "h", text: "Selecting columns" },
    { t: "p", html: "Square brackets pick columns. One name gives a <strong>Series</strong>; a list of names gives a <strong>DataFrame</strong>. This distinction matters, because the two behave differently:" },
    { t: "code", code: P`orders['amount']              # one column  -> Series
orders[['order_id', 'amount']] # two columns -> DataFrame (note the double brackets)` },

    { t: "h", text: "Filtering rows with conditions" },
    { t: "p", html: "A condition like <code>orders['amount'] &gt; 5000</code> produces a True/False value for <em>every row</em> (a “mask”). Put that mask inside the brackets and you keep only the True rows:" },
    { t: "code", code: P`big = orders[orders['amount'] > 5000]
returned = orders[orders['status'] == 'returned']` },
    { t: "p", html: "To combine conditions, use <code>&amp;</code> (and), <code>|</code> (or) and <code>~</code> (not), and <strong>wrap each condition in parentheses</strong>:" },
    { t: "code", code: P`orders[(orders['status'] == 'returned') & (orders['amount'] > 5000)]` },
    { t: "callout", kind: "warn", title: "Beginner error #1: and / or", html: "Writing <code>orders[a > 1 and b == 2]</code> fails with “truth value of a Series is ambiguous”. Python's <code>and</code>/<code>or</code> work on single values. For whole columns, use <code>&amp;</code> and <code>|</code> with brackets." },
    { t: "quiz", id: "q1", q: "Which line correctly keeps orders that are <em>delivered</em> AND over 1,000?",
      options: ["<code>orders[orders.status == 'delivered' and orders.amount &gt; 1000]</code>", "<code>orders[(orders.status == 'delivered') &amp; (orders.amount &gt; 1000)]</code>", "<code>orders[orders.status == 'delivered' &amp; orders.amount &gt; 1000]</code>", "<code>orders.filter(delivered, 1000)</code>"], answer: 1,
      why: "Each condition is wrapped in parentheses and joined with <code>&amp;</code>. Without the brackets, <code>&amp;</code> binds more tightly than <code>==</code> and gives an error.", hint: "You need both & and parentheses." },

    { t: "h", text: "Sorting and counting" },
    { t: "code", code: P`orders.sort_values('amount', ascending=False)   # biggest first
orders['category'].value_counts()                 # how often does each category appear?
orders['amount'].mean()                           # also .sum(), .min(), .max(), .median()` },
    { t: "try", id: "t3", title: "Filter, sort and count",
      code: P`import pandas as pd
orders = pd.read_csv("orders.csv")

# How many orders per status?
print(orders["status"].value_counts())
print()

# The 5 largest delivered orders
delivered = orders[orders["status"] == "delivered"]
delivered.sort_values("amount", ascending=False).head(5)` },
    { t: "callout", kind: "warn", title: "Beginner errors #2 and #3", html: "<strong>#2:</strong> column names are case-sensitive. <code>'Amount'</code> is not <code>'amount'</code>, so print <code>df.columns</code> when in doubt. <strong>#3:</strong> methods like <code>sort_values</code> return a <em>new</em> DataFrame and don't change the original unless you assign the result back (<code>df = df.sort_values(...)</code>)." },
    { t: "quiz", id: "q2", q: "What's the difference between <code>orders['amount']</code> and <code>orders[['amount']]</code>?",
      options: ["None, they're identical", "The first returns a Series, the second a one-column DataFrame", "The first returns a DataFrame, the second a Series", "The second raises an error"], answer: 1,
      why: "Single brackets with one name give a Series; a list inside brackets always gives a DataFrame, even with one column.", hint: "Think about what the extra square brackets create." },

    { t: "h", text: "Your turn" },
    { t: "ex", id: "e1", title: "Load the data", files: ["orders.csv"],
      prompt: "<p>Load <code>orders.csv</code> into a DataFrame called <code>orders</code>.</p>",
      starter: P`import pandas as pd

# Load orders.csv into a DataFrame called orders
orders = ...

print(orders.shape)`,
      check: P`need('orders')
import pandas as pd
exp = pd.read_csv('orders.csv')
if not check(isinstance(orders, pd.DataFrame), "[[orders]] is a DataFrame.", "[[orders]] should be a DataFrame. Use pd.read_csv('orders.csv')."):
    stop()
check(orders.shape == exp.shape, f"Shape is {exp.shape}, as expected.", f"Expected shape {exp.shape} but got {orders.shape}.")`,
      hints: ["<code>pd.read_csv</code> takes the file name as a string."],
      solution: P`import pandas as pd
orders = pd.read_csv('orders.csv')
print(orders.shape)` },

    { t: "ex", id: "e2", title: "Answer five profiling questions", files: ["orders.csv"],
      prompt: "<p>Fill in each variable by computing it from <code>orders</code>:</p><ul><li><code>n_rows</code>: how many orders are there?</li><li><code>n_categories</code>: how many <em>distinct</em> categories?</li><li><code>avg_amount</code>: the mean order amount, rounded to 2 decimals</li><li><code>top_category</code>: the most frequent category (a string)</li><li><code>n_missing_amount</code>: how many orders have no amount?</li></ul>",
      starter: P`import pandas as pd
orders = pd.read_csv('orders.csv')

n_rows = ...
n_categories = ...
avg_amount = ...
top_category = ...
n_missing_amount = ...

print(n_rows, n_categories, avg_amount, top_category, n_missing_amount)`,
      check: P`need('n_rows','n_categories','avg_amount','top_category','n_missing_amount')
import pandas as pd
o = pd.read_csv('orders.csv')
check(n_rows == len(o), f"n_rows = {len(o)} ✓", f"[[n_rows]] should be the number of rows ({len(o)}); you have {n_rows}.")
check(n_categories == o['category'].nunique(), f"n_categories = {o['category'].nunique()} ✓", f"[[n_categories]] should be {o['category'].nunique()}; you have {n_categories}.")
check(abs(float(avg_amount) - round(o['amount'].mean(), 2)) < 0.011, f"avg_amount = {round(o['amount'].mean(),2)} ✓", f"[[avg_amount]] should be {round(o['amount'].mean(),2)} (mean, rounded to 2 dp); you have {avg_amount}.")
check(top_category == o['category'].value_counts().idxmax(), f"top_category = {o['category'].value_counts().idxmax()} ✓", "[[top_category]] isn't right. value_counts() sorts most frequent first.")
check(n_missing_amount == int(o['amount'].isna().sum()), f"n_missing_amount = {int(o['amount'].isna().sum())} ✓", f"[[n_missing_amount]] should be {int(o['amount'].isna().sum())}. Try isna().sum().")`,
      hints: ["<code>len(df)</code> or <code>df.shape[0]</code> gives the row count; <code>df['col'].nunique()</code> counts distinct values.", "<code>.value_counts().idxmax()</code> returns the label with the highest count.", "<code>df['col'].isna().sum()</code> counts missing values (True counts as 1)."],
      solution: P`import pandas as pd
orders = pd.read_csv('orders.csv')

n_rows = len(orders)
n_categories = orders['category'].nunique()
avg_amount = round(orders['amount'].mean(), 2)
top_category = orders['category'].value_counts().idxmax()
n_missing_amount = int(orders['amount'].isna().sum())` },

    { t: "ex", id: "e3", title: "Filter and sort", files: ["orders.csv"],
      prompt: "<p>Create <code>big_returns</code>: only orders whose status is <code>'returned'</code> <strong>and</strong> amount is over 5000, sorted from largest amount to smallest.</p>",
      starter: P`import pandas as pd
orders = pd.read_csv('orders.csv')

big_returns = ...

big_returns.head()`,
      check: P`need('big_returns')
import pandas as pd
o = pd.read_csv('orders.csv')
exp = o[(o['status']=='returned') & (o['amount']>5000)].sort_values('amount', ascending=False)
if not check(isinstance(big_returns, pd.DataFrame), "It's a DataFrame.", "[[big_returns]] should be a DataFrame (filter [[orders]] with a condition)."):
    stop()
check(len(big_returns) == len(exp), f"Right number of rows ({len(exp)}).", f"Expected {len(exp)} rows but got {len(big_returns)}. Check both conditions, and that you used 'returned' and > 5000.")
check(set(big_returns.get('order_id', [])) == set(exp['order_id']), "Exactly the right orders.", "The orders in your result aren't the expected ones.")
check(big_returns['amount'].is_monotonic_decreasing, "Sorted largest first.", "Sort by amount with ascending=False so the largest comes first.")`,
      hints: ["Two conditions, each in parentheses, joined with <code>&amp;</code>.", "Chain <code>.sort_values('amount', ascending=False)</code> after the filter."],
      solution: P`import pandas as pd
orders = pd.read_csv('orders.csv')

big_returns = orders[(orders['status'] == 'returned') & (orders['amount'] > 5000)]
big_returns = big_returns.sort_values('amount', ascending=False)` },

    { t: "quiz", id: "q3", q: "<code>df.info()</code> shows a column with 3,990 non-null values in a 4,051-row DataFrame. What does that tell you?",
      options: ["The column has 3,990 unique values", "The column has 61 missing values", "61 rows are duplicates", "The column is the wrong type"], answer: 1,
      why: "4,051 − 3,990 = 61 missing values. <code>info()</code> counts values that are <em>present</em>.", hint: "Subtract non-null from total rows." },
    { t: "takeaways", items: [
      "<code>head</code>, <code>shape</code>, <code>info</code>, <code>describe</code>: always look before you analyse.",
      "Single brackets with a name give a Series; a list gives a DataFrame.",
      "Combine conditions with <code>&amp;</code>, <code>|</code> and parentheses, never <code>and</code>/<code>or</code>.",
      "Most pandas methods return a new object, so assign the result if you want to keep it."
    ] }
  ]
});

/* ------------------------------------------------------------------ 1.3 */
COURSE.add({
  id: "1.3", week: 1, type: "sandbox", title: "Clean it yourself", minutes: 40,
  files: ["customers_raw.csv"],
  objectives: [
    "Recognise the five common kinds of dirty data",
    "Detect and fix duplicates, inconsistent text, missing values and impossible values",
    "Convert text to proper dates",
    "Document what you changed, and why"
  ],
  blocks: [
    { t: "h", text: "Why data is always dirty" },
    { t: "p", html: "Data is typed by people, exported from old systems, merged from spreadsheets and logged by flaky sensors. So it arrives with problems, and they fall into a handful of categories. Learning to spot them is a core skill. The table below is your checklist." },
    { t: "table", head: ["Problem", "Example", "How to detect", "Typical fix"], rows: [
      ["Duplicates", "The same customer exported twice", "<code>df.duplicated().sum()</code>", "<code>df.drop_duplicates()</code>"],
      ["Inconsistent text", "“Bangalore”, “bangalore ”, “BENGALURU”", "<code>df['city'].value_counts()</code>", "<code>.str.strip().str.lower()</code>, then map synonyms"],
      ["Missing values", "A blank age", "<code>df.isna().sum()</code>", "Fill (<code>fillna</code>) or drop (<code>dropna</code>), deliberately"],
      ["Impossible values", "An age of 212", "<code>df.describe()</code>, then a range filter", "Treat as missing, or investigate the source"],
      ["Wrong types", "Dates stored as text", "<code>df.dtypes</code>", "<code>pd.to_datetime</code>, <code>astype</code>"]
    ] },
    { t: "h", text: "Missing values: drop or fill?" },
    { t: "p", html: "There's no universal answer, so think about the <em>consequence</em> of each choice:" },
    { t: "ul", items: [
      "<strong>Drop the row</strong> when the value is essential and you have plenty of data. The cost: you lose every other column of that row too.",
      "<strong>Fill with a typical value</strong> (median for numbers, most common for categories) when losing the row would hurt more than a small approximation would. The cost: you've invented a value, so don't do this to a column you're about to analyse for its own sake.",
      "<strong>Fill with a label like 'Unknown'</strong> for categories. This keeps the row and honestly records that it was missing."
    ] },
    { t: "callout", kind: "tip", title: "Use the median, not the mean, to fill numbers", html: "A few huge or impossible values can drag the mean off. The median is stable. (You saw why in the readiness check.)" },
    { t: "h", text: "Cleaning text with .str" },
    { t: "p", html: "pandas gives every text column a <code>.str</code> toolbox that applies a string operation to every value at once:" },
    { t: "code", code: P`s = df['city']
s.str.strip()          # remove leading/trailing spaces
s.str.lower()          # 'BENGALURU' -> 'bengaluru'
s.str.title()          # 'bengaluru'  -> 'Bengaluru'
s.replace({'bombay': 'mumbai'})   # map synonyms (whole-value matches)` },
    { t: "try", id: "t1", title: "Look at the mess first",
      files: ["customers_raw.csv"],
      code: P`import pandas as pd
customers = pd.read_csv("customers_raw.csv")

print("shape:", customers.shape)
print("duplicate rows:", customers.duplicated().sum())
print()
print(customers["city"].value_counts())
print()
print(customers["segment"].value_counts(dropna=False))
print()
customers[["age"]].describe().T` },
    { t: "p", html: "You should see 525 rows of which 25 are exact duplicates, <strong>22</strong> spellings of what should be 6 cities, segments in three different cases (plus blanks), and ages ranging from 0 to 150. Time to fix all of that." },
    { t: "callout", kind: "why", title: "The golden rule: never silently change data", html: "Every fix is a decision, and decisions can be wrong. Always record the <strong>before and after</strong> row counts and what you did. If a stakeholder asks “why is the count 500, not 525?” you need an answer in one sentence." },

    { t: "ex", id: "e1", title: "Sandbox: clean the customer table", files: ["customers_raw.csv"], timeout: 60000,
      prompt: `<p>Clean <code>customers</code> in five steps. The checker reports each step separately, so you can work through them one at a time.</p>
        <ol>
          <li><strong>Duplicates:</strong> remove exact duplicate rows (should leave 500).</li>
          <li><strong>City:</strong> standardise to exactly six names: Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, Pune. Strip spaces, fix case, and map the synonyms Bangalore, Bombay, New Delhi and Madras.</li>
          <li><strong>Segment:</strong> standardise to Basic / Standard / Premium, and fill missing with <code>'Unknown'</code>.</li>
          <li><strong>Age:</strong> treat ages under 18 or over 100 as missing, then fill all missing ages with the median age.</li>
          <li><strong>Signup date:</strong> convert <code>signup_date</code> to a real datetime column.</li>
        </ol>`,
      starter: P`import pandas as pd
import numpy as np

customers = pd.read_csv('customers_raw.csv')
print('Before:', customers.shape)

# 1. Remove exact duplicate rows


# 2. Standardise city (strip, lower, map synonyms, then title-case)


# 3. Standardise segment; fill missing with 'Unknown'


# 4. Impossible ages -> NaN, then fill NaN with the median age


# 5. Convert signup_date to datetime


print('After: ', customers.shape)
customers.head()`,
      check: P`need('customers')
import pandas as pd, numpy as np
c = customers
if not check(isinstance(c, pd.DataFrame), "[[customers]] is a DataFrame.", "[[customers]] must be a DataFrame."):
    stop()
check(len(c) == 500, "1. Duplicates removed: 500 unique customers.", f"1. Expected 500 rows after removing duplicates, but there are {len(c)}. (Assign the result back: customers = customers.drop_duplicates())")
cities = set(c['city'].dropna().unique())
good = {'Bengaluru','Mumbai','Delhi','Hyderabad','Chennai','Pune'}
check(cities == good, "2. City names standardised (exactly 6).", f"2. City should have exactly the 6 clean names. You have {len(cities)} distinct values, e.g. {sorted(cities - good)[:4]}.")
segs = set(c['segment'].unique())
check(segs == {'Basic','Standard','Premium','Unknown'}, "3. Segment standardised, blanks filled with 'Unknown'.", f"3. Segment should be exactly Basic/Standard/Premium/Unknown. You have {sorted(map(str, segs))}.")
age_ok = bool(c['age'].notna().all()) and bool(c['age'].between(18, 100).all())
check(age_ok, "4. Ages are all valid (18 to 100) with no gaps.", "4. Some ages are still missing or impossible (outside 18 to 100). Mask them with NaN first, then fillna(median).")
check(pd.api.types.is_datetime64_any_dtype(c['signup_date']), "5. [[signup_date]] is a real date column.", "5. [[signup_date]] should be converted with pd.to_datetime.")`,
      hints: [
        "Step 1: <code>customers = customers.drop_duplicates()</code>. Remember to assign back.",
        "Step 2: <code>customers['city'] = customers['city'].str.strip().str.lower().replace({'bangalore': 'bengaluru', ...}).str.title()</code>",
        "Step 3: <code>.str.strip().str.title()</code> first, then <code>.fillna('Unknown')</code>.",
        "Step 4: <code>customers.loc[(customers['age'] &lt; 18) | (customers['age'] &gt; 100), 'age'] = np.nan</code> then <code>fillna(customers['age'].median())</code>."
      ],
      solution: P`import pandas as pd
import numpy as np

customers = pd.read_csv('customers_raw.csv')
print('Before:', customers.shape)

# 1. duplicates
customers = customers.drop_duplicates()

# 2. city
customers['city'] = (customers['city'].str.strip().str.lower()
    .replace({'bangalore': 'bengaluru', 'new delhi': 'delhi',
              'bombay': 'mumbai', 'madras': 'chennai'})
    .str.title())

# 3. segment
customers['segment'] = customers['segment'].str.strip().str.title().fillna('Unknown')

# 4. age
customers.loc[(customers['age'] < 18) | (customers['age'] > 100), 'age'] = np.nan
customers['age'] = customers['age'].fillna(customers['age'].median())

# 5. dates
customers['signup_date'] = pd.to_datetime(customers['signup_date'])

print('After: ', customers.shape)` },

    { t: "quiz", id: "q1", q: "A column holds ages with a few missing values and one entry of 212. You fill missing values with the <strong>mean</strong> without removing the 212 first. What's the risk?",
      options: ["No risk, the mean is always best", "The impossible value inflates the mean, so every filled age is a bit too high", "pandas will refuse to fill", "The median would be affected more"], answer: 1,
      why: "The mean is sensitive to extreme values. Clean the impossible value first, and prefer the median, which barely moves.", hint: "What does one extreme value do to an average?" },
    { t: "quiz", id: "q2", q: "You're analysing <em>which cities spend the most</em>. 30% of rows have a missing city. Which approach is the most honest?",
      options: ["Fill the missing cities with the most common city", "Delete the whole column", "Label them 'Unknown' and report that 30% had no city", "Ignore the problem"], answer: 2,
      why: "Guessing a city would manufacture false precision. Keeping an explicit 'Unknown' group preserves the rows and makes the data gap visible to anyone reading your results.", hint: "Which option avoids inventing information?" },
    { t: "reflect", id: "r1", min: 60, prompt: "In two or three sentences: which of the five cleaning steps involved a <em>judgement call</em> (rather than an obvious fix), and how would you explain that choice to a colleague?",
      placeholder: "e.g. Filling impossible ages with the median was a judgement call because…" },
    { t: "takeaways", items: [
      "Dirty data comes in five flavours: duplicates, inconsistent text, missing values, impossible values, wrong types.",
      "Detect first (<code>duplicated</code>, <code>value_counts</code>, <code>isna</code>, <code>describe</code>), then fix.",
      "Drop, fill or label missing values <em>deliberately</em>, and know the cost of each.",
      "Keep before/after counts so every change is explainable."
    ] }
  ]
});
