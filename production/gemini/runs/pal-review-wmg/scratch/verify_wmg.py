import math

M = 0xFFFFFFFF

def floor_div(a, b):
    return a // b

def posmod(a, b):
    return a % b

def fmix(h):
    h &= M
    h ^= (h >> 16)
    h = (h * 0x85EBCA6B) & M
    h ^= (h >> 13)
    h = (h * 0xC2B2AE35) & M
    h ^= (h >> 16)
    return h

def hash32(seed, salt, a, b):
    h = fmix((seed ^ ((salt * 0x9E3779B1) & M)) & M)
    h = fmix((h ^ (a & M)) & M)
    h = fmix((h ^ (b & M)) & M)
    return h

def corner(seed, salt, a, b):
    return hash32(seed, salt, a, b) >> 22

def smooth(t):
    return (t * t * (3072 - 2 * t)) >> 20

def vnoise(seed, P, salt, x, z):
    cx = floor_div(x, P)
    cz = floor_div(z, P)
    sx = smooth(floor_div(posmod(x, P) * 1024, P))
    sz = smooth(floor_div(posmod(z, P) * 1024, P))
    c00 = corner(seed, salt, cx, cz)
    c10 = corner(seed, salt, cx + 1, cz)
    c01 = corner(seed, salt, cx, cz + 1)
    c11 = corner(seed, salt, cx + 1, cz + 1)
    top = c00 + floor_div((c10 - c00) * sx, 1024)
    bottom = c01 + floor_div((c11 - c01) * sx, 1024)
    return top + floor_div((bottom - top) * sz, 1024)

def vnoise1(seed, P, salt, x):
    cx = floor_div(x, P)
    sx = smooth(floor_div(posmod(x, P) * 1024, P))
    c00 = corner(seed, salt, cx, 0)
    c10 = corner(seed, salt, cx + 1, 0)
    return c00 + floor_div((c10 - c00) * sx, 1024)

print("=== 1. floor_div & posmod ===")
assert floor_div(-7, 2) == -4
assert floor_div(7, 2) == 3
assert posmod(-7, 2) == 1
assert floor_div(-1 * 160, 512) == -1
print("OK")

print("=== 2. hash32 golden values ===")
assert hash32(12345, 3, 7, 9) == 1114497589
assert corner(12345, 3, 7, 9) == 265
assert hash32(0, 1, 0, 0) == 1906223210
assert hash32(4294967295, 20, 127, 127) == 1802477517
assert hash32(12345, 12, 7, 9) == 1019408021
assert hash32(12345, 14, 7, 9) == 3042488086
assert hash32(4294967295, 16, 127, 127) == 3269947859
distinct_1000 = len({corner(12345, 3, a, 0) for a in range(1000)})
print(f"distinct_1000 = {distinct_1000} (expected 640)")
assert distinct_1000 == 640
print("OK")

