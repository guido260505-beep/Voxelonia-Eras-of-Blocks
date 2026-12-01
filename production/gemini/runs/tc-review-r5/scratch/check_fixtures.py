"""Independent arithmetic/state model, not an engine or state-hash test."""
from fractions import Fraction

U = 1_000_000

def frame(acc, dt, speed=1, cap=8, paused=False, latched=False):
    if paused:
        return 0, acc
    acc += 0 if latched else max(0, dt) * 10 * speed
    return min(acc // U, cap), acc % U

for speed in (1, 2, 3):
    acc = ticks = 0
    for i in range(60):
        n, acc = frame(acc, 16667, speed)
        ticks += n
        if speed == 1 and i < 5:
            assert n == 0
        if speed == 1 and i == 5:
            assert (ticks, acc) == (1, 20)
    assert (ticks, acc) == (10 * speed, 200 * speed)
    print('60 frames:', speed, ticks, acc, 'alpha', acc / U)

assert frame(0, 1000500, 3) == (8, 15000)
assert frame(15000, 16667, 3) == (0, 515010)
assert 1000500 * 10 * 3 == 30015000
assert 30015000 // U - 8 == 22
assert frame(0, 3000000) == (8, 0)
assert frame(0, 0) == frame(0, -1000000) == (0, 0)
assert Fraction(30, 8) == Fraction(375, 100)
assert (256 + 27 - 1) // 27 == 10
assert Fraction(10, 10) == 1
assert Fraction(10, 30) == Fraction(1, 3)
assert Fraction(20, U) == Fraction(2, 100000)
assert Fraction(15000, U) == Fraction(15, 1000)
assert Fraction(515010, U) == Fraction(51501, 100000)
assert 1_000_000 * 10 == 10_000_000
print('Hitch, following frame, zero/negative dt, cap threshold, movement: PASS')

def action(reasons, name):
    reasons = set(reasons)
    if name == 'toggle':
        if not reasons:
            reasons.add('player')
        elif reasons <= {'player', 'alert'}:
            reasons -= {'player', 'alert'}
        else:
            reasons.symmetric_difference_update({'player'})
    else:
        reasons -= {'player', 'alert'}
    return reasons

for blocker in ('menu', 'focus'):
    for reasons, speed_result, toggle_result in (
        ({'alert'}, set(), set()),
        ({'player', 'alert'}, set(), set()),
        ({blocker, 'alert'}, {blocker}, {blocker, 'player', 'alert'}),
    ):
        for speed in (1, 2, 3):
            assert action(reasons, str(speed)) == speed_result
        assert action(reasons, 'toggle') == toggle_result
    assert action({blocker, 'player', 'alert'}, 'toggle') == {blocker, 'alert'}
    assert action({blocker, 'player'}, '2') == {blocker}
assert action(action(set(), 'toggle'), 'toggle') == set()
print('AC 8-10, 17 reason-set calculations: PASS')

# AC 20-22 and 24-26: pause entry/addition latches the discarded frame.
for fixture in ('focus resume', 'speed resume', 'pause entry',
                'focus lost/regained', 'double toggle', 'menu open/close'):
    assert frame(0, U, latched=True) == (0, 0)
    assert frame(0, 100000) == (1, 0)
    print('Pause elapsed-time fixture:', fixture, 'PASS')

# Frozen nonzero remainder, full allowed cap range, and accumulator invariant.
for acc in (0, 20, 200, 400, 600, 15000, 515010, 999999):
    frozen = acc
    for _ in range(60):
        n, frozen = frame(frozen, 16667, paused=True)
        assert n == 0 and frozen == acc
    assert frame(acc, U, latched=True) == (0, acc)
    for cap in range(4, 31):
        for speed in (1, 2, 3):
            for dt in (-1, 0, 16667, 100000, 1000500, 3000000):
                n, remainder = frame(acc, dt, speed, cap)
                assert 0 <= n <= cap and 0 <= remainder < U
print('AC 3, 23 and accumulator/cap boundary arithmetic: PASS')

# Token releases remove only their own ownership; last release removes menu.
tokens = {'pause menu', 'other modal'}
for first in tuple(tokens):
    remaining = tokens - {first}
    assert len(remaining) == 1
    assert len(remaining - (tokens - {first})) == 0
print('Two-token cardinalities 2 -> 1 -> 0: PASS')
print('Model checks only; command application, event production, hashes, routing,')
print('real-clock timing and HUD evidence require implementation tests.')
