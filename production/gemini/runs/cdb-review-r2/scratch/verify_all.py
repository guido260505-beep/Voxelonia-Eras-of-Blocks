import math

def floor_div(a: int, b: int) -> int:
    assert b > 0
    return a // b  # Python's // is already floor division towards -infinity!

print("=== 1. Speed display formula & AC 12 ===")
TICK_HZ = 10
SUB = 256
for s, expected in [(1, 0.04), (27, 1.05), (255, 9.96)]:
    tps = s * TICK_HZ / SUB
    diff = abs(tps - expected)
    print(f"speed={s}: exact={tps:.6f}, expected={expected}, diff={diff:.6f}, within_0.005={diff <= 0.005}")

print("\n=== 2. Derived times in M1 data set & AC 16 ===")
print("Hut:", 150 / TICK_HZ, "s (expected 15)")
print("Stockpile:", 80 / TICK_HZ, "s (expected 8)")
print("Gatherers' Camp:", 200 / TICK_HZ, "s (expected 20)")
print("Villager units/s:", 1 / (8 / TICK_HZ), "units/s (expected 1.25)")
print("Villager load fill:", (5 * 8) / TICK_HZ, "s (expected 4)")
print("Fir loads:", 40 / 5, "(expected 8)")
print("Birth interval:", 300 / TICK_HZ, "s (expected 30)")

print("\n=== 3. Balance reasoning (Stone Age exit) & AC 15 & AC 23 ===")
start_villagers = 5
need_pop = 15
chief_housing = 5
hut_housing = 3
hut_wood = 30
camp_wood = 40
camp_stone = 10
need_camps = 2
birth_food = 20
birth_ticks = 300
need_food = 200
need_wood = 200
need_stone = 100
start_wood = 50
start_stone = 0
start_food = 50

huts_needed = math.ceil((need_pop - chief_housing) / hut_housing)
total_housing = chief_housing + huts_needed * hut_housing
births_needed = need_pop - start_villagers
gross_wood = huts_needed * hut_wood + need_camps * camp_wood + need_wood
gross_stone = need_camps * camp_stone + need_stone
gross_food = births_needed * birth_food + need_food
min_birth_time_s = (births_needed * birth_ticks) / TICK_HZ

print(f"huts_needed={huts_needed} (housing={total_housing}), births_needed={births_needed}")
print(f"gross: wood={gross_wood}, stone={gross_stone}, food={gross_food}")
print(f"min birth time: {min_birth_time_s}s = {min_birth_time_s/60} min")

net_wood = gross_wood - start_wood
net_stone = gross_stone - start_stone
net_food = gross_food - start_food
nodes_gross = (math.ceil(gross_wood / 40), math.ceil(gross_stone / 60), math.ceil(gross_food / 25))
nodes_net = (math.ceil(net_wood / 40), math.ceil(net_stone / 60), math.ceil(net_food / 25))
print(f"net: wood={net_wood}, stone={net_stone}, food={net_food}")
print(f"nodes_gross={nodes_gross}, nodes_net={nodes_net}, 3x_net={tuple(3*x for x in nodes_net)}")

