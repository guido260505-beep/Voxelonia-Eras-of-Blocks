import json

checks = {
    'seed_max': 2**32 - 1,
    'tick_500_plus_100': 500 + 100,
    'tick_500_seconds': 500 / 10,
    'tick_600_seconds': 600 / 10,
    'tick_1000_seconds': 1000 / 10,
    'five_minutes_seconds': 5 * 60,
    'ten_paused_minutes_seconds': 10 * 60,
    'fifty_ms_in_60fps_frames': 50 / (1000 / 60),
    'one_60fps_frame_ms': 1000 / 60,
    'node_fixture_headroom': 4300 - 4292,
    'map_tiles': 128**2,
    'position_max': 128 * 256 - 1,
    'map_side_metres': 128 * 16 * 0.1,
    'fixture_path_tiles_max': 1000 * 64,
}
slots = {}
trace = []
for seq in range(1, 5):
    empty = [i for i in range(1, 4) if i not in slots]
    slot = min(empty) if empty else min(slots, key=lambda i: (slots[i], i))
    slots[slot] = seq
    trace.append(slot)
checks['autosave_slot_trace'] = trace
checks['retained_sequences'] = sorted(slots.values())
assert checks['seed_max'] == 4294967295
assert checks['tick_500_plus_100'] == 600
assert checks['five_minutes_seconds'] == 300
assert abs(checks['fifty_ms_in_60fps_frames'] - 3) < 1e-12
assert checks['autosave_slot_trace'] == [1, 2, 3, 1]
assert checks['retained_sequences'] == [2, 3, 4]
assert checks['node_fixture_headroom'] == 8
print(json.dumps(checks, indent=2))
