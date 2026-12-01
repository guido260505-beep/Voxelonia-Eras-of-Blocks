import math
import copy

def floor_div(a, b):
    return a // b

def make_m1_db():
    return {
        "resources": [
            {"id": "wood", "name": "Wood"},
            {"id": "stone", "name": "Stone"},
            {"id": "food", "name": "Food"},
        ],
        "nodes": [
            {"id": "tree", "name": "Fir", "resource_id": "wood", "units": 40},
            {"id": "rock", "name": "Rock", "resource_id": "stone", "units": 60},
            {"id": "bush", "name": "Berry bush", "resource_id": "food", "units": 25},
        ],
        "buildings": [
            {"id": "chief_hut", "name": "Chief's Hut", "w": 5, "d": 5, "cost": {}, "build_ticks": 1, "housing": 5, "is_store": True, "max_workers": 0, "work_radius": 0, "buildable": False, "unlock_era": "stone"},
            {"id": "hut", "name": "Hut", "w": 4, "d": 4, "cost": {"wood": 30}, "build_ticks": 150, "housing": 3, "is_store": False, "max_workers": 0, "work_radius": 0, "buildable": True, "unlock_era": "stone"},
            {"id": "stockpile", "name": "Stockpile", "w": 2, "d": 2, "cost": {"wood": 20}, "build_ticks": 80, "housing": 0, "is_store": True, "max_workers": 0, "work_radius": 0, "buildable": True, "unlock_era": "stone"},
            {"id": "gatherers_camp", "name": "Gatherers' Camp", "w": 2, "d": 2, "cost": {"wood": 40, "stone": 10}, "build_ticks": 200, "housing": 0, "is_store": False, "max_workers": 4, "work_radius": 10, "buildable": True, "unlock_era": "stone"},
        ],
        "eras": [
            {"id": "stone", "name": "Stone Age", "req": {"stock": {"food": 200, "wood": 200, "stone": 100}, "pop": 15, "buildings": {"gatherers_camp": 2}}},
            {"id": "bronze", "name": "Bronze Age", "req": None},
            {"id": "iron", "name": "Iron Age", "req": None},
            {"id": "medieval", "name": "Medieval Age", "req": None},
            {"id": "industrial", "name": "Industrial Age", "req": None},
            {"id": "modern", "name": "Modern Age", "req": None},
        ],
        "villager": {"speed": 27, "carry": 5, "gather_ticks": 8, "build_progress": 1, "retarget_radius": 12, "birth_food": 20, "birth_ticks": 300},
        "start_setup": {"villagers": 5, "stock": {"wood": 50, "stone": 0, "food": 50}},
        "terrain_types": [
            {"id": "grass", "walkable": True, "buildable": True, "palette_base": 2, "modifiers": []},
            {"id": "steppe", "walkable": True, "buildable": True, "palette_base": 1, "modifiers": []},
            {"id": "sand", "walkable": True, "buildable": True, "palette_base": 0, "modifiers": [("move_cost", 25)]},
            {"id": "earth", "walkable": True, "buildable": True, "palette_base": 3, "modifiers": [("move_cost", -10)]},
            {"id": "rock", "walkable": True, "buildable": False, "palette_base": 4, "modifiers": [("move_cost", 30)]},
            {"id": "snow", "walkable": True, "buildable": False, "palette_base": 9, "modifiers": [("move_cost", 70)]},
            {"id": "shallow_water", "walkable": True, "buildable": False, "palette_base": 12, "modifiers": [("move_cost", 40)]},
            {"id": "deep_water", "walkable": False, "buildable": False, "palette_base": 17, "modifiers": []},
        ],
        "biomes": [
            {"id": "temperate", "ground": "grass", "growth": [("tree", 100), ("bush", 100), ("rock", 100)]},
            {"id": "steppe", "ground": "steppe", "growth": [("tree", 25), ("bush", 100), ("rock", 100)]},
            {"id": "desert", "ground": "sand", "growth": [("tree", 0), ("bush", 20), ("rock", 150)]},
            {"id": "mountain", "ground": "rock", "growth": [("tree", 15), ("bush", 10), ("rock", 250)]},
        ],
        "altitude_bands": [
            {"id": "lowland", "min_height": 0, "walkable": True, "modifiers": []},
            {"id": "hills", "min_height": 16, "walkable": True, "modifiers": [("defence", 10)]},
            {"id": "highland", "min_height": 32, "walkable": True, "modifiers": [("gather_rate", -10), ("defence", 20)]},
            {"id": "mountain", "min_height": 48, "walkable": True, "modifiers": [("gather_rate", -25), ("defence", 30)]},
            {"id": "peak", "min_height": 72, "walkable": False, "modifiers": []},
        ],
        "climate": {
            "temp": [256, 512, 768],
            "hum": [341, 683],
            "cells": [
                "steppe", "temperate", "temperate",
                "steppe", "temperate", "temperate",
                "steppe", "temperate", "temperate",
                "desert", "steppe", "temperate",
            ],
        },
        "terrain_rules": {
            "UPHILL_PCT_PER_CUBE": 15, "DOWNHILL_PCT_PER_CUBE": 5, "DOWNHILL_MAX_PCT": 30,
            "MIN_COST_PCT": 50, "MAX_COST_PCT": 400, "MIN_RATE_PCT": 10, "MAX_RATE_PCT": 300,
            "T_BASE": 480, "LAT_RANGE": 300, "T_NOISE_AMP": 150,
            "H_BASE": 420, "H_NOISE_AMP": 300, "LAPSE_START": 16, "LAPSE_PER_CUBE": 6,
            "WATER_REACH": 24, "WATER_BONUS_MAX": 300,
            "SNOW_TEMP": 300, "ARCTIC_TEMP": 100,
            "START_BIOME_RADIUS": 40, "START_BIOME_BLEND": 12,
        },
        "map_gen": {
            "MAP_SIZE": 128,
            "RIVER_CENTRE_CUBES": 1184, "RIVER_WANDER_CUBES": 160,
            "RIVER_HALF_WIDTH_CUBES": 80, "RIVER_WIDTH_VARIATION_CUBES": 32,
            "SHALLOW_BAND": 2, "FORD_HALF_LENGTH": 3,
            "LAND_MIN": 9, "HILL_AMPLITUDE": 23, "INLAND_RAMP": 14,
            "HEIGHT_MAX": 96, "MOUNT_AMP": 65, "MOUNT_THRESHOLD": 350, "MOUNT_P": 24,
            "FOOT_START": 28, "FOOT_LIFT": 16,
            "PAD_FLAT_RADIUS": 8, "PAD_BLEND_END": 15, "PAD_LEVEL_MAX": 16,
            "START_RIVER_GAP": 19, "START_CLEAR_RADIUS": 7,
            "LANE_SPACING": 8,
            "FOREST_THRESHOLD": 512, "TREE_CHANCE": 563, "BUSH_CHANCE": 225,
            "FOREST_EDGE_WIDTH": 72, "ROCK_SLOPE_MIN": 2, "ROCK_SLOPE_CHANCE": 205,
            "OUTCROP_THRESHOLD": 614, "ROCK_OUTCROP_CHANCE": 184, "STRAY_CHANCE": 12,
            "NEAR_RADIUS": 20, "AREA_RADIUS": 32,
            "node_roles": [("fir", "tree"), ("rock", "rock"), ("bush", "bush")],
            "node_minimums": [("tree", 4, 30), ("rock", 1, 6), ("bush", 3, 45)],
        },
    }

