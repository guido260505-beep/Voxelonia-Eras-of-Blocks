import heapq
import math
import random

SUB = 256
UP = 15
DOWN = 5
DOWNMAX = 30
TERR = {'grass': 0, 'steppe': 0, 'sand': 25, 'earth': -10, 'rock': 30, 'snow': 70, 'shallow': 40, 'deep': 0}
MINC = 50

def cost(terr, d):
    sl = UP * d if d > 0 else (0 if d == 0 else -min(DOWN * (-d), DOWNMAX))
    return max(50, min(400, 100 + TERR[terr] + sl))

def eff(speed, c):
    return max(1, min(255, (speed * 100) // c))

class Map:
    def __init__(self, w, h, terr, hgt, walk=None, occ=()):
        self.w, self.h, self.t, self.hg = w, h, terr, hgt
        self.occ = set(occ)
        self.walk = walk or (lambda x, z: True)
    def in_bounds(self, x, z):
        return 0 <= x < self.w and 0 <= z < self.h
    def ok(self, x, z):
        return self.in_bounds(x, z) and self.walk(x, z) and (x, z) not in self.occ

def astar(m, start, goals):
    goals = set(goals)
    def hh(t):
        return MINC * min(abs(t[0] - g[0]) + abs(t[1] - g[1]) for g in goals)
    idx = lambda t: t[1] * m.w + t[0]
    g = {start: 0}
    par = {}
    openh = [(hh(start), hh(start), idx(start), start)]
    done = set()
    while openh:
        f, h, _, t = heapq.heappop(openh)
        if t in done:
            continue
        done.add(t)
        if t in goals:
            p = [t]
            while p[-1] != start:
                p.append(par[p[-1]])
            return p[::-1][1:], g[t]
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
    return None, None

def run_walk(m, start_tile, path, speed, off=(SUB // 2, SUB // 2)):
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
        for a, tv in ((0, tx), (1, tz)):
            d = tv - pos[a]
            mv = min(abs(d), left)
            pos[a] += mv if d > 0 else -mv
            left -= mv
        if pos[0] == tx and pos[1] == tz:
            path.pop(0)
        log.append((ticks, tuple(pos), (pos[0] // SUB, pos[1] // SUB), c, step))
    return ticks, pos, log

def flat(w, h, t='grass', hg=0, occ=()):
    return Map(w, h, {(x, z): t for x in range(w) for z in range(h)}, {(x, z): hg for x in range(w) for z in range(h)}, occ=occ)

print("=== Check 1: Flat grass 1 east, 3 east ===")
m = flat(8, 8)
p, c = astar(m, (1, 1), [(2, 1)])
t, pos, log = run_walk(m, (1, 1), p, 27)
print("1 east:", p, c, t, pos)
p, c = astar(m, (1, 1), [(4, 1)])
t, pos, log = run_walk(m, (1, 1), p, 27)
print("3 east:", p, c, t, pos)

print("\n=== Check 2: Uphill 3 cubes ===")
m2 = flat(8, 8)
m2.hg[(2, 1)] = 3
p, c = astar(m2, (1, 1), [(2, 1)])
t, pos, log = run_walk(m2, (1, 1), p, 27)
print("uphill:", p, c, t, pos)
for row in log:
    print(" ", row)

print("\n=== Check 3: Downhill 3 cubes ===")
m3 = flat(8, 8)
m3.hg[(1, 1)] = 3
p, c = astar(m3, (1, 1), [(2, 1)])
t, pos, log = run_walk(m3, (1, 1), p, 27)
print("downhill:", p, c, t, pos)
for row in log:
    print(" ", row)

print("\n=== Check 4: Step costs M1 ===")
for name, terr, d in [
    ("grass up 3", "grass", 3),
    ("grass down 3", "grass", -3),
    ("snow up 3", "snow", 3),
    ("flat earth", "earth", 0),
    ("earth down 3", "earth", -3),
    ("shallow flat", "shallow", 0),
    ("rock up 3", "rock", 3),
    ("flat sand", "sand", 0),
]:
    c = cost(terr, d)
    print(f"  {name}: cost={c}, eff(27)={eff(27, c)}")
print(f"  no next tile: cost=100, eff(27)={eff(27, 100)}")
print(f"  speed 200 cost 50: eff={eff(200, 50)}")
print(f"  speed 1 cost 400: eff={eff(1, 400)}")

print("\n=== Check 5: Diagonal (1,1) to (4,4) ===")
p, c = astar(m, (1, 1), [(4, 4)])
print("diag:", p, c)

print("\n=== Check 6: Ford ===")
m5 = Map(7, 5, {(x, z): ('shallow' if x == 3 else 'grass') for x in range(7) for z in range(5)},
         {(x, z): 0 for x in range(7) for z in range(5)},
         walk=lambda x, z: not (x == 3 and z != 2))
p, c = astar(m5, (0, 0), [(6, 0)])
print("ford:", p, c)

print("\n=== Check 7: Stand next to building (3,2) from (0,2) ===")
m7 = flat(8, 5, occ=[(3, 2)])
goals = [n for n in ((3, 1), (2, 2), (4, 2), (3, 3)) if m7.ok(*n)]
p, c = astar(m7, (0, 2), goals)
print("adj:", p, c)

print("\n=== Check 8: Own-tile goal from off-centre (10, 200) ===")
t, pos, log = run_walk(flat(5, 5), (1, 1), [(1, 1)], 27, off=(10, 200))
print("own-tile off-centre:", t, pos)
for row in log:
    print(" ", row)

print("\n=== Check 9: Off-centre (10, 200) to (2,1) ===")
t, pos, log = run_walk(flat(5, 5), (1, 1), [(2, 1)], 27, off=(10, 200))
print("off-centre to (2,1):", t, pos)
tiles_visited = set(r[2] for r in log)
print("  tiles visited:", tiles_visited)
for row in log:
    print(" ", row)

print("\n=== Check 10: Off-centre (10, 200) to (1,2) (SOUTH) — x-first-then-z ===")
t, pos, log = run_walk(flat(5, 5), (1, 1), [(1, 2)], 27, off=(10, 200))
print("off-centre to (1,2) south:", t, pos)
tiles_visited = set(r[2] for r in log)
print("  tiles visited:", tiles_visited)

print("\n=== Check 11: Game Feel 128-tile map edge to edge ===")
print("127 steps * 1.0 s =", 127.0 / 60.0, "min")
print("128 steps * 1.0 s =", 128.0 / 60.0, "min")
print("ceil(256/27) =", math.ceil(256/27), "ticks =", math.ceil(256/27)/10.0, "s")

print("\n=== Check 12: Core Rule 8 — Off-centre unit moving to orthogonal neighbour ===")
# Test all 4 orthogonal directions from any off-centre point (ox, oz) in (1,1)
bad = []
for dx, dz in ((0, -1), (-1, 0), (1, 0), (0, 1)):
    target = (1 + dx, 1 + dz)
    for ox in (0, 10, 128, 200, 255):
        for oz in (0, 10, 128, 200, 255):
            _, _, log = run_walk(flat(5, 5), (1, 1), [target], 27, off=(ox, oz))
            visited = set(r[2] for r in log)
            if not visited.issubset({(1, 1), target}):
                bad.append((target, (ox, oz), visited))
print("Off-centre orthogonal violations:", len(bad), bad[:5])

print("\n=== Check 13: What if unit is off-centre in (1,1), path=[ (2,1), (2,2) ], and (2,1) is blocked AFTER unit already crossed into (2,1)? ===")
# If unit crossed into (2,1), A = (2,1) == path[0], so path[0] != A is False! It finishes walking to centre of (2,1).
# What if unit is in (1,1) (not yet crossed), path[0] = (2,1) is blocked, replans to (1,0) -> path = [(1,0), ...], unit walks x-first to centre of (1,0) staying in {(1,1), (1,0)}.
print("Done basic checks.")
