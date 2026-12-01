import copy
import math
import re

INT_MAX = 2_147_483_647

def floor_div(a: int, b: int) -> int:
    assert b > 0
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
            {
                "id": "chief_hut", "name": "Chief's Hut", "description": "desc",
                "width": 5, "depth": 5, "cost": {}, "build_ticks": 1,
                "housing": 5, "is_store": True, "max_workers": 0, "work_radius": 0,
                "buildable": False, "unlock_era": "stone",
            },
            {
                "id": "hut", "name": "Hut", "description": "desc",
                "width": 4, "depth": 4, "cost": {"wood": 30}, "build_ticks": 150,
                "housing": 3, "is_store": False, "max_workers": 0, "work_radius": 0,
                "buildable": True, "unlock_era": "stone",
            },
            {
                "id": "stockpile", "name": "Stockpile", "description": "desc",
                "width": 2, "depth": 2, "cost": {"wood": 20}, "build_ticks": 80,
                "housing": 0, "is_store": True, "max_workers": 0, "work_radius": 0,
                "buildable": True, "unlock_era": "stone",
            },
            {
                "id": "gatherers_camp", "name": "Gatherers' Camp", "description": "desc",
                "width": 2, "depth": 2, "cost": {"wood": 40, "stone": 10}, "build_ticks": 200,
                "housing": 0, "is_store": False, "max_workers": 4, "work_radius": 10,
                "buildable": True, "unlock_era": "stone",
            },
        ],
        "eras": [
            {
                "id": "stone", "name": "Stone Age",
                "requirements": {
                    "stock": {"food": 200, "wood": 200, "stone": 100},
                    "population": 15,
                    "buildings": {"gatherers_camp": 2},
                },
            },
            {"id": "bronze", "name": "Bronze Age", "requirements": None},
            {"id": "iron", "name": "Iron Age", "requirements": None},
            {"id": "medieval", "name": "Medieval Age", "requirements": None},
            {"id": "industrial", "name": "Industrial Age", "requirements": None},
            {"id": "modern", "name": "Modern Age", "requirements": None},
        ],
        "villager_tuning": {
            "speed": 27,
            "carry_capacity": 5,
            "gather_ticks_per_unit": 8,
            "build_progress_per_tick": 1,
            "retarget_radius": 12,
            "birth_food_cost": 20,
            "ticks_between_births": 300,
        },
        "start_setup": {
            "starting_villagers": 5,
            "starting_stock": {"wood": 50, "stone": 0, "food": 50},
        },
        "terrain_types": [
            {"id": "grass", "name": "Grass", "walkable": True, "buildable": True, "palette_base": 2, "modifiers": []},
            {"id": "steppe", "name": "Steppe", "walkable": True, "buildable": True, "palette_base": 1, "modifiers": []},
            {"id": "sand", "name": "Sand", "walkable": True, "buildable": True, "palette_base": 0, "modifiers": [("move_cost", 25)]},
            {"id": "earth", "name": "Earth", "walkable": True, "buildable": True, "palette_base": 3, "modifiers": [("move_cost", -10)]},
            {"id": "rock", "name": "Rock", "walkable": True, "buildable": False, "palette_base": 4, "modifiers": [("move_cost", 30)]},
            {"id": "snow", "name": "Snow", "walkable": True, "buildable": False, "palette_base": 9, "modifiers": [("move_cost", 70)]},
            {"id": "shallow_water", "name": "Shallow water", "walkable": True, "buildable": False, "palette_base": 12, "modifiers": [("move_cost", 40)]},
            {"id": "deep_water", "name": "Deep water", "walkable": False, "buildable": False, "palette_base": 17, "modifiers": []},
        ],
        "biomes": [
            {"id": "temperate", "name": "Temperate", "ground": "grass", "growth": [("tree", 100), ("bush", 100), ("rock", 100)]},
            {"id": "steppe", "name": "Steppe", "ground": "steppe", "growth": [("tree", 25), ("bush", 100), ("rock", 100)]},
            {"id": "desert", "name": "Desert", "ground": "sand", "growth": [("tree", 0), ("bush", 20), ("rock", 150)]},
            {"id": "mountain", "name": "Mountain", "ground": "rock", "growth": [("tree", 15), ("bush", 10), ("rock", 250)]},
        ],
        "altitude_bands": [
            {"id": "lowland", "name": "Lowland", "min_height": 0, "walkable": True, "modifiers": []},
            {"id": "hills", "name": "Hills", "min_height": 16, "walkable": True, "modifiers": [("defence", 10)]},
            {"id": "highland", "name": "Highland", "min_height": 32, "walkable": True, "modifiers": [("gather_rate", -10), ("defence", 20)]},
            {"id": "mountain", "name": "Mountain", "min_height": 48, "walkable": True, "modifiers": [("gather_rate", -25), ("defence", 30)]},
            {"id": "peak", "name": "Peak", "min_height": 72, "walkable": False, "modifiers": []},
        ],
        "climate_bands": {
            "temperature_thresholds": [256, 512, 768],
            "humidity_thresholds": [341, 683],
            "cells": [
                "steppe", "temperate", "temperate",
                "steppe", "temperate", "temperate",
                "steppe", "temperate", "temperate",
                "desert", "steppe", "temperate",
            ],
        },
        "terrain_rules": {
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
        },
        "map_params": {
            "MAP_SIZE": 128,
            "RIVER_CENTRE_CUBES": 1184,
            "RIVER_WANDER_CUBES": 160,
            "RIVER_HALF_WIDTH_CUBES": 80,
            "RIVER_WIDTH_VARIATION_CUBES": 32,
            "SHALLOW_BAND": 2,
            "FORD_HALF_LENGTH": 3,
            "LAND_MIN": 9,
            "HILL_AMPLITUDE": 23,
            "INLAND_RAMP": 14,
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
            "node_roles": [("fir", "tree"), ("rock", "rock"), ("bush", "bush")],
            "node_minimums": [("tree", 4, 30), ("rock", 1, 6), ("bush", 3, 45)],
        },
    }