print("\n=== 4. V7..V12, W1..W17 on M1 defaults & AC 26, AC 27, AC 30 ===")
def check_v8_limit(map_size: int) -> int:
    return map_size - 1 - (map_size // 2) - 8

for ms in [18, 19, 20, 21, 96, 128, 256]:
    print(f"MAP_SIZE={ms}: V8 limit = {check_v8_limit(ms)}, FORD_MIN={ms//4}, FORD_MAX={3*ms//4 - 1}")

# V9 check
def v9_min_temp(T_BASE=480, T_NOISE_AMP=150, LAPSE_START=16, LAPSE_PER_CUBE=6):
    return T_BASE - T_NOISE_AMP - max(0, 31 - LAPSE_START) * LAPSE_PER_CUBE

print("V9 M1 default:", v9_min_temp(), ">= 100")
print("V9 T_BASE=340:", v9_min_temp(T_BASE=340), ">= 100")
print("V9 T_BASE=300:", v9_min_temp(T_BASE=300), ">= 100")

# W15 & W17 checks
def river_pad_stats(
    MAP_SIZE=128,
    RIVER_CENTRE_CUBES=1184,
    RIVER_WANDER_CUBES=160,
    RIVER_HALF_WIDTH_CUBES=80,
    RIVER_WIDTH_VARIATION_CUBES=32,
    SHALLOW_BAND=2,
    START_RIVER_GAP=19,
    PAD_FLAT_RADIUS=8,
    PAD_BLEND_END=15,
    PAD_LEVEL_MAX=16,
):
    B_rc = (29 * RIVER_WANDER_CUBES) // 512 + 1
    B_rw = (40 * RIVER_WIDTH_VARIATION_CUBES) // 512 + 1
    B = B_rc + B_rw
    G_min = 16 * START_RIVER_GAP - (16 + B) * PAD_FLAT_RADIUS - 8
    m = (G_min + 15) // 16
    nb_lo = RIVER_CENTRE_CUBES - RIVER_WANDER_CUBES - (RIVER_HALF_WIDTH_CUBES + (511 * RIVER_WIDTH_VARIATION_CUBES) // 512)
    nb_hi = RIVER_CENTRE_CUBES + (511 * RIVER_WANDER_CUBES) // 512 - (RIVER_HALF_WIDTH_CUBES - RIVER_WIDTH_VARIATION_CUBES)
    sz_lo = nb_lo // 16 - START_RIVER_GAP
    sz_hi = nb_hi // 16 - START_RIVER_GAP
    sx = MAP_SIZE // 2
    w15_ok = (
        sz_lo - PAD_BLEND_END >= 0
        and sz_hi + PAD_BLEND_END <= MAP_SIZE - 1
        and sx - PAD_BLEND_END >= 0
        and sx + PAD_BLEND_END <= MAP_SIZE - 1
    )
    w17_m = m >= 1
    w17_pad = PAD_LEVEL_MAX <= 4 + 3 * m
    w17_bank = B <= 16 * SHALLOW_BAND
    return {
        "B_rc": B_rc, "B_rw": B_rw, "B": B, "G_min": G_min, "m": m,
        "4+3m": 4 + 3 * m, "16*SB": 16 * SHALLOW_BAND,
        "nb_lo": nb_lo, "nb_hi": nb_hi, "sz_lo": sz_lo, "sz_hi": sz_hi,
        "ring_z": (sz_lo - PAD_BLEND_END, sz_hi + PAD_BLEND_END),
        "ring_x": (sx - PAD_BLEND_END, sx + PAD_BLEND_END),
        "w15_ok": w15_ok, "w17_m": w17_m, "w17_pad": w17_pad, "w17_bank": w17_bank,
        "all_ok": w15_ok and w17_m and w17_pad and w17_bank,
    }

print("\nM1 defaults:", river_pad_stats())
print("AC27 W15 reject RIVER_CENTRE_CUBES=814:", river_pad_stats(RIVER_CENTRE_CUBES=814))
print("AC27 W15 accept RIVER_CENTRE_CUBES=815:", river_pad_stats(RIVER_CENTRE_CUBES=815))
print("AC27 W17 pad reject WANDER=240, PAD_MAX=16:", river_pad_stats(RIVER_WANDER_CUBES=240, PAD_LEVEL_MAX=16))
print("AC27 W17 m>=1 reject GAP=15, PAD_MAX=4:", river_pad_stats(START_RIVER_GAP=15, PAD_LEVEL_MAX=4))
print("AC27 W17 m>=1 accept GAP=16, PAD_MAX=7:", river_pad_stats(START_RIVER_GAP=16, PAD_LEVEL_MAX=7))
print("AC27 W17 bank reject SB=1, WANDER=240, PAD_MAX=10:", river_pad_stats(SHALLOW_BAND=1, RIVER_WANDER_CUBES=240, PAD_LEVEL_MAX=10))
print("AC27 W17 bank accept SB=1, WANDER=224, PAD_MAX=10:", river_pad_stats(SHALLOW_BAND=1, RIVER_WANDER_CUBES=224, PAD_LEVEL_MAX=10))
print("AC27 MAP_SIZE=96 (other defaults!):", river_pad_stats(MAP_SIZE=96))
print("AC27 MAP_SIZE=256 (other defaults!):", river_pad_stats(MAP_SIZE=256))
