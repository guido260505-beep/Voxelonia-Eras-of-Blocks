import math
import re

with open(r"C:\Dev\voxelonia\design\gdd\terrain-biomes-modifiers.md", "r", encoding="utf-8") as f:
    text = f.read()
lines = text.splitlines()

print("=== 1. PALETTE & STALE 16-BASE / BASE 12 SCAN ===")
for i, line in enumerate(lines, 1):
    if re.search(r'\b(palette|base\s*1[2567]|0 to 15|0 to 17|16\s*[x×]\s*8|18\s*[x×]\s*8|128\s*colour|144\s*colour|24485A|4F7F86|deep_water|deep water|plum)\b', line, re.I):
        print(f"L{i}: {line[:180]}")

print("\n=== 2. SECTIONS PRESENT ===")
for i, line in enumerate(lines, 1):
    if line.startswith("#"):
        print(f"L{i}: {line}")

print("\n=== 3. FORMULA & FIXTURE CHECKS ===")
# Constants / Defaults
T_BASE = 480
LAT_RANGE = 300
MAP_SIZE = 128
T_NOISE_AMP = 150
LAPSE_START = 16
LAPSE_PER_CUBE = 6
H_BASE = 420
H_NOISE_AMP = 300
WATER_REACH = 24
WATER_BONUS_MAX = 300
SNOW_TEMP = 300
ARCTIC_TEMP = 100
START_BIOME_RADIUS = 40
START_BIOME_BLEND = 12
UPHILL_PCT_PER_CUBE = 15
DOWNHILL_PCT_PER_CUBE = 5
DOWNHILL_MAX_PCT = 30
MIN_COST_PCT = 50
MAX_COST_PCT = 400
MIN_RATE_PCT = 10
MAX_RATE_PCT = 300

def clamp(v, lo, hi):
    return max(lo, min(hi, v))

def band_for_height(h):
    bands = [("lowland", 0), ("hills", 16), ("highland", 32), ("mountain", 48), ("peak", 72)]
    res = None
    for name, mh in bands:
        if mh <= h:
            res = name
    return res

def temperature_at(tz, h, noise_t, t_base=T_BASE, lat_range=LAT_RANGE, map_size=MAP_SIZE, t_noise_amp=T_NOISE_AMP, lapse_start=LAPSE_START, lapse_per_cube=LAPSE_PER_CUBE):
    warmth = (tz * lat_range) // (map_size - 1)
    noise_t_term = ((noise_t - 512) * t_noise_amp) // 512
    lapse = max(0, h - lapse_start) * lapse_per_cube
    return clamp(t_base + warmth + noise_t_term - lapse, 0, 1023)

def humidity_at(noise_h, d):
    noise_h_term = ((noise_h - 512) * H_NOISE_AMP) // 512
    water_bonus = (max(0, WATER_REACH - d) * WATER_BONUS_MAX) // WATER_REACH
    return clamp(H_BASE + noise_h_term + water_bonus, 0, 1023)

def biome_for_climate(temp, hum, band):
    if band in ("mountain", "peak"):
        return "mountain"
    t_idx = 0 if temp < 256 else (1 if temp < 512 else (2 if temp < 768 else 3))
    h_idx = 0 if hum < 341 else (1 if hum < 683 else 2)
    table = [
        ["steppe", "temperate", "temperate"],
        ["steppe", "temperate", "temperate"],
        ["steppe", "temperate", "temperate"],
        ["desert", "steppe", "temperate"],
    ]
    return table[t_idx][h_idx]

def start_area_biome(dist, r, climate_biome):
    if climate_biome == "mountain":
        return "mountain"
    if dist <= START_BIOME_RADIUS:
        return "temperate"
    if dist < START_BIOME_RADIUS + START_BIOME_BLEND:
        thr = 1024 - ((dist - START_BIOME_RADIUS) * 1024) // START_BIOME_BLEND
        return "temperate" if r < thr else climate_biome
    return climate_biome

BAND_ORDER = ["lowland", "hills", "highland", "mountain", "peak"]
BIOME_GROUND = {"temperate": "grass", "steppe": "steppe", "desert": "sand", "mountain": "rock"}

def ground_type_for(biome, band, temp):
    if (BAND_ORDER.index(band) >= BAND_ORDER.index("highland") and temp < SNOW_TEMP) or temp < ARCTIC_TEMP:
        return "snow"
    if biome == "mountain":
        return "rock"
    return BIOME_GROUND[biome]

TERRAIN_MOVE_MOD = {"grass": 0, "steppe": 0, "sand": 25, "earth": -10, "rock": 30, "snow": 70, "shallow_water": 40, "deep_water": 0}
BAND_GATHER_MOD = {"lowland": 0, "hills": 0, "highland": -10, "mountain": -25, "peak": 0}

