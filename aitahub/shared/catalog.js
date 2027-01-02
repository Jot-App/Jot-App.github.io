/* aitahub catalog: single source of truth for skills and case metadata (live and planned). */
(function () {
  "use strict";
  const AH = (window.AH = window.AH || {});

  AH.LEVELS = [
    { n: 1, name: "Associate", blurb: "One tool, one clear question. You find and explain what happened." },
    { n: 2, name: "Practitioner", blurb: "Two sources that must be joined or compared. You diagnose why." },
    { n: 3, name: "Specialist", blurb: "Several tools that disagree. You reconcile them and make a call." },
    { n: 4, name: "Lead", blurb: "Everything at once, with money or a live system on the line. You defend the plan." }
  ];

  AH.TRACKS = {
    dm: { id: "dm", name: "Studio", full: "Digital Marketing", path: "studio/", role: "Growth & performance marketing" },
    ds: { id: "ds", name: "Lab", full: "Data Science", path: "lab/", role: "Data science & analytics" }
  };

  AH.SKILLS = {
    "srm-check": { name: "Sample ratio checks", track: "ds" },
    "peeking-stops": { name: "Peeking and stopping rules", track: "ds" },
    "novelty-decay": { name: "Novelty effects", track: "ds" },
    "subgroup-effects": { name: "Subgroup effects", track: "ds" },
    "experiment-design": { name: "Experiment design", track: "dm" },
    "novelty-effects": { name: "Novelty effects", track: "dm" },
    "sample-ratio": { name: "Sample ratio checks", track: "dm" },
    "segment-effects": { name: "Segment effects", track: "dm" },
    "peeking": { name: "Peeking and stopping rules", track: "dm" },
    "paid-media": { name: "Paid media operation", track: "dm" },
    "incrementality": { name: "Incrementality", track: "dm" },
    /* Digital marketing */
    "period-comparison": { name: "Period-over-period analysis", track: "dm" },
    "segmentation": { name: "Segment drill-down", track: "dm" },
    "anomaly-timing": { name: "Pinpointing when a change began", track: "dm" },
    "traffic-vs-revenue": { name: "Traffic quality vs revenue", track: "dm" },
    "insight-memo": { name: "Insight-to-action memo", track: "dm" },
    "attribution-reconciliation": { name: "Attribution reconciliation", track: "dm" },
    "attribution-windows": { name: "Attribution window sensitivity", track: "dm" },
    "paid-efficiency": { name: "New-customer paid efficiency", track: "dm" },
    "email-attribution": { name: "Email attribution sense-check", track: "dm" },
    "seo-opportunity": { name: "Keyword opportunity sizing", track: "dm" },
    "budget-allocation": { name: "Budget reallocation under constraints", track: "dm" },
    "exec-recommendation": { name: "Executive recommendation", track: "dm" },
    "funnel-diagnosis": { name: "Funnel diagnosis", track: "dm" },
    "deliverability": { name: "Email deliverability", track: "dm" },
    "channel-mix": { name: "Channel mix planning", track: "dm" },
    "roas-basics": { name: "Reading ROAS and ad spend", track: "dm" },
    "campaign-triage": { name: "Campaign triage (keep or cut)", track: "dm" },
    "email-metrics": { name: "Email metrics that matter", track: "dm" },
    "keyword-selection": { name: "Keyword selection", track: "dm" },
    "cohort-retention": { name: "Cohort retention", track: "dm" },
    "data-literacy": { name: "Reading data honestly", track: "dm" },
    "discount-analysis": { name: "Discount analysis", track: "dm" },
    "incident-response": { name: "Incident response", track: "dm" },
    "ltv-cac": { name: "LTV and CAC", track: "dm" },
    "order-analysis": { name: "Order analysis", track: "dm" },
    "unit-economics": { name: "Unit economics", track: "dm" },
    /* Data science */
    "data-profiling": { name: "Data profiling", track: "ds" },
    "data-cleaning": { name: "Data cleaning", track: "ds" },
    "groupby-analysis": { name: "Group-by analysis", track: "ds" },
    "data-storytelling": { name: "Findings write-up", track: "ds" },
    "sql-joins": { name: "SQL joins", track: "ds" },
    "baseline-rules": { name: "Rule-based baselines", track: "ds" },
    "train-test-discipline": { name: "Train/test discipline", track: "ds" },
    "model-pipeline": { name: "Model pipelines", track: "ds" },
    "threshold-tradeoffs": { name: "Threshold trade-offs", track: "ds" },
    "cost-aware-decisions": { name: "Cost-aware decisions", track: "ds" },
    "ds-memo": { name: "Decision memo", track: "ds" },
    "feature-engineering": { name: "Feature engineering", track: "ds" },
    "leakage": { name: "Leakage awareness", track: "ds" },
    "forecasting": { name: "Forecasting", track: "ds" },
    "drift-monitoring": { name: "Drift monitoring", track: "ds" },
    "sql-basics": { name: "SQL basics", track: "ds" },
    "sql-groupby": { name: "SQL grouping and aggregates", track: "ds" },
    "descriptive-stats": { name: "Descriptive statistics", track: "ds" },
    "outliers": { name: "Outlier judgement", track: "ds" },
    "ab-testing": { name: "A/B testing", track: "ds" },
    "backtesting": { name: "Backtesting", track: "ds" },
    "basket-analysis": { name: "Basket analysis", track: "ds" },
    "bootstrap": { name: "Bootstrap intervals", track: "ds" },
    "churn-analysis": { name: "Churn analysis", track: "ds" },
    "class-imbalance": { name: "Class imbalance", track: "ds" },
    "clustering": { name: "Clustering", track: "ds" },
    "confidence-intervals": { name: "Confidence intervals", track: "ds" },
    "confounding": { name: "Confounding and Simpson's paradox", track: "ds" },
    "correlation": { name: "Correlation", track: "ds" },
    "data-leakage": { name: "Data leakage", track: "ds" },
    "data-quality": { name: "Data quality checks", track: "ds" },
    "dates-timeseries": { name: "Dates and time series", track: "ds" },
    "decision-making": { name: "Decision under uncertainty", track: "ds" },
    "experiment-thinking": { name: "Experiment thinking", track: "ds" },
    "feature-importance": { name: "Feature importance", track: "ds" },
    "feature-scaling": { name: "Feature scaling", track: "ds" },
    "forecasting-baselines": { name: "Forecasting baselines", track: "ds" },
    "hypothesis-testing": { name: "Hypothesis testing", track: "ds" },
    "metrics": { name: "Choosing metrics", track: "ds" },
    "model-evaluation": { name: "Model evaluation", track: "ds" },
    "model-monitoring": { name: "Model monitoring", track: "ds" },
    "multicollinearity": { name: "Multicollinearity", track: "ds" },
    "pandas-joins": { name: "Joining tables in pandas", track: "ds" },
    "recommender-basics": { name: "Recommender basics", track: "ds" },
    "regression": { name: "Regression", track: "ds" },
    "rfm": { name: "RFM analysis", track: "ds" },
    "seasonality": { name: "Seasonality", track: "ds" },
    "standardisation": { name: "Standardisation", track: "ds" },
    "text-classification": { name: "Text classification", track: "ds" },
    "time-series-diagnosis": { name: "Time-series diagnosis", track: "ds" }
  };

  /* dials = [sources, tools, data mess, ambiguity, stakes], each 1-5 */
  AH.CATALOG = {
    dm: [
      {
        id: "dm-1", glyph: "∿", track: "dm", level: 1, status: "live", title: "The Traffic Dip", company: "Monsoon Roast (D2C specialty coffee)",
        role: "Junior Analyst", minutes: 25, tools: ["analytics"], dials: [1, 1, 2, 2, 1],
        tagline: "Sessions fell over the last two weeks. Find what fell, where and when, and say whether revenue really suffered.",
        proves: "You can read a web analytics report, compare periods, drill into a segment and separate a scary chart from a real business problem.",
        skills: ["period-comparison", "segmentation", "anomaly-timing", "traffic-vs-revenue", "insight-memo"], file: "cases/dm1.js"
      },
      {
        id: "dm-1b", track: "dm", level: 1, status: "live", glyph: "◎", title: "Keep or Cut?", company: "Monsoon Roast",
        role: "Junior Analyst", minutes: 20, tools: ["ads"], dials: [1, 1, 1, 2, 2],
        tagline: "Six ad campaigns, one Friday review. Read the numbers, find the weakest link and say what you'd do with next month's money.",
        proves: "You can read an ads report, compute ROAS and cost per purchase, and tell the difference between a strong number and a flattering one.",
        skills: ["roas-basics", "campaign-triage", "insight-memo"], file: "cases/dm1b.js"
      },
      {
        id: "dm-1c", track: "dm", level: 1, status: "live", glyph: "✉", title: "The Subject Line Showdown", company: "Monsoon Roast",
        role: "Marketing Associate", minutes: 20, tools: ["email"], dials: [1, 1, 2, 2, 2],
        tagline: "Five sends, one email programme nobody has audited. Which message really works, and which one is putting your sender reputation at risk?",
        proves: "You can compare email metrics properly, spot a deliverability risk, and resist the flattering open rate.",
        skills: ["email-metrics", "deliverability", "insight-memo"], file: "cases/dm1c.js"
      },
      {
        id: "dm-1d", track: "dm", level: 1, status: "live", glyph: "⌕", title: "Keywords Worth Chasing", company: "Monsoon Roast",
        role: "Content Associate", minutes: 20, tools: ["keywords"], dials: [1, 1, 1, 3, 2],
        tagline: "A content lead can write four articles this month. Use volume, difficulty, intent and current rank to pick where to start.",
        proves: "You can turn a keyword list into a short plan using more than one metric.",
        skills: ["keyword-selection", "seo-opportunity", "insight-memo"], file: "cases/dm1d.js"
      },
      {
        id: "dm-1e", track: "dm", level: 1, status: "live", glyph: "%", title: "Did the Discount Code Pay?", company: "Monsoon Roast",
        role: "Marketing Associate", minutes: 20, tools: ["orders"], dials: [1, 1, 1, 2, 2],
        tagline: "LAUNCH15 cost margin. Count the orders, compare baskets, see who it reached and price what it gave away.",
        proves: "You can size a discount's cost and judge who it actually reached, from one order table.",
        skills: ["discount-analysis", "order-analysis", "unit-economics", "insight-memo"], file: "cases/dm1e.js"
      },
      {
        id: "dm-2", track: "dm", level: 2, status: "live", glyph: "⟲", title: "The Email That Flopped", company: "Monsoon Roast",
        role: "Marketing Executive", minutes: 35, tools: ["email", "orders"], dials: [2, 2, 2, 3, 3],
        tagline: "A festive email got opens but few orders. Was it the list, the subject, a broken code or the timing? Two tools must agree.",
        proves: "You can connect email metrics to store orders and tell a weak campaign from a broken one.",
        skills: ["email-metrics", "deliverability", "discount-analysis", "unit-economics", "insight-memo"], file: "cases/dm2.js"
      },
      {
        id: "dm-2b", track: "dm", level: 2, status: "live", glyph: "⫴", title: "Where Do Shoppers Drop Off?", company: "Monsoon Roast",
        role: "Growth Analyst", minutes: 40, tools: ["funnel"], dials: [2, 1, 2, 3, 3],
        tagline: "Mobile orders fell and nobody knows why. Walk the funnel by device and find the step and the day it broke.",
        proves: "You can diagnose a conversion drop by funnel step, device and date.",
        skills: ["funnel-diagnosis", "period-comparison", "segmentation", "anomaly-timing", "unit-economics", "insight-memo"], file: "cases/dm2b.js"
      },
      {
        id: "dm-2c", track: "dm", level: 2, status: "live", glyph: "⇄", title: "Paid Says Yes, Analytics Says Maybe", company: "Monsoon Roast",
        role: "Performance Marketer", minutes: 35, tools: ["ads", "analytics"], dials: [2, 2, 2, 3, 3],
        tagline: "Ads Manager claims twice what Analytics credits to Paid Social. Measure the gap, explain it and pick a number for CPA.",
        proves: "You can reconcile an ads platform with web analytics and explain attribution windows.",
        skills: ["attribution-windows", "attribution-reconciliation", "paid-efficiency", "insight-memo"], file: "cases/dm2c.js"
      },
      {
        id: "dm-2d", track: "dm", level: 2, status: "live", glyph: "⟳", title: "Who Comes Back?", company: "Monsoon Roast",
        role: "CRM Analyst", minutes: 35, tools: ["cohorts"], dials: [2, 1, 2, 3, 3],
        tagline: "Four acquisition sources, nine monthly cohorts. Find who returns, read the heat table honestly and point a campaign.",
        proves: "You can read a cohort retention table, compare sources fairly and avoid the blank-cell trap.",
        skills: ["cohort-retention", "segmentation", "data-literacy", "insight-memo"], file: "cases/dm2d.js"
      },
      {
        id: "dm-2e", track: "dm", level: 2, status: "live", glyph: "🧪", title: "The Free-Shipping Banner", company: "Monsoon Roast",
        role: "Growth Analyst", minutes: 40, tools: ["abtest"], dials: [2, 2, 3, 3, 3],
        tagline: "Design an A/B test, run it week by week and find out what the early numbers were hiding.",
        proves: "You can design a test with a guardrail, run it to plan and spot a novelty effect.",
        skills: ["experiment-design", "hypothesis-testing", "novelty-effects", "decision-making"], file: "cases/dm2e.js"
      },
      {
        id: "dm-3", glyph: "✺", track: "dm", level: 3, status: "live", title: "Launch Week: Who Gets the Credit?", company: "Monsoon Roast",
        role: "Performance Marketing Lead", minutes: 60, tools: ["analytics", "ads", "email", "keywords", "orders"], dials: [4, 5, 4, 4, 4],
        tagline: "Every platform claims the launch. Together they claim more revenue than the bank received. Reconcile them and re-plan the budget.",
        proves: "You can reconcile conflicting attribution, find the over-credited campaign, size an SEO win and defend a budget move to finance.",
        skills: ["attribution-reconciliation", "attribution-windows", "paid-efficiency", "email-attribution", "seo-opportunity", "budget-allocation", "exec-recommendation"], file: "cases/dm3.js"
      },
      {
        id: "dm-3b", track: "dm", level: 3, status: "live", glyph: "⛶", title: "The Coupon Leak", company: "Monsoon Roast",
        role: "Marketing Analyst", minutes: 50, tools: ["orders", "email", "ads"], dials: [3, 3, 3, 4, 4],
        tagline: "Three codes, each meant for someone. Find where each leaked, what it cost and what to change at checkout.",
        proves: "You can audit discount codes across orders, email and ads and price the leak.",
        skills: ["discount-analysis", "unit-economics", "email-attribution", "insight-memo", "exec-recommendation"], file: "cases/dm3b.js"
      },
      {
        id: "dm-3c", track: "dm", level: 3, status: "live", glyph: "⧉", title: "The Double Credit", company: "Monsoon Roast",
        role: "Performance Marketing Lead", minutes: 55, tools: ["orders", "analytics", "ads", "email"], dials: [4, 4, 3, 4, 4],
        tagline: "Every tool claims the same sale. Measure how much each attribution rule inflates the total and build a defensible version.",
        proves: "You can quantify attribution over-claim by rule and recommend what finance should report.",
        skills: ["attribution-reconciliation", "attribution-windows", "email-attribution", "exec-recommendation"], file: "cases/dm3c.js"
      },
      {
        id: "dm-3d", track: "dm", level: 3, status: "live", glyph: "₹", title: "What's a Customer Worth?", company: "Monsoon Roast",
        role: "Growth Lead", minutes: 50, tools: ["cohorts"], dials: [3, 2, 3, 4, 4],
        tagline: "Paid Social is the cheapest source. Is it the best? Put six-month gross profit next to CAC for each source.",
        proves: "You can compute LTV:CAC from cohorts and shift budget on it, with limits stated.",
        skills: ["ltv-cac", "unit-economics", "channel-mix", "insight-memo"], file: "cases/dm3d.js"
      },
      {
        id: "dm-3e", track: "dm", level: 3, status: "live", glyph: "✉", title: "The Subject Line That Won", company: "Monsoon Roast",
        role: "Lifecycle Analyst", minutes: 45, tools: ["abtest"], dials: [3, 3, 3, 3, 4],
        tagline: "Subject line B won on opens. Before it goes live, find out whether the test can be trusted at all.",
        proves: "You can catch a broken split, see through inflated opens and protect a guardrail.",
        skills: ["experiment-design", "sample-ratio", "email-metrics", "hypothesis-testing", "decision-making"], file: "cases/dm3e.js"
      },
      {
        id: "dm-3f", track: "dm", level: 3, status: "live", glyph: "★", title: "Social Proof on the Product Page", company: "Monsoon Roast",
        role: "Conversion Analyst", minutes: 45, tools: ["abtest"], dials: [3, 3, 3, 3, 4],
        tagline: "The overall result is flat. One segment is up, another is down. Decide what to ship and to whom.",
        proves: "You can read a flat result honestly, break it down for a reason and decide on targeting.",
        skills: ["experiment-design", "segment-effects", "hypothesis-testing", "decision-making"], file: "cases/dm3f.js"
      },
      {
        id: "dm-4", track: "dm", level: 4, status: "live", glyph: "❂", title: "The Quarter-End Budget Fight", company: "Monsoon Roast",
        role: "Head of Growth", minutes: 90, tools: ["orders", "analytics", "ads", "email", "keywords", "finance"], dials: [5, 5, 4, 5, 5],
        tagline: "₹7 lakh, three owners, and a finance sheet. Work out the real profit and CAC, then allocate and defend.",
        proves: "You can build and defend a multi-channel plan from unit economics and conflicting evidence.",
        skills: ["unit-economics", "paid-efficiency", "attribution-reconciliation", "channel-mix", "budget-allocation", "exec-recommendation"], file: "cases/dm4.js"
      },
      {
        id: "dm-4b", track: "dm", level: 4, status: "live", glyph: "⚠", title: "The Checkout Crisis", company: "Monsoon Roast",
        role: "Head of Growth", minutes: 75, tools: ["funnel", "thread", "finance"], dials: [4, 4, 3, 4, 5],
        tagline: "Paid Social ran for two weeks into a broken landing page. Find what, when and for whom, then cost it.",
        proves: "You can run a post-mortem: time the fault, scope it, cost it and propose prevention.",
        skills: ["anomaly-timing", "incident-response", "funnel-diagnosis", "segmentation", "unit-economics", "exec-recommendation"], file: "cases/dm4b.js"
      },
      {
        id: "dm-4c", track: "dm", level: 4, status: "live", glyph: "📈", title: "Eight Weeks on the Ad Account", company: "Monsoon Roast",
        role: "Paid Media Lead", minutes: 75, tools: ["adsim"], dials: [4, 4, 4, 4, 5],
        tagline: "Run the account for eight weeks. The platforms and the store disagree. Find out which lines really work.",
        proves: "You can run controlled tests inside a live account, see through platform claims and reallocate for profit.",
        skills: ["paid-media", "budget-allocation", "incrementality", "experiment-design", "insight-memo"], file: "cases/dm4c.js"
      }
    ],
    ds: [
      {
        id: "ds-1", glyph: "⚙", track: "ds", level: 1, status: "live", title: "The Messy Customer Table", company: "Northwind Retail (online store)",
        role: "Junior Data Analyst", minutes: 30, tools: ["notebook", "files"], dials: [1, 1, 3, 2, 1],
        tagline: "The CRM export has duplicates, impossible ages and five spellings of every city. Clean it, then tell the team what the numbers say.",
        proves: "You can profile a raw table, clean it without destroying information, and report a finding you can defend.",
        skills: ["data-profiling", "data-cleaning", "groupby-analysis", "data-storytelling"], file: "cases/ds1.js"
      },
      {
        id: "ds-1b", track: "ds", level: 1, status: "live", glyph: "⛁", title: "First Look: SQL on Payments", company: "Paylane (card payments)",
        role: "Junior Data Analyst", minutes: 30, tools: ["warehouse", "catalog"], dials: [1, 2, 1, 2, 2],
        tagline: "Six thousand card payments sit in the warehouse. Count them, slice them by month and merchant, and write Ravi a first summary, in SQL.",
        proves: "You can query a warehouse: aggregate, group, filter and join, then explain what came back.",
        skills: ["sql-basics", "sql-groupby", "sql-joins", "data-storytelling"], file: "cases/ds1b.js"
      },
      {
        id: "ds-1c", track: "ds", level: 1, status: "live", glyph: "∴", title: "Outliers in the Ledger", company: "Paylane (card payments)",
        role: "Junior Data Analyst", minutes: 30, tools: ["notebook", "files", "ticket"], dials: [1, 1, 3, 3, 3],
        tagline: "Finance wants to delete the absurdly large payments before the board pack. Measure the skew first, then decide whether deleting is right.",
        proves: "You can describe a skewed column, apply the IQR rule, and argue for or against removing outliers using evidence.",
        skills: ["descriptive-stats", "outliers", "groupby-analysis", "data-storytelling"], file: "cases/ds1c.js"
      },
      {
        id: "ds-1d", track: "ds", level: 1, status: "live", glyph: "⋈", title: "Two Tables, One Answer", company: "Bean & Brew (online coffee shop)",
        role: "Junior Data Analyst", minutes: 30, tools: ["notebook", "files"], dials: [2, 1, 2, 2, 2],
        tagline: "Orders in one file, customers in another. Join them in pandas, find the orphans and answer the founder.",
        proves: "You can merge tables in pandas, check join quality and report from the result.",
        skills: ["pandas-joins", "descriptive-stats", "data-quality", "groupby-analysis", "data-storytelling"], file: "cases/ds1d.js"
      },
      {
        id: "ds-1e", track: "ds", level: 1, status: "live", glyph: "◔", title: "Trends in Daily Sales", company: "Bean & Brew",
        role: "Junior Data Analyst", minutes: 30, tools: ["notebook", "files"], dials: [1, 1, 3, 3, 2],
        tagline: "Two years of daily sales with gaps and a promo spike. Fix the dates, find the weekly rhythm and the real trend.",
        proves: "You can work with dates: resample, handle gaps and separate trend from seasonality.",
        skills: ["dates-timeseries", "data-quality", "groupby-analysis", "descriptive-stats", "experiment-thinking", "data-storytelling"], file: "cases/ds1e.js"
      },
      {
        id: "ds-2", track: "ds", level: 2, status: "live", glyph: "⌬", title: "Why Customers Leave", company: "StreamNest (subscription video app)",
        role: "Data Analyst", minutes: 50, tools: ["notebook", "files"], dials: [2, 2, 3, 3, 3],
        tagline: "Who is about to churn, and why? A model scores well for a suspicious reason. Find the leak before the board does.",
        proves: "You can build a churn model, spot a leaking feature and explain drivers honestly.",
        skills: ["churn-analysis", "groupby-analysis", "model-pipeline", "model-evaluation", "data-leakage", "feature-importance", "data-storytelling"], file: "cases/ds2.js"
      },
      {
        id: "ds-2b", track: "ds", level: 2, status: "live", glyph: "⚖", title: "Did the New Checkout Win?", company: "Kirana Express",
        role: "Data Analyst", minutes: 45, tools: ["notebook", "files"], dials: [2, 2, 2, 3, 3],
        tagline: "The new checkout shows a lift. Is it real, for whom, and is it safe to ship?",
        proves: "You can test an A/B result, build intervals and make a ship decision.",
        skills: ["ab-testing", "groupby-analysis", "hypothesis-testing", "confidence-intervals", "segmentation", "metrics", "decision-making", "data-storytelling"], file: "cases/ds2b.js"
      },
      {
        id: "ds-2c", track: "ds", level: 2, status: "live", glyph: "↗", title: "Forecast Next Month", company: "Bean & Brew",
        role: "Data Analyst", minutes: 45, tools: ["notebook", "files"], dials: [2, 2, 3, 3, 3],
        tagline: "Ops needs next month's units. Beat the naive baselines with a proper backtest before believing any model.",
        proves: "You can build forecasting baselines and backtest them honestly.",
        skills: ["backtesting", "forecasting-baselines", "seasonality", "data-storytelling"], file: "cases/ds2c.js"
      },
      {
        id: "ds-2d", track: "ds", level: 2, status: "live", glyph: "❖", title: "Segment the Customers", company: "Paylane Rewards",
        role: "Data Analyst", minutes: 45, tools: ["notebook", "files"], dials: [2, 2, 2, 4, 3],
        tagline: "CRM wants named segments. Build RFM, scale it, cluster it and decide whether the clusters are real.",
        proves: "You can run RFM, scale features, cluster and judge the result.",
        skills: ["rfm", "groupby-analysis", "feature-scaling", "clustering", "model-evaluation", "segmentation", "data-storytelling"], file: "cases/ds2d.js"
      },
      {
        id: "ds-3", glyph: "⚖", track: "ds", level: 3, status: "live", title: "Fraud: From Rules to Model", company: "Paylane (card payments)",
        role: "Data Scientist", minutes: 60, tools: ["warehouse", "notebook", "catalog", "ticket"], dials: [4, 4, 3, 4, 4],
        tagline: "Risk runs a rule that catches some fraud and annoys many customers. Build something better, and pick the threshold the business can afford.",
        proves: "You can join warehouse tables, beat a rule baseline with a properly validated model, and choose a threshold using the cost of being wrong.",
        skills: ["sql-joins", "baseline-rules", "train-test-discipline", "model-pipeline", "threshold-tradeoffs", "cost-aware-decisions", "ds-memo"], file: "cases/ds3.js"
      },
      {
        id: "ds-3b", track: "ds", level: 3, status: "live", glyph: "✉", title: "Ticket Triage", company: "StreamNest",
        role: "Data Scientist", minutes: 60, tools: ["notebook", "files"], dials: [3, 3, 3, 4, 4],
        tagline: "Urgent tickets are 7% of the queue. A model must find them without flooding agents. Choose the operating point.",
        proves: "You can classify text on imbalanced data and pick a threshold for an ops cost.",
        skills: ["class-imbalance", "descriptive-stats", "text-classification", "model-pipeline", "model-evaluation", "threshold-tradeoffs", "decision-making", "data-storytelling"], file: "cases/ds3b.js"
      },
      {
        id: "ds-3c", track: "ds", level: 3, status: "live", glyph: "◉", title: "Where Should the Marketing Budget Go?", company: "Kirana Express",
        role: "Data Scientist", minutes: 60, tools: ["notebook", "files"], dials: [3, 3, 3, 4, 4],
        tagline: "TV and social move together, so the regression is unstable. Diagnose it and say what can and cannot be claimed.",
        proves: "You can spot multicollinearity and give honest channel advice with intervals.",
        skills: ["correlation", "multicollinearity", "regression", "model-pipeline", "bootstrap", "backtesting", "decision-making", "data-storytelling"], file: "cases/ds3c.js"
      },
      {
        id: "ds-3d", track: "ds", level: 3, status: "live", glyph: "⛓", title: "What Goes With What?", company: "Bean & Brew",
        role: "Data Scientist", minutes: 55, tools: ["notebook", "files"], dials: [3, 2, 3, 4, 3],
        tagline: "Five thousand baskets. Find the pairs that genuinely go together, beyond popularity, and ship a simple recommender.",
        proves: "You can compute support, confidence and lift and build a basic recommender.",
        skills: ["basket-analysis", "groupby-analysis", "metrics", "decision-making", "recommender-basics", "model-pipeline", "data-storytelling"], file: "cases/ds3d.js"
      },
      {
        id: "ds-4", track: "ds", level: 4, status: "live", glyph: "☼", title: "The Model That Stopped Working", company: "Paylane",
        role: "Senior Data Scientist", minutes: 90, tools: ["notebook", "files", "log"], dials: [5, 4, 4, 5, 5],
        tagline: "Precision fell. Is it real drift or a broken feature? Labels arrive late. Diagnose, decide and brief the VP.",
        proves: "You can separate drift from a data bug and make a retrain-or-fix call.",
        skills: ["model-monitoring", "descriptive-stats", "time-series-diagnosis", "data-quality", "decision-making", "data-storytelling"], file: "cases/ds4.js"
      },
      {
        id: "ds-4b", track: "ds", level: 4, status: "live", glyph: "⚑", title: "The Pricing Test That Won", company: "LearnLoop (online courses)",
        role: "Senior Data Scientist", minutes: 90, tools: ["notebook", "files", "log"], dials: [4, 4, 3, 5, 5],
        tagline: "The higher price 'won' on revenue. Look inside: the mix shifted. Standardise, check profit and state the uncertainty.",
        proves: "You can catch a Simpson's paradox and recommend with a defensible interval.",
        skills: ["ab-testing", "groupby-analysis", "confounding", "segmentation", "standardisation", "metrics", "decision-making", "bootstrap", "confidence-intervals", "data-storytelling"], file: "cases/ds4b.js"
      },
      {
        id: "ds-3e", track: "ds", level: 3, status: "live", glyph: "⏱", title: "Peeking at the Experiment", company: "Kirana Express",
        role: "Data Scientist", minutes: 75, tools: ["notebook", "files", "log"], dials: [3, 4, 3, 4, 4],
        tagline: "The dashboard called a winner on day 5. Check the split, rebuild the p-value and simulate what peeking does.",
        proves: "You can catch a broken split, measure the cost of peeking and see a novelty effect fade.",
        skills: ["ab-testing", "srm-check", "peeking-stops", "novelty-decay", "simulation", "hypothesis-testing", "data-storytelling"], file: "cases/ds3e.js"
      },
      {
        id: "ds-3f", track: "ds", level: 3, status: "live", glyph: "⌗", title: "Forty-Three Segments, Two Winners", company: "Kirana Express",
        role: "Data Scientist", minutes: 75, tools: ["notebook", "files", "log"], dials: [3, 4, 3, 4, 4],
        tagline: "A flat test and a table full of significant segments. Separate the real effects from the luck.",
        proves: "You can correct for multiple comparisons, measure the noise floor by simulation and target honestly.",
        skills: ["ab-testing", "subgroup-effects", "multiple-comparisons", "simulation", "decision-making", "data-storytelling"], file: "cases/ds3f.js"
      },
      {
        id: "ds-4c", track: "ds", level: 4, status: "live", glyph: "🎰", title: "The Banner Bandit", company: "Kirana Express",
        role: "Senior Data Scientist", minutes: 90, tools: ["notebook", "files", "log"], dials: [4, 4, 3, 5, 5],
        tagline: "Write policies that pick the homepage banner while learning, and score them in a live simulator.",
        proves: "You can build and compare explore-exploit policies, and handle novelty and drift in a simulated season.",
        skills: ["bandits", "simulation", "non-stationarity", "exploration", "bayesian-thinking", "decision-making", "data-storytelling"], file: "cases/ds4c.js"
      }
    ]
  };

  AH.TOOLS = {
    analytics: "Web Analytics", ads: "Ads Manager", email: "Email Studio", keywords: "Keyword Explorer", orders: "Store Orders", finance: "Finance Targets", funnel: "Funnel", abtest: "Experiment Lab", adsim: "Ad Account", cohorts: "Cohorts", thread: "Release Thread",
    notebook: "Notebook", files: "Files", warehouse: "Warehouse (SQL)", catalog: "Data Catalog", ticket: "Ticket Thread", monitoring: "Model Monitor", log: "Run Log"
  };

  AH.findCase = function (id) {
    for (const t in AH.CATALOG) { const c = AH.CATALOG[t].find((x) => x.id === id); if (c) return c; }
    return null;
  };
})();
