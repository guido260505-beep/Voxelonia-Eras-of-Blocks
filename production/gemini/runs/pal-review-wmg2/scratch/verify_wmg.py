import re
from collections import deque

# 1. Check for stale palette references in world-map-generation.md
with open("design/gdd/world-map-generation.md", "r", encoding="utf-8") as f:
    wmg_text = f.read()

print("=== STALE PALETTE CHECK ===")
for pat in [r"\b16\s*[x×]\s*8\b", r"0 to 15", r"base 12", r"shade 0", r"128 colou", r"palette", r"deep.?water", r"base 17"]:
    matches = []
    for i, line in enumerate(wmg_text.splitlines(), 1):
        if re.search(pat, line, re.IGNORECASE):
            matches.append((i, line[:140]))
    print(f"Pattern {pat!r}: {len(matches)} matches")
    for ln, txt in matches:
        print(f"  L{ln}: {txt}")

# 2. Verify hash32 and golden values
M = 0xFFFFFFFF

def fmix(h):
    h &= M
    h ^= (h >> 16)
    h = (h * 0x85EBCA6B) & M
    h ^= (h >> 13)
    h = (h * 0xC2B2AE35) & M
    h ^= (h >> 16)
    return h & M

def hash32(seed, salt, a, b):
    h = fmix((seed & M) ^ ((salt * 0x9E3779B1) & M))
    h = fmix(h ^ (a & M))
    h = fmix(h ^ (b & M))
    return h

def corner(seed, salt, a, b):
    return hash32(seed, salt, a, b) >> 22

def smooth(t):
    return (t * t * (3072 - 2 * t)) >> 20

