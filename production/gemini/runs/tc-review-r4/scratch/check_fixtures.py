"""Independent arithmetic/contract model, not an implementation test."""
import json
from fractions import Fraction

U = 1_000_000
results = {}

def frame(acc=0, dt=16667, speed=1, was=True, running=True, cap=8):
    if was and running:
        acc += max(0, dt) * 10 * speed
    n = min(acc // U, cap) if running else 0
    if running:
        acc %= U
    assert 0 <= acc < U
    return n, acc

for speed in (1, 2, 3):
    acc = ticks = 0
    first = []
    for i in range(60):
        n, acc = frame(acc, speed=speed)
        ticks += n
        if i < 6:
            first.append([n, acc])
    assert (ticks, acc) == (10 * speed, 200 * speed)
    results[f'60_frames_{speed}x'] = [ticks, acc, acc / U]
    if speed == 1:
        assert first[-1] == [1, 20]
        assert all(n == 0 for n, _ in first[:5])
        results['first_six_1x'] = first

assert frame(dt=1000500, speed=3) == (8, 15000)
assert frame(acc=15000, speed=3) == (0, 515010)
assert frame(dt=3000000) == (8, 0)
assert frame(dt=0) == frame(dt=-123) == (0, 0)
assert frame(dt=1000000, was=False) == (0, 0)
assert frame(dt=1000000, running=False) == (0, 0)
assert frame(dt=100000) == (1, 0)
results['hitch_AC5'] = [[8, 15000, .015], [0, 515010, .51501]]
results['AC6_20_21_22'] = 'all numeric assertions passed'
acc = 123456
for _ in range(60):
    assert frame(acc, running=False, was=False) == (0, acc)
results['AC3_pause'] = [0, acc, acc/U]

def action(reasons, name):
    reasons = set(reasons)
    if name == 'speed':
        return reasons - {'player', 'alert'}
    if not reasons or reasons <= {'player', 'alert'}:
        return {'player'} if not reasons else set()
    return reasons ^ {'player'}

for other in ('menu', 'focus'):
    sets = [{'alert'}, {'player', 'alert'}, {other, 'alert'}]
    assert [action(r, 'speed') for r in sets] == [set(), set(), {other}]
    assert [action(r, 'toggle') for r in sets] == [set(), set(), {other,'player','alert'}]
    assert action({other, 'player', 'alert'}, 'toggle') == {other, 'alert'}
results['AC8_9_10_17_23'] = 'reason transitions and two-to-one-to-zero menu token count checked'
assert bool(2) and bool(1) and not bool(0)

# End-state-only gating cannot detect a focus pause/resume inside step 1.
reasons = set()
reasons.add('focus')
reasons.remove('focus')
results['coalesced_focus_loss_return'] = list(frame(dt=1000000, was=True, running=not reasons))
assert results['coalesced_focus_loss_return'] == [8, 0]

# Integer clocks quantize nominal 144 Hz frames; this is approximately one second.
for speed in (1,2,3):
    acc = ticks = 0
    for _ in range(144):
        n, acc = frame(acc, dt=6944, speed=speed)
        ticks += n
    results[f'144_rounded_frames_{speed}x'] = [ticks, acc]
results['cap_nominal_min_fps_3x'] = 30 / 8
results['one_second_us_in_60_frames'] = 60 * 16667
results['single_tick_seconds'] = float(Fraction(1,10))
results['drawing_bound_default_cap'] = 8 + 1
results['flat_speed_27_tiles_per_s_display'] = float(Fraction(27*10,256))
results['flat_centre_to_centre_ticks_with_discard'] = (256+27-1)//27
results['slower_centre_to_centre_ticks_at_18'] = (256+18-1)//18
results['core_driver_counts'] = [1,3]
print(json.dumps(results, indent=2))
