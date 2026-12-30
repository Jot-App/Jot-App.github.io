/* Course registry. Content files call COURSE.add({...}) to register sessions. */
window.COURSE = {
  title: "Data Science: 3-Week Applied Course",
  weeks: [
    { n: 0, name: "Start here", title: "Check you're ready", color: "ink",
      goal: "A short self-check so you know whether Week 1 will feel comfortable." },
    { n: 1, name: "Week 1", title: "Foundations & working with data", color: "red", dataset: "E-commerce customers",
      goal: "Go from never touching pandas to confidently loading, cleaning and exploring a real dataset." },
    { n: 2, name: "Week 2", title: "Querying at scale & spotting the unusual", color: "indigo", dataset: "Retail transactions",
      goal: "Query multi-table data with SQL, then flag anomalies systematically and score your detector honestly." },
    { n: 3, name: "Week 3", title: "Machine learning & the full pipeline", color: "amber", dataset: "Transactions + e-commerce", noSolution: true,
      goal: "Understand what a model is doing, evaluate it properly, then run an entire pipeline on your own." }
  ],
  types: {
    ready: { label: "Self-check", cls: "c-ready" },
    theory: { label: "Theory", cls: "c-theory" },
    skill: { label: "Skill-building", cls: "c-skill" },
    sandbox: { label: "Sandbox", cls: "c-sandbox" },
    case: { label: "Case study", cls: "c-case" },
    synth: { label: "Weekly project", cls: "c-synth" },
    capstone: { label: "Final capstone", cls: "c-synth" }
  },
  sessions: [],
  add(s) {
    s.blocks.forEach((b, i) => { b.uid = s.id + ":" + (b.id || ("b" + i)); });
    this.sessions.push(s);
  },
  byId(id) { return this.sessions.find((s) => s.id === id); },
  ordered() {
    return this.sessions.slice().sort((a, b) => parseFloat(a.id) - parseFloat(b.id) || a.id.localeCompare(b.id));
  }
};
