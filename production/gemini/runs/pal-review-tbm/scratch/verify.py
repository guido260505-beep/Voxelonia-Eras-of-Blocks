import math

# R3 geometry checks
def check_r3():
    MAP_SIZE = 128
    sx = 64
    for R in (52, 55):
        west = sx - R
        east = (MAP_SIZE - 1 - sx) - R
        print(f"R={R}: west={west} (max h beside={31+3*west}), east={east} (max h beside={31+3*east})")
        south_min = 127 - 61 - R
        south_max = 127 - 38 - R
        print(f"  south width: {south_min} (z0=61) to {south_max} (z0=38)")
        north_61 = 61 - R
        print(f"  north width at z0=61: {north_61} (max h beside={31+3*north_61})")
        # Corners
        for z0 in (38, 52, 53, 54, 55, 58, 60, 61):
            L_sw = max(0, abs(0 - sx) - R) + max(0, abs(127 - z0) - R)
            L_se = max(0, abs(127 - sx) - R) + max(0, abs(127 - z0) - R)
            L_nw = max(0, abs(0 - sx) - R) + max(0, abs(0 - z0) - R)
            L_ne = max(0, abs(127 - sx) - R) + max(0, abs(0 - z0) - R)
            if z0 in (54, 55, 58, 60, 61):
                print(f"  z0={z0}: L_sw={L_sw}, L_se={L_se}, L_nw={L_nw} (h={31+3*L_nw}), L_ne={L_ne}")

check_r3()

# Altitude bands
bands = [("lowland", 0), ("hills", 16), ("highland", 32), ("mountain", 48), ("peak", 72)]
def band_for_height(h):
    res = None
    for name, mh in bands:
        if mh <= h:
            res = name
    return res

ac1_in = [0, 15, 16, 31, 32, 47, 48, 71, 72, 200]
ac1_out = [band_for_height(h) for h in ac1_in]
assert ac1_out == ["lowland", "lowland", "hills", "hills", "highland", "highland", "mountain", "mountain", "peak", "peak"]
assert band_for_height(40) == "highland"

# Temperature
def temperature_at(tz, h, noise_t, T_BASE=480, LAT_RANGE=300, MAP_SIZE=128, T_NOISE_AMP=150, LAPSE_START=16, LAPSE_PER_CUBE=6):
    warmth = (tz * LAT_RANGE) // (MAP_SIZE - 1)
    noise_t_term = ((noise_t - 512) * T_NOISE_AMP) // 512
    lapse = max(0, h - LAPSE_START) * LAPSE_PER_CUBE
    return max(0, min(1023, T_BASE + warmth + noise_t_term - lapse))

assert temperature_at(127, 16, 1023) == 929
assert temperature_at(64, 40, 612) == 516
assert temperature_at(64, 60, 612) == 396
assert temperature_at(64, 72, 612) == 324
assert temperature_at(0, 16, 0) == 330
assert temperature_at(0, 28, 0) == 258
assert temperature_at(0, 29, 0) == 252
assert temperature_at(0, 31, 0) == 240
assert temperature_at(64, 60, 512) == 367
assert temperature_at(64, 72, 512) == 295
assert temperature_at(0, 72, 0) == 0  # raw -6

# V9 checks
def v9_min(T_BASE=480, T_NOISE_AMP=150, LAPSE_START=16, LAPSE_PER_CUBE=6):
    return T_BASE - T_NOISE_AMP - max(0, 31 - LAPSE_START) * LAPSE_PER_CUBE

assert v9_min() == 240
assert v9_min(T_BASE=300) == 60
assert v9_min(T_BASE=340) == 100
assert v9_min(T_NOISE_AMP=250) == 140
assert v9_min(LAPSE_START=0) == 144
assert v9_min(LAPSE_PER_CUBE=10) == 180
assert v9_min(LAPSE_START=0, LAPSE_PER_CUBE=10) == 20
assert v9_min(T_NOISE_AMP=250, LAPSE_START=0, LAPSE_PER_CUBE=10) == -80

# Humidity
def humidity_at(noise_h, d, H_BASE=420, H_NOISE_AMP=300, WATER_REACH=24, WATER_BONUS_MAX=300):
    noise_h_term = ((noise_h - 512) * H_NOISE_AMP) // 512
    water_bonus = (max(0, WATER_REACH - d) * WATER_BONUS_MAX) // WATER_REACH
    return max(0, min(1023, H_BASE + noise_h_term + water_bonus))

assert humidity_at(1023, 0) == 1019
assert humidity_at(0, 24) == 120
assert humidity_at(612, 6) == 703
assert humidity_at(612, 24) == 478
assert humidity_at(612, 40) == 478

# Start area biome
def start_area_biome(dist, r, climate_biome, R=40, B=12):
    if climate_biome == "mountain":
        return "mountain"
    if dist <= R:
        return "temperate"
    if dist < R + B:
        thresh = 1024 - ((dist - R) * 1024) // B
        return "temperate" if r < thresh else climate_biome
    return climate_biome

assert 1024 - ((41 - 40) * 1024) // 12 == 939
assert round(939 / 1024 * 100, 1) == 91.7
assert 1024 - ((46 - 40) * 1024) // 12 == 512
assert 1024 - ((51 - 40) * 1024) // 12 == 86
assert round(86 / 1024 * 100, 1) == 8.4

assert start_area_biome(40, 1023, "steppe") == "temperate"
assert start_area_biome(41, 938, "desert") == "temperate"
assert start_area_biome(41, 939, "desert") == "desert"
assert start_area_biome(51, 85, "steppe") == "temperate"
assert start_area_biome(51, 86, "steppe") == "steppe"
assert start_area_biome(52, 0, "desert") == "desert"
assert start_area_biome(10, 0, "mountain") == "mountain"

# Move cost and effective speed
def slope_mod(delta, up=15, down=5, down_max=30):
    if delta > 0:
        return up * delta
    if delta < 0:
        return -min(down * abs(delta), down_max)
    return 0

def move_cost(t_mod, delta, lo=50, hi=400):
    return max(lo, min(hi, 100 + t_mod + slope_mod(delta)))

def eff_speed(speed, cost):
    return max(1, min(255, (speed * 100) // cost))

assert move_cost(-10, -3) == 75
assert eff_speed(27, 75) == 36
assert move_cost(0, 3) == 145
assert eff_speed(27, 145) == 18
assert round(18 * 10 / 256, 2) == 0.70
assert move_cost(0, -3) == 85
assert eff_speed(27, 85) == 31
assert round(31 * 10 / 256, 2) == 1.21
assert move_cost(70, 3) == 215
assert eff_speed(27, 215) == 12
assert round(12 * 10 / 256, 2) == 0.47
assert move_cost(-10, 0) == 90
assert eff_speed(27, 90) == 30
assert eff_speed(27, 100) == 27
assert eff_speed(200, 50) == 255
assert eff_speed(1, 400) == 1
assert move_cost(-50, -3) == 50
assert move_cost(300, 3) == 400
assert move_cost(0, 0) == 100
assert move_cost(0, 3) == 145
assert move_cost(0, -3) == 85

# Gather ticks
def rate_to_ticks(base_ticks, rate):
    assert rate >= 1
    return max(1, (base_ticks * 100 + rate - 1) // rate)

assert rate_to_ticks(8, 75) == 11
assert rate_to_ticks(8, 90) == 9
assert rate_to_ticks(8, 100) == 8
assert rate_to_ticks(8, 10) == 80
assert rate_to_ticks(1, 300) == 1
assert rate_to_ticks(8, 300) == 3

print("ALL ASSERTIONS PASSED!")