VALID_STATS = {"move_cost", "gather_rate", "build_rate", "defence", "sight"}
VALID_ROLES = {"fir", "rock", "bush"}
REF_NET = {"tree": 9, "rock": 2, "bush": 14}
INT_MAX = 2147483647

def validate(db):
    errors = []
    node_ids = {n["id"] for n in db["nodes"]}
    bldg_ids = {b["id"] for b in db["buildings"]}
    res_ids = {r["id"] for r in db["resources"]}
    era_ids = [e["id"] for e in db["eras"]]
    era_set = set(era_ids)

    # Era req building check
    for idx, e in enumerate(db["eras"]):
        if e["req"] is not None:
            for bid in e["req"].get("buildings", {}):
                if bid not in bldg_ids:
                    errors.append(f"R6: unknown building {bid} in era {e['id']}")

    # Terrain types
    tt_ids = [t["id"] for t in db["terrain_types"]]
    if len(tt_ids) != len(set(tt_ids)): errors.append("V3: dup terrain")
    tt_set = set(tt_ids)
    for req in ("rock", "snow", "earth", "shallow_water", "deep_water"):
        if req not in tt_set: errors.append(f"V2: missing terrain {req}")
    for t in db["terrain_types"]:
        if t["palette_base"] < 0: errors.append("R6: neg palette_base")
        if t["palette_base"] > 17: errors.append("ADD: palette_base > 17")
        seen_s = set()
        for st, val in t["modifiers"]:
            if st not in VALID_STATS: errors.append(f"R6: bad stat {st}")
            if st in seen_s: errors.append(f"ADD: dup stat {st}")
            seen_s.add(st)
            if abs(val) > INT_MAX: errors.append(f"R6: modifier out of range {val}")

    # Biomes
    b_ids = [b["id"] for b in db["biomes"]]
    if len(b_ids) != len(set(b_ids)): errors.append("V3: dup biome")
    b_set = set(b_ids)
    for req in ("temperate", "mountain"):
        if req not in b_set: errors.append(f"V2: missing biome {req}")
    if "none" in b_set: errors.append("ADD: biome id none")
    for b in db["biomes"]:
        if b["ground"] not in tt_set: errors.append(f"V4: bad ground {b['ground']}")
        seen_n = set()
        for nid, pct in b["growth"]:
            if nid not in node_ids: errors.append(f"V4: bad growth node {nid}")
            if nid in seen_n: errors.append(f"ADD: dup growth node {nid}")
            seen_n.add(nid)
            if pct < 0: errors.append("R6: neg growth")

    # Altitude bands
    bands = db["altitude_bands"]
    if not bands: errors.append("V2: empty bands")
    band_ids = [b["id"] for b in bands]
    if len(band_ids) != len(set(band_ids)): errors.append("V3: dup band")
    if "highland" not in band_ids: errors.append("V2: missing highland")
    if bands and bands[0]["min_height"] != 0: errors.append("V5: first band != 0")
    for i in range(1, len(bands)):
        if bands[i]["min_height"] <= bands[i-1]["min_height"]: errors.append("V6: not strictly increasing")
    seen_nonwalk = False
    for b in bands:
        if b["id"] == "highland" and b["min_height"] < 32: errors.append("V10: highland < 32")
        if b["id"] in ("mountain", "peak") and b["min_height"] < 48: errors.append(f"V10: {b['id']} < 48")
        if not b["walkable"]: seen_nonwalk = True
        elif seen_nonwalk: errors.append("W12: walkable after non-walkable")

    # Climate
    c = db["climate"]
    if len(c["cells"]) < 12: errors.append("V1: missing cell")
    if len(c["cells"]) > 12 or len(c["temp"]) != 3 or len(c["hum"]) != 2: errors.append("ADD: climate shape")
    for cell in c["cells"]:
        if cell not in b_set: errors.append(f"V4: bad cell biome {cell}")
    for thr in c["temp"] + c["hum"]:
        if thr < 1 or thr > 1023: errors.append("V11: threshold out of 1..1023")
    if not (c["temp"][0] < c["temp"][1] < c["temp"][2]): errors.append("V11: temp not increasing")
    if not (c["hum"][0] < c["hum"][1]): errors.append("V11: hum not increasing")

    tr = db["terrain_rules"]
    mg = db["map_gen"]

    # Divisors
    for k in ("MIN_COST_PCT", "MAX_COST_PCT", "MIN_RATE_PCT", "MAX_RATE_PCT", "WATER_REACH", "START_BIOME_BLEND"):
        if tr[k] < 1: errors.append(f"ADD-DIV: {k} < 1")
    for k in ("INLAND_RAMP", "MOUNT_P"):
        if mg[k] < 1: errors.append(f"ADD-DIV: {k} < 1")

    # V7/W14, V8/W13, V9, V12
    if tr["START_BIOME_RADIUS"] < mg["AREA_RADIUS"]: errors.append("V7/W14")
    R_V = tr["START_BIOME_RADIUS"] + tr["START_BIOME_BLEND"]
    rv_lim = mg["MAP_SIZE"] - 1 - (mg["MAP_SIZE"] // 2) - 8
    if R_V > rv_lim: errors.append(f"V8/W13: {R_V} > {rv_lim}")
    min_t = tr["T_BASE"] - tr["T_NOISE_AMP"] - max(0, 31 - tr["LAPSE_START"]) * tr["LAPSE_PER_CUBE"]
    if min_t < tr["ARCTIC_TEMP"]: errors.append(f"V9: {min_t} < {tr['ARCTIC_TEMP']}")
    if tr["SNOW_TEMP"] <= tr["ARCTIC_TEMP"]: errors.append("V12")

    # W1, W2, W16
    seen_r = set()
    for role, nid in mg["node_roles"]:
        if role not in VALID_ROLES: errors.append(f"R6: bad role {role}")
        if role in seen_r: errors.append(f"ADD: dup role {role}")
        seen_r.add(role)
        if nid not in node_ids: errors.append(f"W16: bad role node {nid}")
    mins_map = {}
    for nid, nmin, amin in mg["node_minimums"]:
        if nid not in node_ids: errors.append(f"W16: bad min node {nid}")
        if nid in mins_map: errors.append(f"ADD: dup min node {nid}")
        mins_map[nid] = (nmin, amin)
        if nmin < 0 or nmin > amin: errors.append(f"W2: {nid}")
    for nid, ref in REF_NET.items():
        if nid in node_ids:
            amin = mins_map.get(nid, (0, 0))[1]
            if amin < 3 * ref: errors.append(f"W1: {nid} {amin} < {3*ref}")

    # W3..W11
    if mg["NEAR_RADIUS"] >= mg["AREA_RADIUS"]: errors.append("W3")
    for ch in ("TREE_CHANCE", "BUSH_CHANCE", "ROCK_SLOPE_CHANCE", "ROCK_OUTCROP_CHANCE", "STRAY_CHANCE"):
        if mg[ch] > 1024: errors.append(f"W4: {ch}")
    if not (4 <= mg["LANE_SPACING"] <= 16): errors.append("W6")
    if mg["HILL_AMPLITUDE"] > 23: errors.append("W7")
    if mg["HEIGHT_MAX"] < 72: errors.append("W8")
    if mg["MOUNT_AMP"] > mg["HEIGHT_MAX"] - 31: errors.append("W9")
    if not (0 <= mg["MOUNT_THRESHOLD"] <= 1022): errors.append("W10")
    if mg["FOOT_START"] < mg["PAD_BLEND_END"] or mg["FOOT_START"] >= R_V: errors.append("W11")

    # W15
    sx = mg["MAP_SIZE"] // 2
    nb_lo = mg["RIVER_CENTRE_CUBES"] - mg["RIVER_WANDER_CUBES"] - (mg["RIVER_HALF_WIDTH_CUBES"] + (511 * mg["RIVER_WIDTH_VARIATION_CUBES"]) // 512)
    nb_hi = mg["RIVER_CENTRE_CUBES"] + (511 * mg["RIVER_WANDER_CUBES"]) // 512 - (mg["RIVER_HALF_WIDTH_CUBES"] - mg["RIVER_WIDTH_VARIATION_CUBES"])
    sz_lo = nb_lo // 16 - mg["START_RIVER_GAP"]
    sz_hi = nb_hi // 16 - mg["START_RIVER_GAP"]
    if (sz_lo - mg["PAD_BLEND_END"] < 0 or sz_hi + mg["PAD_BLEND_END"] > mg["MAP_SIZE"] - 1 or
        sx - mg["PAD_BLEND_END"] < 0 or sx + mg["PAD_BLEND_END"] > mg["MAP_SIZE"] - 1):
        errors.append(f"W15: sz=[{sz_lo},{sz_hi}] sx={sx} blend={mg['PAD_BLEND_END']} size={mg['MAP_SIZE']}")

    # W17
    B = (29 * mg["RIVER_WANDER_CUBES"]) // 512 + 1 + (40 * mg["RIVER_WIDTH_VARIATION_CUBES"]) // 512 + 1
    G_min = 16 * mg["START_RIVER_GAP"] - (16 + B) * mg["PAD_FLAT_RADIUS"] - 8
    m = (G_min + 15) // 16
    if m < 1 or mg["PAD_LEVEL_MAX"] > 4 + 3 * m or B > 16 * mg["SHALLOW_BAND"]:
        errors.append(f"W17: B={B} G_min={G_min} m={m}")

    return errors

def check_case(name, mutator, expect_ok):
    db = make_m1_db()
    mutator(db)
    errs = validate(db)
    ok = len(errs) == 0
    status = "PASS" if ok == expect_ok else "MISMATCH!!!"
    print(f"[{status}] {name}: expect_ok={expect_ok}, got_ok={ok}, errs={errs}")

check_case("M1 default", lambda d: None, True)
check_case("AC3: 2 villagers, 7 wood", lambda d: d["start_setup"].update({"villagers": 2, "stock": {"wood": 7, "stone": 0, "food": 50}}), True)
check_case("AC31: 5 villagers, 0 food", lambda d: d["start_setup"].update({"villagers": 5, "stock": {"wood": 50, "stone": 0, "food": 0}}), True)
def ac9_empty(d):
    d["nodes"] = []
    d["buildings"] = []
    d["eras"][0]["req"] = {"stock": {"food": 200}, "pop": 15, "buildings": {}}
    for b in d["biomes"]: b["growth"] = []
    d["map_gen"]["node_roles"] = []
    d["map_gen"]["node_minimums"] = []
check_case("AC9: empty nodes & buildings & no era bldg req", ac9_empty, True)
def ac31_empty_nodes_ok(d):
    d["nodes"] = []
    for b in d["biomes"]: b["growth"] = []
    d["map_gen"]["node_roles"] = []
    d["map_gen"]["node_minimums"] = []
check_case("AC31: empty nodes & empty node-keyed lists", ac31_empty_nodes_ok, True)
def ac31_empty_nodes_fail(d):
    d["nodes"] = []
check_case("AC31: empty nodes with non-empty node minimums", ac31_empty_nodes_fail, False)

# AC 26 boundaries
check_case("AC26: SBR=43 SBB=12", lambda d: d["terrain_rules"].update({"START_BIOME_RADIUS": 43, "START_BIOME_BLEND": 12}), True)
check_case("AC26: T_BASE=340", lambda d: d["terrain_rules"].update({"T_BASE": 340}), True)

# AC 27 fail fixtures
check_case("AC27 fail: AREA_MIN 26", lambda d: d["map_gen"]["node_minimums"].__setitem__(0, ("tree", 4, 26)), False)
check_case("AC27 fail: AREA_MIN 5", lambda d: d["map_gen"]["node_minimums"].__setitem__(1, ("rock", 1, 5)), False)
check_case("AC27 fail: AREA_MIN 41", lambda d: d["map_gen"]["node_minimums"].__setitem__(2, ("bush", 3, 41)), False)
check_case("AC27 fail: MAP_SIZE 96 SBR 32 SBB 8", lambda d: (d["map_gen"].update({"MAP_SIZE": 96}), d["terrain_rules"].update({"START_BIOME_RADIUS": 32, "START_BIOME_BLEND": 8})), False)
check_case("AC27 fail: RIVER_CENTRE_CUBES 814", lambda d: d["map_gen"].update({"RIVER_CENTRE_CUBES": 814}), False)
check_case("AC27 fail: RIVER_WANDER_CUBES 240", lambda d: d["map_gen"].update({"RIVER_WANDER_CUBES": 240}), False)

# AC 27 pass fixtures
check_case("AC27 pass: AREA_MIN 27,6,42", lambda d: d["map_gen"].update({"node_minimums": [("tree", 4, 27), ("rock", 1, 6), ("bush", 3, 42)]}), True)
check_case("AC27 pass: HEIGHT_MAX 72 MOUNT_AMP 41", lambda d: d["map_gen"].update({"HEIGHT_MAX": 72, "MOUNT_AMP": 41}), True)
check_case("AC27 pass: FOOT_START 15", lambda d: d["map_gen"].update({"FOOT_START": 15}), True)
check_case("AC27 pass: FOOT_START 51", lambda d: d["map_gen"].update({"FOOT_START": 51}), True)
check_case("AC27 pass: MAP_SIZE 96 SBR 32 SBB 7", lambda d: (d["map_gen"].update({"MAP_SIZE": 96}), d["terrain_rules"].update({"START_BIOME_RADIUS": 32, "START_BIOME_BLEND": 7})), True)
check_case("AC27 pass: MAP_SIZE 256 SBR 40 SBB 20", lambda d: (d["map_gen"].update({"MAP_SIZE": 256}), d["terrain_rules"].update({"START_BIOME_RADIUS": 40, "START_BIOME_BLEND": 20})), True)
check_case("AC27 pass: RIVER_CENTRE_CUBES 815", lambda d: d["map_gen"].update({"RIVER_CENTRE_CUBES": 815}), True)

# Check MAP_SIZE minimum under V7+W3+V8+START_BIOME_BLEND>=1
for ms in range(1, 25):
    lim = ms - 1 - (ms // 2) - 8
    fmin = ms // 4
    fmax = (3 * ms) // 4 - 1
    if lim >= 1:
        print(f"MAP_SIZE={ms}: V8_lim={lim}, FORD_span={fmax - fmin + 1}")
        if ms >= 22: break
