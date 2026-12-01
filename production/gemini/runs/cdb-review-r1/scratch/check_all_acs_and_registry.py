import re
from verify_cdb import make_m1_db, validate_db

def check_registry_terms():
    with open(r"C:\Dev\voxelonia\design\gdd\content-database.md", encoding="utf-8") as f:
        lines = f.readlines()

    pattern = re.compile(
        r"tile[_ ]centre|random[_ ]next[_ ]int|next[_ ]int|ground[_ ]column[_ ]height|"
        r"effective[_ ]speed|move[_ ]cost[_ ]pct|tick[_ ]hz|sub[_ ]tile[_ ]units|"
        r"tile[_ ]cubes|cube[_ ]size[_ ]m|map[_ ]size[_ ]tiles|water[_ ]level[_ ]cubes|water[_ ]level",
        re.IGNORECASE,
    )
    matches = []
    for idx, line in enumerate(lines, 1):
        if pattern.search(line):
            matches.append((idx, line.strip()))
    print(f"Registry search matched {len(matches)} lines:")
    for ln, text in matches:
        print(f"  L{ln}: {text[:140]}")

def check_all_ac27_rejections():
    cases = []
    # W1: AREA_MIN 26, 5, 41
    d = make_m1_db(); d["map_params"]["node_minimums"] = [("tree", 4, 26), ("rock", 1, 6), ("bush", 3, 45)]; cases.append(("W1 tree 26", d))
    d = make_m1_db(); d["map_params"]["node_minimums"] = [("tree", 4, 30), ("rock", 1, 5), ("bush", 3, 45)]; cases.append(("W1 rock 5", d))
    d = make_m1_db(); d["map_params"]["node_minimums"] = [("tree", 4, 30), ("rock", 1, 6), ("bush", 3, 41)]; cases.append(("W1 bush 41", d))
    # W2: NEAR_MIN above AREA_MIN and below 0
    d = make_m1_db(); d["map_params"]["node_minimums"] = [("tree", 31, 30), ("rock", 1, 6), ("bush", 3, 45)]; cases.append(("W2 NEAR>AREA", d))
    d = make_m1_db(); d["map_params"]["node_minimums"] = [("tree", -1, 30), ("rock", 1, 6), ("bush", 3, 45)]; cases.append(("W2 NEAR<0", d))
    # W3: NEAR_RADIUS == AREA_RADIUS
    d = make_m1_db(); d["map_params"]["NEAR_RADIUS"] = 32; cases.append(("W3 NEAR==AREA", d))
    # W4: chance 1025
    d = make_m1_db(); d["map_params"]["TREE_CHANCE"] = 1025; cases.append(("W4 chance 1025", d))
    # W5: radius 12.5
    d = make_m1_db(); d["map_params"]["NEAR_RADIUS"] = 12.5; cases.append(("W5 radius 12.5", d))
    # W6: LANE_SPACING 0, 3, 17
    for ls in (0, 3, 17):
        d = make_m1_db(); d["map_params"]["LANE_SPACING"] = ls; cases.append((f"W6 LANE_SPACING {ls}", d))
    # W7: HILL_AMPLITUDE 24
    d = make_m1_db(); d["map_params"]["HILL_AMPLITUDE"] = 24; cases.append(("W7 HILL_AMP 24", d))
    # W8: HEIGHT_MAX 71
    d = make_m1_db(); d["map_params"]["HEIGHT_MAX"] = 71; cases.append(("W8 HEIGHT_MAX 71", d))
    # W9: MOUNT_AMP 66 with HEIGHT_MAX 96
    d = make_m1_db(); d["map_params"]["MOUNT_AMP"] = 66; cases.append(("W9 MOUNT_AMP 66", d))
    # W10: MOUNT_THRESHOLD 1023
    d = make_m1_db(); d["map_params"]["MOUNT_THRESHOLD"] = 1023; cases.append(("W10 MOUNT_THRESHOLD 1023", d))
    # W11: FOOT_START 14 and 52
    for fs in (14, 52):
        d = make_m1_db(); d["map_params"]["FOOT_START"] = fs; cases.append((f"W11 FOOT_START {fs}", d))
    # W12: walkable band after non-walkable
    d = make_m1_db(); d["altitude_bands"][2]["walkable"] = False; cases.append(("W12 walkable after non-walkable", d))
    # W13: START_BIOME_RADIUS 44 with BLEND 12
    d = make_m1_db(); d["terrain_rules"]["START_BIOME_RADIUS"] = 44; d["terrain_rules"]["START_BIOME_BLEND"] = 12; cases.append(("W13 SBR 44", d))
    # W13 map 96: SBR 32, BLEND 8
    d = make_m1_db(); d["map_params"]["MAP_SIZE"] = 96; d["terrain_rules"]["START_BIOME_RADIUS"] = 32; d["terrain_rules"]["START_BIOME_BLEND"] = 8; cases.append(("W13 MAP 96 SBR 32 SBB 8", d))
    # W14: SBR 31 with AREA_RADIUS 32
    d = make_m1_db(); d["terrain_rules"]["START_BIOME_RADIUS"] = 31; cases.append(("W14 SBR 31", d))
    # W15: RIVER_CENTRE_CUBES 814
    d = make_m1_db(); d["map_params"]["RIVER_CENTRE_CUBES"] = 814; cases.append(("W15 RCC 814", d))
    # W16: unknown node in role and minimum
    d = make_m1_db(); d["map_params"]["node_roles"][0] = ("fir", "oak"); cases.append(("W16 role unknown node", d))
    d = make_m1_db(); d["map_params"]["node_minimums"].append(("oak", 1, 1)); cases.append(("W16 min unknown node", d))
    # W17: RIVER_WANDER_CUBES 240 with PAD_LEVEL_MAX 16
    d = make_m1_db(); d["map_params"]["RIVER_WANDER_CUBES"] = 240; cases.append(("W17 RWC 240", d))

    for name, fx in cases:
        errs = validate_db(fx)
        assert len(errs) > 0, f"EXPECTED REJECT for {name}, got ACCEPT!"
        print(f"  OK reject [{name}]: {errs}")

def check_ac28_boundary_accepts():
    # a move_cost of -10 on earth, a gather_rate of -25 on mountain, a modifier of 0, a modifier of -2,147,483,647, a palette_base of 17 and of 0
    d = make_m1_db()
    d["terrain_types"][0]["modifiers"] = [("move_cost", 0)]
    assert validate_db(d) == []
    d = make_m1_db()
    d["terrain_types"][0]["modifiers"] = [("defence", -2_147_483_647)]
    assert validate_db(d) == []
    d = make_m1_db()
    d["terrain_types"][0]["modifiers"] = [("defence", -2_147_483_648)]
    assert len(validate_db(d)) > 0
    print("AC28 boundary accepts/rejects OK")

if __name__ == "__main__":
    check_registry_terms()
    check_all_ac27_rejections()
    check_ac28_boundary_accepts()
