"""Independent Python 3 implementation of the Voxelonia terrain generator.

Implemented strictly from:
- design/gdd/world-map-generation.md
- design/gdd/terrain-biomes-modifiers.md
"""

from collections import deque
import hashlib
import json
from pathlib import Path
import time

# ---------------------------------------------------------------------------
# Fixed constants & default tuning knobs (World & Map Generation)
# ---------------------------------------------------------------------------
MAP_SIZE = 128
WATER_LEVEL = 8
DEEP_BED = 4
SHALLOW_BED = 7
LAND_MIN = 9
MAX_TILE_STEP = 3
VALLEY_MAX_HEIGHT = 31
HEIGHT_MAX = 96

RIVER_CENTRE_CUBES = 1184
RIVER_WANDER_CUBES = 160
RIVER_HALF_WIDTH_CUBES = 80
RIVER_WIDTH_VARIATION_CUBES = 32
SHALLOW_BAND = 2
FORD_HALF_LENGTH = 3
FORD_MIN = MAP_SIZE // 4
FORD_MAX = 3 * MAP_SIZE // 4 - 1

INLAND_RAMP = 14
HILL_AMPLITUDE = 23
FOOT_START = 28
FOOT_LIFT = 16
MOUNT_P = 24
MOUNT_THRESHOLD = 350
MOUNT_AMP = 65

START_RIVER_GAP = 19
PAD_FLAT_RADIUS = 8
PAD_BLEND_END = 15
PAD_LEVEL_MAX = 16

# Salts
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

# ---------------------------------------------------------------------------
# Default tuning knobs & Milestone 1 tables (Terrain, Biomes & Modifiers)
# ---------------------------------------------------------------------------
T_BASE = 480
LAT_RANGE = 300
T_NOISE_AMP = 150
LAPSE_START = 16
LAPSE_PER_CUBE = 6
P_T = 40

H_BASE = 420
H_NOISE_AMP = 300
WATER_REACH = 24
WATER_BONUS_MAX = 300
P_H = 32

START_BIOME_RADIUS = 40
START_BIOME_BLEND = 12
R_V = START_BIOME_RADIUS + START_BIOME_BLEND

SNOW_TEMP = 300
ARCTIC_TEMP = 100

ALTITUDE_BANDS = (
    ("lowland", 0, True),
    ("hills", 16, True),
    ("highland", 32, True),
    ("mountain", 48, True),
    ("peak", 72, False),
)

PEAK_MIN = 72
WALK_TOP = PEAK_MIN - 1

BIOME_ORDINARY_GROUND = {
    "temperate": "grass",
    "steppe": "steppe",
    "desert": "sand",
    "mountain": "rock",
}

CLIMATE_TABLE = {
    # (temp_band, hum_band) -> biome
    ("cold", "dry"): "steppe",
    ("cold", "medium"): "temperate",
    ("cold", "wet"): "temperate",
    ("cool", "dry"): "steppe",
    ("cool", "medium"): "temperate",
    ("cool", "wet"): "temperate",
    ("warm", "dry"): "steppe",
    ("warm", "medium"): "temperate",
    ("warm", "wet"): "temperate",
    ("hot", "dry"): "desert",
    ("hot", "medium"): "steppe",
    ("hot", "wet"): "temperate",
}

M32 = 0xFFFFFFFF


def clamp(v: int, lo: int, hi: int) -> int:
    if v < lo:
        return lo
    if v > hi:
        return hi
    return v


# ---------------------------------------------------------------------------
# Hash & Value Noise
# ---------------------------------------------------------------------------
def fmix(h: int) -> int:
    h &= M32
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & M32
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & M32
    h ^= h >> 16
    return h


def hash32(seed: int, salt: int, a: int, b: int) -> int:
    h = fmix((seed & M32) ^ ((salt * 0x9E3779B1) & M32))
    h = fmix(h ^ (a & M32))
    h = fmix(h ^ (b & M32))
    return h


def corner(seed: int, salt: int, a: int, b: int) -> int:
    return hash32(seed, salt, a, b) >> 22


def smooth(t: int) -> int:
    return (t * t * (3072 - 2 * t)) >> 20


def vnoise(seed: int, P: int, salt: int, x: int, z: int) -> int:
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


