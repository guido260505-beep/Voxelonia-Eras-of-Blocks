import heapq, math, random

SUB = 256
UP = 15
DOWN = 5
DOWNMAX = 30
TERR = {'grass': 0, 'steppe': 0, 'sand': 25, 'earth': -10, 'rock': 30, 'snow': 70, 'shallow': 40, 'deep': 0}
MINC = 50
MAXC = 400

def cost(terr, d):
    sl = UP * d if d > 0 else (0 if d == 0 else -min(DOWN * (-d), DOWNMAX))
    return max(MINC, min(MAXC, 100 + TERR[terr] + sl))

def eff(speed, c):
    return max(1, min(255, speed * 100 // c))

class Map:
    def __init__(s, w, h, terr, hgt, walk=None, occ=()):
        s.w, s.h, s.t, s.hg = w, h, terr, hgt
        s.occ = set(occ)
        s.walk = walk or (lambda x, z: True)
    def ok(s, x, z):
        return 0 <= x < s.w and 0 <= z < s.h and s.walk(x, z) and (x, z) not in s.occ

def astar(m, start, goals):
    goals = set(goals)
    def hh(t):
        return MINC * min(abs(t[0] - g[0]) + abs(t[1] - g[1]) for g in goals)
    idx = lambda t: t[1] * m.w + t[0]
    g = {start: 0}
    par = {}
    openh = [(hh(start), hh(start), idx(start), start)]
    done = set()
    expansions = 0
    while openh:
        f, h, _, t = heapq.heappop(openh)
        if t in done:
            continue
        done.add(t)
        expansions += 1
        if t in goals:
            p = [t]
            while p[-1] != start:
                p.append(par[p[-1]])
            return p[::-1][1:], g[t], expansions
        x, z = t
        for dx, dz in ((0, -1), (-1, 0), (1, 0), (0, 1)):  # N, W, E, S
            n = (x + dx, z + dz)
            if not m.ok(*n) or n in done:
                continue
            c = cost(m.t[n], m.hg[n] - m.hg[t])
            ng = g[t] + c
            if ng < g.get(n, 10**9):
                g[n] = ng
                par[n] = t
                hn = hh(n)
                heapq.heappush(openh, (ng + hn, hn, idx(n), n))
    return None, None, expansions

def dijkstra(m, start, goals):
    goals = set(goals)
    g = {start: 0}
    openh = [(0, start)]
    done = set()
    while openh:
        d, t = heapq.heappop(openh)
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
            ng = d + cost(m.t[n], m.hg[n] - m.hg[t])
            if ng < g.get(n, 10**9):
                g[n] = ng
                heapq.heappush(openh, (ng, n))
    return None

def run(m, start_tile, path, speed, off=(SUB // 2, SUB // 2)):
    pos = [start_tile[0] * SUB + off[0], start_tile[1] * SUB + off[1]]
    path = list(path)
    ticks = 0
    log = []
    while path:
        ticks += 1
        cur = (pos[0] // SUB, pos[1] // SUB)
        nxt = next((t for t in path if t != cur), None)
        c = 100 if nxt is None else cost(m.t[nxt], m.hg[nxt] - m.hg[cur])
        step = eff(speed, c)
        tx, tz = path[0][0] * SUB + SUB // 2, path[0][1] * SUB + SUB // 2
        left = step
        mx, mz = 0, 0
        for a, tv in ((0, tx), (1, tz)):
            d = tv - pos[a]
            mv = min(abs(d), left)
            pos[a] += mv if d > 0 else -mv
            if a == 0: mx = mv
            else: mz = mv
            left -= mv
        if pos[0] == tx and pos[1] == tz:
            path.pop(0)
        log.append((ticks, tuple(pos), c, step, mx, mz))
    return ticks, pos, log

def flat(w, h, t='grass', hg=0, occ=()):
    return Map(w, h, {(x, z): t for x in range(w) for z in range(h)},
               {(x, z): hg for x in range(w) for z in range(h)}, occ=occ)

print("=== 1. Flat grass 1 and 3 tiles east ===")
m = flat(8, 8)
for dest in [(2, 1), (4, 1)]:
    p, c, _ = astar(m, (1, 1), [dest])
    t, pos, log = run(m, (1, 1), p, 27)
    print(f"to {dest}: path={p}, cost={c}, ticks={t}, final={pos}")

print("\n=== 2. Uphill 3 cubes ===")
m2 = flat(8, 8); m2.hg[(2, 1)] = 3
p, c, _ = astar(m2, (1, 1), [(2, 1)])
t, pos, log = run(m2, (1, 1), p, 27)
print(f"uphill: path={p}, cost={c}, ticks={t}, final={pos}")
for row in log:
    print(" ", row)

print("\n=== 3. Downhill 3 cubes ===")
m3 = flat(8, 8); m3.hg[(1, 1)] = 3
p, c, _ = astar(m3, (1, 1), [(2, 1)])
t, pos, log = run(m3, (1, 1), p, 27)
print(f"downhill: path={p}, cost={c}, ticks={t}, final={pos}")
for row in log:
    print(" ", row)

print("\n=== 4. Step costs M1 ===")
for name, terr, d in [
    ('grass up 3', 'grass', 3),
    ('grass down 3', 'grass', -3),
    ('snow up 3', 'snow', 3),
    ('flat earth', 'earth', 0),
    ('earth down 3', 'earth', -3),
    ('shallow flat', 'shallow', 0),
    ('rock up 3', 'rock', 3),
    ('flat sand', 'sand', 0),
]:
    print(f"  {name}: {cost(terr, d)}")

print("\n=== 5. Diagonal (1,1) -> (4,4) ===")
p, c, _ = astar(m, (1, 1), [(4, 4)])
print(f"diag: path={p}, cost={c}")

print("\n=== 6. River ford (0,0) -> (6,0) ===")
m5 = Map(7, 5,
         {(x, z): ('shallow' if x == 3 else 'grass') for x in range(7) for z in range(5)},
         {(x, z): 0 for x in range(7) for z in range(5)},
         walk=lambda x, z: not (x == 3 and z != 2))
p, c, _ = astar(m5, (0, 0), [(6, 0)])
print(f"ford: path={p}, cost={c}, len={len(p)}")

print("\n=== 7. Adjacent to building (3,2) from (0,2) ===")
m7 = flat(8, 5, occ=[(3, 2)])
goals = [n for n in ((3, 1), (2, 2), (4, 2), (3, 3)) if m7.ok(*n)]
p, c, _ = astar(m7, (0, 2), goals)
print(f"adj: path={p}, cost={c}")

print("\n=== 8. Off-centre (1,1) off=(10,200) -> (2,1) ===")
t, pos, log = run(flat(5, 5), (1, 1), [(2, 1)], 27, off=(10, 200))
print(f"off-centre: ticks={t}, final={pos}")
for row in log:
    print(" ", row)

print("\n=== 9. Game Feel time check: 128 tiles at speed 27 ===")
# 1 tile = 10 ticks = 1.0 s (centre to centre with leftover discarded)
# 127 steps across 128 tiles = 1270 ticks = 127 s = 2.1167 minutes!!
# 128 steps = 1280 ticks = 128 s = 2.1333 minutes!!
print(f"127 tiles at 1.0s/tile = {127/60:.2f} minutes! (128 tiles = {128/60:.2f} minutes!)")
print(f"128 tiles at 1.05 tiles/s = {128/1.05/60:.2f} minutes!")

print("\n=== 10. Random maps A* vs Dijkstra optimality (100 maps) ===")
rng = random.Random(42)
terrs = ['grass', 'steppe', 'sand', 'earth', 'rock', 'snow', 'shallow']
ok_count = 0
for seed in range(100):
    w, h = 10, 10
    tmap = {(x, z): rng.choice(terrs) for x in range(w) for z in range(h)}
    hmap = {(x, z): rng.randint(9, 20) for x in range(w) for z in range(h)}
    occ = {(rng.randint(0, w-1), rng.randint(0, h-1)) for _ in range(15)}
    start = (0, 0)
    goal = (w-1, h-1)
    occ.discard(start); occ.discard(goal)
    rm = Map(w, h, tmap, hmap, occ=occ)
    p, c, _ = astar(rm, start, [goal])
    dc = dijkstra(rm, start, [goal])
    assert c == dc, f"Mismatch on seed {seed}: {c} vs {dc}"
    ok_count += 1
print(f"Optimality check passed on {ok_count}/100 maps")
