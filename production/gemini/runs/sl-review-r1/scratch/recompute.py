import json
from pathlib import Path
r = {
 'tick_example': 500 + 100,
 'tick_500_seconds': 500 / 10,
 'tick_600_seconds': 600 / 10,
 'autosave_seconds': 5 * 60,
 'paused_seconds_not_counted': 10 * 60,
 'zero_setting_due_under_written_formula': 1 >= 0 * 60 and 1 != 0,
 'rotation_four_writes_three_slots': [1 + i % 3 for i in range(4)],
 'snapshot_50ms_equivalent_60fps_frames': 50 / (1000 / 60),
 'max_autosave_names_missing_from_reserved_set': list(range(4, 10)),
 'four_base_slots_at_400KB_decimal_MB': 4 * 400 / 1000,
 'four_base_slots_plus_backups_at_400KB_decimal_MB': 8 * 400 / 1000,
 'paused_command_dirty_by_tick_predicate': 500 > 500,
 'after_loading_older_save_and_running_100_ticks_dirty': 600 > 1000,
 'clock_rollback_rotation_slots': [min({1: 100, 2: 200, 3: 50}, key={1: 100, 2: 200, 3: 50}.get)]
}
print(json.dumps(r, indent=2))
Path(__file__).with_name('recompute-results.json').write_text(json.dumps(r, indent=2), encoding='utf-8')
