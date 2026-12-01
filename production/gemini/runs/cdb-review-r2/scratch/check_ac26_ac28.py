import copy
from check_all_fixtures_and_crossrefs import make_m1_db, validate_db, test_fixture

print("=== Checking ALL Terrain AC 14 fixtures ===")
# V1: missing climate cell
test_fixture("V1: 11 climate cells", lambda d: d["climate_bands"]["cells"].pop(), False)
# V2: missing required ids
for tid in ("earth", "rock", "snow", "shallow_water", "deep_water"):
    test_fixture(f"V2: missing terrain {tid}", lambda d, t=tid: (
        d.update({"terrain_types": [r for r in d["terrain_types"] if r["id"] != t]}),
        # keep biome references valid if rock removed so V2 is isolated
    ), False)
for bid in ("mountain", "temperate"):
    test_fixture(f"V2: missing biome {bid}", lambda d, b=bid: d.update({"biomes": [r for r in d["biomes"] if r["id"] != b]}), False)
test_fixture("V2: empty band table", lambda d: d.update({"altitude_bands": []}), False)
test_fixture("V2: band table without highland", lambda d: d.update({"altitude_bands": [r for r in d["altitude_bands"] if r["id"] != "highland"]}), False)

# V3: duplicate ids
test_fixture("V3: dup terrain", lambda d: d["terrain_types"].append(copy.deepcopy(d["terrain_types"][0])), False)
test_fixture("V3: dup biome", lambda d: d["biomes"].append(copy.deepcopy(d["biomes"][0])), False)
test_fixture("V3: dup band", lambda d: d["altitude_bands"].append(copy.deepcopy(d["altitude_bands"][0])), False)

# V4: unknown refs
test_fixture("V4: biome unknown ground", lambda d: d["biomes"][0].update({"ground": "lava"}), False)
test_fixture("V4: climate cell unknown biome", lambda d: d["climate_bands"]["cells"].__setitem__(0, "jungle"), False)
test_fixture("V4: growth unknown node", lambda d: d["biomes"][0]["growth"].append(("cactus", 50)), False)

# V5: first band at 16
test_fixture("V5: first band at 16", lambda d: d["altitude_bands"][0].update({"min_height": 16}) or d["altitude_bands"][1].update({"min_height": 24}), False)

# V6: equal and decreasing
test_fixture("V6: equal (0, 16, 16, 48, 72)", lambda d: d["altitude_bands"][2].update({"min_height": 16}), False)
test_fixture("V6: decreasing (0, 32, 16, 48, 72)", lambda d: (d["altitude_bands"][1].update({"min_height": 32}), d["altitude_bands"][2].update({"min_height": 16})), False)

# V7: START_BIOME_RADIUS 31 with AREA_RADIUS 32
test_fixture("V7: START_BIOME_RADIUS 31", lambda d: d["terrain_rules"].update({"START_BIOME_RADIUS": 31}), False)

# V8: START_BIOME_RADIUS 44 with BLEND 12 (56 > 55)
test_fixture("V8: 44 + 12 = 56 > 55", lambda d: d["terrain_rules"].update({"START_BIOME_RADIUS": 44, "START_BIOME_BLEND": 12}), False)

# V9: T_BASE 300
test_fixture("V9: T_BASE 300", lambda d: d["terrain_rules"].update({"T_BASE": 300}), False)

# V10: highland 24, mountain 40, peak 44 without mountain
test_fixture("V10: highland at 24", lambda d: d["altitude_bands"][2].update({"min_height": 24}), False)
test_fixture("V10: mountain at 40", lambda d: d["altitude_bands"][3].update({"min_height": 40}), False)
test_fixture("V10: peak at 44 without mountain", lambda d: d.update({"altitude_bands": [
    {"id": "lowland", "name": "Lowland", "min_height": 0, "walkable": True, "modifiers": []},
    {"id": "hills", "name": "Hills", "min_height": 16, "walkable": True, "modifiers": []},
    {"id": "highland", "name": "Highland", "min_height": 32, "walkable": True, "modifiers": []},
    {"id": "peak", "name": "Peak", "min_height": 44, "walkable": False, "modifiers": []},
]}), False)

# V11: climate thresholds
test_fixture("V11: equal tt (256, 256, 768)", lambda d: d["climate_bands"].update({"temperature_thresholds": [256, 256, 768]}), False)
test_fixture("V11: decreasing ht (683, 341)", lambda d: d["climate_bands"].update({"humidity_thresholds": [683, 341]}), False)
test_fixture("V11: threshold 1024", lambda d: d["climate_bands"].update({"temperature_thresholds": [256, 512, 1024]}), False)
test_fixture("V11: threshold 0", lambda d: d["climate_bands"].update({"temperature_thresholds": [0, 512, 768]}), False)

# V12: SNOW_TEMP <= ARCTIC_TEMP
test_fixture("V12: SNOW_TEMP 100 == ARCTIC_TEMP 100", lambda d: d["terrain_rules"].update({"SNOW_TEMP": 100, "ARCTIC_TEMP": 100}), False)
test_fixture("V12: SNOW_TEMP 150 < ARCTIC_TEMP 200", lambda d: d["terrain_rules"].update({"SNOW_TEMP": 150, "ARCTIC_TEMP": 200}), False)

print("\n=== Checking AC 28 accept & reject fixtures ===")
test_fixture("AC28 accept: modifier 0", lambda d: d["terrain_types"][0]["modifiers"].append(("move_cost", 0)), True)
test_fixture("AC28 accept: modifier -2147483647", lambda d: d["terrain_types"][0]["modifiers"].append(("sight", -2147483647)), True)
test_fixture("AC28 reject: modifier -2147483648", lambda d: d["terrain_types"][0]["modifiers"].append(("sight", -2147483648)), False)
test_fixture("AC28 reject: modifier +2147483648", lambda d: d["terrain_types"][0]["modifiers"].append(("sight", 2147483648)), False)
test_fixture("AC28 accept: palette_base 0 and 17", lambda d: None, True)
test_fixture("AC28 reject: palette_base 18", lambda d: d["terrain_types"][0].update({"palette_base": 18}), False)
test_fixture("AC28 reject: palette_base -1", lambda d: d["terrain_types"][0].update({"palette_base": -1}), False)
test_fixture("AC28 reject: biome id none", lambda d: d["biomes"].append({"id": "none", "name": "None", "ground": "grass", "growth": []}), False)
for div_f in ("WATER_REACH", "START_BIOME_BLEND", "MIN_COST_PCT", "MAX_COST_PCT", "MIN_RATE_PCT", "MAX_RATE_PCT"):
    test_fixture(f"AC28 reject divisor {div_f}=0", lambda d, f=div_f: d["terrain_rules"].update({f: 0}), False)
for div_f in ("INLAND_RAMP", "MOUNT_P"):
    test_fixture(f"AC28 reject divisor {div_f}=0", lambda d, f=div_f: d["map_params"].update({f: 0}), False)
