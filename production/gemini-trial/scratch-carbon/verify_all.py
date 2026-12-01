import math
import re
from pathlib import Path

print("=== 1. SPEED DISPLAY FORMULA ===")
TICK_HZ = 10
SUB = 256
for s in [1, 27, 255]:
    tps = s * TICK_HZ / SUB
    print(f"speed={s}: exact={tps:.8f}, rounded_2dp={tps:.2f}, rounded_3dp={tps:.3f}")

# AC 12 says:
# GIVEN speeds 1, 27 and 255, WHEN tiles_per_second is computed, THEN the results are 0.04, 1.05 and 9.96 (within 0.005).
for s, expected in [(1, 0.04), (27, 1.05), (255, 9.96)]:
    tps = s * TICK_HZ / SUB
    diff = abs(tps - expected)
    print(f"AC 12 check s={s}: tps={tps:.8f}, expected={expected}, diff={diff:.8f}, within 0.005? {diff <= 0.005}")

print("\n=== 2. VILLAGER DERIVED RATES & M1 DATA SET ===")
# Villager: speed 27, carry 5, 8 ticks per unit, 1 build progress per tick, retarget radius 12 tiles
# Derived: 1.05 tiles/s, 1.25 units/s, 4 s to fill a load
units_per_sec = TICK_HZ / 8
fill_load_s = (5 * 8) / TICK_HZ
print(f"units/s = {units_per_sec}, fill_load_s = {fill_load_s}")
print(f"Hut: 150 / 10 = {150/10} s")
print(f"Stockpile: 80 / 10 = {80/10} s")
print(f"Gatherers' Camp: 200 / 10 = {200/10} s")
print(f"Fir loads: 40 / 5 = {40/5}")
print(f"Births: 300 / 10 = {300/10} s")

print("\n=== 3. STONE AGE EXIT BALANCE & W1 NET NODE COUNTS ===")
start_pop = 5
target_pop = 15
chief_hut_housing = 5
hut_housing = 3
huts_needed = math.ceil((target_pop - chief_hut_housing) / hut_housing)
total_housing = chief_hut_housing + huts_needed * hut_housing
hut_wood = huts_needed * 30
camps_needed = 2
camp_wood = camps_needed * 40
camp_stone = camps_needed * 10
births_needed = target_pop - start_pop
birth_food = births_needed * 20
birth_min_ticks = births_needed * 300
birth_min_minutes = (birth_min_ticks / TICK_HZ) / 60

gross_wood = 200 + hut_wood + camp_wood
gross_stone = 100 + camp_stone
gross_food = 200 + birth_food

print(f"huts_needed={huts_needed}, total_housing={total_housing}")
print(f"gross: wood={gross_wood}, stone={gross_stone}, food={gross_food}")
print(f"births_needed={births_needed}, min_ticks={birth_min_ticks}, min_minutes={birth_min_minutes}")

start_stock = {"wood": 50, "stone": 0, "food": 50}
node_units = {"wood": 40, "stone": 60, "food": 25}
for r, g in [("wood", gross_wood), ("stone", gross_stone), ("food", gross_food)]:
    net = g - start_stock[r]
    gross_nodes = math.ceil(g / node_units[r])
    net_nodes = math.ceil(net / node_units[r])
    area_min_req = 3 * net_nodes
    print(f"{r}: gross={g}, start={start_stock[r]}, net={net}, gross_nodes={gross_nodes} ({g/node_units[r]}), net_nodes={net_nodes} ({net/node_units[r]}), 3*net={area_min_req}")

print("\n=== 4. V1-V12 & W1-W17 M1 CHECKS & BOUNDARY FIXTURES ===")
MAP_SIZE = 128
START_BIOME_RADIUS = 40
START_BIOME_BLEND = 12
AREA_RADIUS = 32
NEAR_RADIUS = 20
R_V = START_BIOME_RADIUS + START_BIOME_BLEND
v8_limit = MAP_SIZE - 1 - 64 - 8
print(f"V7/W14: START_BIOME_RADIUS({START_BIOME_RADIUS}) >= AREA_RADIUS({AREA_RADIUS}) -> {START_BIOME_RADIUS >= AREA_RADIUS}")
print(f"V8/W13: R_V({R_V}) <= {v8_limit} -> {R_V <= v8_limit}")

T_BASE = 480
T_NOISE_AMP = 150
LAPSE_START = 16
LAPSE_PER_CUBE = 6
ARCTIC_TEMP = 100
SNOW_TEMP = 300
v9_val = T_BASE - T_NOISE_AMP - max(0, 31 - LAPSE_START) * LAPSE_PER_CUBE
print(f"V9: {v9_val} >= {ARCTIC_TEMP} -> {v9_val >= ARCTIC_TEMP}")
print(f"V9 boundary T_BASE=340: {340 - 150 - max(0, 31 - 16)*6}")
print(f"V9 rejected T_BASE=300: {300 - 150 - max(0, 31 - 16)*6}")

# W17 bank step B and pad clearance
def compute_bank_and_pad(RIVER_WANDER_CUBES=160, RIVER_WIDTH_VARIATION_CUBES=32,
                         START_RIVER_GAP=19, PAD_FLAT_RADIUS=8, PAD_LEVEL_MAX=16, SHALLOW_BAND=2):
    B_rc = (29 * RIVER_WANDER_CUBES) // 512 + 1
    B_rw = (40 * RIVER_WIDTH_VARIATION_CUBES) // 512 + 1
    B = B_rc + B_rw
    G_min = 16 * START_RIVER_GAP - (16 + B) * PAD_FLAT_RADIUS - 8
    m = (G_min + 15) // 16  # floor_div in Python is //
    c1 = m >= 1
    c2 = PAD_LEVEL_MAX <= 4 + 3 * m
    c3 = B <= 16 * SHALLOW_BAND
    return B_rc, B_rw, B, G_min, m, c1, c2, c3

print("W17 default:", compute_bank_and_pad())
print("W17 AC27 fixture (RIVER_WANDER_CUBES=240, PAD_LEVEL_MAX=16):", compute_bank_and_pad(RIVER_WANDER_CUBES=240, PAD_LEVEL_MAX=16))
print("W17 START_RIVER_GAP=16:", compute_bank_and_pad(START_RIVER_GAP=16))
