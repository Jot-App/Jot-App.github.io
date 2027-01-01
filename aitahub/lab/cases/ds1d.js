/* Case ds-1d · Two Tables, One Answer (Level 1, pandas merge). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["shop_orders.csv", "shop_customers.csv"];
  const LOAD = R`import pandas as pd
orders = pd.read_csv("shop_orders.csv")
customers = pd.read_csv("shop_customers.csv")
orders["revenue"] = orders["qty"] * orders["unit_price"]
`;
  const REF = R`import pandas as pd, numpy as np
_o = pd.read_csv('shop_orders.csv'); _c = pd.read_csv('shop_customers.csv')
_o['revenue'] = _o['qty'] * _o['unit_price']
_orph = ~_o['customer_id'].isin(_c['customer_id'])
_m = _o.merge(_c, on='customer_id')
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-1d", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Nisha Rao", title: "Founder, Bean & Brew (online coffee shop)",
        subject: "Which customer segment actually pays the bills?",
        body: "<p>Hi,</p><p>Our shop software keeps <b>orders</b> in one file and <b>customers</b> (city and segment: Basic, Standard, Premium) in another. I have never been able to see them together. I want to know which segment brings in the most revenue, and which segment spends the most per order.</p><p>One more thing: my developer says a few orders 'don't match anyone'. Please tell me how many, and don't quietly make them vanish.</p><p>Nisha</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "schema", label: "Data notes", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>shop_orders.csv</h3><p>order_id, customer_id, product, qty, unit_price (₹), order_date. 3,000 rows in 2025. <i>Revenue is not stored: it is qty × unit_price.</i></p><h3>shop_customers.csv</h3><p>customer_id, city, segment. 400 rows, one per customer.</p><p class='muted'>Both files share <code>customer_id</code>. That is the key you join on.</p>"); } }
      ];
    },
    tasks: [
      K.gap({ id: "t1", skills: ["pandas-joins"], files: FILES,
        prompt: "<b>Warm-up: stitch two tables together.</b> Attach each order's customer details.",
        template: LOAD + 'm = orders.___(customers, on="customer_id", how="inner")\nprint(m.head())',
        blanks: [{ q: "Which pandas method joins two DataFrames on a shared column?", options: ["merge", "concat", "append", "sort_values"], why: { 1: "concat stacks tables on top of or beside each other. It does not match rows by a key.", 2: "append just adds rows at the bottom.", 3: "sort_values only reorders one table." } }],
        explain: "merge() matches rows by key, like a SQL JOIN. how=\"inner\" keeps only rows whose key exists in both tables." }),
      K.code({ id: "t2", skills: ["pandas-joins", "descriptive-stats"], files: FILES, ref: REF, nums: ["n_orders", "total_revenue"],
        prompt: "<b>Size of the shop.</b> Count the orders as <code>n_orders</code> and add up <code>revenue</code> as <code>total_revenue</code> (from the orders file alone).",
        starter: LOAD + R`
n_orders = ...
total_revenue = ...
print(n_orders, total_revenue)
`,
        solution: R`n_orders = len(orders)
total_revenue = orders["revenue"].sum()`,
        hints: ["len(orders) counts rows.", "orders['revenue'].sum() adds a column."],
        body: R`check(int(n_orders) == len(_o), "n_orders is right.", "n_orders is the number of rows: len(orders).")
check(abs(total_revenue - _o['revenue'].sum()) < 1, "total_revenue is right.", "total_revenue is orders['revenue'].sum().")
info(f"Keep ₹{total_revenue:,.0f} in mind: after the join, does it all survive?")`,
        explain: "3,000 orders. Remember the total: a join can silently lose money." }),
      K.code({ id: "t3", skills: ["pandas-joins", "data-quality"], files: FILES, ref: REF, nums: ["n_orphans", "orphan_revenue"],
        prompt: "<b>The orders that match nobody.</b> Find orders whose <code>customer_id</code> is <i>not</i> in the customers file. Save the count as <code>n_orphans</code> and their total revenue as <code>orphan_revenue</code>.",
        starter: LOAD + R`
is_orphan = ~orders["customer_id"].isin(customers["customer_id"])
n_orphans = ...
orphan_revenue = ...
print(n_orphans, orphan_revenue)
`,
        solution: R`n_orphans = int(is_orphan.sum())
orphan_revenue = orders.loc[is_orphan, "revenue"].sum()`,
        hints: ["is_orphan is True for orphan rows, so .sum() counts them.", "orders.loc[is_orphan, 'revenue'].sum() adds their revenue."],
        body: R`check(int(n_orphans) == int(_orph.sum()), "n_orphans is right.", "n_orphans is is_orphan.sum().")
check(abs(orphan_revenue - _o.loc[_orph, 'revenue'].sum()) < 1, "orphan_revenue is right.", "orphan_revenue is orders.loc[is_orphan, 'revenue'].sum().")
info(f"{int(n_orphans)} orders (₹{orphan_revenue:,.0f}, {orphan_revenue/_o['revenue'].sum()*100:.1f}% of revenue) have no customer record. An inner join would drop all of them without a warning.")`,
        explain: "isin() tests membership; the ~ flips it. Orphans are real money that an inner join would silently delete." }),
      K.code({ id: "t4", skills: ["pandas-joins", "groupby-analysis"], files: FILES, ref: REF, nums: [],
        need: ["m", "rev_by_segment", "top_segment"],
        prompt: "<b>Revenue by segment.</b> Use a <b>left</b> join so no order is lost, fill missing segments with <code>\"Unknown\"</code>, then total <code>revenue</code> per <code>segment</code>. Save the merged table as <code>m</code>, the totals (largest first) as <code>rev_by_segment</code> and the top segment's name as <code>top_segment</code>.",
        starter: LOAD + R`
m = orders.merge(customers, on="customer_id", how=...)
m["segment"] = m["segment"].fillna(...)
rev_by_segment = ...      # groupby segment, sum revenue, largest first
top_segment = ...
print(rev_by_segment)
`,
        solution: R`m = orders.merge(customers, on="customer_id", how="left")
m["segment"] = m["segment"].fillna("Unknown")
rev_by_segment = m.groupby("segment")["revenue"].sum().sort_values(ascending=False)
top_segment = rev_by_segment.index[0]`,
        hints: ["how='left' keeps every order, even unmatched ones.", "fillna('Unknown') labels the orphans. Then m.groupby('segment')['revenue'].sum().sort_values(ascending=False)."],
        body: R`if not check(len(m) == len(_o), "m keeps all 3,000 orders.", "m should still have every order. Use how='left' so orphans are kept."):
    stop()
check(abs(m['revenue'].sum() - _o['revenue'].sum()) < 1, "No revenue lost in the join.", "Revenue changed after the join.")
_g = m.assign(segment=m['segment'].fillna('Unknown')).groupby('segment')['revenue'].sum().sort_values(ascending=False)
check(hasattr(rev_by_segment, 'index') and set(rev_by_segment.index) == set(_g.index), "Segments include Unknown.", "rev_by_segment should include an 'Unknown' row. Did you fillna('Unknown')?")
check(abs(float(rev_by_segment.iloc[0]) - float(_g.iloc[0])) < 1, "Totals are right.", "Check the groupby: m.groupby('segment')['revenue'].sum().")
check(str(top_segment) == _g.index[0], "top_segment is right.", "top_segment is the first index entry of rev_by_segment.")
info("Revenue by segment: " + ', '.join(f"{k} ₹{v:,.0f}" for k, v in _g.items()))`,
        explain: "Basic customers are half the base, so they bring the most total revenue. But the next step asks a different question: who spends most per order?" }),
      K.code({ id: "t5", skills: ["groupby-analysis"], files: FILES, ref: REF, nums: [], need: ["aov", "best_aov_segment"],
        prompt: "<b>Spend per order.</b> Total revenue answers 'who is biggest'; the <b>average order value (AOV)</b> answers 'who spends most each time'. Compute <code>aov</code> (mean <code>revenue</code> per order by segment, largest first) and save the name of the best segment as <code>best_aov_segment</code>.",
        starter: R`# uses m from the previous checkpoint
aov = ...
best_aov_segment = ...
print(aov.round(0))
`,
        solution: R`aov = m.groupby("segment")["revenue"].mean().sort_values(ascending=False)
best_aov_segment = aov.index[0]`,
        hints: ["Same groupby as before, but .mean() instead of .sum().", "sort_values(ascending=False), then take .index[0]."],
        body: R`_a = _m.groupby('segment')['revenue'].mean().sort_values(ascending=False)
_ok = hasattr(aov, 'index') and len(aov) >= 3
if not check(_ok, "aov has one row per segment.", "aov should be a groupby mean by segment."):
    stop()
check(abs(float(aov.loc[_a.index[0]]) - float(_a.iloc[0])) < 1, "AOV values are right.", "Use .mean() on revenue, grouped by segment.")
check(str(best_aov_segment) == _a.index[0], "best_aov_segment is right.", "best_aov_segment is aov.index[0].")
info("AOV is in a narrow band across segments: the revenue ranking comes mostly from how many customers each segment has.")`,
        explain: "AOV sits in a narrow band, about ₹1,140 to ₹1,230, with Basic marginally highest. Basket size barely differs, so the revenue ranking is mostly a headcount effect." }),
      K.choice({ id: "t6", skills: ["data-quality", "data-storytelling"],
        prompt: "How should Nisha's report treat the orphan orders?",
        options: [["a", "Show them as their own line ('Unknown customer') and ask the developer why the IDs don't match."], ["b", "Drop them: an order without a customer record is probably junk."], ["c", "Assign them to the biggest segment so the totals still add up."], ["d", "Ignore the issue, because it is only a few percent."]],
        correct: "a",
        why: { b: "It is real revenue. Dropping it understates sales by several percent and hides a data bug.", c: "That invents a customer attribute. It would inflate one segment with made-up data.", d: "Small is not the same as harmless: the same bug may also be hitting other reports." },
        explain: "Keep it visible, label it honestly and chase the cause. A silent inner join is how numbers quietly go wrong." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "pandas-joins"],
        prompt: "<b>Deliverable: the note to Nisha.</b> In 4–6 sentences give the top segment by revenue, say what the AOV comparison shows, and report the orphan orders honestly (count and ₹).",
        rubric: [["Names the top segment by total revenue (Basic)", /basic/i], ["Says AOV is similar across segments / difference is customer count", /(similar|same|flat|almost|roughly|no big|not much)[^.]{0,80}(order|aov|spend|value)|(order|aov|spend|value)[^.]{0,80}(similar|same|flat|close)|number of customers|how many customers|headcount|more customers|narrow band/i], ["Gives the orphan count and/or rupee amount with digits", /\d[\d,]*\s*(orders|orphan)|orphan[^.]{0,60}\d|₹\s?[\d,]+/i], ["Says orphans were kept or shown separately, not dropped", /unknown|separate|kept|keep|not (been )?(dropped|removed)|did not drop|didn't drop|flag/i], ["Recommends following up on the ID mismatch", /developer|mismatch|investigat|follow|fix|check why|root cause/i]],
        model: "Nisha, Basic customers bring in the most revenue, because they are about half of your customers. Average order value is in a narrow band (about ₹1,140 to ₹1,230), so the ranking comes from how many customers each has, not from bigger baskets. 141 orders (about ₹1.65 lakh) don't match any customer record. I've kept them in the totals as 'Unknown' rather than dropping them, and I suggest your developer checks why those IDs are missing." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Check row counts and totals before and after <i>every</i> join. Many wrong dashboards start with a join that quietly changed the row count.</li><li>Ask whether the key is unique on the side that should be unique (<code>customers.customer_id.is_unique</code>). Duplicates would multiply rows.</li><li>Report unmatched rows back to whoever owns the source.</li></ul>"; }
  });
})();
