/* Main-thread controller for the Python worker: lazy boot, status, timeouts, restart. */
(function () {
  const R = {
    worker: null,
    state: "idle", // idle | loading | ready | failed
    statusMsg: "",
    seq: 0,
    pending: new Map(),
    listeners: new Set(),
    onChange(fn) { this.listeners.add(fn); },
    _emit() { this.listeners.forEach((f) => f(this.state, this.statusMsg)); },

    start() {
      if (this.worker) return;
      this.state = "loading"; this.statusMsg = "Starting Python…"; this._emit();
      const w = new Worker("py-worker.js");
      this.worker = w;
      w.onmessage = (ev) => {
        const m = ev.data;
        if (m.type === "status") { this.statusMsg = m.msg; this._emit(); }
        else if (m.type === "ready") { this.state = "ready"; this.statusMsg = "Python ready"; this._emit(); }
        else if (m.type === "fatal") {
          this.state = "failed"; this.statusMsg = m.msg; this._emit();
          this.pending.forEach((p) => p.reject(new Error(m.msg)));
          this.pending.clear();
        } else if (m.type === "started") {
          const p = this.pending.get(m.id);
          if (p) {
            this.statusMsg = "Running…"; this._emit();
            p.timer = setTimeout(() => this._timeout(m.id), p.timeout);
          }
        } else if (m.type === "result") {
          const p = this.pending.get(m.id);
          if (p) { clearTimeout(p.timer); this.pending.delete(m.id); this.statusMsg = "Python ready"; this._emit(); p.resolve(m.payload); }
        } else if (m.type === "error" || m.type === "reset-done") {
          const p = this.pending.get(m.id);
          if (p) {
            clearTimeout(p.timer); this.pending.delete(m.id);
            this.statusMsg = "Python ready"; this._emit();
            m.type === "error" ? p.reject(new Error(m.msg)) : p.resolve({});
          }
        }
      };
      w.onerror = (e) => {
        this.state = "failed"; this.statusMsg = "The Python runtime crashed. Reload the page to try again."; this._emit();
      };
    },

    _timeout(id) {
      const p = this.pending.get(id);
      if (!p) return;
      this.pending.delete(id);
      this.pending.forEach((q) => { clearTimeout(q.timer); q.reject(new Error("restarted")); });
      this.pending.clear();
      this.worker.terminate(); this.worker = null; this.state = "idle"; this.statusMsg = ""; this._emit();
      p.reject(Object.assign(new Error("timeout"), { timeout: true, seconds: Math.round(p.timeout / 1000) }));
    },

    run(opts) {
      this.start();
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        this.pending.set(id, { resolve, reject, timeout: opts.timeout || 45000, timer: null });
        this.worker.postMessage({
          type: "run", id, sid: opts.sid, code: opts.code, check: opts.check || null,
          reset: !!opts.reset, files: opts.files || [], packages: opts.packages || []
        });
      });
    },

    resetSession(sid) {
      if (!this.worker) return Promise.resolve();
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        this.pending.set(id, { resolve, reject, timeout: 10000, timer: null });
        this.worker.postMessage({ type: "reset", id, sid });
      });
    }
  };
  window.Runner = R;
})();
