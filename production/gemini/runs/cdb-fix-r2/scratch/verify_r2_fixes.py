"""Verify all AC 27 and AC 28 boundary/rejection fixtures for content-database.md r2."""

# Milestone 1 defaults
M1 = {
    # Terrain rules (k)
    "UPHILL_PCT_PER_CUBE": 15,
    "DOWNHILL_PCT_PER_CUBE": 5,
    "DOWNHILL_MAX_PCT": 30,
    "MIN_COST_PCT": 50,
    "MAX_COST_PCT": 400,
    "MIN_RATE_PCT": 10,
    "MAX_RATE_PCT": 300,
    "T_BASE": 480,
    "LAT_RANGE": 300,
    "T_NOISE_AMP": 150,
    "H_BASE": 420,
    "H_NOISE_AMP": 300,
    "LAPSE_START": 16,
    "LAPSE_PER_CUBE": 6,
    "WATER_REACH": 24,
    "WATER_BONUS_MAX": 300,
    "SNOW_TEMP": 300,
    "ARCTIC_TEMP": 100,
    "START_BIOME_RADIUS": 40,
    "START_BIOME_BLEND": 12,
    # Map generation (l)
    "MAP_SIZE": 128,
    "RIVER_CENTRE_CUBES": 1184,
    "RIVER_WANDER_CUBES": 160,
    "RIVER_HALF_WIDTH_CUBES": 80,
    "RIVER_WIDTH_VARIATION_CUBES": 32,
    "SHALLOW_BAND": 2,
    "FORD_HALF_LENGTH": 3,
    "LAND_MIN": 9,
    "HILL_AMPLITUDE": 23,
    "INLAND_RAMP": 24,
    "HEIGHT_MAX": 96,
    "MOUNT_AMP": 65,
    "MOUNT_THRESHOLD": 350,
    "MOUNT_P": 24,
    "FOOT_START": 28,
    "FOOT_LIFT": 16,
    "PAD_FLAT_RADIUS": 8,
    "PAD_BLEND_END": 15,
    "PAD_LEVEL_MAX": 16,
    "START_RIVER_GAP": 19,
    "START_CLEAR_RADIUS": 7,
    "LANE_SPACING": 8,
    "FOREST_THRESHOLD": 512,
    "TREE_CHANCE": 563,
    "BUSH_CHANCE": 225,
    "FOREST_EDGE_WIDTH": 72,
    "ROCK_SLOPE_MIN": 2,
    "ROCK_SLOPE_CHANCE": 205,
    "OUTCROP_THRESHOLD": 614,
    "ROCK_OUTCROP_CHANCE": 184,
    "STRAY_CHANCE": 12,
    "NEAR_RADIUS": 20,
    "AREA_RADIUS": 32,
    "AREA_MIN_tree": 30,
    "AREA_MIN_rock": 6,
    "AREA_MIN_bush": 45,
    "NEAR_MIN_tree": 4,
    "NEAR_MIN_rock": 1,
    "NEAR_MIN_bush": 3,
}

DIVISORS = [
    "WATER_REACH",
    "START_BIOME_BLEND",
    "MIN_COST_PCT",
    "MAX_COST_PCT",
    "MIN_RATE_PCT",
    "MAX_RATE_PCT",
    "INLAND_RAMP",
    "MOUNT_P",
]