def vnoise(seed, P, salt, x, z):
    cx = x // P
    cz = z // P
    sx = smooth(((x % P) * 1024) // P)
    sz = smooth(((z % P) * 1024) // P)
    c00 = corner(seed, salt, cx, cz)
    c10 = corner(seed, salt, cx + 1, cz)
    c01 = corner(seed, salt, cx, cz + 1)
    c11 = corner(seed, salt, cx + 1, cz + 1)
    top = c00 + ((c10 - c00) * sx) // 1024
    bottom = c01 + ((c11 - c01) * sx) // 1024
    return top + ((bottom - top) * sz) // 1024

def vnoise1(seed, P, salt, x):
    cx = x // P
    sx = smooth(((x % P) * 1024) // P)
    c00 = corner(seed, salt, cx, 0)
    c10 = corner(seed, salt, cx + 1, 0)
    return c00 + ((c10 - c00) * sx) // 1024

print("\n=== HASH32 GOLDEN VALUES ===")
goldens = [
    ((12345, 3, 7, 9), 1114497589),
    ((0, 1, 0, 0), 1906223210),
    ((4294967295, 20, 127, 127), 1802477517),
    ((12345, 12, 7, 9), 1019408021),
    ((12345, 14, 7, 9), 3042488086),
    ((4294967295, 16, 127, 127), 3269947859),
]
for args, exp in goldens:
    got = hash32(*args)
    print(f"hash32{args} = {got} (expected {exp}) -> {'OK' if got == exp else 'MISMATCH!'}")
print(f"corner(12345, 3, 7, 9) = {corner(12345, 3, 7, 9)} (expected 265)")
distinct_1000 = len({corner(12345, 3, a, 0) for a in range(1000)})
print(f"distinct corner(12345, 3, 0..999, 0) = {distinct_1000} (expected 640)")

print("\n=== SMOOTH & VNOISE EXAMPLE ===")
print("smooth(0) =", smooth(0), "smooth(1024) =", smooth(1024))
monotone = all(smooth(t) <= smooth(t + 1) for t in range(1024))
print("smooth monotone =", monotone)
print("smooth(438) =", smooth(438), "(expected 401)")
print("vnoise1 ex =", 300 + (400 * 401) // 1024, "(expected 456)")

print("\n=== FLOOR DIV & BANK STEP ===")
print("(-7)//2 =", (-7)//2, "7//2 =", 7//2, "(-7)%2 =", (-7)%2, "(-1*160)//512 =", (-1*160)//512)
print("rc min/max:", 1184 + (-512*160)//512, 1184 + (511*160)//512)
print("rw min/max:", 80 + (-512*32)//512, 80 + (511*32)//512)
print("nb min/max:", 1024 - 111, 1343 - 48)
print("B_rc =", (29*160)//512 + 1, "B_rw =", (40*32)//512 + 1)
print("G_min =", 16*19 - (16+13)*8 - 8, "m =", (64+15)//16)
print("sz min/max:", 913//16 - 19, 1295//16 - 19)

# Check R_WANDER=240 and 192 in Tuning Knobs
for wander in [160, 192, 194, 195, 240]:
    B_rc = (29 * wander) // 512 + 1
    B = B_rc + 3
    G_min = 16 * 19 - (16 + B) * 8 - 8
    m = (G_min + 15) // 16
    print(f"wander={wander}: B_rc={B_rc}, B={B}, G_min={G_min}, m={m}, 4+3m={4+3*m}")

# Check PAD_FLAT_RADIUS formula in Tuning Knobs: "at PAD_LEVEL_MAX 16 the rule is 16 * GAP > 29 * R + 56"
# 4 + 3*m >= 16 => m >= 4 => (G_min + 15)//16 >= 4 => G_min + 15 >= 64 => G_min >= 49
# G_min = 16*GAP - (16+13)*R - 8 = 16*GAP - 29*R - 8 >= 49 => 16*GAP >= 29*R + 57 => 16*GAP > 29*R + 56!
print("Pad rule check: G_min >= 49 <=> 16*GAP >= 29*R + 57 <=> 16*GAP > 29*R + 56 -> EXACT!")

# 3. Full terrain + climate builder for seed 1, 14, 37
MAP_SIZE = 128
WATER_LEVEL = 8
DEEP_BED = 4
SHALLOW_BED = 7
LAND_MIN = 9
HEIGHT_MAX = 96
VALLEY_MAX_HEIGHT = 31
HILL_AMPLITUDE = 23
INLAND_RAMP = 14
RIVER_CENTRE_CUBES = 1184
RIVER_WANDER_CUBES = 160
RIVER_HALF_WIDTH_CUBES = 80
RIVER_WIDTH_VARIATION_CUBES = 32
SHALLOW_BAND = 2
FORD_HALF_LENGTH = 3
PAD_FLAT_RADIUS = 8
PAD_BLEND_END = 15
PAD_LEVEL_MAX = 16
START_RIVER_GAP = 19
FOOT_START = 28
FOOT_LIFT = 16
MOUNT_P = 24
MOUNT_THRESHOLD = 350
MOUNT_AMP = 65
START_BIOME_RADIUS = 40
START_BIOME_BLEND = 12
R_V = START_BIOME_RADIUS + START_BIOME_BLEND
PEAK_MIN = 72
WALK_TOP = 71

S_HILL_BIG = 1
S_HILL_SMALL = 2
S_RIVER = 3
S_WIDTH = 4
S_FORD = 5
S_TEMP = 12
S_HUM = 13
S_BIOME = 14
S_MOUNT = 15
S_RIDGE = 16

def step_limiter(T, kind, sx, sz, pad_level, R=PAD_FLAT_RADIUS, W=MAP_SIZE, H_size=MAP_SIZE):
    M_arr = [[T[z][x] for x in range(W)] for z in range(H_size)]
    for z in range(H_size):
        for x in range(W):
            v = M_arr[z][x]
            if z > 0 and M_arr[z-1][x] + 3 < v:
                v = M_arr[z-1][x] + 3
            if x > 0 and M_arr[z][x-1] + 3 < v:
                v = M_arr[z][x-1] + 3
            M_arr[z][x] = v
    for z in range(H_size - 1, -1, -1):
        for x in range(W - 1, -1, -1):
            v = M_arr[z][x]
            if z + 1 < H_size and M_arr[z+1][x] + 3 < v:
                v = M_arr[z+1][x] + 3
            if x + 1 < W and M_arr[z][x+1] + 3 < v:
                v = M_arr[z][x+1] + 3
            M_arr[z][x] = v
    H_arr = [[0]*W for _ in range(H_size)]
    for z in range(H_size):
        for x in range(W):
            if kind[z][x] == 'deep_water':
                H_arr[z][x] = DEEP_BED
            elif kind[z][x] == 'shallow_water':
                H_arr[z][x] = SHALLOW_BED
            else:
                lo = pad_level - 3 * (max(0, abs(x - sx) - R) + max(0, abs(z - sz) - R))
                H_arr[z][x] = max(M_arr[z][x], lo)
    return H_arr

def build_terrain(seed):
    rc = [RIVER_CENTRE_CUBES + ((vnoise1(seed, 56, S_RIVER, x) - 512) * RIVER_WANDER_CUBES) // 512 for x in range(MAP_SIZE)]
    rw = [RIVER_HALF_WIDTH_CUBES + ((vnoise1(seed, 40, S_WIDTH, x) - 512) * RIVER_WIDTH_VARIATION_CUBES) // 512 for x in range(MAP_SIZE)]
    nb = [rc[x] - rw[x] for x in range(MAP_SIZE)]
    ford_min = MAP_SIZE // 4
    ford_max = 3 * MAP_SIZE // 4 - 1
    ford_x = ford_min + hash32(seed, S_FORD, 0, 0) % (ford_max - ford_min + 1)

    kind = [['land']*MAP_SIZE for _ in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            d = abs(z * 16 + 8 - rc[x])
            if d <= rw[x] - SHALLOW_BAND * 16:
                k = 'shallow_water' if abs(x - ford_x) <= FORD_HALF_LENGTH else 'deep_water'
            elif d <= rw[x]:
                k = 'shallow_water'
            else:
                k = 'land'
            kind[z][x] = k

    sx = MAP_SIZE // 2
    sz = nb[sx] // 16 - START_RIVER_GAP

    h0 = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    inland_arr = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            if kind[z][x] == 'land':
                d = abs(z * 16 + 8 - rc[x])
                e = (d - rw[x]) // 16
                inland = smooth(min((e * 1024) // INLAND_RAMP, 1024))
                inland_arr[z][x] = inland
                relief = (4 * vnoise(seed, 28, S_HILL_BIG, x, z) + vnoise(seed, 8, S_HILL_SMALL, x, z)) // 5
                h0[z][x] = LAND_MIN + (relief * inland * HILL_AMPLITUDE) // 1048576

    pad_level = min(PAD_LEVEL_MAX, max(LAND_MIN + 1, h0[sz][sx]))
    T = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    mm_arr = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            if kind[z][x] == 'deep_water':
                T[z][x] = DEEP_BED
            elif kind[z][x] == 'shallow_water':
                T[z][x] = SHALLOW_BED
            else:
                dist = max(abs(x - sx), abs(z - sz))
                if dist <= PAD_FLAT_RADIUS:
                    T[z][x] = pad_level
                elif dist < PAD_BLEND_END:
                    bl = smooth(((dist - PAD_FLAT_RADIUS) * 1024) // (PAD_BLEND_END - PAD_FLAT_RADIUS))
                    T[z][x] = pad_level + ((h0[z][x] - pad_level) * bl) // 1024
                else:
                    lift = (((max(0, dist - FOOT_START) * FOOT_LIFT) // (R_V - FOOT_START)) * inland_arr[z][x]) // 1024
                    base = min(VALLEY_MAX_HEIGHT, h0[z][x] + lift)
                    L = max(0, abs(x - sx) - R_V) + max(0, abs(z - sz) - R_V)
                    mm = (3 * vnoise(seed, MOUNT_P, S_MOUNT, x, z) + vnoise(seed, 8, S_RIDGE, x, z)) // 4
                    mm_arr[z][x] = mm
                    if L > 0:
                        mt = (max(0, mm - MOUNT_THRESHOLD) * MOUNT_AMP * inland_arr[z][x]) // ((1023 - MOUNT_THRESHOLD) * 1024)
                    else:
                        mt = 0
                    T[z][x] = base + mt

    # Peak repair
    cuts = set()
    rounds = 0
    H_before = step_limiter(T, kind, sx, sz, pad_level)
    while True:
        Tp = [[min(T[z][x], WALK_TOP) if (x, z) in cuts else T[z][x] for x in range(MAP_SIZE)] for z in range(MAP_SIZE)]
        H = step_limiter(Tp, kind, sx, sz, pad_level)
        # Flood fill walkable from (sx, sz)
        walkable = [[kind[z][x] != 'deep_water' and H[z][x] <= WALK_TOP for x in range(MAP_SIZE)] for z in range(MAP_SIZE)]
        C = set()
        q = deque([(sx, sz)])
        C.add((sx, sz))
        while q:
            cx, cz = q.popleft()
            for dx, dz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
                nx, nz = cx + dx, cz + dz
                if 0 <= nx < MAP_SIZE and 0 <= nz < MAP_SIZE and walkable[nz][nx] and (nx, nz) not in C:
                    C.add((nx, nz))
                    q.append((nx, nz))
        total_walk = sum(walkable[z][x] for z in range(MAP_SIZE) for x in range(MAP_SIZE))
        if len(C) == total_walk:
            break
        rounds += 1
        # BFS over peak tiles starting from C in scan order
        parent = {}
        seen = set(C)
        bq = deque()
        for z in range(MAP_SIZE):
            for x in range(MAP_SIZE):
                if (x, z) in C:
                    bq.append((x, z))
        found = None
        while bq and found is None:
            cx, cz = bq.popleft()
            for dx, dz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
                nx, nz = cx + dx, cz + dz
                if 0 <= nx < MAP_SIZE and 0 <= nz < MAP_SIZE:
                    if (nx, nz) in seen:
                        continue
                    if kind[nz][nx] == 'land' and H[nz][nx] >= PEAK_MIN:
                        seen.add((nx, nz))
                        parent[(nx, nz)] = (cx, cz)
                        # check if it has walkable neighbor outside C
                        for ddx, ddz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
                            nnx, nnz = nx + ddx, nz + ddz
                            if 0 <= nnx < MAP_SIZE and 0 <= nnz < MAP_SIZE and walkable[nnz][nnx] and (nnx, nnz) not in C:
                                found = (nx, nz)
                                break
                        if found is not None:
                            break
                        bq.append((nx, nz))
        assert found is not None
        cur = found
        while cur not in C:
            cuts.add(cur)
            cur = parent[cur]

    # Water distance
    wd = [[0 if kind[z][x] != 'land' else MAP_SIZE for x in range(MAP_SIZE)] for z in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            v = wd[z][x]
            for dx, dz in [(0, -1), (-1, 0), (-1, -1), (1, -1)]:
                nx, nz = x + dx, z + dz
                if 0 <= nx < MAP_SIZE and 0 <= nz < MAP_SIZE and wd[nz][nx] + 1 < v:
                    v = wd[nz][nx] + 1
            wd[z][x] = v
    for z in range(MAP_SIZE - 1, -1, -1):
        for x in range(MAP_SIZE - 1, -1, -1):
            v = wd[z][x]
            for dx, dz in [(0, 1), (1, 0), (1, 1), (-1, 1)]:
                nx, nz = x + dx, z + dz
                if 0 <= nx < MAP_SIZE and 0 <= nz < MAP_SIZE and wd[nz][nx] + 1 < v:
                    v = wd[nz][nx] + 1
            wd[z][x] = v

    return {
        'sx': sx, 'sz': sz, 'nb': nb, 'h0': h0, 'pad_level': pad_level,
        'T': T, 'H': H, 'H_before': H_before, 'mm': mm_arr, 'inland': inland_arr,
        'kind': kind, 'wd': wd, 'cuts': cuts, 'rounds': rounds
    }

print("\n=== SEED 1 WORKED EXAMPLES ===")
m1 = build_terrain(1)
print(f"start tile: ({m1['sx']}, {m1['sz']}) (expected (64, 56)), nb[64]={m1['nb'][64]} (expected 1207), h0(start)={m1['h0'][m1['sz']][m1['sx']]} (expected 20), pad_level={m1['pad_level']} (expected 16)")
for tx, tz in [(5, 100), (74, 127)]:
    dv = max(abs(tx - m1['sx']), abs(tz - m1['sz']))
    L = max(0, abs(tx - m1['sx']) - R_V) + max(0, abs(tz - m1['sz']) - R_V)
    print(f"tile ({tx}, {tz}): dv={dv}, L={L}, inland={m1['inland'][tz][tx]}, h0={m1['h0'][tz][tx]}, mm={m1['mm'][tz][tx]}, T={m1['T'][tz][tx]}, H={m1['H'][tz][tx]}")

def temperature_at(tz, h, noise_t):
    warmth = (tz * 300) // (MAP_SIZE - 1)
    nt = ((noise_t - 512) * 150) // 512
    lapse = max(0, h - 16) * 6
    return max(0, min(1023, 480 + warmth + nt - lapse))

def humidity_at(noise_h, wd):
    nh = ((noise_h - 512) * 300) // 512
    wb = (max(0, 24 - wd) * 300) // 24
    return max(0, min(1023, 420 + nh + wb))

print("\n=== SEED 1 CLIMATE EXAMPLES ===")
for tx, tz in [(84, 66), (60, 120), (74, 127)]:
    h = m1['H'][tz][tx]
    nt = vnoise(1, 40, S_TEMP, tx, tz)
    nh = vnoise(1, 32, S_HUM, tx, tz)
    w = m1['wd'][tz][tx]
    temp = temperature_at(tz, h, nt)
    hum = humidity_at(nh, w)
    print(f"tile ({tx}, {tz}): kind={m1['kind'][tz][tx]}, H={h}, noise_t={nt}, noise_h={nh}, wd={w}, temp={temp}, hum={hum}")

print("\n=== SEED 37 & 14 PEAK REPAIR EXAMPLES ===")
for s in [37, 14]:
    ms = build_terrain(s)
    diff_tiles = [(x, z, ms['H_before'][z][x], ms['H'][z][x])
                  for z in range(MAP_SIZE) for x in range(MAP_SIZE)
                  if ms['H_before'][z][x] != ms['H'][z][x]]
    # Count cut off walkable tiles before repair
    walk_b = [[ms['kind'][z][x] != 'deep_water' and ms['H_before'][z][x] <= WALK_TOP for x in range(MAP_SIZE)] for z in range(MAP_SIZE)]
    C = set([(ms['sx'], ms['sz'])])
    q = deque([(ms['sx'], ms['sz'])])
    while q:
        cx, cz = q.popleft()
        for dx, dz in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
            nx, nz = cx + dx, cz + dz
            if 0 <= nx < MAP_SIZE and 0 <= nz < MAP_SIZE and walk_b[nz][nx] and (nx, nz) not in C:
                C.add((nx, nz))
                q.append((nx, nz))
    cutoff = [(x, z) for z in range(MAP_SIZE) for x in range(MAP_SIZE) if walk_b[z][x] and (x, z) not in C]
    print(f"Seed {s}: cutoff={len(cutoff)} ({cutoff[:5]}), rounds={ms['rounds']}, cuts={sorted(ms['cuts'])}, diff_count={len(diff_tiles)}")

print("\n=== AC 40 FIXED INPUTS ===")
ac40 = [
    ((59, 7, 1024, 20, 458), (20, 31, 10, 41)),
    ((71, 19, 1024, 20, 854), (28, 31, 48, 79)),
    ((28, 0, 1024, 20, 1023), (0, 20, 0, 20)),
    ((52, 0, 1024, 20, 1023), (16, 31, 0, 31)),
    ((60, 8, 1024, 20, 350), (21, 31, 0, 31)),
    ((60, 8, 512, 12, 1023), (10, 22, 32, 54)),
    ((70, 18, 1024, 31, 1023), (28, 31, 65, 96)),
    ((60, 8, 1024, 20, 750), (21, 31, 38, 69)),
]
for (dv, L, inl, h0v, mmv), exp in ac40:
    lift = (((max(0, dv - FOOT_START) * FOOT_LIFT) // (R_V - FOOT_START)) * inl) // 1024
    base = min(VALLEY_MAX_HEIGHT, h0v + lift)
    mt = (max(0, mmv - MOUNT_THRESHOLD) * MOUNT_AMP * inl) // ((1023 - MOUNT_THRESHOLD) * 1024) if L > 0 else 0
    Tv = base + mt
    got = (lift, base, mt, Tv)
    print(f"AC40 {(dv, L, inl, h0v, mmv)} -> {got} (exp {exp}) {'OK' if got == exp else 'MISMATCH!'}")

print("\n=== NODE CHANCE TABLE ===")
biomes = [
    ('temperate', 100, 100, 100, [563, 205, 184, 225, 6, 6]),
    ('steppe', 25, 100, 100, [140, 205, 184, 225, 1, 6]),
    ('desert', 0, 20, 150, [0, 307, 276, 45, 0, 1]),
    ('mountain', 15, 10, 250, [84, 512, 460, 22, 0, 0]),
]
def used(c, pct):
    return min(1024, (c * pct) // 100)
for bname, pt, pb, pr, exp in biomes:
    got = [used(563, pt), used(205, pr), used(184, pr), used(225, pb), used(6, pt), used(6, pb)]
    print(f"{bname}: {got} (exp {exp}) {'OK' if got == exp else 'MISMATCH!'}")

print("\n=== AC 33 96x16 FIXTURE ===")
W, Hsz = 96, 16
T33 = [[96 if 20 <= x <= 75 else 20 for x in range(W)] for z in range(Hsz)]
k33 = [['land']*W for _ in range(Hsz)]
# Note: in AC 33, what is pad_level? Start tile (0,0), target 20, no pad lift above 16?
# Let's check M directly (since T >= 20 everywhere and pad_level <= 16, Lo <= 16 < 20, so H = M)
H33 = step_limiter(T33, k33, 0, 0, 16, R=8, W=W, H_size=Hsz)
peak_cols = sorted({x for x in range(W) for z in range(Hsz) if H33[z][x] >= 72})
peak_count = sum(1 for x in range(W) for z in range(Hsz) if H33[z][x] >= 72)
print(f"AC33 peaks before repair: count={peak_count} (exp 352), cols={peak_cols[0]}..{peak_cols[-1]} (exp 37..58)")

print("\n=== COLUMN HEIGHT EXAMPLE ===")
cx = 16
ax = 2 * cx + 1 - 16
i0 = max(0, min(127, ax // 32))
fx = ax - 32 * (ax // 32)
ch = ((10 * (32 - fx) + 14 * fx) * 32 + 512) // 1024
print(f"cx=16: ax={ax}, i0={i0}, fx={fx}, ch={ch} (expected 12)")
