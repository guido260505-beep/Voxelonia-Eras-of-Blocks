from decimal import Decimal
from math import ceil

checks = {
    'uint32 maximum': (2**32 - 1, 4294967295),
    'uint32 first invalid upper value': (2**32, 4294967296),
    'stock ceiling': (2**31 - 1, 2147483647),
    'position maximum': (128 * 256 - 1, 32767),
    'tile maximum': (128 - 1, 127),
    'map side metres': (128 * Decimal('1.6'), Decimal('204.8')),
    'tile metres from registry': (16 * Decimal('0.1'), Decimal('1.6')),
    'metre in sub-tile units': (Decimal(256) / Decimal('1.6'), Decimal(160)),
    'five running minutes': (5 * 60, 300),
    'ten paused minutes contribution': (10 * 60 * 0, 0),
    'loaded continuation tick': (500 + 100, 600),
    'snapshot frames at 60 fps': (Decimal(50) * 60 / 1000, Decimal(3)),
    'nearest rank p99 for 20 samples': (ceil(Decimal('0.99') * 20), 20),
    'node fixture margin over cited sample': (4300 - 4292, 8),
}
for name, (actual, expected) in checks.items():
    assert actual == expected, (name, actual, expected)
    print(f'{name}: {actual} OK')

slots = {}
for seq, wall_date in enumerate([100, 200, 50, 25], 1):
    empty = [slot for slot in range(1, 4) if slot not in slots]
    slot = min(empty) if empty else min(slots, key=lambda s: (slots[s][0], s))
    slots[slot] = (seq, wall_date)
assert sorted(seq for seq, _ in slots.values()) == [2, 3, 4]
print(f'rotation slots after four writes: {slots} OK')
assert min({1: 7, 2: 7, 3: 8}, key=lambda s: ({1: 7, 2: 7, 3: 8}[s], s)) == 1
print('equal-sequence eviction chooses slot 1 OK')
print('single-frame target at 60 fps: 16.666666... ms')
print('150-400 KB and source sample maximum are not measurements reproduced by this script.')
