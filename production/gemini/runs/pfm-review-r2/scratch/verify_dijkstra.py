import heapq
import random
from verify import Map, astar, cost, TERR, MINC

def dijkstra(m, start, goals):
    goals = set(goals)
    g = {start: 0}
    pq = [(0, start)]
    done = set()
    while pq:
        d, t = heapq.heappop(pq)
        if t in done:
            continue
        done.add(t)
        if t in goals:
            return d
        x, z = t
        for dx, dz in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            n = (x + dx, z + dz)
            if not m.ok(*n) or n in done:
                continue
            nd = d + cost(m.t[n], m.hg[n] - m.hg[t])
            if nd < g.get(n, 10**9):
                g[n] = nd
                heapq.heappush(pq, (nd, n))
    return None

terrs = ['grass', 'steppe', 'sand', 'earth', 'rock', 'snow', 'shallow']
mismatches = 0
reachable_count = 0
unreachable_count = 0

for seed in range(1, 201):
    rng = random.Random(seed)
    w, h = 12, 12
    t = {(x, z): rng.choice(terrs) for x in range(w) for z in range(h)}
    hg = {(x, z): rng.randint(9, 25) for x in range(w) for z in range(h)}
    # enforce step limit 3 via simple relaxation
    for _ in range(10):
        for x in range(w):
            for z in range(h):
                for dx, dz in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                    nx, nz = x + dx, z + dz
                    if 0 <= nx < w and 0 <= nz < h:
                        if hg[(x, z)] > hg[(nx, nz)] + 3:
                            hg[(x, z)] = hg[(nx, nz)] + 3
    occ = set()
    for x in range(w):
        for z in range(h):
            if rng.random() < 0.2:
                occ.add((x, z))
    start = (0, 0)
    occ.discard(start)
    # test single goal and multi-goal
    if seed % 2 == 0:
        goals = [(w - 1, h - 1)]
        occ.discard(goals[0])
    else:
        bx, bz = rng.randint(2, w - 3), rng.randint(2, h - 3)
        occ.add((bx, bz))
        goals = [(bx + dx, bz + dz) for dx, dz in ((0, -1), (-1, 0), (1, 0), (0, 1)) if (bx + dx, bz + dz) not in occ]
        if not goals:
            continue
    m = Map(w, h, t, hg, occ=occ)
    p, ca = astar(m, start, goals)
    cd = dijkstra(m, start, goals)
    if ca != cd:
        mismatches += 1
        print(f"MISMATCH seed={seed}: astar={ca}, dijkstra={cd}")
    if ca is None:
        unreachable_count += 1
    else:
        reachable_count += 1

print(f"Tested 200 seeds: reachable={reachable_count}, unreachable={unreachable_count}, mismatches={mismatches}")
