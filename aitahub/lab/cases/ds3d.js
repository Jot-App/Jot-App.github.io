/* Case ds-3d · What Goes With What? (Level 3, basket analysis, lift, a simple recommender). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw;
  const FILES = ["baskets.csv"];
  const REF = R`import pandas as pd, numpy as np
from itertools import combinations
from collections import Counter
_b = pd.read_csv('baskets.csv'); _n = _b['order_id'].nunique()
_sup = _b.groupby('product')['order_id'].nunique() / _n
_bk = _b.groupby('order_id')['product'].apply(lambda s: sorted(set(s)))
_pc = Counter()
for _it in _bk:
    for _p in combinations(_it, 2): _pc[_p] += 1
_rows = []
for (_a, _c), _k in _pc.items():
    for _x, _y in [(_a, _c), (_c, _a)]:
        _conf = _k / (_sup[_x] * _n); _rows.append((_x, _y, _k, _conf, _conf / _sup[_y]))
_rules = pd.DataFrame(_rows, columns=['antecedent', 'consequent', 'n', 'confidence', 'lift'])
def _ref_rec(p, k=2):
    r = _rules[(_rules['antecedent'] == p) & (_rules['n'] >= 30) & (_rules['lift'] > 1)].sort_values('confidence', ascending=False)
    return list(r['consequent'].head(k))
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)`;
  AH.registerCase({
    id: "ds-3d", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Nisha Rao", title: "Founder, Bean & Brew",
        subject: "\"Customers also bought...\" - what should it show?",
        body: "<p>Hi,</p><p>I want a small 'customers also bought' box on each product page. My developer suggests showing whatever is most often bought together with the product. I have 5,000 past orders, one row per item in the basket.</p><p>Please find which products really go together and build the rule for the box. I'm not sure 'most often together' is the right idea, so test it.</p><p>Nisha</p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "glossary", label: "Glossary", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>Three numbers for 'A goes with B'</h3><ul><li><b>Support</b>: the share of all orders that contain the item (or both).</li><li><b>Confidence</b> (A → B): of the orders with A, the share that also contain B.</li><li><b>Lift</b>: confidence divided by how common B is anyway. <b>1</b> means no link; above 1 means they appear together more than chance; below 1 means less.</li></ul><p class='muted'>A very popular item will sit in many baskets with everything. Lift corrects for that.</p>"); } }
      ];
    },
    tasks: [
      K.code({ id: "t1", skills: ["basket-analysis", "groupby-analysis"], files: FILES, ref: REF, nums: ["n_orders"], need: ["support", "top_product"],
        prompt: "<b>How popular is each product?</b> Save <code>n_orders</code> (distinct orders), <code>support</code> (for each product, the share of orders that include it, largest first) and <code>top_product</code>.",
        starter: R`import pandas as pd
from itertools import combinations
from collections import Counter
b = pd.read_csv("baskets.csv")
n_orders = ...
support = (b.groupby("product")["order_id"].nunique() / ...).sort_values(ascending=False)
top_product = ...
print(n_orders); print(support.round(3))
`,
        solution: R`n_orders = b["order_id"].nunique()
support = (b.groupby("product")["order_id"].nunique() / n_orders).sort_values(ascending=False)
top_product = support.index[0]`,
        hints: ["nunique() counts distinct order ids.", "Divide each product's order count by n_orders."],
        body: R`check(int(n_orders) == _n, "n_orders is right.", "n_orders = b['order_id'].nunique().")
check(hasattr(support, 'index') and abs(float(support.iloc[0]) - float(_sup.max())) < 0.002, "support is right.", "support = orders containing the product / n_orders.")
check(str(top_product) == _sup.idxmax(), "top_product is right.", "top_product = support.index[0].")
info(f"{top_product} is in {support.iloc[0]*100:.0f}% of all orders. Remember that when you look at what goes with it.")`,
        explain: "Coffee Beans appear in 41% of orders, so almost anything 'goes with' them just by chance." }),
      K.code({ id: "t2", skills: ["basket-analysis"], files: FILES, ref: REF, need: ["pair_counts", "top_pair"],
        prompt: "<b>Count the pairs.</b> For every order, count each pair of different products that were bought together. Save the counts in <code>pair_counts</code> (a Counter keyed by the sorted pair) and the most frequent pair as <code>top_pair</code>.",
        starter: R`baskets = b.groupby("order_id")["product"].apply(lambda s: sorted(set(s)))
pair_counts = Counter()
for items in baskets:
    for pair in combinations(items, 2):
        pair_counts[...] += 1
top_pair, top_pair_n = pair_counts.most_common(1)[0]
print(top_pair, top_pair_n)
`,
        full: R`baskets = b.groupby("order_id")["product"].apply(lambda s: sorted(set(s)))
pair_counts = Counter()
for items in baskets:
    for pair in combinations(items, 2):
        pair_counts[pair] += 1
top_pair, top_pair_n = pair_counts.most_common(1)[0]
print(top_pair, top_pair_n)
`,
        hints: ["Each pair is a tuple, so pair itself can be the key.", "pair_counts[pair] += 1."],
        body: R`check(isinstance(pair_counts, Counter) and sum(pair_counts.values()) == sum(_pc.values()), "All pairs are counted.", "Count every pair in every order: pair_counts[pair] += 1.")
check(tuple(top_pair) == _pc.most_common(1)[0][0], "top_pair is right.", "top_pair is the pair with the largest count.")
info(f"Most frequent pair: {top_pair[0]} + {top_pair[1]} ({top_pair_n} orders). That is what the developer's idea would show everywhere.")`,
        explain: "Coffee Beans + Filter Coffee Powder (323 orders) is the most common pair." }),
      K.code({ id: "t3", skills: ["basket-analysis", "metrics"], files: FILES, ref: REF, need: ["rules", "top_pair_lift"], nums: ["top_pair_lift"],
        prompt: "<b>Confidence and lift.</b> Turn every pair into two rules (A → B and B → A). For each, compute <code>confidence</code> = orders with both ÷ orders with the first item, and <code>lift</code> = confidence ÷ support of the second item. Save the table as <code>rules</code>, and the lift of your <code>top_pair</code> as <code>top_pair_lift</code>.",
        starter: R`rows = []
for (a, c), k in pair_counts.items():
    for x, y in [(a, c), (c, a)]:
        conf = k / (support[x] * n_orders)
        lift = ...
        rows.append((x, y, k, conf, lift))
rules = pd.DataFrame(rows, columns=["antecedent", "consequent", "n", "confidence", "lift"])
top_pair_lift = rules[(rules["antecedent"] == top_pair[0]) & (rules["consequent"] == top_pair[1])]["lift"].iloc[0]
print(round(top_pair_lift, 2))
`,
        full: R`rows = []
for (a, c), k in pair_counts.items():
    for x, y in [(a, c), (c, a)]:
        conf = k / (support[x] * n_orders)
        lift = conf / support[y]
        rows.append((x, y, k, conf, lift))
rules = pd.DataFrame(rows, columns=["antecedent", "consequent", "n", "confidence", "lift"])
top_pair_lift = rules[(rules["antecedent"] == top_pair[0]) & (rules["consequent"] == top_pair[1])]["lift"].iloc[0]
print(round(top_pair_lift, 2))
`,
        hints: ["Lift asks: how much more likely is y when x is there, than in a random order?", "lift = conf / support[y]."],
        body: R`check(len(rules) == len(_rules), "One rule per direction.", "rules should have two rows per pair.")
_mg = rules.merge(_rules, on=['antecedent', 'consequent'], suffixes=('', '_r'))
check(len(_mg) == len(_rules) and (abs(_mg['lift'] - _mg['lift_r']) < 0.01).all(), "Lift values are right.", "lift = conf / support[y].")
check(abs(top_pair_lift - 0.59) < 0.03, "top_pair_lift is right.", "top_pair_lift is the lift of the most frequent pair.")
info(f"The most frequent pair has a lift of {top_pair_lift:.2f}: below 1. Those two coffees are bought together LESS than chance would suggest. People buy one or the other (they are substitutes).")`,
        explain: "Lift 0.59. The top pair is popular only because each product is popular; buyers of one are less likely than average to buy the other." }),
      K.code({ id: "t4", skills: ["basket-analysis", "decision-making"], files: FILES, ref: REF, need: ["best_rule", "best_pair"], nums: ["best_lift"],
        prompt: "<b>Find the real affinities.</b> Keep rules seen in at least 30 orders with <code>lift &gt; 1</code>, sorted by lift. Save the top row as <code>best_rule</code>, the two products as a set <code>best_pair</code> and its <code>best_lift</code>.",
        starter: R`good = rules[(rules["n"] >= ...) & (rules["lift"] > 1)].sort_values("lift", ascending=False)
best_rule = good.iloc[0]
best_pair = {best_rule["antecedent"], best_rule["consequent"]}
best_lift = ...
print(best_pair, round(best_lift, 2)); print(good.head(6).round(2))
`,
        solution: R`good = rules[(rules["n"] >= 30) & (rules["lift"] > 1)].sort_values("lift", ascending=False)
best_lift = best_rule["lift"]`,
        hints: ["At least 30 orders: rules['n'] >= 30.", "best_lift = best_rule['lift']."],
        body: R`_g = _rules[(_rules['n'] >= 30) & (_rules['lift'] > 1)].sort_values('lift', ascending=False)
check(best_pair == {_g.iloc[0]['antecedent'], _g.iloc[0]['consequent']}, "best_pair is right.", "Filter n >= 30 and lift > 1, then take the top by lift.")
check(abs(best_lift - _g.iloc[0]['lift']) < 0.02, "best_lift is right.", "best_lift = best_rule['lift'].")
info(f"Strongest link: {' + '.join(sorted(best_pair))}, lift {best_lift:.1f}: buyers of one are about {best_lift:.0f}x as likely to add the other. Low-volume pairs are ignored because a lift from 3 orders is noise.")`,
        explain: "Milk Frother + Oat Milk (lift 3.3) leads, then Cold Brew Bags + Travel Tumbler and Ceramic Mug + Gift Hamper. The minimum count guards against flukes." }),
      K.code({ id: "t5", skills: ["recommender-basics", "model-pipeline"], files: FILES, ref: REF, need: ["recommend"],
        prompt: "<b>Build the box.</b> Write <code>recommend(product, k=2)</code> that returns a list of up to <code>k</code> products to show on that product's page: rules whose antecedent is <code>product</code>, with at least 30 orders and <code>lift &gt; 1</code>, ranked by <b>confidence</b> (most likely to be added), highest first.",
        starter: R`def recommend(product, k=2):
    r = rules[(rules["antecedent"] == product) & (rules["n"] >= 30) & (rules["lift"] > ...)]
    r = r.sort_values(..., ascending=False)
    return list(r["consequent"].head(k))
print(recommend("Moka Pot")); print(recommend("Milk Frother")); print(recommend("Coffee Beans 250g"))
`,
        full: R`def recommend(product, k=2):
    r = rules[(rules["antecedent"] == product) & (rules["n"] >= 30) & (rules["lift"] > 1)]
    r = r.sort_values("confidence", ascending=False)
    return list(r["consequent"].head(k))
print(recommend("Moka Pot")); print(recommend("Milk Frother")); print(recommend("Coffee Beans 250g"))
`,
        hints: ["Lift above 1 means a real link.", "Sort by 'confidence'."],
        body: R`_bad = []
for _p in ['Moka Pot', 'Milk Frother', 'Coffee Beans 250g', 'Ceramic Mug', 'Travel Tumbler', 'Oat Milk', 'Biscotti']:
    if list(recommend(_p)) != _ref_rec(_p): _bad.append(_p)
check(not _bad, "recommend() matches the reference on 7 products.", "recommend() differs on: " + ', '.join(_bad) + ". Filter n >= 30 and lift > 1, then sort by confidence.")
info("Moka Pot page shows " + ', '.join(recommend('Moka Pot')) + "; Milk Frother page shows " + ', '.join(recommend('Milk Frother')) + ". Every suggestion is one buyers actually add more than chance.")`,
        explain: "Each page now shows items that buyers genuinely add, not just popular products." }),
      K.choice({ id: "t6", skills: ["basket-analysis", "data-storytelling"],
        prompt: "Why is 'show whatever is most often bought together' a weak rule for the box?",
        options: [["a", "Popular items appear in many baskets with everything, so the top pairs are often just two popular items (here, lift below 1). Lift shows links beyond popularity."], ["b", "Frequent pairs are always bought by mistake, so they should be hidden."], ["c", "It is fine: the most frequent pair is by definition the best recommendation."], ["d", "It only works with at least a million orders."]],
        correct: "a",
        why: { b: "Nothing suggests mistakes. The issue is that frequency reflects popularity, not attraction.", c: "Frequency ignores how common each item is anyway. Here the top pair is bought together less often than chance.", d: "Sample size matters, but the flaw is conceptual and appears at any size." },
        explain: "Frequency measures popularity; lift measures attraction. Recommend on lift, filter on volume." }),
      K.memo({ id: "t7", skills: ["data-storytelling", "basket-analysis"], minWords: 55,
        prompt: "<b>Deliverable: the note to Nisha.</b> In 4–6 sentences: what the developer's idea would show and why it is weak, what really goes together (with numbers), and the rule you built.",
        rubric: [["Names the top frequent pair (Coffee Beans + Filter Coffee Powder)", /beans[\s\S]{0,60}(filter|powder)|(filter|powder)[\s\S]{0,60}beans/i], ["Explains lift below 1 / popularity / substitutes", /lift[^.]{0,40}(below|under|less than)\s*(1|one)|0\.59|substitut|popular|less (often )?than (chance|expected)/i], ["Names Milk Frother + Oat Milk as a real link", /frother[\s\S]{0,60}oat|oat[\s\S]{0,60}frother/i], ["Gives a lift number (about 3)", /\b3\.[0-9]\b|\bthree times\b|3x|3×/i], ["Describes the rule: lift above 1, minimum orders, rank by confidence", /lift[\s\S]{0,80}(above|over|greater|>)\s*(1|one)|minimum|at least 30|confidence/i]],
        model: "Nisha, the most common pair in your orders is Coffee Beans with Filter Coffee Powder, but its lift is only 0.59: those two are bought together less often than chance, so showing it would just repeat the best-sellers. The real affinities are Milk Frother with Oat Milk (lift 3.3, so buyers of one are about three times as likely to add the other), Cold Brew Bags with Travel Tumbler and Ceramic Mug with Gift Hamper. The box rule I built shows, for each product, up to two items with lift above 1 seen in at least 30 orders, ranked by how often buyers add them." })
    ],
    debrief() { return "<p><b>What a senior analyst would also do:</b></p><ul><li>Measure the recommender with an A/B test on add-to-cart, not with lift.</li><li>Refresh the rules regularly, and handle new products that have no history (for example, fall back to category bestsellers).</li><li>Use libraries (<code>mlxtend</code>, implicit-feedback models) at larger scale. The idea stays the same.</li></ul>"; }
  });
})();
