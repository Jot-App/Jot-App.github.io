/* Case ds-4c · The Banner Bandit (Level 4, live simulation: explore or exploit). */
(function () {
  "use strict";
  const AH = window.AH, K = AH.kit, R = String.raw, S = K.S;
  const FILES = ["bandit_env.py"];
  const REF = R`import numpy as np, bandit_env as _be
def _isnum(v): return isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool)
_rr = _be.evaluate(lambda c, w, t, h: np.random.randint(5))["regret"]`;
  const HEAD = R`import numpy as np
from bandit_env import Env, evaluate
`;
  AH.registerCase({
    id: "ds-4c", files: FILES,
    setup() { return {}; },
    brief() {
      return { from: "Rohan Iyer", title: "Head of Product, Kirana Express",
        subject: "Pick the homepage banner automatically",
        body: "<p>Hi,</p><p>We have five candidate banners for the homepage slot. Marketing argues about which is best every week. I want an <b>algorithm that decides</b>, trained while it serves real visitors, and I want to understand what it costs us to learn.</p><p>We built a <b>simulator</b> of a 6,000-visit season (file <code>bandit_env.py</code>, described in the Files tab). It is a fair copy of how our shop behaves, including the parts you can't see from the data: some banners wear out, some take off. Write policies, score them with <code>evaluate()</code>, and tell me which one to run and why.</p><p>Nobody will tell you which banner is best. <b>Your policy has to find out while it is serving.</b></p>" };
    },
    tools() {
      return [
        { id: "files", label: "Files", icon: "▤", render(p) { AH.LabTools.files(p, FILES); } },
        { id: "env", label: "Simulator guide", icon: "▦", render(p) { AH.LabTools.html(p, "<h3>How the simulator works</h3><ul><li>A <b>season</b> is 6,000 visits. Each visit you choose one of five banners (0 to 4) and see whether the shopper clicked.</li><li>A <b>policy</b> is a function <code>choose(counts, wins, t, h)</code> that returns the banner to show next. <code>counts</code> and <code>wins</code> are numpy arrays, <code>t</code> is the visit number and <code>h.arms</code>, <code>h.rewards</code> hold the full history.</li><li><code>evaluate(choose)</code> plays 10 fixed seasons and returns <code>regret</code> (clicks lost against always showing the best banner of the moment; lower is better) and <code>clicks</code>.</li><li>The seasons are fixed, so the same policy always gets the same score. Call <code>np.random.seed</code> yourself only if you need extra control.</li></ul><p><b>Banners:</b> 0 Roast origin, 1 Reviews, 2 Free shipping, 3 Flash sale, 4 Subscribe and save.</p><p>The simulator's hidden truth is not available to your policy. Do not read <code>true_ctr</code>; a real shop can't.</p>"); } }
      ];
    },
    tasks: [
      K.plan([S("a", "Score a do-nothing baseline: showing banners at random"), S("b", "Build a greedy policy and find out how it fails"), S("c", "Add exploration (epsilon-greedy) and measure the cost"), S("d", "Try a policy that explores in proportion to its uncertainty (Thompson sampling)"), S("e", "Make the policy forget old data so that it can follow changing tastes"), S("f", "Compare every policy on the same fixed seasons"), S("g", "Write the recommendation, with the risks of running it live"), S("x1", "Show the banner with the best first-week click rate forever"), S("x2", "Pick the policy that scored best on one lucky season")],
        { required: ["a", "b", "c", "d", "e", "f", "g"], order: [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "f"], ["f", "g"]], forbidden: ["x1", "x2"], solution: ["a", "b", "c", "d", "e", "f", "g"] },
        "Measure a baseline, try the naive policy and watch it fail, then add ideas one at a time and compare on the same seasons."),
      K.code({ id: "t1", skills: ["simulation", "bandits"], files: FILES, ref: REF, need: ["random_policy"], nums: ["regret_random"], timeout: 120000,
        prompt: "<b>The baseline.</b> Write random_policy(counts, wins, t, h), which shows a random banner (np.random.randint(5)), and save regret_random = evaluate(random_policy)['regret'].",
        ask: "Set the baseline. Write a policy random_policy(counts, wins, t, h) that shows a uniformly random banner, and save regret_random, its score from evaluate().",
        starter: HEAD,
        full: HEAD + R`def random_policy(counts, wins, t, h):
    return np.random.randint(5)
regret_random = evaluate(random_policy)["regret"]
print(round(regret_random, 1))`,
        hints: ["A policy is just a function of four arguments that returns a number from 0 to 4.", "return np.random.randint(5)", "regret_random = evaluate(random_policy)['regret']"],
        body: R`_q = _be.evaluate(random_policy)["regret"]
check(abs(regret_random - _q) < 1e-6, "regret_random is the score of your random_policy.", "regret_random should be evaluate(random_policy)['regret'].")
check(abs(regret_random / _rr - 1) < 0.1, "Your policy really is random.", "random_policy should choose uniformly among the five banners.")
info(f"Random regret is about {regret_random:.0f} clicks lost per season. Every policy you build has to beat this, or it is worse than no policy at all.")`,
        explain: "About 128 clicks lost per 6,000-visit season. That is the price of knowing nothing." }),
      K.code({ id: "t2", skills: ["bandits", "simulation"], files: FILES, ref: REF, need: ["greedy"], nums: ["regret_greedy"], timeout: 120000,
        prompt: "<b>The obvious policy.</b> Write greedy(counts, wins, t, h): show each banner once, then always the one with the highest click rate so far. Save regret_greedy.",
        ask: "Build the obvious policy. greedy(counts, wins, t, h) shows every banner once and after that always the banner with the best click rate so far. Save regret_greedy from evaluate().",
        starter: HEAD,
        full: HEAD + R`def greedy(counts, wins, t, h):
    if (counts == 0).any():
        return int(np.argmin(counts))
    return int(np.argmax(wins / counts))
regret_greedy = evaluate(greedy)["regret"]
print(round(regret_greedy, 1))`,
        hints: ["If any banner has never been shown, show it.", "Otherwise pick np.argmax(wins / counts).", "regret_greedy = evaluate(greedy)['regret']"],
        body: R`_q = _be.evaluate(greedy)["regret"]
check(abs(regret_greedy - _q) < 1e-6, "regret_greedy is the score of your greedy policy.", "regret_greedy should be evaluate(greedy)['regret'].")
check(regret_greedy > 0, "The score is recorded.", "regret_greedy should be a positive number.")
info(f"Greedy regret: {regret_greedy:.0f} against {regret_random:.0f} for random. " + ("The clever-looking policy loses to doing nothing." if regret_greedy > regret_random else "Greedy beat random here, but look at how it spends its time."))`,
        explain: "Greedy scores about 168, worse than random (about 128). Early on the flash-sale banner spikes; greedy locks on to it and never looks again." }),
      K.code({ id: "t3", skills: ["bandits", "exploration"], files: FILES, ref: REF, need: ["eps_greedy"], nums: ["regret_eps"], timeout: 120000,
        prompt: "<b>Add some curiosity.</b> Write eps_greedy(counts, wins, t, h): with probability 0.1 show a random banner, otherwise act greedily (show every banner once first). Save regret_eps.",
        ask: "Add exploration. eps_greedy(counts, wins, t, h): with probability 0.1 show a random banner, otherwise the best so far (every banner once first). Save regret_eps from evaluate(). It should beat the random baseline by at least 10%.",
        starter: HEAD,
        full: HEAD + R`def eps_greedy(counts, wins, t, h):
    if (counts == 0).any():
        return int(np.argmin(counts))
    if np.random.random() < 0.1:
        return np.random.randint(5)
    return int(np.argmax(wins / counts))
regret_eps = evaluate(eps_greedy)["regret"]
print(round(regret_eps, 1))`,
        hints: ["Draw np.random.random(); if it is below 0.1, pick a random banner.", "Otherwise use the greedy choice, with the show-everything-once rule first.", "regret_eps = evaluate(eps_greedy)['regret']"],
        body: R`_q = _be.evaluate(eps_greedy)["regret"]
check(abs(regret_eps - _q) < 1e-6, "regret_eps is the score of your eps_greedy policy.", "regret_eps should be evaluate(eps_greedy)['regret'].")
check(regret_eps < 0.9 * _rr, "It beats random by at least 10%.", "eps_greedy should lose fewer clicks than the random baseline. Check the greedy part and the 0.1 exploration rate.")
info(f"Regret {regret_eps:.0f}, against {regret_greedy:.0f} for pure greedy and {regret_random:.0f} for random. A little exploration repairs most of the damage.")`,
        explain: "About 105: a 10% curiosity rate finds the better banners and costs far less than it saves." }),
      K.code({ id: "t4", skills: ["bandits", "bayesian-thinking"], files: FILES, ref: REF, need: ["thompson"], nums: ["regret_ts"], timeout: 150000,
        prompt: "<b>Explore by uncertainty.</b> Write thompson(counts, wins, t, h): draw a plausible click rate for each banner from Beta(1 + wins, 1 + counts − wins) and show the banner with the highest draw. Save regret_ts. It should beat eps_greedy.",
        ask: "Let uncertainty drive exploration. thompson(counts, wins, t, h) draws a plausible click rate for each banner from Beta(1 + wins, 1 + counts − wins) and shows the banner with the largest draw. Save regret_ts. It should beat eps_greedy.",
        starter: HEAD,
        full: HEAD + R`def thompson(counts, wins, t, h):
    draws = np.random.beta(1 + wins, 1 + counts - wins)
    return int(np.argmax(draws))
regret_ts = evaluate(thompson)["regret"]
print(round(regret_ts, 1))`,
        hints: ["np.random.beta accepts arrays, so one call gives a draw for every banner.", "Show np.argmax of the draws.", "regret_ts = evaluate(thompson)['regret']"],
        body: R`_q = _be.evaluate(thompson)["regret"]
check(abs(regret_ts - _q) < 1e-6, "regret_ts is the score of your thompson policy.", "regret_ts should be evaluate(thompson)['regret'].")
check(regret_ts < 101 and regret_ts < regret_eps, "It beats eps_greedy.", "thompson should lose fewer clicks than eps_greedy. Draw from Beta(1 + wins, 1 + counts - wins) and pick the largest draw.")
info(f"Regret {regret_ts:.0f}. Thompson explores a banner when it is uncertain and stops when it is sure: no fixed 10% waste.")`,
        explain: "About 97. Exploration is spent where the uncertainty is, instead of at a flat rate." }),
      K.code({ id: "t5", skills: ["bandits", "non-stationarity"], files: FILES, ref: REF, need: ["adaptive"], nums: ["regret_adaptive"], timeout: 150000,
        prompt: "<b>Tastes change.</b> In the second half of the season one banner goes stale and another takes off. Write adaptive(counts, wins, t, h), a Thompson policy that uses only the last W visits (from h.arms and h.rewards, choose W yourself), and save regret_adaptive. It should beat thompson by a clear margin (below 90).",
        ask: "Tastes change mid-season: one banner goes stale and another takes off. Write adaptive(counts, wins, t, h), a Thompson policy that uses only the most recent window of visits (h.arms and h.rewards; you choose the window). Save regret_adaptive. It must score below 90, beating thompson clearly.",
        starter: HEAD,
        full: HEAD + R`def adaptive(counts, wins, t, h):
    W = 1500
    arms = h.arms[-W:]; rewards = h.rewards[-W:]
    c = np.bincount(arms, minlength=5); w = np.bincount(arms, weights=rewards, minlength=5)
    return int(np.argmax(np.random.beta(1 + w, 1 + c - w)))
regret_adaptive = evaluate(adaptive)["regret"]
print(round(regret_adaptive, 1))`,
        hints: ["h.arms[-W:] and h.rewards[-W:] are the last W visits.", "np.bincount(arms, minlength=5) and np.bincount(arms, weights=rewards, minlength=5) give windowed counts and wins.", "Too short a window makes the policy noisy; too long makes it slow to react. Try 800 to 2000."],
        body: R`_q = _be.evaluate(adaptive)["regret"]
check(abs(regret_adaptive - _q) < 1e-6, "regret_adaptive is the score of your adaptive policy.", "regret_adaptive should be evaluate(adaptive)['regret'].")
check(regret_adaptive < 90, "It beats thompson clearly (below 90).", "adaptive should lose fewer than 90 clicks. Use only a recent window (try 800 to 2000 visits) so it notices the mid-season change.")
info(f"Regret {regret_adaptive:.0f}. Forgetting old data lets the policy notice that the leader went stale. Window size is a trade-off you would tune.")`,
        explain: "About 74 with a 1,500-visit window. The stationary policy trusts thousands of old views of a banner that has stopped working." }),
      K.hypo("t6", "Rohan wants to know what the simulator taught. Which statements hold?", [["a", "Pure greedy did worse than random because it locked on to the early flash-sale spike", "s"], ["b", "Some exploration is worth paying for even though it shows weaker banners at times", "s"], ["c", "The best banner stayed the same all season", "r"], ["d", "A policy that forgets old data does better when preferences shift", "s"], ["e", "The policy that scored best here will keep the same edge on the live site", "u"]],
        "Greedy chases noise and novelty (a). Exploration pays for itself (b). The leader changed twice (c is wrong). Forgetting helps under drift (d). A simulator is a model of the shop, so the live edge is unproven (e).", ["bandits", "decision-making"]),
      K.memo({ id: "t7", skills: ["data-storytelling", "bandits"], minWords: 75,
        prompt: "<b>Deliverable: the recommendation to Rohan.</b> Which policy should run, what each policy scored, why greedy failed, how the policy copes with change, and how you would roll it out safely.",
        rubric: [["Gives the regret scores for at least two policies (random about 128, greedy about 168, Thompson about 97, adaptive below 90)", /1[2-3]\d[\s\S]{0,120}(1[5-7]\d|9\d|[78]\d)|(1[5-7]\d|9\d|[78]\d)[\s\S]{0,120}1[2-3]\d/], ["Explains why greedy failed (locks onto an early spike, no exploration)", /lock(s|ed)?|early (spike|lead|winner)|never (looks|explor|tries)|novelty|no exploration/i], ["Explains exploration versus exploitation", /explor[ae][\s\S]{0,60}exploit|exploit[\s\S]{0,60}explor|cost of (learning|exploration)|uncertain/i], ["Addresses the change in tastes (forgetting, a recent window, drift)", /drift|stale|forget|window|recent (data|visits)|change in (taste|preference)|non-?stationar/i], ["Proposes a safe rollout (holdout, guardrail, monitoring, live test)", /holdout|guardrail|monitor|a\/b|live (test|traffic)|ramp|small (share|percent)|fall ?back|kill switch/i]],
        model: "Rohan, I recommend running the adaptive Thompson policy with a recent window of about 1,500 visits. In the simulator, showing banners at random lost about 128 clicks per season, pure greedy lost about 168 (worse than random, because it locked on to the flash-sale banner's early spike and never explored again), epsilon-greedy about 105, Thompson sampling about 97, and the adaptive version about 74. This is the exploration versus exploitation trade-off: exploring costs something, but it pays for itself because the policy is uncertain about each banner. The simulator also changes halfway: one banner goes stale and another takes off, so a policy that forgets old data wins. The simulator is only a model of our shop. I would roll it out on a small share of traffic with a holdout on the current banner, a guardrail on total clicks, and monitoring, before sending it everything." })
    ],
    debrief() { return "<p><b>What a senior data scientist would also do:</b></p><ul><li>Treat a simulator as a model, not the shop: validate the winning policy against a live holdout.</li><li>Watch for novelty and drift in production: choose the window or discount factor with a data-driven check, and alert when the leader changes.</li><li>Keep a small random holdout running so that you always have an unbiased read of every banner.</li></ul><p><b>The hidden truth:</b> the flash-sale banner spikes early then fades, the reviews banner is the best for most of the season and goes stale at visit 3,500, and the subscription banner jumps at the same moment.</p>"; }
  });
})();
