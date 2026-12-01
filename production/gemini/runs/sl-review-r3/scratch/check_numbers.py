from math import ceil

checks = {
    'maximum unsigned 32-bit seed': (2**32 - 1, 4294967295),
    'maximum signed 32-bit stock': (2**31 - 1, 2147483647),
    'minimum 64-bit hash hexadecimal digits': (64 // 4, 16),
    'five-minute autosave interval in seconds': (5 * 60, 300),
    'ten paused minutes in seconds (excluded from timer)': (10 * 60, 600),
    'round-trip continuation tick': (500 + 100, 600),
    'loaded game after advancing from 500 to 600': (600 - 500, 100),
    'snapshot ceiling in 60-Hz frames': (50 / (1000 / 60), 3),
    'nearest-rank p99 index for 20 samples': (ceil(.99 * 20), 20),
    'M1 map side in metres': (128 * 16 * .1, 204.8),
    'M1 maximum sub-tile coordinate': (128 * 256 - 1, 32767),
    'maximum movement path tiles in fixture': (1000 * 64, 64000),
    'fixture nodes above reported sample maximum': (4300 - 4292, 8),
    'first unsupported newer format': (1 + 1, 2),
    'first refused overlong manual name': (48 + 1, 49),
}
for name, (actual, expected) in checks.items():
    assert actual == expected, (name, actual, expected)
    print(f'{name}: {actual}')

slots = {}
for sequence in range(1, 5):
    empty = [slot for slot in range(1, 4) if slot not in slots]
    slot = min(empty) if empty else min(slots, key=lambda s: (slots[s], s))
    slots[slot] = sequence
assert slots == {1: 4, 2: 2, 3: 3}
assert sorted(slots.values()) == [2, 3, 4]
print(f'four autosaves with KEEP=3: {slots}; dates do not enter selection')
equal_sequence_slots = {1: 7, 2: 7, 3: 7}
assert min(equal_sequence_slots, key=lambda s: (equal_sequence_slots[s], s)) == 1
assert sorted(equal_sequence_slots, key=lambda s: (equal_sequence_slots[s], s), reverse=True)[:2] == [3, 2]
print('equal-sequence eviction removes slot 1; reducing KEEP to 2 retains slots 3 and 2')
print(f'passed {len(checks)} arithmetic checks and rotation/tie checks')