def slope_mod(delta):
    if delta > 0:
        return UPHILL_PCT_PER_CUBE * delta
    if delta < 0:
        return -min(DOWNHILL_PCT_PER_CUBE * abs(delta), DOWNHILL_MAX_PCT)
    return 0

def move_cost_pct_from(terrain_id, delta):
    return clamp(100 + TERRAIN_MOVE_MOD[terrain_id] + slope_mod(delta), MIN_COST_PCT, MAX_COST_PCT)

def effective_speed(speed, cost):
    return clamp((speed * 100) // cost, 1, 255)

def rate_pct(terrain_mod, band_mod):
    return clamp(100 + terrain_mod + band_mod, MIN_RATE_PCT, MAX_RATE_PCT)

def rate_to_ticks(base_ticks, rate):
    assert rate >= 1
    return max(1, (base_ticks * 100 + rate - 1) // rate)

# Check AC 1
ac1_in = [0, 15, 16, 31, 32, 47, 48, 71, 72, 200]
ac1_exp = ["lowland", "lowland", "hills", "hills", "highland", "highland", "mountain", "mountain", "peak", "peak"]
assert [band_for_height(h) for h in ac1_in] == ac1_exp, "AC1 fail"
assert band_for_height(40) == "highland"
print("AC 1 & band example: OK")

# Check Temperature examples & AC 2
assert temperature_at(127, 4, 1023) == 929, temperature_at(127, 4, 1023)
assert temperature_at(64, 40, 612) == 516
assert temperature_at(64, 60, 612) == 396
assert temperature_at(64, 72, 612) == 324
assert temperature_at(0, 31, 0) == 240
assert temperature_at(0, 72, 0) == 0  # raw: 480 - 150 - 336 = -6 -> 0
# Ground type example: h=60, warmth=151, noise_t_term=0 (i.e. tz=64, noise_t=512)
assert temperature_at(64, 60, 512) == 367
assert ground_type_for("mountain", "mountain", 367) == "rock"
assert temperature_at(64, 72, 512) == 295
assert ground_type_for("mountain", "peak", 295) == "snow"
# Cold band reachability
assert temperature_at(0, 16, 0) == 330
assert temperature_at(0, 28, 0) == 258
assert temperature_at(0, 29, 0) == 252
assert temperature_at(0, 16, 0, t_base=406) == 256
assert temperature_at(0, 16, 0, t_base=405) == 255
print("Temperature & AC 2 & Ground type examples: OK")

# Check Humidity & AC 3
assert humidity_at(1023, 0) == 1019
assert humidity_at(0, 24) == 120
assert humidity_at(612, 6) == 703
assert humidity_at(612, 24) == 478
assert humidity_at(612, 40) == 478
print("Humidity & AC 3: OK")

# Check Climate table & AC 4
assert biome_for_climate(516, 703, "highland") == "temperate"
assert biome_for_climate(800, 200, "lowland") == "desert"
assert biome_for_climate(800, 200, "mountain") == "mountain"
print("Climate table & AC 4: OK")

# Check Start area & AC 5 / AC 25
for d, exp_thr in [(41, 939), (46, 512), (51, 86)]:
    thr = 1024 - ((d - 40) * 1024) // 12
    assert thr == exp_thr, (d, thr, exp_thr)
print(f"Percentages: 939/1024 = {939/1024*100:.2f}%, 86/1024 = {86/1024*100:.2f}%")
ac25_cases = [
    ((40, 1023, "steppe"), "temperate"),
    ((41, 938, "desert"), "temperate"),
    ((41, 939, "desert"), "desert"),
    ((51, 85, "steppe"), "temperate"),
    ((51, 86, "steppe"), "steppe"),
    ((52, 0, "desert"), "desert"),
    ((10, 0, "mountain"), "mountain"),
]
for args, exp in ac25_cases:
    assert start_area_biome(*args) == exp, (args, start_area_biome(*args), exp)
print("Start area & AC 25: OK")

# Check AC 6
ac6_cases = [
    (("mountain", "peak", 245), "snow"),
    (("mountain", "mountain", 317), "rock"),
    (("temperate", "lowland", 90), "snow"),
    (("desert", "lowland", 800), "sand"),
]
for args, exp in ac6_cases:
    assert ground_type_for(*args) == exp
print("AC 6: OK")

# Check Step cost, Effective speed, AC 7, 8, 9, 22a, 24
assert move_cost_pct_from("earth", -3) == 75
assert effective_speed(27, 75) == 36
assert move_cost_pct_from("grass", 3) == 145
assert effective_speed(27, 145) == 18
assert round(18 * 10 / 256, 2) == 0.70
assert move_cost_pct_from("grass", -3) == 85
assert effective_speed(27, 85) == 31
assert round(31 * 10 / 256, 2) == 1.21
assert move_cost_pct_from("snow", 3) == 215
assert effective_speed(27, 215) == 12
assert round(12 * 10 / 256, 2) == 0.47
assert move_cost_pct_from("earth", 0) == 90
assert effective_speed(27, 90) == 30
assert effective_speed(200, 50) == 255
assert effective_speed(1, 400) == 1
assert effective_speed(27, 100) == 27
assert move_cost_pct_from("deep_water", 0) == 100
assert move_cost_pct_from("deep_water", 3) == 145
assert move_cost_pct_from("deep_water", -3) == 85
# AC 9 clamps
assert clamp(100 - 50 - 15, 50, 400) == 50
assert clamp(100 + 300 + 45, 50, 400) == 400
print("Step cost, Effective speed, AC 7, 8, 9, 22a, 24: OK")

# Check Gather ticks & AC 10
assert rate_to_ticks(8, rate_pct(0, BAND_GATHER_MOD["lowland"])) == 8
assert rate_to_ticks(8, rate_pct(0, BAND_GATHER_MOD["highland"])) == 9
assert rate_to_ticks(8, rate_pct(0, BAND_GATHER_MOD["mountain"])) == 11
assert rate_to_ticks(8, 10) == 80
assert rate_to_ticks(8, 75) == 11
assert rate_to_ticks(8, 100) == 8
assert rate_to_ticks(1, 300) == 1
assert rate_to_ticks(8, rate_pct(-50, -50)) == 80
assert rate_to_ticks(8, rate_pct(150, 150)) == 3
print("Gather ticks & AC 10: OK")

# Check R3 geometry & V8 & V9
print("\n=== 4. R3 GEOMETRY, V8, V9 CHECKS ===")
for ms, exp_v8 in [(128, 55), (96, 39), (256, 119)]:
    v8 = ms - 1 - ms // 2 - 8
    assert v8 == exp_v8, (ms, v8, exp_v8)
print("V8 limits (128->55, 96->39, 256->119): OK")

for R in (52, 55):
    w = 64 - R
    e = 63 - R
    s_min = 127 - 61 - R
    s_max = 127 - 38 - R
    n_max = 61 - R
    print(f"R={R}: west={w} (max h={31+3*w}), east={e} (max h={31+3*e}), south={s_min}..{s_max}, north(z0=61)={n_max} (max h={31+3*n_max})")
    # Corners at z0=61
    L_sw = (64 - R) + (127 - 61 - R)
    L_se = (63 - R) + (127 - 61 - R)
    L_nw = (64 - R) + max(0, 61 - R)
    L_ne = (63 - R) + max(0, 61 - R)
    print(f"  Corners at z0=61: SW={L_sw}, SE={L_se}, NW={L_nw} (max h={31+3*L_nw}), NE={L_ne}")
    # Min z0 for NW and NE peaks (L >= 14)
    nw_z0 = next((z0 for z0 in range(38, 62) if (64 - R) + max(0, z0 - R) >= 14), None)
    ne_z0 = next((z0 for z0 in range(38, 62) if (63 - R) + max(0, z0 - R) >= 14), None)
    s_z0_max = max((z0 for z0 in range(38, 62) if 127 - z0 - R >= 14), default=None)
    print(f"  Peak z0 thresholds: NW from z0={nw_z0}, NE from z0={ne_z0}, South direct up to z0={s_z0_max}")

# V9 examples in Tuning Knobs
def v9_min(t_base, t_noise, lapse_start, lapse_per_cube):
    return t_base - t_noise - max(0, 31 - lapse_start) * lapse_per_cube

assert v9_min(480, 150, 16, 6) == 240
assert v9_min(300, 150, 16, 6) == 60
assert v9_min(340, 150, 16, 6) == 100
assert v9_min(480, 250, 16, 6) == 140
assert v9_min(480, 150, 0, 6) == 144
assert v9_min(480, 150, 16, 10) == 180
assert v9_min(480, 150, 0, 10) == 20
assert v9_min(480, 250, 0, 10) == -80
print("V9 examples: OK")

# Check V9 / snow invariant edge case with ARCTIC_TEMP <= 1023
# What if ARCTIC_TEMP = 1023 and T_BASE - T_NOISE_AMP - lapse >= 1023?
# Then temperature_at = clamp(raw, 0, 1023) = 1023. Since snow needs temp < ARCTIC_TEMP (1023 < 1023 is False), no snow!
# What if ARCTIC_TEMP = 1024? Then raw >= 1024 passes V9, but clamp(raw, 0, 1023) = 1023 < 1024 -> SNOW!
print("V9 clamping analysis: ARCTIC_TEMP <= 1023 => temp >= ARCTIC_TEMP => no snow; ARCTIC_TEMP >= 1024 => clamp(1023) < ARCTIC_TEMP => snow!")
