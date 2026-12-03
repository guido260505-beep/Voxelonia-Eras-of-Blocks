"""PROTOTYPE - NOT FOR PRODUCTION. SPIKE (throwaway): how many route-search expansions does the gather loop ask for, and how long
do villagers wait when the service has a budget of ROUTE_BUDGET_EXPANSIONS per tick?

Only COUNTS matter here (expansions, ticks), so the result does not depend on the machine.
The A* mirrors production/pathfinding-ref/ref.py and ADR-0015: 4 neighbours in the order N, W, E, S,
ties broken by (f, h, tile_index), Manhattan heuristic with the minimum step cost 50, multi-goal.
The map is a SYNTHETIC stand-in (flat grass with gentle hills, scattered obstacles), because the real
generator is not built yet. Do not copy this file into src/.

Run:  py prototypes/spike-search-and-hash-2026-12-03/search_demand.py [heuristic_step_cost, default 50]
"""
import heapq
import random
import statistics
import sys

SUB = 256
SPEED = 27          # sub-tile units per tick (Milestone 1 villager)
CARRY = 5
TICKS_PER_UNIT = 8  # gather
GATHER_TICKS = CARRY * TICKS_PER_UNIT  # 40
BUDGET = 400        # ROUTE_BUDGET_EXPANSIONS per tick (ADR-0015)
W = H = 128
MINC = int(sys.argv[1]) if len(sys.argv) > 1 else 50  # heuristic step cost = MIN_COST_PCT (rules lower bound is 50)
UP, DOWN, DOWNMAX = 15, 5, 30


def cost(d):
    sl = UP * d if d > 0 else (0 if d == 0 else -min(DOWN * -d, DOWNMAX))
    return max(50, min(400, 100 + sl))


def make_map(seed, obstacle_pct):
    r = random.Random(seed)
    # gentle hills: height in cubes, changes slowly
    hg = [[0] * W for _ in range(H)]
    for _ in range(40):
        cx, cz, rad, amp = r.randrange(W), r.randrange(H), r.randrange(6, 20), r.randrange(1, 4)
        for z in range(max(0, cz - rad), min(H, cz + rad)):
            for x in range(max(0, cx - rad), min(W, cx + rad)):
                dd = abs(x - cx) + abs(z - cz)
                if dd < rad:
                    hg[z][x] += amp * (rad - dd) // rad
    occ = set()
    for z in range(H):
        for x in range(W):
            if r.random() * 100 < obstacle_pct:
                occ.add((x, z))
    for z in range(62, 67):  # the village centre stays free
        for x in range(62, 67):
            occ.discard((x, z))
    return hg, occ


def astar_count(hg, occ, start, goals):
    """Returns (path_len, expansions). expansions = tiles taken off the open list and closed."""
    goals = set(goals)

    def hh(t):
        return MINC * min(abs(t[0] - g[0]) + abs(t[1] - g[1]) for g in goals)

    g = {start: 0}
    par = {}
    openh = [(hh(start), hh(start), start[1] * W + start[0], start)]
    done = set()
    exp = 0
    while openh:
        f, h, _, t = heapq.heappop(openh)
        if t in done:
            continue
        done.add(t)
        exp += 1
        if t in goals:
            goal_hit = t
            n = 0
            while t != start:
                t = par[t]
                n += 1
            return n, exp, g[goal_hit]
        x, z = t
        for dx, dz in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            n = (x + dx, z + dz)
            if not (0 <= n[0] < W and 0 <= n[1] < H) or n in occ or n in done:
                continue
            c = cost(hg[n[1]][n[0]] - hg[z][x])
            ng = g[t] + c
            if ng < g.get(n, 10 ** 9):
                g[n] = ng
                par[n] = t
                hn = hh(n)
                heapq.heappush(openh, (ng + hn, hn, n[1] * W + n[0], n))
    return None, exp, None


def sample_searches(hg, occ, dist, n, rnd):
    """n random trips store<->node at about `dist` tiles (Manhattan). Returns list of (path_len, expansions)."""
    out = []
    store = (64, 64)
    tries = 0
    while len(out) < n and tries < n * 50:
        tries += 1
        dx = rnd.randint(-dist, dist)
        dz = dist - abs(dx)
        dz = dz if rnd.random() < 0.5 else -dz
        node = (store[0] + dx, store[1] + dz)
        if not (1 <= node[0] < W - 1 and 1 <= node[1] < H - 1) or node in occ:
            continue
        goals = [(node[0] + a, node[1] + b) for a, b in ((0, -1), (-1, 0), (1, 0), (0, 1))
                 if (node[0] + a, node[1] + b) not in occ and 0 <= node[0] + a < W and 0 <= node[1] + b < H]
        if not goals:
            continue
        plen, exp, _ = astar_count(hg, occ, store, goals)
        if plen is None:
            continue
        out.append((plen, exp))
    return out


