from math import ceil

UNIT = 1_000_000

def frame(acc, dt, speed=1, was_running=True, running=True, cap=8, steps=0):
    if was_running and running:
        acc += max(0, dt) * 10 * speed
    due = acc // UNIT if running else 0
    ticks = min(due, cap) if running else steps
    return ticks, acc % UNIT if running else acc, running

for speed in (1, 2, 3):
    acc = ticks = 0
    for i in range(60):
        n, acc, _ = frame(acc, 16667, speed)
        ticks += n
        if speed == 1 and i < 6:
            print('AC2 frame', i + 1, n, acc, acc / UNIT)
    assert (ticks, acc) == (10 * speed, 200 * speed)
    print('AC1 steady', speed, ticks, acc)
    acc = ticks = 0
    was = False
    for i in range(60):
        n, acc, was = frame(acc, 16667, speed, was)
        ticks += n
    print('AC1 first frame is resume', speed, ticks, acc)

n, acc, _ = frame(0, 1000500, 3)
assert (n, acc) == (8, 15000)
n2, acc2, _ = frame(acc, 16667, 3)
assert (n2, acc2) == (0, 515010)
print('AC5 hitch and next', n, acc, n2, acc2)
assert frame(0, 3000000)[:2] == (8, 0)
for dt in (0, -1):
    assert frame(0, dt)[:2] == (0, 0)
for reason in ('focus', 'player'):
    resumed = frame(0, 1000000, was_running=False)
    assert resumed == (0, 0, True)
    assert frame(resumed[1], 100000, was_running=resumed[2])[:2] == (1, 0)
assert frame(0, 1000000, running=False)[:2] == (0, 0)
for steps in (0, 1, 3):
    assert frame(321000, 16667, running=False, steps=steps)[:2] == (steps, 321000)
print('AC3,6,15,20,21,22 accumulator checks passed')

def action(reasons, toggle=False):
    reasons = set(reasons)
    if toggle and not reasons:
        return {'player'}
    if not toggle or reasons <= {'player', 'alert'}:
        return reasons - {'player', 'alert'}
    return reasons ^ {'player'}

for owner in ('menu', 'focus'):
    for reasons, speed_result, toggle_result in (
        ({'alert'}, set(), set()),
        ({'player', 'alert'}, set(), set()),
        ({owner, 'alert'}, {owner}, {owner, 'player', 'alert'}),
    ):
        assert action(reasons) == speed_result
        assert action(reasons, True) == toggle_result
    assert action({owner, 'player', 'alert'}, True) == {owner, 'alert'}
assert action(set(), True) == {'player'}
print('AC8,9,17 reason transitions passed')
assert 30 / 8 == 3.75
assert ceil(256 / 27) / 10 == 1
print('cap threshold', 30 / 8, 'flat-grass tile seconds', ceil(256 / 27) / 10)
print('Numeric checks complete; this models the design, not an implemented core or hash/event tests.')
