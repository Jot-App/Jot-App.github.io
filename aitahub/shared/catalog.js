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
    "drift-monitoring": { name: "Drift monitoring", track: "ds" }
  };

  /* dials = [sources, tools, data mess, ambiguity, stakes], each 1-5 */
  AH.CATALOG = {
    dm: [
      {
        id: "dm-1", track: "dm", level: 1, status: "live", title: "The Traffic Dip", company: "Monsoon Roast (D2C specialty coffee)",
        role: "Junior Analyst", minutes: 25, tools: ["analytics"], dials: [1, 1, 2, 2, 1],
        tagline: "Sessions fell over the last two weeks. Find what fell, where and when, and say whether revenue really suffered.",
        proves: "You can read a web analytics report, compare periods, drill into a segment and separate a scary chart from a real business problem.",
        skills: ["period-comparison", "segmentation", "anomaly-timing", "traffic-vs-revenue", "insight-memo"], file: "cases/dm1.js"
      },
      {
        id: "dm-2", track: "dm", level: 2, status: "soon", title: "The Email That Flopped", company: "Monsoon Roast",
        role: "Marketing Executive", minutes: 35, tools: ["analytics", "email"], dials: [2, 2, 3, 3, 2],
        tagline: "A big festive email underperformed. Was it the list, the subject line, the landing page or the timing?",
        proves: "You can link email metrics to on-site behaviour and tell list fatigue from a broken landing page.",
        skills: ["funnel-diagnosis", "deliverability", "segmentation"]
      },
      {
        id: "dm-3", track: "dm", level: 3, status: "live", title: "Launch Week: Who Gets the Credit?", company: "Monsoon Roast",
        role: "Performance Marketing Lead", minutes: 60, tools: ["analytics", "ads", "email", "keywords", "orders"], dials: [4, 5, 4, 4, 4],
        tagline: "Every platform claims the launch. Together they claim more revenue than the bank received. Reconcile them and re-plan the budget.",
        proves: "You can reconcile conflicting attribution, find the over-credited campaign, size an SEO win and defend a budget move to finance.",
        skills: ["attribution-reconciliation", "attribution-windows", "paid-efficiency", "email-attribution", "seo-opportunity", "budget-allocation", "exec-recommendation"], file: "cases/dm3.js"
      },
      {
        id: "dm-4", track: "dm", level: 4, status: "soon", title: "The Quarter-End Budget Fight", company: "Monsoon Roast",
        role: "Head of Growth", minutes: 90, tools: ["analytics", "ads", "email", "keywords", "orders", "finance"], dials: [5, 5, 5, 5, 5],
        tagline: "Finance wants 20% cut from marketing. Three channel owners say their channel is the reason revenue exists. Decide.",
        proves: "You can build and defend a multi-channel plan under a hard budget cut with conflicting evidence.",
        skills: ["channel-mix", "exec-recommendation", "attribution-reconciliation"]
      }
    ],
    ds: [
      {
        id: "ds-1", track: "ds", level: 1, status: "live", title: "The Messy Customer Table", company: "Northwind Retail (online store)",
        role: "Junior Data Analyst", minutes: 30, tools: ["notebook", "files"], dials: [1, 1, 3, 2, 1],
        tagline: "The CRM export has duplicates, impossible ages and five spellings of every city. Clean it, then tell the team what the numbers say.",
        proves: "You can profile a raw table, clean it without destroying information, and report a finding you can defend.",
        skills: ["data-profiling", "data-cleaning", "groupby-analysis", "data-storytelling"], file: "cases/ds1.js"
      },
      {
        id: "ds-2", track: "ds", level: 2, status: "soon", title: "Why Customers Leave", company: "Northwind Retail",
        role: "Data Analyst", minutes: 45, tools: ["warehouse", "notebook"], dials: [2, 2, 3, 3, 3],
        tagline: "Retention wants to know who is about to churn and why. Two tables, a cutoff date and a trap: features that peek into the future.",
        proves: "You can join sources in SQL, engineer features as of a cutoff, and explain drivers without leaking the answer.",
        skills: ["sql-joins", "feature-engineering", "leakage"]
      },
      {
        id: "ds-3", track: "ds", level: 3, status: "live", title: "Fraud: From Rules to Model", company: "Paylane (card payments)",
        role: "Data Scientist", minutes: 60, tools: ["warehouse", "notebook", "catalog", "ticket"], dials: [4, 4, 3, 4, 4],
        tagline: "Risk runs a rule that catches some fraud and annoys many customers. Build something better, and pick the threshold the business can afford.",
        proves: "You can join warehouse tables, beat a rule baseline with a properly validated model, and choose a threshold using the cost of being wrong.",
        skills: ["sql-joins", "baseline-rules", "train-test-discipline", "model-pipeline", "threshold-tradeoffs", "cost-aware-decisions", "ds-memo"], file: "cases/ds3.js"
      },
      {
        id: "ds-4", track: "ds", level: 4, status: "soon", title: "Forecast in Production", company: "Paylane",
        role: "Senior Data Scientist", minutes: 90, tools: ["warehouse", "notebook", "catalog", "ticket", "monitoring"], dials: [5, 5, 4, 5, 5],
        tagline: "A model you shipped is drifting after a product launch. Diagnose it, decide whether to retrain, and brief the exec team.",
        proves: "You can monitor a live model, separate drift from a data bug, and make a retrain-or-rollback call.",
        skills: ["forecasting", "drift-monitoring", "ds-memo"]
      }
    ]
  };

  AH.TOOLS = {
    analytics: "Web Analytics", ads: "Ads Manager", email: "Email Studio", keywords: "Keyword Explorer", orders: "Store Orders", finance: "Finance Targets",
    notebook: "Notebook", files: "Files", warehouse: "Warehouse (SQL)", catalog: "Data Catalog", ticket: "Ticket Thread", monitoring: "Model Monitor"
  };

  AH.findCase = function (id) {
    for (const t in AH.CATALOG) { const c = AH.CATALOG[t].find((x) => x.id === id); if (c) return c; }
    return null;
  };
})();
