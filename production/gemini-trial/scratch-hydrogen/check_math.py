import math

# 1. Speed display formula
TICK_HZ = 10
SUB = 256
for speed in [1, 27, 255]:
    tps = speed * TICK_HZ / SUB
    print(f"speed={speed} -> tiles_per_second={tps:.6f} (rounded 2dp: {tps:.2f})")

# 2. Stone Age balance reasoning & net node counts
# Start: 5 villagers, 50 wood, 0 stone, 50 food
# Chief's hut: housing 5, cost 0, 1 build tick
# Hut: housing 3, cost 30 wood, 150 build ticks
# Stockpile: cost 20 wood, 80 build ticks
# Gatherers' camp: cost 40 wood + 10 stone, 200 build ticks
# Leaving Stone Age: 200 food, 200 wood, 100 stone, 15 villagers, 2 gatherers' camps
huts_needed = math.ceil((15 - 5) / 3)
print(f"huts_needed = {huts_needed}")
wood_huts = huts_needed * 30
wood_camps = 2 * 40
wood_era = 200
gross_wood = wood_huts + wood_camps + wood_era
net_wood = gross_wood - 50
nodes_wood_gross = math.ceil(gross_wood / 40)
nodes_wood_net = math.ceil(net_wood / 40)

stone_camps = 2 * 10
stone_era = 100
gross_stone = stone_camps + stone_era
net_stone = gross_stone - 0
nodes_stone_gross = math.ceil(gross_stone / 60)
nodes_stone_net = math.ceil(net_stone / 60)

food_births = (15 - 5) * 20
food_era = 200
gross_food = food_births + food_era
net_food = gross_food - 50
nodes_food_gross = math.ceil(gross_food / 25)
nodes_food_net = math.ceil(net_food / 25)

print(f"Wood: gross={gross_wood}, net={net_wood}, nodes_gross={nodes_wood_gross}, nodes_net={nodes_wood_net}, 3x={3*nodes_wood_net}")
print(f"Stone: gross={gross_stone}, net={net_stone}, nodes_gross={nodes_stone_gross}, nodes_net={nodes_stone_net}, 3x={3*nodes_stone_net}")
print(f"Food: gross={gross_food}, net={net_food}, nodes_gross={nodes_food_gross}, nodes_net={nodes_food_net}, 3x={3*nodes_food_net}")

# 3. Derived times
print(f"Hut: 150/10 = {150/10}s, Stockpile: 80/10 = {80/10}s, Camp: 200/10 = {200/10}s, Birth: 300/10 = {300/10}s")
print(f"Gather: 8 ticks/unit -> {10/8} units/s, carry 5 -> {5*8/10}s to fill a load")
print(f"Fir 40 / carry 5 = {40/5} loads")

# 4. V9: T_BASE - T_NOISE_AMP - max(0, 31 - LAPSE_START) * LAPSE_PER_CUBE >= ARCTIC_TEMP
v9 = 480 - 150 - max(0, 31 - 16) * 6
print(f"V9 lowest start-area temp = {v9} (ARCTIC_TEMP = 100)")

# 5. W17: G_min = 16 * 19 - (16 + 13) * 8 - 8 = 64, m = (64 + 15) // 16 = 4
g_min = 16 * 19 - (16 + 13) * 8 - 8
m = (g_min + 15) // 16
print(f"W17: G_min={g_min}, m={m}, 4 + 3*m = {4 + 3*m}")
