# aitahub learning platform: Python harness.
# Runs inside Pyodide in the browser (and natively in our tests).
# It executes learner code in a per-session namespace, captures output and
# figures, and runs auto-checkers against the learner's variables.
import sys, io, ast, os, json, base64, warnings, traceback

warnings.filterwarnings("ignore")

_NS = {}
_WIDGETS = []
_CON = None


def setup(data_dir="/data"):
    os.makedirs(data_dir, exist_ok=True)
    os.chdir(data_dir)


def post_load():
    """Called once after pandas/numpy are available."""
    try:
        import pandas as pd
        pd.set_option("display.max_rows", 25)
        pd.set_option("display.min_rows", 10)
        pd.set_option("display.max_columns", 20)
        pd.set_option("display.width", 120)
        pd.set_option("display.precision", 3)
    except Exception:
        pass


def _build_db():
    import sqlite3
    import pandas as pd
    con = sqlite3.connect(":memory:")
    pd.read_csv("txn_customers.csv").to_sql("customers", con, index=False)
    pd.read_csv("merchants.csv").to_sql("merchants", con, index=False)
    pd.read_csv("transactions.csv").to_sql("transactions", con, index=False)
    return con


def _install(ns):
    def sql(query):
        """Run a SQL query against the course database and return a DataFrame."""
        global _CON
        import pandas as pd
        if _CON is None:
            _CON = _build_db()
        return pd.read_sql_query(query, _CON)

    def explore_thresholds(y_true, scores):
        """Show an interactive precision/recall threshold explorer."""
        import numpy as np
        y = np.asarray(y_true).astype(int).tolist()
        s = [round(float(v), 4) for v in np.asarray(scores).ravel()]
        _WIDGETS.append({"kind": "threshold", "y": y, "s": s})
        print(f"Threshold explorer ready below ({len(y)} test rows).")

    ns["sql"] = sql
    ns["explore_thresholds"] = explore_thresholds


def reset_session(sid):
    _NS.pop(sid, None)


def _fmt_error(e, code):
    lines = code.split("\n")
    if isinstance(e, SyntaxError) and e.filename == "<cell>":
        ln = e.lineno or 0
        src = lines[ln - 1].strip() if 0 < ln <= len(lines) else None
        return {"type": type(e).__name__, "message": str(e.msg), "line": ln, "src": src}
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<cell>"]
    last = frames[-1] if frames else None
    ln = last.lineno if last else None
    src = lines[ln - 1].strip() if ln and 0 < ln <= len(lines) else None
    return {"type": type(e).__name__, "message": str(e)[:600], "line": ln, "src": src}


def _display(v):
    if v is None:
        return None
    if hasattr(v, "_repr_html_"):
        try:
            h = v._repr_html_()
            if h:
                return {"html": h}
        except Exception:
            pass
    return {"text": repr(v)}


class _Stop(Exception):
    pass


def _run_checks(check_code, ns):
    results = []

    def check(cond, ok_msg, fail_msg):
        cond = bool(cond)
        results.append({"ok": cond, "msg": ok_msg if cond else fail_msg})
        return cond

    def need(*names):
        for n in names:
            if n not in ns:
                results.append({"ok": False, "msg": f"Your code needs to define `{n}`, but I can't find it."})
                raise _Stop()

    def info(msg):
        results.append({"ok": None, "msg": msg})

    def stop():
        raise _Stop()

    cns = dict(ns)
    cns.update(check=check, need=need, info=info, stop=stop, _ns=ns)
    try:
        exec(compile(check_code, "<check>", "exec"), cns)
    except _Stop:
        pass
    except BaseException as e:  # noqa
        results.append({"ok": False, "msg": f"Something about your result stopped the checker ({type(e).__name__}: {str(e)[:200]}). Check your variable types."})
    return results


def _figs():
    out = []
    if "matplotlib.pyplot" in sys.modules:
        plt = sys.modules["matplotlib.pyplot"]
        for n in plt.get_fignums():
            fig = plt.figure(n)
            b = io.BytesIO()
            fig.savefig(b, format="png", dpi=100, bbox_inches="tight")
            out.append(base64.b64encode(b.getvalue()).decode())
        plt.close("all")
    return out


def run_cell(sid, code, check_code=None, reset=False):
    global _WIDGETS
    if reset or sid not in _NS:
        _NS[sid] = {"__name__": "__main__"}
        _install(_NS[sid])
    ns = _NS[sid]
    _WIDGETS = []
    out, err = io.StringIO(), io.StringIO()
    res = {"display": None, "error": None, "checks": None, "passed": None, "figs": [], "widgets": []}
    old = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = out, err
    try:
        tree = ast.parse(code, "<cell>")
        last = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            last = ast.Expression(tree.body.pop().value)
        exec(compile(tree, "<cell>", "exec"), ns)
        if last is not None:
            res["display"] = _display(eval(compile(last, "<cell>", "eval"), ns))
    except BaseException as e:  # noqa
        res["error"] = _fmt_error(e, code)
    finally:
        sys.stdout, sys.stderr = old
    if res["error"] is None and check_code:
        sys.stdout, sys.stderr = out, err
        try:
            res["checks"] = _run_checks(check_code, ns)
        finally:
            sys.stdout, sys.stderr = old
        c = res["checks"]
        res["passed"] = bool(c) and all(r["ok"] is not False for r in c) and any(r["ok"] for r in c)
    try:
        res["figs"] = _figs()
    except Exception:
        res["figs"] = []
    res["widgets"] = _WIDGETS
    res["stdout"] = out.getvalue()[:20000]
    res["stderr"] = err.getvalue()[:4000]
    return json.dumps(res)
