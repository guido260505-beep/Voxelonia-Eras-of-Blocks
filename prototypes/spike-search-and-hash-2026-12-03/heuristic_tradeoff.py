"""PROTOTYPE - NOT FOR PRODUCTION. SPIKE (throwaway).
Question: a higher heuristic step cost (MIN_COST_PCT) means far fewer expansions, but is the path still the
cheapest? Compares the total path cost against the exact answer (heuristic 50, the rules lower bound).
Run: py prototypes/spike-search-and-hash-2026-12-03/heuristic_tradeoff.py
"""
import random
import search_demand as sd

hg, occ = sd.make_map(1, 6)
rnd = random.Random(3)
store = (64, 64)
print('dist  heuristic  exp_mean  paths_not_cheapest  mean_extra_cost_pct  worst_extra_cost_pct')
for dist in (12, 20, 30):
    trips = []
    while len(trips) < 80:
        dx = rnd.randint(-dist, dist)
        dz = dist - abs(dx)
        dz = dz if rnd.random() < 0.5 else -dz
        node = (store[0] + dx, store[1] + dz)
        if not (1 <= node[0] < sd.W - 1 and 1 <= node[1] < sd.H - 1) or node in occ:
            continue
        goals = [(node[0] + a, node[1] + b) for a, b in ((0, -1), (-1, 0), (1, 0), (0, 1)) if (node[0] + a, node[1] + b) not in occ]
        if goals:
            trips.append(goals)
    base = []
    sd.MINC = 50
    for goals in trips:
        base.append(sd.astar_count(hg, occ, store, goals))
    for h in (50, 70, 100):
        sd.MINC = h
        worse = 0
        extra = []
        exps = []
        for goals, b in zip(trips, base):
            r = sd.astar_count(hg, occ, store, goals)
            exps.append(r[1])
            e = 100.0 * (r[2] - b[2]) / b[2]
            extra.append(e)
            if r[2] > b[2]:
                worse += 1
        print('%4d  %9d  %8.1f  %9d of %2d  %19.2f  %20.2f' % (dist, h, sum(exps) / len(exps), worse, len(trips), sum(extra) / len(extra), max(extra)))
