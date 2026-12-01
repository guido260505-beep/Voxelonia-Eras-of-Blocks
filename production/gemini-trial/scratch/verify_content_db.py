import math

print("=== 1. Speed display formula ===")
TICK_HZ = 10
SUB = 256
for s in [1, 27, 255]:
    tps = s * TICK_HZ / SUB
    print(f"speed={s}: {tps:.6f} (round 2dp: {tps:.2f}, round 3dp: {tps:.3f})")

print("\n=== 2. Milestone 1 derived times & balance ===")
# Hut: 30 wood, 150 build ticks, housing 3
# Stockpile: 20 wood, 80 build ticks
# Gatherers' Camp: 40 wood + 10 stone, 200 build ticks, 4 workers, radius 10
# Chief's Hut: 5x5, cost 0, 1 build tick, housing 5
# Villager: speed 27, carry 5, 8 ticks/unit, 1 build progress/tick, retarget 12
# Nodes: fir 40 wood, rock 60 stone, bush 25 food
# Births: 20 food every 300 ticks
# Start setup: 5 villagers, 50 wood, 0 stone, 50 food
# Stone Age exit: 200 food, 200 wood, 100 stone, 15 villagers, 2 gatherers' camps

print(f"Hut build time: {150/TICK_HZ} s")
print(f"Stockpile build time: {80/TICK_HZ} s")
print(f"Camp build time: {200/TICK_HZ} s")
print(f"Birth interval: {300/TICK_HZ} s")
print(f"Gather rate: {TICK_HZ/8} units/s")
print(f"Time to fill load (5 units * 8 ticks): {5*8/TICK_HZ} s")
print(f"Loads per fir (40 / 5): {40/5}")

huts_needed = math.ceil((15 - 5) / 3)
housing = 5 + huts_needed * 3
births_needed = 15 - 5
gross_wood = huts_needed * 30 + 2 * 40 + 200
gross_stone = 2 * 10 + 100
gross_food = births_needed * 20 + 200
print(f"Huts needed: {huts_needed}, housing: {housing}, births: {births_needed}")
print(f"Min birth time: {births_needed * 300 / TICK_HZ / 60} min ({births_needed * 300} ticks)")
print(f"Gross totals: wood={gross_wood}, stone={gross_stone}, food={gross_food}")

net_wood = gross_wood - 50
net_stone = gross_stone - 0
net_food = gross_food - 50
print(f"Net totals: wood={net_wood}, stone={net_stone}, food={net_food}")

nodes_gross = (math.ceil(gross_wood/40), math.ceil(gross_stone/60), math.ceil(gross_food/25))
nodes_net = (math.ceil(net_wood/40), math.ceil(net_stone/60), math.ceil(net_food/25))
area_min_req = tuple(3 * n for n in nodes_net)
print(f"Nodes gross: {nodes_gross}, exact: ({gross_wood/40}, {gross_stone/60}, {gross_food/25})")
print(f"Nodes net: {nodes_net}, exact: ({net_wood/40}, {net_stone/60}, {net_food/25})")
print(f"AREA_MIN required (3x net): {area_min_req}")

print("\n=== 3. Land & Map validations (M1 values) ===")
MAP_SIZE = 128
START_BIOME_RADIUS = 40
START_BIOME_BLEND = 12
AREA_RADIUS = 32
NEAR_RADIUS = 20
T_BASE = 480
T_NOISE_AMP = 150
LAPSE_START = 16
LAPSE_PER_CUBE = 6
ARCTIC_TEMP = 100
SNOW_TEMP = 300
HEIGHT_MAX = 96
MOUNT_AMP = 65
MOUNT_THRESHOLD = 350
HILL_AMPLITUDE = 23
LANE_SPACING = 8
FOOT_START = 28
PAD_BLEND_END = 15
PAD_FLAT_RADIUS = 8
PAD_LEVEL_MAX = 16
START_RIVER_GAP = 19
RIVER_WANDER_CUBES = 160
RIVER_WIDTH_VARIATION_CUBES = 32
SHALLOW_BAND = 2