def check_all(overrides):
    d = dict(M1)
    d.update(overrides)
    failures = []

    # Generic whole / non-negative / ceiling
    for k, v in d.items():
        if not isinstance(v, int):
            failures.append(f"GENERIC_INT({k})")
            continue
        if v < 0:
            failures.append(f"GENERIC_NEG({k})")
        if v > 2_147_483_647:
            failures.append(f"GENERIC_CEIL({k})")

    # Divisors >= 1
    for k in DIVISORS:
        if isinstance(d[k], int) and d[k] < 1:
            failures.append(f"ADD_DIVISOR({k})")

    R_V = d["START_BIOME_RADIUS"] + d["START_BIOME_BLEND"]
    rv_limit = d["MAP_SIZE"] - 1 - (d["MAP_SIZE"] // 2) - 8

    # V7 / W14
    if d["START_BIOME_RADIUS"] < d["AREA_RADIUS"]:
        failures.append("V7/W14")
    # V8 / W13
    if R_V > rv_limit:
        failures.append(f"V8/W13(R_V={R_V}>limit={rv_limit})")
    # V9
    min_start_temp = (
        d["T_BASE"]
        - d["T_NOISE_AMP"]
        - max(0, 31 - d["LAPSE_START"]) * d["LAPSE_PER_CUBE"]
    )
    if min_start_temp < d["ARCTIC_TEMP"]:
        failures.append(f"V9(min_temp={min_start_temp}<{d['ARCTIC_TEMP']})")
    # V12
    if d["SNOW_TEMP"] <= d["ARCTIC_TEMP"]:
        failures.append("V12")

    # W1
    ref = {"tree": 9, "rock": 2, "bush": 14}
    for k, r in ref.items():
        if d[f"AREA_MIN_{k}"] < 3 * r:
            failures.append(f"W1({k})")
    # W2
    for k in ref:
        if d[f"NEAR_MIN_{k}"] < 0 or d[f"NEAR_MIN_{k}"] > d[f"AREA_MIN_{k}"]:
            failures.append(f"W2({k})")
    # W3
    if not (d["NEAR_RADIUS"] < d["AREA_RADIUS"]):
        failures.append("W3")
    # W4
    for k in [
        "TREE_CHANCE",
        "BUSH_CHANCE",
        "ROCK_SLOPE_CHANCE",
        "ROCK_OUTCROP_CHANCE",
        "STRAY_CHANCE",
    ]:
        if d[k] > 1024:
            failures.append(f"W4({k})")
    # W6
    if not (4 <= d["LANE_SPACING"] <= 16):
        failures.append("W6")
    # W7
    if d["HILL_AMPLITUDE"] > 23:
        failures.append("W7")
    # W8
    if d["HEIGHT_MAX"] < 72:
        failures.append("W8")
    # W9
    if d["MOUNT_AMP"] > d["HEIGHT_MAX"] - 31:
        failures.append("W9")
    # W10
    if not (0 <= d["MOUNT_THRESHOLD"] <= 1022):
        failures.append("W10")
    # W11
    if d["FOOT_START"] < d["PAD_BLEND_END"] or not (d["FOOT_START"] < R_V):
        failures.append("W11")

    # W15
    nb_lo = (
        d["RIVER_CENTRE_CUBES"]
        - d["RIVER_WANDER_CUBES"]
        - (
            d["RIVER_HALF_WIDTH_CUBES"]
            + (511 * d["RIVER_WIDTH_VARIATION_CUBES"]) // 512
        )
    )
    nb_hi = (
        d["RIVER_CENTRE_CUBES"]
        + (511 * d["RIVER_WANDER_CUBES"]) // 512
        - (d["RIVER_HALF_WIDTH_CUBES"] - d["RIVER_WIDTH_VARIATION_CUBES"])
    )
    sz_lo = nb_lo // 16 - d["START_RIVER_GAP"]
    sz_hi = nb_hi // 16 - d["START_RIVER_GAP"]
    sx = d["MAP_SIZE"] // 2
    if (
        sz_lo - d["PAD_BLEND_END"] < 0
        or sz_hi + d["PAD_BLEND_END"] > d["MAP_SIZE"] - 1
        or sx - d["PAD_BLEND_END"] < 0
        or sx + d["PAD_BLEND_END"] > d["MAP_SIZE"] - 1
    ):
        failures.append(
            f"W15(sz={sz_lo}..{sz_hi},ring={sz_lo - d['PAD_BLEND_END']}..{sz_hi + d['PAD_BLEND_END']})"
        )

    # W17
    B = (
        (29 * d["RIVER_WANDER_CUBES"]) // 512
        + 1
        + (40 * d["RIVER_WIDTH_VARIATION_CUBES"]) // 512
        + 1
    )
    G_min = (
        16 * d["START_RIVER_GAP"] - (16 + B) * d["PAD_FLAT_RADIUS"] - 8
    )
    m = (G_min + 15) // 16
    if m < 1:
        failures.append(f"W17_m(B={B},G_min={G_min},m={m})")
    if d["PAD_LEVEL_MAX"] > 4 + 3 * m:
        failures.append(
            f"W17_pad(B={B},G_min={G_min},m={m},lim={4 + 3 * m},pad={d['PAD_LEVEL_MAX']})"
        )
    if B > 16 * d["SHALLOW_BAND"]:
        failures.append(
            f"W17_bank(B={B},lim={16 * d['SHALLOW_BAND']})"
        )

    return failures, {"B": B, "G_min": G_min, "m": m, "sz_lo": sz_lo, "sz_hi": sz_hi}


tests = [
    ("M1 baseline", {}),
    ("W8 isolated (HEIGHT_MAX 71, MOUNT_AMP 40)", {"HEIGHT_MAX": 71, "MOUNT_AMP": 40}),
    ("W8+W9 old (HEIGHT_MAX 71)", {"HEIGHT_MAX": 71}),
    ("W8 accept boundary (HEIGHT_MAX 72, MOUNT_AMP 41)", {"HEIGHT_MAX": 72, "MOUNT_AMP": 41}),
    ("W17 pad branch (RIVER_WANDER 240, PAD_LEVEL_MAX 16)", {"RIVER_WANDER_CUBES": 240, "PAD_LEVEL_MAX": 16}),
    ("W17 m<1 isolated (START_RIVER_GAP 15, PAD_LEVEL_MAX 4)", {"START_RIVER_GAP": 15, "PAD_LEVEL_MAX": 4}),
    ("W17 m=1 accept boundary (START_RIVER_GAP 16, PAD_LEVEL_MAX 7)", {"START_RIVER_GAP": 16, "PAD_LEVEL_MAX": 7}),
    ("W17 B>16*SHALLOW_BAND isolated (SHALLOW_BAND 1, RIVER_WANDER 240, PAD_LEVEL_MAX 10)", {"SHALLOW_BAND": 1, "RIVER_WANDER_CUBES": 240, "PAD_LEVEL_MAX": 10}),
    ("W17 B<=16*SHALLOW_BAND accept boundary (SHALLOW_BAND 1, RIVER_WANDER 224, PAD_LEVEL_MAX 10)", {"SHALLOW_BAND": 1, "RIVER_WANDER_CUBES": 224, "PAD_LEVEL_MAX": 10}),
    ("W15 reject (RIVER_CENTRE_CUBES 814)", {"RIVER_CENTRE_CUBES": 814}),
    ("W15 accept (RIVER_CENTRE_CUBES 815)", {"RIVER_CENTRE_CUBES": 815}),
    ("V8/W13 reject MAP_SIZE 96", {"MAP_SIZE": 96, "START_BIOME_RADIUS": 32, "START_BIOME_BLEND": 8}),
    ("V8/W13 accept MAP_SIZE 96", {"MAP_SIZE": 96, "START_BIOME_RADIUS": 32, "START_BIOME_BLEND": 7}),
    ("V8/W13 accept MAP_SIZE 256", {"MAP_SIZE": 256, "START_BIOME_RADIUS": 40, "START_BIOME_BLEND": 20}),
]

for name, ov in tests:
    fails, info = check_all(ov)
    print(f"{name}:")
    print(f"  failures = {fails}")
    print(f"  info     = {info}")