print("=== 3. smooth & vnoise1 example ===")
assert smooth(0) == 0
assert smooth(1024) == 1024
assert all(smooth(t) <= smooth(t + 1) for t in range(1024))
sx_ex = smooth((12 * 1024) // 28)
assert (12 * 1024) // 28 == 438
assert sx_ex == 401
assert 300 + (400 * sx_ex) // 1024 == 456
print("OK")

print("=== 4. River & bank step bounds ===")
assert 1184 + ((-512) * 160) // 512 == 1024
assert 1184 + (511 * 160) // 512 == 1343
assert 80 + ((-512) * 32) // 512 == 48
assert 80 + (511 * 32) // 512 == 111
assert 1024 - 111 == 913
assert 1343 - 48 == 1295
assert (29 * 160) // 512 + 1 == 10
assert (40 * 32) // 512 + 1 == 3
# Tuning knobs wander 240 and 192:
for wander, exp_brc, exp_b, exp_g, exp_m in [(240, 14, 17, 32, 2), (192, 11, 14, 56, 4)]:
    brc = (29 * wander) // 512 + 1
    brw = 3
    B = brc + brw
    gmin = 16 * 19 - (16 + B) * 8 - 8
    m = (gmin + 15) // 16
    print(f"wander={wander}: B_rc={brc} (exp {exp_brc}), B={B} (exp {exp_b}), G_min={gmin} (exp {exp_g}), m={m} (exp {exp_m})")
# Check wander = 194 vs 195:
for w in [192, 193, 194, 195]:
    brc = (29 * w) // 512 + 1
    B = brc + 3
    gmin = 16 * 19 - (16 + B) * 8 - 8
    m = (gmin + 15) // 16
    print(f"  wander={w}: B_rc={brc}, B={B}, G_min={gmin}, m={m}, 4+3m={4+3*m}")
# Check PAD_FLAT_RADIUS formula at line 319: 16 * GAP > 29 * R + 56
# With B=13, PAD_LEVEL_MAX=16 => m >= 4 => (G_min + 15)//16 >= 4 => G_min >= 49 => 16*GAP - 29*R - 8 >= 49 => 16*GAP >= 29*R + 57 <=> 16*GAP > 29*R + 56
print("PAD_FLAT_RADIUS formula check: G_min >= 49 <=> 16*GAP - 29*R - 8 >= 49 <=> 16*GAP >= 29*R + 57 <=> 16*GAP > 29*R + 56 -> EXACT!")
print("OK")

print("=== 5. Land height & foothills/mountains AC 40 ===")
assert 9 + (600 * 512 * 23) // 1048576 == 15
assert 9 + (1023 * 1024 * 23) // 1048576 == 31
assert 9 + (1023 * 1024 * 24) // 1048576 == 32

def f_mount(dv, L, inland, h0, mm):
    FOOT_START, FOOT_LIFT, R_V = 28, 16, 52
    MOUNT_THRESHOLD, MOUNT_AMP, VALLEY_MAX_HEIGHT = 350, 65, 31
    lift = (((max(0, dv - FOOT_START) * FOOT_LIFT) // (R_V - FOOT_START)) * inland) // 1024
    base = min(VALLEY_MAX_HEIGHT, h0 + lift)
    mt = (max(0, mm - MOUNT_THRESHOLD) * MOUNT_AMP * inland) // ((1023 - MOUNT_THRESHOLD) * 1024) if L > 0 else 0
    return lift, base, mt, base + mt

ac40_cases = [
    ((59, 7, 1024, 20, 458), (20, 31, 10, 41)),
    ((71, 19, 1024, 20, 854), (28, 31, 48, 79)),
    ((28, 0, 1024, 20, 1023), (0, 20, 0, 20)),
    ((52, 0, 1024, 20, 1023), (16, 31, 0, 31)),
    ((60, 8, 1024, 20, 350), (21, 31, 0, 31)),
    ((60, 8, 512, 12, 1023), (10, 22, 32, 54)),
    ((70, 18, 1024, 31, 1023), (28, 31, 65, 96)),
    ((60, 8, 1024, 20, 750), (21, 31, 38, 69)),
]
for inp, exp in ac40_cases:
    got = f_mount(*inp)
    assert got == exp, f"AC40 mismatch for {inp}: got {got}, exp {exp}"
print("AC 40 fixed fixtures OK")

print("=== 6. Ground column height example ===")
ax = 2 * 16 + 1 - 16
assert ax == 17
i0 = ax // 32
fx = ax - 32 * i0
assert i0 == 0 and fx == 17
col_h = ((10 * 15 + 14 * 17) * 32 + 512) // 1024
assert col_h == 12
print("OK")

print("=== 7. Node placement chance table ===")
def used(c, pct):
    return min(1024, (c * pct) // 100)

expected_table = {
    "temperate": ((100, 100, 100), (563, 205, 184, 225, 6, 6)),
    "steppe":    ((25, 100, 100),  (140, 205, 184, 225, 1, 6)),
    "desert":    ((0, 20, 150),    (0, 307, 276, 45, 0, 1)),
    "mountain":  ((15, 10, 250),   (84, 512, 460, 22, 0, 0)),
}
for bname, ((pt, pb, pr), exp) in expected_table.items():
    got = (used(563, pt), used(205, pr), used(184, pr), used(225, pb), used(6, pt), used(6, pb))
    assert got == exp, f"Chance table mismatch for {bname}: got {got}, exp {exp}"
assert used(563, 400) == 1024
print("OK")

print("=== 8. Full map build for seeds 1, 14, 37 ===")
from collections import deque

def step_limiter(T, kind, sx, sz, pad_level, R=8, W=128, H_sz=128):
    M_arr = [[T[z][x] for x in range(W)] for z in range(H_sz)]
    for z in range(H_sz):
        for x in range(W):
            v = M_arr[z][x]
            if z > 0 and M_arr[z-1][x] + 3 < v: v = M_arr[z-1][x] + 3
            if x > 0 and M_arr[z][x-1] + 3 < v: v = M_arr[z][x-1] + 3
            M_arr[z][x] = v
    for z in range(H_sz - 1, -1, -1):
        for x in range(W - 1, -1, -1):
            v = M_arr[z][x]
            if z + 1 < H_sz and M_arr[z+1][x] + 3 < v: v = M_arr[z+1][x] + 3
            if x + 1 < W and M_arr[z][x+1] + 3 < v: v = M_arr[z][x+1] + 3
            M_arr[z][x] = v
    H = [[0]*W for _ in range(H_sz)]
    for z in range(H_sz):
        for x in range(W):
            if kind[z][x] != "land":
                H[z][x] = T[z][x]
            else:
                if sx is not None:
                    lo = pad_level - 3 * (max(0, abs(x - sx) - R) + max(0, abs(z - sz) - R))
                else:
                    lo = -9999
                H[z][x] = max(M_arr[z][x], lo)
    return H

def peak_repair(T, kind, sx, sz, pad_level, R=8, W=128, H_sz=128, peak_min=72):
    walk_top = peak_min - 1
    cuts = set()
    rounds = 0
    H_init = None
    while True:
        Tp = [[min(T[z][x], walk_top) if (x, z) in cuts else T[z][x] for x in range(W)] for z in range(H_sz)]
        H = step_limiter(Tp, kind, sx, sz, pad_level, R, W, H_sz)
        if H_init is None:
            H_init = H
        def is_walk(x, z):
            return kind[z][x] != "deep_water" and H[z][x] <= walk_top
        # Flood fill from (sx, sz)
        C = set()
        q = deque([(sx, sz)])
        C.add((sx, sz))
        while q:
            x, z = q.popleft()
            for dx, dz in [(0,-1),(-1,0),(1,0),(0,1)]:
                nx, nz = x+dx, z+dz
                if 0 <= nx < W and 0 <= nz < H_sz and (nx, nz) not in C and is_walk(nx, nz):
                    C.add((nx, nz))
                    q.append((nx, nz))
        total_walk = sum(1 for z in range(H_sz) for x in range(W) if is_walk(x, z))
        if len(C) == total_walk:
            return H_init, H, rounds, cuts, total_walk - len(C)
        # BFS over peak tiles
        parent = {}
        seen = set()
        q = deque()
        for z in range(H_sz):
            for x in range(W):
                if (x, z) in C:
                    q.append((x, z))
                    seen.add((x, z))
        found = None
        while q and found is None:
            x, z = q.popleft()
            for dx, dz in [(0,-1),(-1,0),(1,0),(0,1)]:
                nx, nz = x+dx, z+dz
                if 0 <= nx < W and 0 <= nz < H_sz:
                    if (x, z) not in C and is_walk(nx, nz) and (nx, nz) not in C:
                        found = (x, z)
                        break
                    if (nx, nz) not in seen and kind[nz][nx] == "land" and H[nz][nx] >= peak_min:
                        seen.add((nx, nz))
                        parent[(nx, nz)] = (x, z)
                        q.append((nx, nz))
        # Trace cut path
        cur = found
        while cur not in C:
            cuts.add(cur)
            cur = parent[cur]
        rounds += 1

def build_terrain(seed):
    MAP_SIZE = 128
    rc = [1184 + ((vnoise1(seed, 56, 3, x) - 512) * 160) // 512 for x in range(MAP_SIZE)]
    rw = [80 + ((vnoise1(seed, 40, 4, x) - 512) * 32) // 512 for x in range(MAP_SIZE)]
    nb = [rc[x] - rw[x] for x in range(MAP_SIZE)]
    ford_x = 32 + hash32(seed, 5, 0, 0) % (95 - 32 + 1)
    kind = [["land"]*MAP_SIZE for _ in range(MAP_SIZE)]
    d_arr = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            d = abs(z * 16 + 8 - rc[x])
            d_arr[z][x] = d
            if d <= rw[x] - 32:
                k = "shallow_water" if abs(x - ford_x) <= 3 else "deep_water"
            elif d <= rw[x]:
                k = "shallow_water"
            else:
                k = "land"
            kind[z][x] = k
    sx = 64
    sz = nb[64] // 16 - 19
    h0 = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    inland_arr = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            if kind[z][x] == "land":
                rel = (4 * vnoise(seed, 28, 1, x, z) + vnoise(seed, 8, 2, x, z)) // 5
                e = (d_arr[z][x] - rw[x]) // 16
                inl = smooth(min((e * 1024) // 14, 1024))
                inland_arr[z][x] = inl
                h0[z][x] = 9 + (rel * inl * 23) // 1048576
    pad_level = min(16, max(10, h0[sz][sx]))
    T = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    mm_arr = [[0]*MAP_SIZE for _ in range(MAP_SIZE)]
    for z in range(MAP_SIZE):
        for x in range(MAP_SIZE):
            if kind[z][x] == "deep_water": T[z][x] = 4
            elif kind[z][x] == "shallow_water": T[z][x] = 7
            else:
                dist = max(abs(x - sx), abs(z - sz))
                if dist <= 8:
                    T[z][x] = pad_level
                elif dist < 15:
                    T[z][x] = pad_level + ((h0[z][x] - pad_level) * smooth(((dist - 8) * 1024) // 7)) // 1024
                else:
                    L = max(0, abs(x - sx) - 52) + max(0, abs(z - sz) - 52)
                    mm = (3 * vnoise(seed, 24, 15, x, z) + vnoise(seed, 8, 16, x, z)) // 4
                    mm_arr[z][x] = mm
                    _, _, _, t_val = f_mount(dist, L, inland_arr[z][x], h0[z][x], mm)
                    T[z][x] = t_val
    H_init, H, rounds, cuts, _ = peak_repair(T, kind, sx, sz, pad_level)
    return {
        "nb": nb, "sx": sx, "sz": sz, "h0": h0, "inland": inland_arr,
        "pad_level": pad_level, "T": T, "mm": mm_arr, "H_init": H_init,
        "H": H, "rounds": rounds, "cuts": cuts, "kind": kind
    }

m1 = build_terrain(1)
print(f"Seed 1: nb[64]={m1['nb'][64]}, start=({m1['sx']},{m1['sz']}), h0(start)={m1['h0'][m1['sz']][m1['sx']]}, pad_level={m1['pad_level']}")
assert m1["nb"][64] == 1207 and (m1["sx"], m1["sz"]) == (64, 56) and m1["h0"][56][64] == 20 and m1["pad_level"] == 16
print(f"Seed 1 (5,100): inland={m1['inland'][100][5]}, h0={m1['h0'][100][5]}, mm={m1['mm'][100][5]}, T={m1['T'][100][5]}, H={m1['H'][100][5]}")
assert (m1['inland'][100][5], m1['h0'][100][5], m1['mm'][100][5], m1['T'][100][5], m1['H'][100][5]) == (1024, 20, 458, 41, 41)
print(f"Seed 1 (74,127): mm={m1['mm'][127][74]}, T={m1['T'][127][74]}, H={m1['H'][127][74]}")
assert (m1['mm'][127][74], m1['T'][127][74], m1['H'][127][74]) == (854, 79, 79)

# Seed 1 climate examples:
# water_distance
wd = [[0 if m1["kind"][z][x] != "land" else 128 for x in range(128)] for z in range(128)]
for z in range(128):
    for x in range(128):
        for dx, dz in [(0,-1),(-1,0),(-1,-1),(1,-1)]:
            nx, nz = x+dx, z+dz
            if 0 <= nx < 128 and 0 <= nz < 128 and wd[nz][nx] + 1 < wd[z][x]:
                wd[z][x] = wd[nz][nx] + 1
for z in range(127, -1, -1):
    for x in range(127, -1, -1):
        for dx, dz in [(0,1),(1,0),(1,1),(-1,1)]:
            nx, nz = x+dx, z+dz
            if 0 <= nx < 128 and 0 <= nz < 128 and wd[nz][nx] + 1 < wd[z][x]:
                wd[z][x] = wd[nz][nx] + 1

def temp_at(tz, h, nt):
    w = (tz * 300) // 127
    n = ((nt - 512) * 150) // 512
    l = max(0, h - 16) * 6
    return max(0, min(1023, 480 + w + n - l))

def hum_at(nh, d):
    n = ((nh - 512) * 300) // 512
    wb = (max(0, 24 - d) * 300) // 24
    return max(0, min(1023, 420 + n + wb))

for (tx, tz) in [(84, 66), (60, 120), (74, 127)]:
    H_v = m1["H"][tz][tx]
    nt = vnoise(1, 40, 12, tx, tz)
    nh = vnoise(1, 32, 13, tx, tz)
    d_w = wd[tz][tx]
    t_v = temp_at(tz, H_v, nt)
    h_v = hum_at(nh, d_w)
    print(f"Seed 1 ({tx},{tz}): H={H_v}, nt={nt}, nh={nh}, wd={d_w}, temp={t_v}, hum={h_v}")

# Seed 37 & 14 peak repair:
for s in [37, 14]:
    ms = build_terrain(s)
    diff_tiles = [(x, z, ms["H_init"][z][x], ms["H"][z][x]) for z in range(128) for x in range(128) if ms["H_init"][z][x] != ms["H"][z][x]]
    print(f"Seed {s}: rounds={ms['rounds']}, cuts={sorted(ms['cuts'])}, diff_count={len(diff_tiles)}")
    if s == 37:
        assert ms["rounds"] == 1 and ms["cuts"] == {(3, 127)} and len(diff_tiles) == 1
    if s == 14:
        assert ms["rounds"] == 1 and sorted(ms["cuts"]) == [(1,107),(1,108),(2,107),(3,107),(4,107)] and len(diff_tiles) == 6

# AC 33 96x16 fixture:
T_fix = [[96 if 20 <= x <= 75 else 20 for x in range(96)] for _ in range(16)]
kind_fix = [["land"]*96 for _ in range(16)]
H_init_f, H_f, rounds_f, cuts_f, _ = peak_repair(T_fix, kind_fix, 0, 0, 20, R=0, W=96, H_sz=16)
peak_cols = sorted({x for z in range(16) for x in range(96) if H_init_f[z][x] >= 72})
peak_cnt = sum(1 for z in range(16) for x in range(96) if H_init_f[z][x] >= 72)
print(f"AC 33 fixture: peak_cols={peak_cols[0]}..{peak_cols[-1]}, peak_cnt={peak_cnt}, rounds={rounds_f}, len(cuts)={len(cuts_f)}, cuts_rows={sorted({z for x,z in cuts_f})}")
assert peak_cols == list(range(37, 59)) and peak_cnt == 352 and rounds_f == 1 and len(cuts_f) == 22 and {z for x,z in cuts_f} == {0}
print("ALL CHECKS PASSED!")