ID_RE = re.compile(r"^[a-z][a-z0-9_]*$")
VALID_STATS = {"move_cost", "gather_rate", "build_rate", "defence", "sight"}
VALID_ROLES = {"fir", "rock", "bush"}

def is_whole_int(x):
    return isinstance(x, int) and not isinstance(x, bool)

def check_int(val, name, min_val=0, max_val=INT_MAX, signed=False):
    if not is_whole_int(val):
        return f"{name}: not a whole integer ({val!r})"
    if abs(val) > INT_MAX:
        return f"{name}: abs above {INT_MAX} ({val})"
    if not signed and val < min_val:
        return f"{name}: below {min_val} ({val})"
    return None

def validate_db(db):
    errors = []
    required_keys = [
        "resources", "nodes", "buildings", "eras", "villager_tuning", "start_setup",
        "terrain_types", "biomes", "altitude_bands", "climate_bands", "terrain_rules", "map_params",
    ]
    for k in required_keys:
        if k not in db or db[k] is None:
            errors.append(f"missing table/record {k}")
    if errors:
        return errors

    if len(db["resources"]) == 0:
        errors.append("resources empty")
    if len(db["eras"]) == 0:
        errors.append("eras empty")

    # IDs & duplicates
    def collect_ids(table_name):
        seen = set()
        for row in db[table_name]:
            rid = row.get("id")
            if not isinstance(rid, str) or not ID_RE.match(rid):
                errors.append(f"{table_name}: bad id {rid!r}")
            elif rid in seen:
                errors.append(f"{table_name}: duplicate id {rid}")
            seen.add(rid)
        return seen

    res_ids = collect_ids("resources")
    node_ids = collect_ids("nodes")
    bldg_ids = collect_ids("buildings")
    era_ids = collect_ids("eras")
    era_order = {row["id"]: i for i, row in enumerate(db["eras"]) if "id" in row}
    terrain_ids = collect_ids("terrain_types")
    biome_ids = collect_ids("biomes")
    band_ids = collect_ids("altitude_bands")

    if "none" in biome_ids:
        errors.append("biomes: reserved id 'none'")

    # Nodes
    for n in db["nodes"]:
        if n["resource_id"] not in res_ids:
            errors.append(f"nodes.{n['id']}: unknown resource {n['resource_id']}")
        e = check_int(n["units"], f"nodes.{n['id']}.units", min_val=1)
        if e: errors.append(e)

    # Buildings
    for b in db["buildings"]:
        for fn, mv in [("width", 1), ("depth", 1), ("build_ticks", 1), ("housing", 0), ("max_workers", 0), ("work_radius", 0)]:
            e = check_int(b[fn], f"buildings.{b['id']}.{fn}", min_val=mv)
            if e: errors.append(e)
        if b["max_workers"] >= 1 and b["work_radius"] < 1:
            errors.append(f"buildings.{b['id']}: workers>=1 with work_radius<1")
        if b["unlock_era"] not in era_ids:
            errors.append(f"buildings.{b['id']}: unknown unlock_era {b['unlock_era']}")
        for gk, gv in b["cost"].items():
            if gk not in res_ids:
                errors.append(f"buildings.{b['id']}.cost: unknown good {gk}")
            e = check_int(gv, f"buildings.{b['id']}.cost.{gk}", min_val=0)
            if e: errors.append(e)

    # Eras
    bldg_unlock_idx = {b["id"]: era_order.get(b["unlock_era"], 999) for b in db["buildings"]}
    for idx, era in enumerate(db["eras"]):
        req = era.get("requirements")
        if idx == len(db["eras"]) - 1 and req is not None:
            errors.append(f"eras.{era['id']}: last era has requirements")
        if req is not None:
            total_pos = 0
            e = check_int(req.get("population", 0), f"eras.{era['id']}.population", min_val=0)
            if e: errors.append(e)
            elif req.get("population", 0) > 0: total_pos += 1
            for gk, gv in req.get("stock", {}).items():
                if gk not in res_ids:
                    errors.append(f"eras.{era['id']}.stock: unknown good {gk}")
                e = check_int(gv, f"eras.{era['id']}.stock.{gk}", min_val=0)
                if e: errors.append(e)
                elif gv > 0: total_pos += 1
            for bk, bv in req.get("buildings", {}).items():
                if bk not in bldg_ids:
                    errors.append(f"eras.{era['id']}.buildings: unknown building {bk}")
                elif bldg_unlock_idx[bk] > idx:
                    errors.append(f"eras.{era['id']}.buildings: {bk} unlocks in later era")
                e = check_int(bv, f"eras.{era['id']}.buildings.{bk}", min_val=0)
                if e: errors.append(e)
                elif bv > 0: total_pos += 1
            if total_pos == 0:
                errors.append(f"eras.{era['id']}: requirements all 0")

    # Villager tuning
    vt = db["villager_tuning"]
    e = check_int(vt["speed"], "villager_tuning.speed", min_val=1)
    if e: errors.append(e)
    elif vt["speed"] > 255:
        errors.append(f"villager_tuning.speed: above 255 ({vt['speed']})")
    for fn, mv in [
        ("carry_capacity", 1), ("gather_ticks_per_unit", 1),
        ("build_progress_per_tick", 1), ("retarget_radius", 0),
        ("birth_food_cost", 0), ("ticks_between_births", 1),
    ]:
        e = check_int(vt[fn], f"villager_tuning.{fn}", min_val=mv)
        if e: errors.append(e)

    # Start setup
    ss = db["start_setup"]
    e = check_int(ss["starting_villagers"], "start_setup.starting_villagers", min_val=1)
    if e: errors.append(e)
    for gk, gv in ss["starting_stock"].items():
        if gk not in res_ids:
            errors.append(f"start_setup.starting_stock: unknown good {gk}")
        e = check_int(gv, f"start_setup.starting_stock.{gk}", min_val=0)
        if e: errors.append(e)

    # V2 required ids
    for req_t in ["rock", "snow", "earth", "shallow_water", "deep_water"]:
        if req_t not in terrain_ids:
            errors.append(f"V2: missing terrain {req_t}")
    for req_b in ["temperate", "mountain"]:
        if req_b not in biome_ids:
            errors.append(f"V2: missing biome {req_b}")
    if len(db["altitude_bands"]) == 0 or "highland" not in band_ids:
        errors.append("V2: altitude_bands empty or missing highland")

    # Terrain types
    for t in db["terrain_types"]:
        e = check_int(t["palette_base"], f"terrain.{t['id']}.palette_base", min_val=0)
        if e: errors.append(e)
        elif t["palette_base"] > 17:
            errors.append(f"terrain.{t['id']}.palette_base > 17 ({t['palette_base']})")
        seen_stats = set()
        for st, pts in t["modifiers"]:
            if st not in VALID_STATS:
                errors.append(f"terrain.{t['id']}: unknown stat {st}")
            if st in seen_stats:
                errors.append(f"terrain.{t['id']}: duplicate stat {st}")
            seen_stats.add(st)
            e = check_int(pts, f"terrain.{t['id']}.mod.{st}", signed=True)
            if e: errors.append(e)

    # Biomes
    for bm in db["biomes"]:
        if bm["ground"] not in terrain_ids:
            errors.append(f"V4: biome.{bm['id']} unknown ground {bm['ground']}")
        seen_n = set()
        for nid, pct in bm["growth"]:
            if nid not in node_ids:
                errors.append(f"V4: biome.{bm['id']} unknown node {nid}")
            if nid in seen_n:
                errors.append(f"biome.{bm['id']}: duplicate growth node {nid}")
            seen_n.add(nid)
            e = check_int(pct, f"biome.{bm['id']}.growth.{nid}", min_val=0)
            if e: errors.append(e)

    # Altitude bands: V5, V6, V10, W12
    prev_h = -1
    seen_non_walkable = False
    for i, ab in enumerate(db["altitude_bands"]):
        e = check_int(ab["min_height"], f"band.{ab['id']}.min_height", min_val=0)
        if e: errors.append(e)
        if i == 0 and ab["min_height"] != 0:
            errors.append(f"V5: first band min_height={ab['min_height']} != 0")
        if i > 0 and is_whole_int(ab["min_height"]) and is_whole_int(prev_h) and ab["min_height"] <= prev_h:
            errors.append(f"V6: band.{ab['id']} min_height not strictly increasing")
        prev_h = ab["min_height"]
        if ab["id"] == "highland" and is_whole_int(ab["min_height"]) and ab["min_height"] < 32:
            errors.append(f"V10: highland min_height {ab['min_height']} < 32")
        if ab["id"] in ("mountain", "peak") and is_whole_int(ab["min_height"]) and ab["min_height"] < 48:
            errors.append(f"V10: {ab['id']} min_height {ab['min_height']} < 48")
        if not ab["walkable"]:
            seen_non_walkable = True
        elif seen_non_walkable:
            errors.append(f"W12: walkable band {ab['id']} after non-walkable band")
        seen_stats = set()
        for st, pts in ab["modifiers"]:
            if st not in VALID_STATS:
                errors.append(f"band.{ab['id']}: unknown stat {st}")
            if st in seen_stats:
                errors.append(f"band.{ab['id']}: duplicate stat {st}")
            seen_stats.add(st)
            e = check_int(pts, f"band.{ab['id']}.mod.{st}", signed=True)
            if e: errors.append(e)

    # Climate bands: V1, V4, V11, shape check
    cb = db["climate_bands"]
    tt = cb["temperature_thresholds"]
    ht = cb["humidity_thresholds"]
    cells = cb["cells"]
    if len(tt) != 3:
        errors.append(f"climate_bands: expected 3 temp thresholds, got {len(tt)}")
    if len(ht) != 2:
        errors.append(f"climate_bands: expected 2 hum thresholds, got {len(ht)}")
    if len(cells) < 12:
        errors.append(f"V1: missing climate cell (got {len(cells)})")
    elif len(cells) > 12:
        errors.append(f"climate_bands: expected 12 cells, got {len(cells)}")
    for x in tt:
        e = check_int(x, "climate.tt", min_val=0)
        if e: errors.append(e)
        elif not (1 <= x <= 1023):
            errors.append(f"V11: temp threshold {x} outside 1..1023")
    if len(tt) == 3 and all(is_whole_int(x) for x in tt):
        if not (tt[0] < tt[1] < tt[2]):
            errors.append(f"V11: temp thresholds not strictly increasing {tt}")
    for x in ht:
        e = check_int(x, "climate.ht", min_val=0)
        if e: errors.append(e)
        elif not (1 <= x <= 1023):
            errors.append(f"V11: hum threshold {x} outside 1..1023")
    if len(ht) == 2 and all(is_whole_int(x) for x in ht):
        if not (ht[0] < ht[1]):
            errors.append(f"V11: hum thresholds not strictly increasing {ht}")
    for c in cells:
        if c not in biome_ids:
            errors.append(f"V4: climate cell unknown biome {c}")

    # Terrain rules & Map params
    tr = db["terrain_rules"]
    mp = db["map_params"]
    tr_divisors = {"MIN_COST_PCT", "MAX_COST_PCT", "MIN_RATE_PCT", "MAX_RATE_PCT", "WATER_REACH", "START_BIOME_BLEND"}
    for k, v in tr.items():
        mv = 1 if k in tr_divisors else 0
        e = check_int(v, f"terrain_rules.{k}", min_val=mv)
        if e: errors.append(e)

    mp_divisors = {"INLAND_RAMP", "MOUNT_P"}
    mp_scalars = [k for k in mp.keys() if k not in ("node_roles", "node_minimums")]
    for k in mp_scalars:
        mv = 1 if k in mp_divisors else 0
        e = check_int(mp[k], f"map_params.{k}", min_val=mv)
        if e: errors.append(e)

    # Node roles & minimums
    seen_roles = set()
    for role, nid in mp["node_roles"]:
        if role not in VALID_ROLES:
            errors.append(f"node_roles: unknown role {role}")
        if role in seen_roles:
            errors.append(f"node_roles: duplicate role {role}")
        seen_roles.add(role)
        if nid not in node_ids:
            errors.append(f"W16: node_roles.{role} unknown node {nid}")

    seen_nm = set()
    nm_map = {}
    for nid, nmin, amin in mp["node_minimums"]:
        if nid in seen_nm:
            errors.append(f"node_minimums: duplicate node {nid}")
        seen_nm.add(nid)
        if nid not in node_ids:
            errors.append(f"W16: node_minimums unknown node {nid}")
        e1 = check_int(nmin, f"node_minimums.{nid}.NEAR_MIN", min_val=0)
        e2 = check_int(amin, f"node_minimums.{nid}.AREA_MIN", min_val=0)
        if e1: errors.append(e1)
        if e2: errors.append(e2)
        if not e1 and not e2 and nmin > amin:
            errors.append(f"W2: {nid} NEAR_MIN {nmin} > AREA_MIN {amin}")
        nm_map[nid] = (nmin, amin)

    # Stop numeric cross-checks if non-integers exist
    if any("not a whole integer" in e for e in errors):
        return errors

    # W1
    ref_net = {"tree": 9, "rock": 2, "bush": 14}
    for nid, rnet in ref_net.items():
        if nid in node_ids:
            amin = nm_map.get(nid, (0, 0))[1]
            if amin < 3 * rnet:
                errors.append(f"W1: {nid} AREA_MIN {amin} < {3 * rnet}")

    # W3
    if not (mp["NEAR_RADIUS"] < mp["AREA_RADIUS"]):
        errors.append("W3: NEAR_RADIUS >= AREA_RADIUS")

    # W4
    for ch_k in ["TREE_CHANCE", "BUSH_CHANCE", "ROCK_SLOPE_CHANCE", "ROCK_OUTCROP_CHANCE", "STRAY_CHANCE"]:
        if mp[ch_k] > 1024:
            errors.append(f"W4: {ch_k} > 1024")

    # W6..W11
    if not (4 <= mp["LANE_SPACING"] <= 16):
        errors.append(f"W6: LANE_SPACING {mp['LANE_SPACING']} outside 4..16")
    if mp["HILL_AMPLITUDE"] > 23:
        errors.append(f"W7: HILL_AMPLITUDE {mp['HILL_AMPLITUDE']} > 23")
    if mp["HEIGHT_MAX"] < 72:
        errors.append(f"W8: HEIGHT_MAX {mp['HEIGHT_MAX']} < 72")
    if mp["MOUNT_AMP"] > mp["HEIGHT_MAX"] - 31:
        errors.append(f"W9: MOUNT_AMP {mp['MOUNT_AMP']} > HEIGHT_MAX - 31")
    if not (0 <= mp["MOUNT_THRESHOLD"] <= 1022):
        errors.append(f"W10: MOUNT_THRESHOLD {mp['MOUNT_THRESHOLD']} outside 0..1022")

    R_V = tr["START_BIOME_RADIUS"] + tr["START_BIOME_BLEND"]
    if mp["FOOT_START"] < mp["PAD_BLEND_END"] or mp["FOOT_START"] >= R_V:
        errors.append(f"W11: FOOT_START {mp['FOOT_START']} outside [{mp['PAD_BLEND_END']}, {R_V - 1}]")

    # V7 / W14
    if tr["START_BIOME_RADIUS"] < mp["AREA_RADIUS"]:
        errors.append("V7/W14: START_BIOME_RADIUS < AREA_RADIUS")

    # V8 / W13
    v8_lim = mp["MAP_SIZE"] - 1 - (mp["MAP_SIZE"] // 2) - 8
    if R_V > v8_lim:
        errors.append(f"V8/W13: R_V {R_V} > {v8_lim}")

    # V9
    min_start_temp = tr["T_BASE"] - tr["T_NOISE_AMP"] - max(0, 31 - tr["LAPSE_START"]) * tr["LAPSE_PER_CUBE"]
    if min_start_temp < tr["ARCTIC_TEMP"]:
        errors.append(f"V9: min_start_temp {min_start_temp} < ARCTIC_TEMP {tr['ARCTIC_TEMP']}")

    # V12
    if not (tr["SNOW_TEMP"] > tr["ARCTIC_TEMP"]):
        errors.append("V12: SNOW_TEMP <= ARCTIC_TEMP")

    # W15
    nb_lo = mp["RIVER_CENTRE_CUBES"] - mp["RIVER_WANDER_CUBES"] - (
        mp["RIVER_HALF_WIDTH_CUBES"] + (511 * mp["RIVER_WIDTH_VARIATION_CUBES"]) // 512
    )
    nb_hi = mp["RIVER_CENTRE_CUBES"] + (511 * mp["RIVER_WANDER_CUBES"]) // 512 - (
        mp["RIVER_HALF_WIDTH_CUBES"] - mp["RIVER_WIDTH_VARIATION_CUBES"]
    )
    sz_lo = nb_lo // 16 - mp["START_RIVER_GAP"]
    sz_hi = nb_hi // 16 - mp["START_RIVER_GAP"]
    sx = mp["MAP_SIZE"] // 2
    if (
        sz_lo - mp["PAD_BLEND_END"] < 0
        or sz_hi + mp["PAD_BLEND_END"] > mp["MAP_SIZE"] - 1
        or sx - mp["PAD_BLEND_END"] < 0
        or sx + mp["PAD_BLEND_END"] > mp["MAP_SIZE"] - 1
    ):
        errors.append(f"W15: ring out of map (sz_lo={sz_lo}, sz_hi={sz_hi}, sx={sx}, MAP_SIZE={mp['MAP_SIZE']})")

    # W17
    B = (29 * mp["RIVER_WANDER_CUBES"]) // 512 + 1 + (40 * mp["RIVER_WIDTH_VARIATION_CUBES"]) // 512 + 1
    G_min = 16 * mp["START_RIVER_GAP"] - (16 + B) * mp["PAD_FLAT_RADIUS"] - 8
    m = (G_min + 15) // 16
    if m < 1:
        errors.append(f"W17: m={m} < 1")
    if mp["PAD_LEVEL_MAX"] > 4 + 3 * m:
        errors.append(f"W17: PAD_LEVEL_MAX {mp['PAD_LEVEL_MAX']} > {4 + 3 * m}")
    if B > 16 * mp["SHALLOW_BAND"]:
        errors.append(f"W17: B {B} > {16 * mp['SHALLOW_BAND']}")

    return errors