def vnoise1(seed: int, P: int, salt: int, x: int) -> int:
    cx = x // P
    sx = smooth(((x % P) * 1024) // P)
    c00 = corner(seed, salt, cx, 0)
    c10 = corner(seed, salt, cx + 1, 0)
    return c00 + ((c10 - c00) * sx) // 1024


# ---------------------------------------------------------------------------
# Pure functions from Terrain, Biomes & Modifiers
# ---------------------------------------------------------------------------
def band_for_height(h: int) -> str:
    result = ALTITUDE_BANDS[0][0]
    for band_id, min_h, _walkable in ALTITUDE_BANDS:
        if min_h <= h:
            result = band_id
    return result


def temperature_at(tz: int, height: int, noise_t: int) -> int:
    warmth = (tz * LAT_RANGE) // (MAP_SIZE - 1)
    noise_t_term = ((noise_t - 512) * T_NOISE_AMP) // 512
    lapse = max(0, height - LAPSE_START) * LAPSE_PER_CUBE
    return clamp(T_BASE + warmth + noise_t_term - lapse, 0, 1023)


def humidity_at(noise_h: int, water_distance: int) -> int:
    noise_h_term = ((noise_h - 512) * H_NOISE_AMP) // 512
    water_bonus = (max(0, WATER_REACH - water_distance) * WATER_BONUS_MAX) // WATER_REACH
    return clamp(H_BASE + noise_h_term + water_bonus, 0, 1023)


def biome_for_climate(temperature: int, humidity: int, band: str) -> str:
    if band in ("mountain", "peak"):
        return "mountain"
    if temperature < 256:
        t_band = "cold"
    elif temperature < 512:
        t_band = "cool"
    elif temperature < 768:
        t_band = "warm"
    else:
        t_band = "hot"

    if humidity < 341:
        h_band = "dry"
    elif humidity < 683:
        h_band = "medium"
    else:
        h_band = "wet"

    return CLIMATE_TABLE[(t_band, h_band)]


def start_area_biome(dist: int, r: int, climate_biome: str) -> str:
    if climate_biome == "mountain":
        return "mountain"
    if dist <= START_BIOME_RADIUS:
        return "temperate"
    if dist < START_BIOME_RADIUS + START_BIOME_BLEND:
        threshold = 1024 - ((dist - START_BIOME_RADIUS) * 1024) // START_BIOME_BLEND
        if r < threshold:
            return "temperate"
        return climate_biome
    return climate_biome


def ground_type_for(biome: str, band: str, temperature: int) -> str:
    if (band in ("highland", "mountain", "peak") and temperature < SNOW_TEMP) or temperature < ARCTIC_TEMP:
        return "snow"
    if biome == "mountain":
        return "rock"
    return BIOME_ORDINARY_GROUND[biome]


# ---------------------------------------------------------------------------
# Step limiter & Peak repair
# ---------------------------------------------------------------------------
def run_step_limiter(
    T: list[list[int]],
    kind: list[list[str]],
    lo: list[list[int]],
) -> list[list[int]]:
    n = len(T)
    M = [[0] * n for _ in range(n)]

    # Forward pass (z increasing, x increasing)
    for z in range(n):
        row_M = M[z]
        row_T = T[z]
        prev_M = M[z - 1] if z > 0 else None
        for x in range(n):
            v = row_T[x]
            if prev_M is not None:
                nv = prev_M[x] + MAX_TILE_STEP
                if nv < v:
                    v = nv
            if x > 0:
                wv = row_M[x - 1] + MAX_TILE_STEP
                if wv < v:
                    v = wv
            row_M[x] = v

    # Backward pass (z decreasing, x decreasing)
    for z in range(n - 1, -1, -1):
        row_M = M[z]
        next_M = M[z + 1] if z < n - 1 else None
        for x in range(n - 1, -1, -1):
            v = row_M[x]
            if next_M is not None:
                sv = next_M[x] + MAX_TILE_STEP
                if sv < v:
                    v = sv
            if x < n - 1:
                ev = row_M[x + 1] + MAX_TILE_STEP
                if ev < v:
                    v = ev
            row_M[x] = v

    # Combine with lift under pad
    H = [[0] * n for _ in range(n)]
    for z in range(n):
        row_H = H[z]
        row_M = M[z]
        row_lo = lo[z]
        row_k = kind[z]
        for x in range(n):
            k = row_k[x]
            if k == "D":
                row_H[x] = DEEP_BED
            elif k == "S":
                row_H[x] = SHALLOW_BED
            else:
                mv = row_M[x]
                lv = row_lo[x]
                row_H[x] = mv if mv >= lv else lv
    return H


def peak_repair(
    T: list[list[int]],
    kind: list[list[str]],
    lo: list[list[int]],
    start_x: int,
    start_z: int,
) -> tuple[list[list[int]], list[tuple[int, int]]]:
    n = len(T)
    cuts: list[tuple[int, int]] = []
    cuts_set: set[tuple[int, int]] = set()
    # Neighbour order: north, west, east, south
    dirs = ((0, -1), (-1, 0), (1, 0), (0, 1))

    while True:
        if cuts:
            T_cur = [row[:] for row in T]
            for cx, cz in cuts:
                if T_cur[cz][cx] > WALK_TOP:
                    T_cur[cz][cx] = WALK_TOP
        else:
            T_cur = T

        H = run_step_limiter(T_cur, kind, lo)

        # Count walkable tiles and flood fill from start
        walkable = [[False] * n for _ in range(n)]
        total_walkable = 0
        for z in range(n):
            row_w = walkable[z]
            row_k = kind[z]
            row_H = H[z]
            for x in range(n):
                if row_k[x] != "D" and row_H[x] <= WALK_TOP:
                    row_w[x] = True
                    total_walkable += 1

        in_C = [[False] * n for _ in range(n)]
        in_C[start_z][start_x] = True
        q = deque([(start_x, start_z)])
        c_count = 1
        while q:
            ux, uz = q.popleft()
            for dx, dz in dirs:
                vx, vz = ux + dx, uz + dz
                if 0 <= vx < n and 0 <= vz < n and not in_C[vz][vx] and walkable[vz][vx]:
                    in_C[vz][vx] = True
                    c_count += 1
                    q.append((vx, vz))

        if c_count == total_walkable:
            return H, cuts

        # BFS from all tiles of C in scan order (z, then x), entering only unseen peak tiles
        seen = [[False] * n for _ in range(n)]
        parent: dict[tuple[int, int], tuple[int, int] | None] = {}
        bfs = deque()
        for z in range(n):
            row_c = in_C[z]
            row_s = seen[z]
            for x in range(n):
                if row_c[x]:
                    row_s[x] = True
                    bfs.append((x, z))

        found_peak: tuple[int, int] | None = None
        while bfs and found_peak is None:
            ux, uz = bfs.popleft()
            u_is_peak = not in_C[uz][ux]
            if u_is_peak:
                for dx, dz in dirs:
                    vx, vz = ux + dx, uz + dz
                    if 0 <= vx < n and 0 <= vz < n and walkable[vz][vx] and not in_C[vz][vx]:
                        found_peak = (ux, uz)
                        break
                if found_peak is not None:
                    break
            for dx, dz in dirs:
                vx, vz = ux + dx, uz + dz
                if 0 <= vx < n and 0 <= vz < n and not seen[vz][vx]:
                    if kind[vz][vx] != "D" and H[vz][vx] >= PEAK_MIN:
                        seen[vz][vx] = True
                        parent[(vx, vz)] = (ux, uz) if u_is_peak else None
                        bfs.append((vx, vz))

        assert found_peak is not None, "Peak repair failed to find cut path"
        cur: tuple[int, int] | None = found_peak
        while cur is not None:
            if cur not in cuts_set:
                cuts_set.add(cur)
                cuts.append(cur)
            cur = parent[cur]


# ---------------------------------------------------------------------------
# Exact Chebyshev water_distance (two-pass 8-neighbour chamfer)
# ---------------------------------------------------------------------------
def compute_water_distance(kind: list[list[str]]) -> list[list[int]]:
    n = len(kind)
    wd = [[0 if kind[z][x] != "L" else n for x in range(n)] for z in range(n)]

    # Forward pass (z increasing, x increasing)
    for z in range(n):
        row = wd[z]
        prev = wd[z - 1] if z > 0 else None
        for x in range(n):
            v = row[x]
            if v == 0:
                continue
            if prev is not None:
                c = prev[x] + 1
                if c < v:
                    v = c
                if x > 0:
                    c = prev[x - 1] + 1
                    if c < v:
                        v = c
                if x < n - 1:
                    c = prev[x + 1] + 1
                    if c < v:
                        v = c
            if x > 0:
                c = row[x - 1] + 1
                if c < v:
                    v = c
            row[x] = v

    # Backward pass (z decreasing, x decreasing)
    for z in range(n - 1, -1, -1):
        row = wd[z]
        nxt = wd[z + 1] if z < n - 1 else None
        for x in range(n - 1, -1, -1):
            v = row[x]
            if v == 0:
                continue
            if nxt is not None:
                c = nxt[x] + 1
                if c < v:
                    v = c
                if x < n - 1:
                    c = nxt[x + 1] + 1
                    if c < v:
                        v = c
                if x > 0:
                    c = nxt[x - 1] + 1
                    if c < v:
                        v = c
            if x < n - 1:
                c = row[x + 1] + 1
                if c < v:
                    v = c
            row[x] = v

    return wd


# ---------------------------------------------------------------------------
# Main generator
# ---------------------------------------------------------------------------
def generate_map(seed: int) -> dict:
    # 1. River centre, half-width, north bank, ford
    rc = [
        RIVER_CENTRE_CUBES + ((vnoise1(seed, 56, S_RIVER, tx) - 512) * RIVER_WANDER_CUBES) // 512
        for tx in range(MAP_SIZE)
    ]
    rw = [
        RIVER_HALF_WIDTH_CUBES + ((vnoise1(seed, 40, S_WIDTH, tx) - 512) * RIVER_WIDTH_VARIATION_CUBES) // 512
        for tx in range(MAP_SIZE)
    ]
    nb = [rc[tx] - rw[tx] for tx in range(MAP_SIZE)]
    ford_x = FORD_MIN + (hash32(seed, S_FORD, 0, 0) % (FORD_MAX - FORD_MIN + 1))

    # 2. Tile kinds (D, S, L) and distance d
    kind = [[""] * MAP_SIZE for _ in range(MAP_SIZE)]
    dist_river = [[0] * MAP_SIZE for _ in range(MAP_SIZE)]
    for tz in range(MAP_SIZE):
        centre_z = tz * 16 + 8
        row_k = kind[tz]
        row_d = dist_river[tz]
        for tx in range(MAP_SIZE):
            d = abs(centre_z - rc[tx])
            row_d[tx] = d
            if d <= rw[tx] - SHALLOW_BAND * 16:
                if abs(tx - ford_x) <= FORD_HALF_LENGTH:
                    row_k[tx] = "S"
                else:
                    row_k[tx] = "D"
            elif d <= rw[tx]:
                row_k[tx] = "S"
            else:
                row_k[tx] = "L"

    # 3. Start tile & pad level
    start_x = MAP_SIZE // 2
    start_z = nb[start_x] // 16 - START_RIVER_GAP

    def compute_h0_and_inland(tx: int, tz: int) -> tuple[int, int]:
        relief = (4 * vnoise(seed, 28, S_HILL_BIG, tx, tz) + vnoise(seed, 8, S_HILL_SMALL, tx, tz)) // 5
        e = (dist_river[tz][tx] - rw[tx]) // 16
        inland = smooth(min((e * 1024) // INLAND_RAMP, 1024))
        h0 = LAND_MIN + (relief * inland * HILL_AMPLITUDE) // 1048576
        return h0, inland

    h0_start, _ = compute_h0_and_inland(start_x, start_z)
    pad_level = min(PAD_LEVEL_MAX, max(LAND_MIN + 1, h0_start))

    # 4. Target heights T and lift cone Lo
    T = [[0] * MAP_SIZE for _ in range(MAP_SIZE)]
    lo = [[0] * MAP_SIZE for _ in range(MAP_SIZE)]
    foot_span = R_V - FOOT_START
    mt_denom = (1023 - MOUNT_THRESHOLD) * 1024
    blend_span = PAD_BLEND_END - PAD_FLAT_RADIUS

    for tz in range(MAP_SIZE):
        dz_abs = abs(tz - start_z)
        row_k = kind[tz]
        row_T = T[tz]
        row_lo = lo[tz]
        for tx in range(MAP_SIZE):
            dx_abs = abs(tx - start_x)
            row_lo[tx] = pad_level - 3 * (max(0, dx_abs - PAD_FLAT_RADIUS) + max(0, dz_abs - PAD_FLAT_RADIUS))

            k = row_k[tx]
            if k == "D":
                row_T[tx] = DEEP_BED
                continue
            if k == "S":
                row_T[tx] = SHALLOW_BED
                continue

            dist = dx_abs if dx_abs >= dz_abs else dz_abs
            if dist <= PAD_FLAT_RADIUS:
                row_T[tx] = pad_level
            elif dist < PAD_BLEND_END:
                h0, _ = compute_h0_and_inland(tx, tz)
                blend_s = smooth(((dist - PAD_FLAT_RADIUS) * 1024) // blend_span)
                row_T[tx] = pad_level + ((h0 - pad_level) * blend_s) // 1024
            else:
                h0, inland = compute_h0_and_inland(tx, tz)
                lift = (((max(0, dist - FOOT_START) * FOOT_LIFT) // foot_span) * inland) // 1024
                base = min(VALLEY_MAX_HEIGHT, h0 + lift)
                L = max(0, dx_abs - R_V) + max(0, dz_abs - R_V)
                if L > 0:
                    mm = (3 * vnoise(seed, MOUNT_P, S_MOUNT, tx, tz) + vnoise(seed, 8, S_RIDGE, tx, tz)) // 4
                    mt = (max(0, mm - MOUNT_THRESHOLD) * MOUNT_AMP * inland) // mt_denom
                else:
                    mt = 0
                row_T[tx] = base + mt

    # 5. Step limiter & peak repair
    height, cuts = peak_repair(T, kind, lo, start_x, start_z)

    # 6. Climate pipeline & ground types
    wd = compute_water_distance(kind)
    temperature = [[0] * MAP_SIZE for _ in range(MAP_SIZE)]
    humidity = [[0] * MAP_SIZE for _ in range(MAP_SIZE)]
    band = [[""] * MAP_SIZE for _ in range(MAP_SIZE)]
    biome = [[""] * MAP_SIZE for _ in range(MAP_SIZE)]
    terrain = [[""] * MAP_SIZE for _ in range(MAP_SIZE)]

    for tz in range(MAP_SIZE):
        dz_abs = abs(tz - start_z)
        for tx in range(MAP_SIZE):
            h = height[tz][tx]
            nt = vnoise(seed, P_T, S_TEMP, tx, tz)
            nh = vnoise(seed, P_H, S_HUM, tx, tz)
            temp = temperature_at(tz, h, nt)
            hum = humidity_at(nh, wd[tz][tx])
            b = band_for_height(h)

            temperature[tz][tx] = temp
            humidity[tz][tx] = hum
            band[tz][tx] = b

            k = kind[tz][tx]
            if k == "D":
                biome[tz][tx] = "none"
                terrain[tz][tx] = "deep_water"
            elif k == "S":
                biome[tz][tx] = "none"
                terrain[tz][tx] = "shallow_water"
            else:
                dx_abs = abs(tx - start_x)
                dist = dx_abs if dx_abs >= dz_abs else dz_abs
                r_b = hash32(seed, S_BIOME, tx, tz) >> 22
                cb = biome_for_climate(temp, hum, b)
                bm = start_area_biome(dist, r_b, cb)
                bg = ground_type_for(bm, b, temp)
                if bg in ("grass", "steppe", "sand") and (wd[tz][tx] <= 2 or dist <= PAD_FLAT_RADIUS):
                    tr = "earth"
                else:
                    tr = bg
                biome[tz][tx] = bm
                terrain[tz][tx] = tr

    return {
        "seed": seed,
        "start": [start_x, start_z],
        "ford_x": ford_x,
        "pad_level": pad_level,
        "rc": rc,
        "rw": rw,
        "kind": kind,
        "height": height,
        "terrain": terrain,
        "biome": biome,
        "band": band,
        "temperature": temperature,
        "humidity": humidity,
        "water_distance": wd,
        "cuts": cuts,
    }


def sha256_rows(rows: list[list]) -> str:
    text = "\n".join(",".join(str(v) for v in row) for row in rows)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def summarize_map(m: dict) -> dict:
    return {
        "seed": m["seed"],
        "start": m["start"],
        "ford_x": m["ford_x"],
        "pad_level": m["pad_level"],
        "sha256": {
            "rc_rw": sha256_rows([m["rc"], m["rw"]]),
            "kind": sha256_rows(m["kind"]),
            "height": sha256_rows(m["height"]),
            "terrain": sha256_rows(m["terrain"]),
            "biome": sha256_rows(m["biome"]),
            "band": sha256_rows(m["band"]),
        },
    }


def run_self_tests() -> None:
    # Golden hash32 values (World & Map Generation AC 24)
    assert hash32(12345, 3, 7, 9) == 1114497589
    assert hash32(0, 1, 0, 0) == 1906223210
    assert hash32(4294967295, 20, 127, 127) == 1802477517
    assert hash32(12345, 12, 7, 9) == 1019408021
    assert hash32(12345, 14, 7, 9) == 3042488086
    assert hash32(4294967295, 16, 127, 127) == 3269947859
    assert corner(12345, 3, 7, 9) == 265
    assert len({corner(12345, 3, a, 0) for a in range(1000)}) == 640

    # Pure Terrain functions (Terrain AC 1, 2, 3, 6, 25)
    assert [band_for_height(h) for h in (0, 15, 16, 31, 32, 47, 48, 71, 72, 200)] == [
        "lowland", "lowland", "hills", "hills", "highland",
        "highland", "mountain", "mountain", "peak", "peak",
    ]
    assert temperature_at(64, 40, 612) == 516
    assert temperature_at(64, 60, 612) == 396
    assert temperature_at(64, 72, 612) == 324
    assert humidity_at(612, 6) == 703
    assert humidity_at(612, 24) == 478
    assert humidity_at(612, 40) == 478
    assert ground_type_for("mountain", "peak", 245) == "snow"
    assert ground_type_for("mountain", "mountain", 317) == "rock"
    assert ground_type_for("temperate", "lowland", 90) == "snow"
    assert ground_type_for("desert", "lowland", 800) == "sand"
    assert start_area_biome(40, 1023, "steppe") == "temperate"
    assert start_area_biome(41, 938, "desert") == "temperate"
    assert start_area_biome(41, 939, "desert") == "desert"
    assert start_area_biome(51, 85, "steppe") == "temperate"
    assert start_area_biome(51, 86, "steppe") == "steppe"
    assert start_area_biome(52, 0, "desert") == "desert"
    assert start_area_biome(10, 0, "mountain") == "mountain"

    # Worked examples for seed 1 (World & Map Generation Formulas, AC 34, AC 40)
    m1 = generate_map(1)
    assert m1["start"] == [64, 56]
    assert m1["pad_level"] == 16
    assert m1["height"][100][5] == 41
    assert m1["height"][127][74] == 79
    assert m1["height"][66][84] == 9
    assert m1["water_distance"][66][84] == 2
    assert m1["temperature"][66][84] == 637
    assert m1["humidity"][66][84] == 521
    assert m1["biome"][66][84] == "temperate"
    assert m1["terrain"][66][84] == "earth"
    assert m1["height"][120][60] == 52
    assert m1["temperature"][120][60] == 459
    assert m1["biome"][120][60] == "mountain"
    assert m1["terrain"][120][60] == "rock"
    assert m1["temperature"][127][74] == 280
    assert m1["terrain"][127][74] == "snow"

    # Worked examples for peak repair (seeds 37 and 14, AC 33)
    m37 = generate_map(37)
    assert m37["cuts"] == [(3, 127)]
    assert m37["height"][127][3] == 71

    m14 = generate_map(14)
    assert set(m14["cuts"]) == {(1, 107), (2, 107), (3, 107), (4, 107), (1, 108)}
    for cx, cz in m14["cuts"]:
        assert m14["height"][cz][cx] == 71


def main() -> None:
    run_self_tests()

    seeds = [1, 2, 12345, 4294967295]
    results = []
    timings = []
    for s in seeds:
        t0 = time.perf_counter()
        m = generate_map(s)
        dt = time.perf_counter() - t0
        timings.append((s, dt))
        results.append(summarize_map(m))

    out_dir = Path(__file__).resolve().parent
    out_json = out_dir / "gemini-output.json"
    out_json.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")

    out_amb = out_dir / "gemini-ambiguities.txt"
    out_amb.write_text("", encoding="utf-8")

    for s, dt in timings:
        print(f"seed={s}: {dt * 1000:.1f} ms")
    print(f"average: {sum(dt for _, dt in timings) / len(timings) * 1000:.1f} ms/seed")


if __name__ == "__main__":
    main()
