from fractions import Fraction

def frame(acc, dt, speed=1, cap=8, paused=False, steps=0):
    if paused:
        return steps, acc
    total = acc + max(dt, 0) * 10 * speed
    return min(total // 1000000, cap), total % 1000000

for speed in (1, 2, 3):
    acc = ticks = 0
    rows = []
    for i in range(60):
        n, acc = frame(acc, 16667, speed)
        ticks += n
        rows.append((n, acc))
    assert (ticks, acc) == (10 * speed, 200 * speed)
    if speed == 1:
        assert rows[:5] == [(0, 166670 * i) for i in range(1, 6)]
        assert rows[5] == (1, 20)
    print('60 frames', speed, ticks, acc, float(Fraction(acc, 1000000)))
assert frame(0, 1000500, 3) == (8, 15000)
assert frame(15000, 16667, 3) == (0, 515010)
assert frame(0, 3000000) == (8, 0)
assert frame(0, 0) == frame(0, -16667) == (0, 0)
for steps in (0, 1, 3):
    assert frame(456789, 16667, paused=True, steps=steps) == (steps, 456789)
print('AC 2/3/5/6/15 arithmetic passed; threshold fps', Fraction(30, 8))

def action(reasons, speed, request):
    reasons = set(reasons)
    if request in (1, 2, 3):
        return reasons - {'player', 'alert'}, request
    if not reasons:
        reasons.add('player')
    elif reasons <= {'player', 'alert'}:
        reasons -= {'player', 'alert'}
    else:
        reasons.symmetric_difference_update({'player'})
    return reasons, speed
for external in ('menu', 'focus'):
    for original, expected_speed, expected_toggle in [
        ({'alert'}, set(), set()),
        ({'player', 'alert'}, set(), set()),
        ({external, 'alert'}, {external}, {external, 'player', 'alert'})]:
        for speed in (1, 2, 3):
            assert action(original, 1, speed) == (expected_speed, speed)
        assert action(original, 2, 'toggle') == (expected_toggle, 2)
    assert action({external, 'player', 'alert'}, 2, 'toggle') == ({external, 'alert'}, 2)
print('AC 17 all reason fixtures passed')
print('resume after suspended focused-pause interval, literal frame sequence:', frame(0, 1000000, 1))
assert Fraction(1000000 * 10, 1000000) == 10
assert (256 + 26) // 27 == 10
print('flat-grass tile crossing:', 10, 'ticks =', Fraction(10, 10), 'second')
print('All arithmetic assertions passed. This is a specification model, not game implementation testing.')
