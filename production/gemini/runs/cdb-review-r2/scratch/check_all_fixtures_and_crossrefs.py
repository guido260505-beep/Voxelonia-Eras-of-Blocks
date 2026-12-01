import copy
import re

ID_RE = re.compile(r"^[a-z][a-z0-9_]*$")
INT_MAX = 2_147_483_647
STATS = {"move_cost", "gather_rate", "build_rate", "defence", "sight"}
ROLES = {"fir", "rock", "bush"}
REF_NET = {"tree": 9, "rock": 2, "bush": 14}

def make_m1_db():
    return {
        "resources": [
            {"id": "wood", "name": "Wood"},
            {"id": "stone", "name": "Stone"},
            {"id": "food", "name": "Food"},
        ],
        "nodes": [
            {"id": "tree", "name": "Fir", "resource_id": "wood", "amount": 40},
            {"id": "rock", "name": "Rock", "resource_id": "stone", "amount": 60},
            {"id": "bush", "name": "Berry bush", "resource_id": "food", "amount": 25},
        ],
        "buildings": [
            {"id": "chief_hut", "name": "Chief's Hut", "description": "Heart of the tribe.",
             "footprint_width": 5, "footprint_depth": 5, "cost": {}, "build_ticks": 1,
             "housing": 5, "is_store": True, "max_workers": 0, "work_radius": 0,
             "buildable": False, "unlock_era_id": "stone"},
            {"id": "hut", "name": "Hut", "description": "Houses villagers.",
             "footprint_width": 4, "footprint_depth": 4, "cost": {"wood": 30}, "build_ticks": 150,
             "housing": 3, "is_store": False, "max_workers": 0, "work_radius": 0,
             "buildable": True, "unlock_era_id": "stone"},
            {"id": "stockpile", "name": "Stockpile", "description": "Stores goods.",
             "footprint_width": 2, "footprint_depth": 2, "cost": {"wood": 20}, "build_ticks": 80,
             "housing": 0, "is_store": True, "max_workers": 0, "work_radius": 0,
             "buildable": True, "unlock_era_id": "stone"},
            {"id": "gatherers_camp", "name": "Gatherers' Camp", "description": "Assigns gatherers.",
             "footprint_width": 2, "footprint_depth": 2, "cost": {"wood": 40, "stone": 10}, "build_ticks": 200,
             "housing": 0, "is_store": False, "max_workers": 4, "work_radius": 10,
             "buildable": True, "unlock_era_id": "stone"},
        ],
        "eras": [
            {"id": "stone", "name": "Stone Age", "requirements": {
                "need_stock": {"food": 200, "wood": 200, "stone": 100},
                "need_population": 15,
                "need_count": {"gatherers_camp": 2},
            }},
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
            "birth_interval_ticks": 300,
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

def is_whole(v):
    return isinstance(v, int) and not isinstance(v, bool)

def validate_db(db):
    errors = []
    req_tables = [
        "resources", "nodes", "buildings", "eras", "villager_tuning", "start_setup",
        "terrain_types", "biomes", "altitude_bands", "climate_bands", "terrain_rules", "map_params"
    ]
    for t in req_tables:
        if t not in db or db[t] is None:
            errors.append(f"missing_table:{t}")
            return errors

    if len(db["resources"]) == 0:
        errors.append("empty:resources")
    if len(db["eras"]) == 0:
        errors.append("empty:eras")

    def check_id_table(tname, rows):
        seen = set()
        for r in rows:
            rid = r.get("id")
            if not isinstance(rid, str) or not ID_RE.match(rid):
                errors.append(f"bad_id:{tname}:{rid}")
            elif rid in seen:
                errors.append(f"dup_id:{tname}:{rid}")
            seen.add(rid)
        return seen

    res_ids = check_id_table("resources", db["resources"])
    node_ids = check_id_table("nodes", db["nodes"])
    bldg_ids = check_id_table("buildings", db["buildings"])
    era_ids = check_id_table("eras", db["eras"])
    era_order = {r["id"]: idx for idx, r in enumerate(db["eras"]) if isinstance(r.get("id"), str)}
    terr_ids = check_id_table("terrain_types", db["terrain_types"])
    biome_ids = check_id_table("biomes", db["biomes"])
    band_ids = check_id_table("altitude_bands", db["altitude_bands"])

    if "none" in biome_ids:
        errors.append("addition:biome_id_none")

    # Check nodes
    for n in db["nodes"]:
        if n["resource_id"] not in res_ids:
            errors.append(f"unknown_ref:nodes:{n['id']}:resource_id")
        if not is_whole(n["amount"]) or n["amount"] < 1 or n["amount"] > INT_MAX:
            errors.append(f"range:nodes:{n['id']}:amount")

    # Check buildings
    bldg_unlock = {}
    for b in db["buildings"]:
        if not isinstance(b.get("buildable"), bool) or not isinstance(b.get("is_store"), bool):
            errors.append(f"type:buildings:{b['id']}:flag")
        if not isinstance(b.get("name"), str) or not isinstance(b.get("description"), str):
            errors.append(f"type:buildings:{b['id']}:text")
        for f in ("footprint_width", "footprint_depth", "build_ticks"):
            if not is_whole(b[f]) or b[f] < 1 or b[f] > INT_MAX:
                errors.append(f"range:buildings:{b['id']}:{f}")
        for f in ("housing", "max_workers", "work_radius"):
            if not is_whole(b[f]) or b[f] < 0 or b[f] > INT_MAX:
                errors.append(f"range:buildings:{b['id']}:{f}")
        if is_whole(b["max_workers"]) and b["max_workers"] >= 1 and is_whole(b["work_radius"]) and b["work_radius"] < 1:
            errors.append(f"workers_radius:buildings:{b['id']}")
        if b["unlock_era_id"] not in era_ids:
            errors.append(f"unknown_ref:buildings:{b['id']}:unlock_era_id")
        else:
            bldg_unlock[b["id"]] = era_order[b["unlock_era_id"]]
        for k, v in b["cost"].items():
            if k not in res_ids:
                errors.append(f"unknown_ref:buildings:{b['id']}:cost:{k}")
            if not is_whole(v) or v < 0 or v > INT_MAX:
                errors.append(f"range:buildings:{b['id']}:cost:{k}")

    # Check eras
    for idx, e in enumerate(db["eras"]):
        req = e.get("requirements")
        if idx == len(db["eras"]) - 1 and req is not None:
            errors.append(f"last_era_has_req:{e['id']}")
        if req is not None:
            any_pos = False
            np = req.get("need_population", 0)
            if not is_whole(np) or np < 0 or np > INT_MAX:
                errors.append(f"range:eras:{e['id']}:need_population")
            elif np > 0:
                any_pos = True
            for k, v in req.get("need_stock", {}).items():
                if k not in res_ids:
                    errors.append(f"unknown_ref:eras:{e['id']}:need_stock:{k}")
                if not is_whole(v) or v < 0 or v > INT_MAX:
                    errors.append(f"range:eras:{e['id']}:need_stock:{k}")
                elif v > 0:
                    any_pos = True
            for k, v in req.get("need_count", {}).items():
                if k not in bldg_ids:
                    errors.append(f"unknown_ref:eras:{e['id']}:need_count:{k}")
                else:
                    if bldg_unlock.get(k, 0) > idx:
                        errors.append(f"later_era_bldg:eras:{e['id']}:{k}")
                if not is_whole(v) or v < 0 or v > INT_MAX:
                    errors.append(f"range:eras:{e['id']}:need_count:{k}")
                elif v > 0:
                    any_pos = True
            if not any_pos:
                errors.append(f"all_zero_req:eras:{e['id']}")

    # Check villager tuning
    vt = db["villager_tuning"]
    if not is_whole(vt["speed"]) or vt["speed"] < 1 or vt["speed"] > 255:
        errors.append("range:villager_tuning:speed")
    for f in ("carry_capacity", "gather_ticks_per_unit", "build_progress_per_tick", "birth_interval_ticks"):
        if not is_whole(vt[f]) or vt[f] < 1 or vt[f] > INT_MAX:
            errors.append(f"range:villager_tuning:{f}")
    for f in ("retarget_radius", "birth_food_cost"):
        if not is_whole(vt[f]) or vt[f] < 0 or vt[f] > INT_MAX:
            errors.append(f"range:villager_tuning:{f}")

    # Check start setup
    ss = db["start_setup"]
    if not is_whole(ss["starting_villagers"]) or ss["starting_villagers"] < 1 or ss["starting_villagers"] > INT_MAX:
        errors.append("range:start_setup:starting_villagers")
    for k, v in ss["starting_stock"].items():
        if k not in res_ids:
            errors.append(f"unknown_ref:start_setup:starting_stock:{k}")
        if not is_whole(v) or v < 0 or v > INT_MAX:
            errors.append(f"range:start_setup:starting_stock:{k}")

    # V2 required ids
    for req_t in ("rock", "snow", "earth", "shallow_water", "deep_water"):
        if req_t not in terr_ids:
            errors.append(f"V2:terrain_types:{req_t}")
    for req_b in ("temperate", "mountain"):
        if req_b not in biome_ids:
            errors.append(f"V2:biomes:{req_b}")
    if len(db["altitude_bands"]) == 0 or "highland" not in band_ids:
        errors.append("V2:altitude_bands:highland_or_empty")

    # Terrain types
    for t in db["terrain_types"]:
        if not is_whole(t["palette_base"]) or t["palette_base"] < 0 or t["palette_base"] > 17:
            errors.append(f"palette_base:{t['id']}:{t['palette_base']}")
        seen_s = set()
        for s, pts in t["modifiers"]:
            if s not in STATS:
                errors.append(f"unknown_stat:terrain:{t['id']}:{s}")
            if s in seen_s:
                errors.append(f"dup_stat:terrain:{t['id']}:{s}")
            seen_s.add(s)
            if not is_whole(pts) or abs(pts) > INT_MAX:
                errors.append(f"range:terrain:{t['id']}:mod:{s}")

    # Biomes
    for b in db["biomes"]:
        if b["ground"] not in terr_ids:
            errors.append(f"V4:biome_ground:{b['id']}")
        seen_n = set()
        for nid, pct in b["growth"]:
            if nid not in node_ids:
                errors.append(f"V4:biome_growth_node:{b['id']}:{nid}")
            if nid in seen_n:
                errors.append(f"dup_growth:biome:{b['id']}:{nid}")
            seen_n.add(nid)
            if not is_whole(pct) or pct < 0 or pct > INT_MAX:
                errors.append(f"range:biome_growth:{b['id']}:{nid}")

    # Altitude bands (V5, V6, V10, W12)
    bands = db["altitude_bands"]
    if bands:
        if bands[0]["min_height"] != 0:
            errors.append("V5:first_band_not_0")
        prev_h = -1
        seen_non_walkable = False
        for b in bands:
            mh = b["min_height"]
            if not is_whole(mh) or mh < 0 or mh > INT_MAX:
                errors.append(f"range:band:{b['id']}:min_height")
            if prev_h >= 0 and mh <= prev_h:
                errors.append(f"V6:band_not_increasing:{b['id']}")
            prev_h = mh
            if b["id"] == "highland" and mh < 32:
                errors.append("V10:highland_below_32")
            if b["id"] in ("mountain", "peak") and mh < 48:
                errors.append(f"V10:{b['id']}_below_48")
            if not b["walkable"]:
                seen_non_walkable = True
            elif seen_non_walkable:
                errors.append(f"W12:walkable_after_non_walkable:{b['id']}")
            seen_s = set()
            for s, pts in b["modifiers"]:
                if s not in STATS:
                    errors.append(f"unknown_stat:band:{b['id']}:{s}")
                if s in seen_s:
                    errors.append(f"dup_stat:band:{b['id']}:{s}")
                seen_s.add(s)
                if not is_whole(pts) or abs(pts) > INT_MAX:
                    errors.append(f"range:band:{b['id']}:mod:{s}")

    # Climate bands (V1, V4, V11, shape check)
    cb = db["climate_bands"]
    tt = cb["temperature_thresholds"]
    ht = cb["humidity_thresholds"]
    cells = cb["cells"]
    if len(tt) != 3:
        errors.append("addition:climate_tt_len")
    if len(ht) != 2:
        errors.append("addition:climate_ht_len")
    if len(cells) < 12:
        errors.append("V1:missing_cell")
    elif len(cells) > 12:
        errors.append("addition:climate_cells_len")
    if any(not is_whole(x) or x < 1 or x > 1023 for x in tt) or not all(tt[i] < tt[i+1] for i in range(len(tt)-1)):
        errors.append("V11:tt")
    if any(not is_whole(x) or x < 1 or x > 1023 for x in ht) or not all(ht[i] < ht[i+1] for i in range(len(ht)-1)):
        errors.append("V11:ht")
    for c in cells:
        if c not in biome_ids:
            errors.append(f"V4:climate_cell:{c}")

    # Terrain rules & Map params
    tr = db["terrain_rules"]
    mp = db["map_params"]
    tr_divisors = {"MIN_COST_PCT", "MAX_COST_PCT", "MIN_RATE_PCT", "MAX_RATE_PCT", "WATER_REACH", "START_BIOME_BLEND"}
    mp_divisors = {"INLAND_RAMP", "MOUNT_P"}

    for k, v in tr.items():
        if not is_whole(v) or v < 0 or v > INT_MAX:
            errors.append(f"range:tr:{k}")
        elif k in tr_divisors and v < 1:
            errors.append(f"divisor:tr:{k}")

    for k, v in mp.items():
        if k in ("node_roles", "node_minimums"):
            continue
        if not is_whole(v) or v < 0 or v > INT_MAX:
            errors.append(f"range:mp:{k}")
        elif k in mp_divisors and v < 1:
            errors.append(f"divisor:mp:{k}")

    if errors:
        # Still check V7..W17 if numbers are valid whole numbers
        if any(e.startswith("range:") or e.startswith("divisor:") for e in errors):
            return errors

    # V7 / W14
    if tr["START_BIOME_RADIUS"] < mp["AREA_RADIUS"]:
        errors.append("V7_W14:START_BIOME_RADIUS_below_AREA_RADIUS")

    # V8 / W13
    R_V = tr["START_BIOME_RADIUS"] + tr["START_BIOME_BLEND"]
    v8_limit = mp["MAP_SIZE"] - 1 - (mp["MAP_SIZE"] // 2) - 8
    if R_V > v8_limit:
        errors.append(f"V8_W13:R_V_{R_V}_above_{v8_limit}")

    # V9
    min_start_temp = tr["T_BASE"] - tr["T_NOISE_AMP"] - max(0, 31 - tr["LAPSE_START"]) * tr["LAPSE_PER_CUBE"]
    if min_start_temp < tr["ARCTIC_TEMP"]:
        errors.append(f"V9:min_start_temp_{min_start_temp}_below_{tr['ARCTIC_TEMP']}")

    # V12
    if tr["SNOW_TEMP"] <= tr["ARCTIC_TEMP"]:
        errors.append("V12:SNOW_TEMP_not_above_ARCTIC_TEMP")

    # Node roles & minimums (W1, W2, W16, dupes)
    seen_roles = set()
    for role, nid in mp["node_roles"]:
        if role not in ROLES:
            errors.append(f"unknown_role:{role}")
        if role in seen_roles:
            errors.append(f"dup_role:{role}")
        seen_roles.add(role)
        if nid not in node_ids:
            errors.append(f"W16:role_node:{nid}")

    seen_mins = {}
    for nid, nmin, amin in mp["node_minimums"]:
        if nid not in node_ids:
            errors.append(f"W16:min_node:{nid}")
        if nid in seen_mins:
            errors.append(f"dup_min_node:{nid}")
        seen_mins[nid] = (nmin, amin)
        if not is_whole(nmin) or not is_whole(amin) or amin < 0 or amin > INT_MAX or abs(nmin) > INT_MAX:
            errors.append(f"range:node_min:{nid}")
        if nmin < 0 or nmin > amin:
            errors.append(f"W2:NEAR_MIN:{nid}")

    # W1
    for ref_nid, ref_cnt in REF_NET.items():
        if ref_nid in node_ids:
            amin = seen_mins.get(ref_nid, (0, 0))[1]
            if amin < 3 * ref_cnt:
                errors.append(f"W1:AREA_MIN:{ref_nid}:{amin}<{3*ref_cnt}")

    # W3
    if mp["NEAR_RADIUS"] >= mp["AREA_RADIUS"]:
        errors.append("W3:NEAR_RADIUS_not_smaller")

    # W4
    for ch in ("TREE_CHANCE", "BUSH_CHANCE", "ROCK_SLOPE_CHANCE", "ROCK_OUTCROP_CHANCE", "STRAY_CHANCE"):
        if mp[ch] > 1024:
            errors.append(f"W4:{ch}")

    # W6..W11
    if mp["LANE_SPACING"] < 4 or mp["LANE_SPACING"] > 16:
        errors.append("W6:LANE_SPACING")
    if mp["HILL_AMPLITUDE"] > 23:
        errors.append("W7:HILL_AMPLITUDE")
    if mp["HEIGHT_MAX"] < 72:
        errors.append("W8:HEIGHT_MAX")
    if mp["MOUNT_AMP"] > mp["HEIGHT_MAX"] - 31:
        errors.append("W9:MOUNT_AMP")
    if mp["MOUNT_THRESHOLD"] < 0 or mp["MOUNT_THRESHOLD"] > 1022:
        errors.append("W10:MOUNT_THRESHOLD")
    if mp["FOOT_START"] < mp["PAD_BLEND_END"] or mp["FOOT_START"] >= R_V:
        errors.append("W11:FOOT_START")

    # W15 & W17
    B_rc = (29 * mp["RIVER_WANDER_CUBES"]) // 512 + 1
    B_rw = (40 * mp["RIVER_WIDTH_VARIATION_CUBES"]) // 512 + 1
    B = B_rc + B_rw
    G_min = 16 * mp["START_RIVER_GAP"] - (16 + B) * mp["PAD_FLAT_RADIUS"] - 8
    m = (G_min + 15) // 16
    nb_lo = mp["RIVER_CENTRE_CUBES"] - mp["RIVER_WANDER_CUBES"] - (mp["RIVER_HALF_WIDTH_CUBES"] + (511 * mp["RIVER_WIDTH_VARIATION_CUBES"]) // 512)
    nb_hi = mp["RIVER_CENTRE_CUBES"] + (511 * mp["RIVER_WANDER_CUBES"]) // 512 - (mp["RIVER_HALF_WIDTH_CUBES"] - mp["RIVER_WIDTH_VARIATION_CUBES"])
    sz_lo = nb_lo // 16 - mp["START_RIVER_GAP"]
    sz_hi = nb_hi // 16 - mp["START_RIVER_GAP"]
    sx = mp["MAP_SIZE"] // 2
    if (sz_lo - mp["PAD_BLEND_END"] < 0 or sz_hi + mp["PAD_BLEND_END"] > mp["MAP_SIZE"] - 1
            or sx - mp["PAD_BLEND_END"] < 0 or sx + mp["PAD_BLEND_END"] > mp["MAP_SIZE"] - 1):
        errors.append("W15:start_place_outside_map")
    if m < 1:
        errors.append("W17:m_below_1")
    if mp["PAD_LEVEL_MAX"] > 4 + 3 * m:
        errors.append("W17:PAD_LEVEL_MAX")
    if B > 16 * mp["SHALLOW_BAND"]:
        errors.append("W17:B_above_shallow_band")

    return errors

m1 = make_m1_db()
print("M1 validate:", validate_db(m1))

# Test ALL AC 26, AC 27, AC 28, AC 9, AC 31 accept & reject fixtures!
def test_fixture(name, fn, expect_ok):
    d = copy.deepcopy(m1)
    fn(d)
    errs = validate_db(d)
    ok = (len(errs) == 0)
    status = "PASS" if ok == expect_ok else "MISMATCH!!!"
    print(f"[{status}] {name}: ok={ok} (expected {expect_ok}), errs={errs}")

print("\n--- AC 9 & AC 31 accept fixtures ---")
test_fixture("AC3: 2 villagers, 7 wood", lambda d: d["start_setup"].update({"starting_villagers": 2, "starting_stock": {"wood": 7}}), True)
test_fixture("AC9: empty nodes & buildings + empty node lists + no bldg req", lambda d: (
    d.update({"nodes": [], "buildings": []}),
    [b.update({"growth": []}) for b in d["biomes"]],
    d["map_params"].update({"node_roles": [], "node_minimums": []}),
    d["eras"][0]["requirements"].update({"need_count": {}})
), True)
test_fixture("AC31: empty nodes + empty growth/roles/mins (keep buildings!)", lambda d: (
    d.update({"nodes": []}),
    [b.update({"growth": []}) for b in d["biomes"]],
    d["map_params"].update({"node_roles": [], "node_minimums": []})
), True)
test_fixture("AC31: empty nodes + non-empty mins -> Reject W16", lambda d: d.update({"nodes": []}), False)

print("\n--- AC 26 boundary accept fixtures ---")
test_fixture("AC26: walkable last band", lambda d: d["altitude_bands"][-1].update({"walkable": True}), True)
test_fixture("AC26: START_BIOME_RADIUS=43, BLEND=12", lambda d: d["terrain_rules"].update({"START_BIOME_RADIUS": 43, "START_BIOME_BLEND": 12}), True)
test_fixture("AC26: T_BASE=340", lambda d: d["terrain_rules"].update({"T_BASE": 340}), True)
test_fixture("AC26: bands 0, 16, 48 mountain, 72 highland (from Terrain AC14)", lambda d: d.update({"altitude_bands": [
    {"id": "lowland", "name": "Lowland", "min_height": 0, "walkable": True, "modifiers": []},
    {"id": "hills", "name": "Hills", "min_height": 16, "walkable": True, "modifiers": []},
    {"id": "mountain", "name": "Mountain", "min_height": 48, "walkable": True, "modifiers": []},
    {"id": "highland", "name": "Highland", "min_height": 72, "walkable": True, "modifiers": []},
]}), True)

print("\n--- AC 27 reject fixtures (check isolation!) ---")
test_fixture("AC27: HEIGHT_MAX=71, MOUNT_AMP=40 (isolate W8)", lambda d: d["map_params"].update({"HEIGHT_MAX": 71, "MOUNT_AMP": 40}), False)
test_fixture("AC27: MOUNT_AMP=66, HEIGHT_MAX=96 (isolate W9)", lambda d: d["map_params"].update({"MOUNT_AMP": 66, "HEIGHT_MAX": 96}), False)
test_fixture("AC27: MAP_SIZE=96, RADIUS=32, BLEND=8 (R_V 40 > 39)", lambda d: (
    d["map_params"].update({"MAP_SIZE": 96}),
    d["terrain_rules"].update({"START_BIOME_RADIUS": 32, "START_BIOME_BLEND": 8})
), False)
test_fixture("AC27: RIVER_CENTRE_CUBES=814 (W15)", lambda d: d["map_params"].update({"RIVER_CENTRE_CUBES": 814}), False)
test_fixture("AC27: WANDER=240, PAD_MAX=16 (W17 pad)", lambda d: d["map_params"].update({"RIVER_WANDER_CUBES": 240, "PAD_LEVEL_MAX": 16}), False)
test_fixture("AC27: GAP=15, PAD_MAX=4 (W17 m>=1)", lambda d: d["map_params"].update({"START_RIVER_GAP": 15, "PAD_LEVEL_MAX": 4}), False)
test_fixture("AC27: SB=1, WANDER=240, PAD_MAX=10 (W17 bank)", lambda d: d["map_params"].update({"SHALLOW_BAND": 1, "RIVER_WANDER_CUBES": 240, "PAD_LEVEL_MAX": 10}), False)

print("\n--- AC 27 boundary accept fixtures ---")
test_fixture("AC27: AREA_MIN 27, 6, 42", lambda d: d["map_params"].update({"node_minimums": [("tree", 4, 27), ("rock", 1, 6), ("bush", 3, 42)]}), True)
test_fixture("AC27: LANE_SPACING 4", lambda d: d["map_params"].update({"LANE_SPACING": 4}), True)
test_fixture("AC27: LANE_SPACING 16", lambda d: d["map_params"].update({"LANE_SPACING": 16}), True)
test_fixture("AC27: HILL_AMPLITUDE 23", lambda d: d["map_params"].update({"HILL_AMPLITUDE": 23}), True)
test_fixture("AC27: HEIGHT_MAX 72, MOUNT_AMP 41", lambda d: d["map_params"].update({"HEIGHT_MAX": 72, "MOUNT_AMP": 41}), True)
test_fixture("AC27: MOUNT_AMP 65, HEIGHT_MAX 96", lambda d: d["map_params"].update({"MOUNT_AMP": 65, "HEIGHT_MAX": 96}), True)
test_fixture("AC27: MOUNT_THRESHOLD 0", lambda d: d["map_params"].update({"MOUNT_THRESHOLD": 0}), True)
test_fixture("AC27: MOUNT_THRESHOLD 1022", lambda d: d["map_params"].update({"MOUNT_THRESHOLD": 1022}), True)
test_fixture("AC27: FOOT_START 15", lambda d: d["map_params"].update({"FOOT_START": 15}), True)
test_fixture("AC27: FOOT_START 51", lambda d: d["map_params"].update({"FOOT_START": 51}), True)
test_fixture("AC27: MAP_SIZE 96, RADIUS 32, BLEND 7 (R_V 39)", lambda d: (
    d["map_params"].update({"MAP_SIZE": 96}),
    d["terrain_rules"].update({"START_BIOME_RADIUS": 32, "START_BIOME_BLEND": 7})
), True)
test_fixture("AC27: MAP_SIZE 256, RADIUS 40, BLEND 20 (R_V 60 <= 119)", lambda d: (
    d["map_params"].update({"MAP_SIZE": 256}),
    d["terrain_rules"].update({"START_BIOME_RADIUS": 40, "START_BIOME_BLEND": 20})
), True)
test_fixture("AC27: RIVER_CENTRE_CUBES 815", lambda d: d["map_params"].update({"RIVER_CENTRE_CUBES": 815}), True)
test_fixture("AC27: START_RIVER_GAP 16, PAD_LEVEL_MAX 7", lambda d: d["map_params"].update({"START_RIVER_GAP": 16, "PAD_LEVEL_MAX": 7}), True)
test_fixture("AC27: SB=1, WANDER=224, PAD_MAX=10", lambda d: d["map_params"].update({"SHALLOW_BAND": 1, "RIVER_WANDER_CUBES": 224, "PAD_LEVEL_MAX": 10}), True)