R_V = START_BIOME_RADIUS + START_BIOME_BLEND
v8_limit = MAP_SIZE - 1 - 64 - 8
v9_min_t = T_BASE - T_NOISE_AMP - max(0, 31 - LAPSE_START) * LAPSE_PER_CUBE

# Bank step B
B_rc = (29 * RIVER_WANDER_CUBES) // 512 + 1
B_rw = (40 * RIVER_WIDTH_VARIATION_CUBES) // 512 + 1
B = B_rc + B_rw
G_min = 16 * START_RIVER_GAP - (16 + B) * PAD_FLAT_RADIUS - 8
m = (G_min + 15) // 16

print(f"V7: {START_BIOME_RADIUS} >= {AREA_RADIUS} -> {START_BIOME_RADIUS >= AREA_RADIUS}")
print(f"V8: R_V={R_V} <= {v8_limit} -> {R_V <= v8_limit}")
print(f"V9: min_t={v9_min_t} >= {ARCTIC_TEMP} -> {v9_min_t >= ARCTIC_TEMP}")
print(f"V12: {SNOW_TEMP} > {ARCTIC_TEMP} -> {SNOW_TEMP > ARCTIC_TEMP}")
print(f"W9: MOUNT_AMP={MOUNT_AMP} <= {HEIGHT_MAX - 31} -> {MOUNT_AMP <= HEIGHT_MAX - 31}")
print(f"W11: {PAD_BLEND_END} <= {FOOT_START} < {R_V} -> {PAD_BLEND_END <= FOOT_START < R_V}")
print(f"W17: B_rc={B_rc}, B_rw={B_rw}, B={B}, G_min={G_min}, m={m}, PAD_LEVEL_MAX={PAD_LEVEL_MAX} <= {4 + 3*m}, B <= {16*SHALLOW_BAND}")

print("\n=== 4. AC 26 & AC 27 boundary fixtures ===")
# AC 26 boundary: T_BASE 340
print(f"AC26 T_BASE=340: min_t = {340 - 150 - max(0, 31-16)*6} >= 100 -> {340 - 150 - 90 >= 100}")
# AC 26 boundary: START_BIOME_RADIUS 43, START_BIOME_BLEND 12
print(f"AC26 43+12 = {43+12} <= 55")
# AC 27 refusal: RIVER_WANDER_CUBES 240 with PAD_LEVEL_MAX 16
B_rc_240 = (29 * 240) // 512 + 1
B_240 = B_rc_240 + B_rw
G_min_240 = 16 * START_RIVER_GAP - (16 + B_240) * PAD_FLAT_RADIUS - 8
m_240 = (G_min_240 + 15) // 16
print(f"AC27 WANDER=240: B_rc={B_rc_240}, B={B_240}, G_min={G_min_240}, m={m_240}, 4+3*m={4+3*m_240}, PAD_LEVEL_MAX=16 <= {4+3*m_240} -> {16 <= 4+3*m_240}")
# AC 27 boundary: HEIGHT_MAX 72 with MOUNT_AMP 41
print(f"AC27 HEIGHT_MAX=72, MOUNT_AMP=41: 41 <= 72-31={72-31} -> {41 <= 72-31}")
# AC 27 boundary: FOOT_START 15 and 51 (with PAD_BLEND_END=15, R_V=52)
print(f"AC27 FOOT_START=15: 15 >= 15 and 15 < 52 -> {15 >= 15 and 15 < 52}")
print(f"AC27 FOOT_START=51: 51 >= 15 and 51 < 52 -> {51 >= 15 and 51 < 52}")
# AC 27 refusal: FOOT_START 14 and 52
print(f"AC27 FOOT_START=14: {14 >= 15 and 14 < 52}; FOOT_START=52: {52 >= 15 and 52 < 52}")
