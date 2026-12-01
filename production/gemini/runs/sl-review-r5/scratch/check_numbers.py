"""Independent arithmetic and rule counterexamples; no game implementation invoked."""
from decimal import Decimal
from math import ceil

assert 2**32 - 1 == 4_294_967_295
assert 2**31 - 1 == 2_147_483_647
assert 128 * 256 - 1 == 32_767
assert 128 - 1 == 127
assert 128 * Decimal('1.6') == Decimal('204.8')
assert 16 * Decimal('0.1') == Decimal('1.6')
assert 5 * 60 == 300
assert 10 * 60 == 600
assert 500 + 100 == 600
assert 500 / 10 == 50 and 600 / 10 == 60 and 1000 / 10 == 100
assert 50 / (1000 / 60) == 3
assert ceil(Decimal('.99') * 20) == 20
assert 4300 - 4292 == 8

slots = {}
selected = []
for seq in range(1, 5):
    empty = [n for n in range(1, 4) if n not in slots]
    slot = min(empty) if empty else min(slots, key=lambda n: (slots[n], n))
    selected.append(slot)
    slots[slot] = seq
assert selected == [1, 2, 3, 1]
assert sorted(slots.values()) == [2, 3, 4]
dates = {1: 100, 2: 200, 3: 50, 4: 25}
assert sorted(slots.values()) == [2, 3, 4]  # dates never enter selection
assert min({1: 7, 2: 7}, key=lambda n: (7, n)) == 1

# World Core Rules 4/16 forbid building on each of these terrains;
# Save/Load's stated footprint predicate accepts all four.
for terrain in ('shallow_water', 'rock', 'snow', 'peak_land'):
    in_bounds, deep_water, buildable = True, False, False
    assert in_bounds and not deep_water
    assert not buildable

# Core explicitly applies a late queued command next tick; Save/Load refuses it.
saved_tick, command_tick = 500, 499
assert command_tick <= saved_tick + 1
assert not command_tick >= saved_tick

print('PASS: numeric bounds, conversions, timer, tick arithmetic, frame budget,')
print('nearest-rank percentile, fixture headroom, rotation/tie fixtures.')
print('COUNTEREXAMPLES: permissive building predicate; late queued command refusal.')
print('Not executed: map generation, state hashes, storage integration or profiling.')