def main():
    db = make_m1_db()
    errs = validate_db(db)
    print("M1 DB errors:", errs)
    assert errs == [], f"M1 failed: {errs}"

    # Check Formulas & AC 12
    for s, exp in [(1, 0.04), (27, 1.05), (255, 9.96)]:
        val = s * 10 / 256
        print(f"speed {s} -> {val:.6f} (expected {exp}, diff {abs(val - exp):.6f})")
        assert abs(val - exp) <= 0.005

    # Check AC 26 boundary fixtures that must load
    ac26_accept = []
    d = make_m1_db(); d["altitude_bands"][-1]["walkable"] = True; ac26_accept.append(("last band walkable", d))
    d = make_m1_db(); d["terrain_rules"]["START_BIOME_RADIUS"] = 43; d["terrain_rules"]["START_BIOME_BLEND"] = 12; ac26_accept.append(("SBR=43, SBB=12", d))
    d = make_m1_db(); d["terrain_rules"]["T_BASE"] = 340; ac26_accept.append(("T_BASE=340", d))
    for label, fx in ac26_accept:
        e = validate_db(fx)
        print(f"AC26 accept [{label}]: {e}")

    # Check AC 27 boundary fixtures that must load!
    ac27_accept = []
    d = make_m1_db(); d["map_params"]["node_minimums"] = [("tree", 4, 27), ("rock", 1, 6), ("bush", 3, 42)]; ac27_accept.append(("AREA_MIN 27,6,42", d))
    d = make_m1_db(); d["map_params"]["LANE_SPACING"] = 4; ac27_accept.append(("LANE_SPACING 4", d))
    d = make_m1_db(); d["map_params"]["LANE_SPACING"] = 16; ac27_accept.append(("LANE_SPACING 16", d))
    d = make_m1_db(); d["map_params"]["HILL_AMPLITUDE"] = 23; ac27_accept.append(("HILL_AMPLITUDE 23", d))
    d = make_m1_db(); d["map_params"]["HEIGHT_MAX"] = 72; d["map_params"]["MOUNT_AMP"] = 41; ac27_accept.append(("HEIGHT_MAX 72, MOUNT_AMP 41", d))
    d = make_m1_db(); d["map_params"]["MOUNT_AMP"] = 65; d["map_params"]["HEIGHT_MAX"] = 96; ac27_accept.append(("MOUNT_AMP 65, HEIGHT_MAX 96", d))
    d = make_m1_db(); d["map_params"]["MOUNT_THRESHOLD"] = 0; ac27_accept.append(("MOUNT_THRESHOLD 0", d))
    d = make_m1_db(); d["map_params"]["MOUNT_THRESHOLD"] = 1022; ac27_accept.append(("MOUNT_THRESHOLD 1022", d))
    d = make_m1_db(); d["map_params"]["FOOT_START"] = 15; ac27_accept.append(("FOOT_START 15", d))
    d = make_m1_db(); d["map_params"]["FOOT_START"] = 51; ac27_accept.append(("FOOT_START 51", d))
    d = make_m1_db(); d["map_params"]["MAP_SIZE"] = 96; d["terrain_rules"]["START_BIOME_RADIUS"] = 32; d["terrain_rules"]["START_BIOME_BLEND"] = 7; ac27_accept.append(("MAP_SIZE 96, SBR 32, SBB 7", d))
    d = make_m1_db(); d["map_params"]["MAP_SIZE"] = 256; d["terrain_rules"]["START_BIOME_RADIUS"] = 40; d["terrain_rules"]["START_BIOME_BLEND"] = 20; ac27_accept.append(("MAP_SIZE 256, SBR 40, SBB 20", d))
    d = make_m1_db(); d["map_params"]["RIVER_CENTRE_CUBES"] = 815; ac27_accept.append(("RIVER_CENTRE_CUBES 815", d))

    for label, fx in ac27_accept:
        e = validate_db(fx)
        print(f"AC27 accept [{label}]: {e}")

    # Check AC 27 reject fixtures!
    ac27_reject = []
    d = make_m1_db(); d["map_params"]["RIVER_CENTRE_CUBES"] = 814; ac27_reject.append(("RIVER_CENTRE_CUBES 814", d))
    d = make_m1_db(); d["map_params"]["RIVER_WANDER_CUBES"] = 240; d["map_params"]["PAD_LEVEL_MAX"] = 16; ac27_reject.append(("RIVER_WANDER_CUBES 240", d))
    d = make_m1_db(); d["map_params"]["MAP_SIZE"] = 96; d["terrain_rules"]["START_BIOME_RADIUS"] = 32; d["terrain_rules"]["START_BIOME_BLEND"] = 8; ac27_reject.append(("MAP_SIZE 96, SBR 32, SBB 8", d))
    for label, fx in ac27_reject:
        e = validate_db(fx)
        print(f"AC27 reject [{label}]: {e}")

    # Check AC 9 & AC 31 empty nodes/buildings fixtures
    d = make_m1_db()
    d["nodes"] = []
    d["buildings"] = []
    for bm in d["biomes"]:
        bm["growth"] = []
    d["map_params"]["node_roles"] = []
    d["map_params"]["node_minimums"] = []
    d["eras"][0]["requirements"]["buildings"] = {}
    print("AC9 empty nodes & buildings:", validate_db(d))

    d2 = make_m1_db()
    d2["nodes"] = []
    for bm in d2["biomes"]:
        bm["growth"] = []
    d2["map_params"]["node_roles"] = []
    d2["map_params"]["node_minimums"] = []
    print("AC31 empty nodes only:", validate_db(d2))

if __name__ == "__main__":
    main()
