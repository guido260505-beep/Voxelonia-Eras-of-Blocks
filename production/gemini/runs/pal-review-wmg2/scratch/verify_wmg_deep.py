from collections import deque
import sys
sys.path.insert(0, "production/gemini/runs/pal-review-wmg2/scratch")
from verify_wmg import (
    build_terrain, step_limiter, hash32, corner, vnoise, vnoise1,
    MAP_SIZE, PEAK_MIN, WALK_TOP, R_V, PAD_FLAT_RADIUS,
    S_TEMP, S_HUM, S_BIOME, temperature_at, humidity_at
)

# 1. Verify AC 33 96x16 fixture with full peak repair
W, Hsz = 96, 16
T33 = [[96 if 20 <= x <= 75 else 20 for x in range(W)] for z in range(Hsz)]
k33 = [['land']*W for _ in range(Hsz)]
H_before = step_limiter(T33, k33, 0, 0, 16, R=8, W=W, H_size=Hsz)
cuts = set()
rounds = 0
while True:
    Tp = [[min(T33[z][x], WALK_TOP) if (x, z) in cuts else T33[z][x] for x in range(W)] for z in range(Hsz)]
    H = step_limiter(Tp, k33, 0, 0, 16, R=8, W=W, H_size=Hsz)
    walkable = [[H[z][x] <= WALK_TOP for x in range(W)] for z in range(Hsz)]
    C = {(0, 0)}
    q = deque([(0, 0)])
    while q:
        cx, cz = q.popleft()
        for dx, dz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
            nx, nz = cx + dx, cz + dz
            if 0 <= nx < W and 0 <= nz < Hsz and walkable[nz][nx] and (nx, nz) not in C:
                C.add((nx, nz))
                q.append((nx, nz))
    if len(C) == sum(walkable[z][x] for z in range(Hsz) for x in range(W)):
        break
    rounds += 1
    parent = {}
    seen = set(C)
    bq = deque([(x, z) for z in range(Hsz) for x in range(W) if (x, z) in C])
    found = None
    while bq and found is None:
        cx, cz = bq.popleft()
        for dx, dz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
            nx, nz = cx + dx, cz + dz
            if 0 <= nx < W and 0 <= nz < Hsz and (nx, nz) not in seen and H[nz][nx] >= PEAK_MIN:
                seen.add((nx, nz))
                parent[(nx, nz)] = (cx, cz)
                for ddx, ddz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
                    nnx, nnz = nx + ddx, nz + ddz
                    if 0 <= nnx < W and 0 <= nnz < Hsz and walkable[nnz][nnx] and (nnx, nnz) not in C:
                        found = (nx, nz)
                        break
                if found is not None:
                    break
                bq.append((nx, nz))
    cur = found
    while cur not in C:
        cuts.add(cur)
        cur = parent[cur]

max_step = max(
    abs(H[z][x] - H[z + dz][x + dx])
    for z in range(Hsz) for x in range(W)
    for dx, dz in [(1, 0), (0, 1)]
    if x + dx < W and z + dz < Hsz
)
never_higher = all(H[z][x] <= H_before[z][x] for z in range(Hsz) for x in range(W))
print(f"AC33 repair: rounds={rounds} (exp 1), len(cuts)={len(cuts)} (exp 22), rows={sorted({z for _, z in cuts})} (exp [0]), cols={min(x for x,_ in cuts)}..{max(x for x,_ in cuts)} (exp 37..58), max_step={max_step} (<=3), never_higher={never_higher}")

# 2. Verify RIVER_CENTRE_CUBES=900 note in Tuning Knobs
nb_lo_900 = 900 - 160 - (80 + (511 * 32) // 512)
sz_lo_900 = nb_lo_900 // 16 - 19
print(f"RIVER_CENTRE_CUBES=900: nb_lo={nb_lo_900}, sz_lo={sz_lo_900} (expected 20)")

# 3. Verify exact water_distance vs chamfer, valley cap, 31+3*L, step limit on seeds 0, 1, 2, 12345, 4294967295
for s in [0, 1, 2, 12345, 4294967295]:
    m = build_terrain(s)
    H = m['H']
    kind = m['kind']
    sx, sz = m['sx'], m['sz']
    # Step limit
    ms = max(
        abs(H[z][x] - H[z + dz][x + dx])
        for z in range(MAP_SIZE) for x in range(MAP_SIZE)
        for dx, dz in [(1, 0), (0, 1)]
        if x + dx < MAP_SIZE and z + dz < MAP_SIZE
    )
    # Valley cap & 31 + 3*L
    valley_ok = True
    bound_ok = True
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            if kind[z][x] == 'land':
                dv = max(abs(x - sx), abs(z - sz))
                L = max(0, abs(x - sx) - R_V) + max(0, abs(z - sz) - R_V)
                if dv <= R_V and H[z][x] > 31:
                    valley_ok = False
                if H[z][x] > 31 + 3 * L:
                    bound_ok = False
    # Exact water_distance on sample of 200 tiles (or all water tiles)
    water_tiles = [(x, z) for z in range(MAP_SIZE) for x in range(MAP_SIZE) if kind[z][x] != 'land']
    wd_ok = True
    for z in range(0, MAP_SIZE, 8):
        for x in range(0, MAP_SIZE, 8):
            exact = min(max(abs(x - wx), abs(z - wz)) for wx, wz in water_tiles)
            if m['wd'][z][x] != exact:
                wd_ok = False
    print(f"Seed {s}: start=({sx},{sz}), pad={m['pad_level']}, max_step={ms}, valley_ok={valley_ok}, bound_ok={bound_ok}, wd_ok={wd_ok}, rounds={m['rounds']}")

# 4. Verify AC 25 chance table fixtures
def eval_node(forest, outcrop, slope, r, pt=100, pb=100, pr=100):
    used = lambda c, p: min(1024, (c * p) // 100)
    if forest > 512 and r < used(563, pt):
        return 'tree'
    if (slope >= 2 and r < used(205, pr)) or (outcrop > 614 and r < used(184, pr)):
        return 'rock'
    if 512 - 72 <= forest <= 512 and r < used(225, pb):
        return 'bush'
    sf = used(6, pt)
    sb = used(6, pb)
    if r < sf:
        return 'tree'
    if r < sf + sb:
        return 'bush'
    return None

ac25 = [
    ((600, 100, 3, 100), 'tree'),
    ((480, 400, 0, 100), 'bush'),
    ((100, 100, 3, 100), 'rock'),
    ((100, 100, 0, 5), 'tree'),
    ((100, 100, 0, 8), 'bush'),
    ((100, 100, 0, 12), None),
]
for args, exp in ac25:
    got = eval_node(*args)
    print(f"AC25 {args} -> {got} (exp {exp}) {'OK' if got == exp else 'MISMATCH!'}")