def pct(vals, p):
    s = sorted(vals)
    return s[min(len(s) - 1, int(len(s) * p / 100))]


def queue_sim(n_vill, trips, ticks, rnd, budget=BUDGET):
    """trips: list of (path_len, expansions) to draw from. Each villager loops:
    search to node -> walk -> gather -> search to store -> walk -> (deposit) -> repeat.
    One FIFO service with `budget` expansions per tick (slices carry over)."""
    events = []  # (tick, villager, phase)
    for v in range(n_vill):
        heapq.heappush(events, (rnd.randrange(0, 60), v, 'search'))
    queue = []  # [villager, remaining, requested_at, path_len]
    waits = []
    demand_total = 0
    busy_ticks = 0
    walk_ticks_total = 0
    wait_ticks_total = 0
    for tick in range(ticks):
        while events and events[0][0] <= tick:
            _, v, ph = heapq.heappop(events)
            if ph == 'search':
                plen, exp = rnd.choice(trips)
                queue.append([v, exp, tick, plen])
                demand_total += exp
            elif ph == 'gather':
                heapq.heappush(events, (tick + GATHER_TICKS, v, 'search'))
        b = budget
        used = 0
        while queue and b > 0:
            rec = queue[0]
            take = min(rec[1], b)
            rec[1] -= take
            b -= take
            used += take
            if rec[1] == 0:
                queue.pop(0)
                wait = tick + 1 - rec[2]
                waits.append(wait)
                wait_ticks_total += wait
                walk = rec[3] * SUB // SPEED
                walk_ticks_total += walk
                heapq.heappush(events, (tick + 1 + walk, rec[0], 'gather'))
        if used:
            busy_ticks += 1
    cycle = (walk_ticks_total + wait_ticks_total) / max(1, len(waits))
    return dict(
        villagers=n_vill,
        searches=len(waits),
        demand_per_tick=round(demand_total / ticks, 1),
        service_used_pct=round(100 * busy_ticks / ticks, 1),
        wait_mean=round(statistics.mean(waits), 1) if waits else None,
        wait_p99=pct(waits, 99) if waits else None,
        wait_max=max(waits) if waits else None,
        backlog_end=len(queue),
        wait_share_pct=round(100 * wait_ticks_total / max(1, wait_ticks_total + walk_ticks_total), 1),
    )


def main():
    hg, occ = make_map(1, 6)
    rnd = random.Random(7)
    print('== Part 1: expansions per search (synthetic map, 6% obstacles) ==')
    print('dist_tiles  n   path_mean  exp_mean  exp_p50  exp_p99  exp_max')
    pools = {}
    for dist in (3, 5, 8, 12, 16, 20, 30, 40):
        s = sample_searches(hg, occ, dist, 60, rnd)
        pools[dist] = s
        e = [x[1] for x in s]
        p = [x[0] for x in s]
        print('%9d %3d %10.1f %9.1f %8d %8d %8d' % (dist, len(s), statistics.mean(p), statistics.mean(e), pct(e, 50), pct(e, 99), max(e)))
    print()
    print('== Part 2: queue with budget %d expansions per tick, 6,000 ticks (10 min at 1x) ==' % BUDGET)
    scen = {'near (5-12 tiles)': (5, 8, 12), 'mid (12-20 tiles)': (12, 16, 20), 'far (20-40 tiles)': (20, 30, 40)}
    for name, ds in scen.items():
        trips = [t for d in ds for t in pools[d]]
        print('-- nodes', name, '- mean expansions per search %.0f' % statistics.mean(t[1] for t in trips))
        for n in (15, 100, 300, 1000):
            r = queue_sim(n, trips, 6000, random.Random(n))
            print('   ', r)
    print()
    print('== Part 3: what budget keeps the wait small at 1,000 villagers, mid distance? ==')
    trips = [t for d in (12, 16, 20) for t in pools[d]]
    for b in (400, 800, 1600, 3200):
        r = queue_sim(1000, trips, 6000, random.Random(5), budget=b)
        print('   budget %5d: wait_mean %s wait_p99 %s backlog_end %s wait_share %s%%' % (b, r['wait_mean'], r['wait_p99'], r['backlog_end'], r['wait_share_pct']))


if __name__ == '__main__':
    main()
