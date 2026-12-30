/* Web worker: runs Python (Pyodide) off the main thread so the page never freezes. */
const PYODIDE_BASES = [
  "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/",
  "https://pyodide-cdn2.iodide.io/v0.27.7/full/"
];
let pyodide = null;
const loaded = new Set(["numpy", "pandas"]);
const post = (m) => self.postMessage(m);

async function boot() {
  post({ type: "status", msg: "Downloading Python…" });
  let lastErr;
  for (const base of PYODIDE_BASES) {
    try {
      importScripts(base + "pyodide.js");
      pyodide = await loadPyodide({ indexURL: base });
      break;
    } catch (e) { lastErr = e; }
  }
  if (!pyodide) throw new Error("Could not download the Python runtime (" + (lastErr && lastErr.message) + ")");
  post({ type: "status", msg: "Loading pandas…" });
  await pyodide.loadPackage(["numpy", "pandas"]);
  const harness = await (await fetch(new URL("harness.py", self.location.href))).text();
  pyodide.runPython(harness);
  pyodide.runPython("setup('/data'); post_load()");
}

const ready = boot().then(
  () => post({ type: "ready" }),
  (e) => { post({ type: "fatal", msg: String(e && e.message || e) }); throw e; }
);

async function ensurePackages(pkgs) {
  for (const p of pkgs || []) {
    if (loaded.has(p)) continue;
    post({ type: "status", msg: "Loading " + p + "… (first time only)" });
    await pyodide.loadPackage(p);
    loaded.add(p);
    if (p === "matplotlib") {
      pyodide.runPython("import matplotlib\nmatplotlib.use('agg')\nimport warnings\nwarnings.filterwarnings('ignore')");
    }
  }
}

async function ensureFiles(files) {
  for (const f of files || []) {
    const path = "/data/" + f;
    if (pyodide.FS.analyzePath(path).exists) continue;
    post({ type: "status", msg: "Fetching " + f + "…" });
    const r = await fetch(new URL("data/" + f, self.location.href));
    if (!r.ok) throw new Error("Could not load data file " + f);
    pyodide.FS.writeFile(path, new Uint8Array(await r.arrayBuffer()));
  }
}

self.onmessage = async (ev) => {
  const m = ev.data;
  try {
    await ready;
    if (m.type === "run") {
      await ensurePackages(m.packages);
      if (/\bsql\(/.test(m.code || "")) await ensurePackages(["sqlite3"]);  // not bundled by default in Pyodide
      await ensureFiles(m.files);
      post({ type: "started", id: m.id });
      const fn = pyodide.globals.get("run_cell");
      const out = fn(m.sid, m.code, m.check || null, !!m.reset);
      fn.destroy && fn.destroy();
      post({ type: "result", id: m.id, payload: JSON.parse(out) });
    } else if (m.type === "reset") {
      const fn = pyodide.globals.get("reset_session");
      fn(m.sid);
      post({ type: "reset-done", id: m.id });
    }
  } catch (e) {
    post({ type: "error", id: m.id, msg: String(e && e.message || e) });
  }
};
