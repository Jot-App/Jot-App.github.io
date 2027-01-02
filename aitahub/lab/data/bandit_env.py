"""Banner simulator for Kirana Express.
Five homepage banners compete for one slot. Each visit you pick a banner and see whether the shopper clicked.

    env = Env(seed=0)            # a fresh 6,000-visit season
    arm = 2                      # choose a banner (0 to 4)
    reward = env.pull(arm)       # 1 if clicked, else 0
    env.t                        # visits served so far

A policy is a function:  choose(counts, wins, t, h)
    counts[a]  how many times banner a has been shown         (numpy array, length 5)
    wins[a]    how many of those visits clicked               (numpy array, length 5)
    t          visits served so far
    h.arms, h.rewards   the whole history so far (numpy arrays of length t)
It must return the banner number (0 to 4) to show next.

    evaluate(choose)   runs your policy over 10 seasons and returns a dict with
                       'regret'  average clicks lost per season compared with always showing the best banner of the moment
                       'clicks'  average clicks per season
The seasons are fixed, so the same policy always gets the same score.
"""
import numpy as np

ARMS = ["Roast origin", "Reviews", "Free shipping", "Flash sale", "Subscribe and save"]
K = 5
T = 6000
SEEDS = list(range(10))
BASE = np.array([0.030, 0.050, 0.040, 0.028, 0.030])


def true_ctr(t):
    """Click probability of each banner at visit t. (You are not supposed to peek; a real shop cannot.)"""
    p = BASE.copy()
    p[3] = BASE[3] * (1 + 2.6 * np.exp(-t / 300.0))      # the sale banner is exciting at first, then wears out
    if t >= 3500:
        p[4] = BASE[4] * 2.3                            # the subscription offer takes off in the second half
        p[1] = BASE[1] * 0.55                           # and the reviews banner goes stale
    return p


class History:
    def __init__(self, T):
        self._a = np.zeros(T, dtype=int); self._r = np.zeros(T); self._n = 0
    @property
    def arms(self): return self._a[:self._n]
    @property
    def rewards(self): return self._r[:self._n]


class Env:
    def __init__(self, seed=0, T=T):
        self.rng = np.random.default_rng(1000 + seed); self.T = T; self.t = 0
    def pull(self, arm):
        p = true_ctr(self.t)[int(arm)]
        self.t += 1
        return int(self.rng.random() < p)


def evaluate(choose, seeds=SEEDS, T=T):
    regs, clicks = [], []
    for s in seeds:
        env = Env(s, T); np.random.seed(s)
        counts = np.zeros(K); wins = np.zeros(K); h = History(T); reg = 0.0; tot = 0
        for t in range(T):
            a = int(choose(counts, wins, t, h))
            if not 0 <= a < K: raise ValueError("choose() must return a banner number from 0 to 4, got %r" % (a,))
            p = true_ctr(t); r = env.pull(a)
            counts[a] += 1; wins[a] += r; h._a[t] = a; h._r[t] = r; h._n = t + 1
            reg += p.max() - p[a]; tot += r
        regs.append(reg); clicks.append(tot)
    return {"regret": float(np.mean(regs)), "clicks": float(np.mean(clicks)), "per_season": regs}
