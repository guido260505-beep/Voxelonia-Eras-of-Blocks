# Test Infrastructure

**Engine**: Godot 4.7.2
**Test Framework**: gdUnit4 (installed in `godot/addons/gdUnit4`, capital U)
**CI**: `.github/workflows/tests.yml`
**Setup date**: 2026-12-02
**Decisions**: `docs/architecture/adr-0016-test-strategy-and-fixtures.md`

## Directory Layout

```
godot/tests/
  unit/           # Isolated unit tests (formulas, pure functions, state machines)
  integration/    # Cross-system, replay and save/load tests
  fixtures/       # Small content databases, fake maps, golden values
  helpers/        # make_sim(fixture), run_ticks(sim, n), assert_same_hash(a, b)
  smoke/          # critical-paths.md for /smoke-check
production/qa/
  evidence/       # Screenshots and manual sign-off records
```

> Manual evidence lives under `production/qa/evidence/`, not `godot/tests/`.

## Running Tests

From the repository root (the Godot project is in `godot/`):

```bash
godot --headless --path godot --import
godot --headless --path godot -s -d --remote-debug tcp://127.0.0.1:0 res://addons/gdUnit4/bin/GdUnitCmdTool.gd -a res://tests --ignoreHeadlessMode
```

Exit 0 = all passed, 100 = a test failed, 101 = passed but a test leaked nodes (warning), 103/104 = gdUnit4 could not run, 105 = a test script does not parse. A run that prints `No test cases found` and exits 0 is NOT a pass. The two `ERROR:` lines about `127.0.0.1:0` are expected.

## Test Naming

Godot: file `[system]_[feature]_test.gd`, function `test_[scenario]_[expected]`.

## Story Type → Test Evidence

| Story Type | Required Evidence | Location |
|---|---|---|
| Logic | Automated unit test — must pass | `godot/tests/unit/[system]/` |
| Integration | Integration test OR playtest doc | `godot/tests/integration/[system]/` |
| Visual/Feel | Screenshot + lead sign-off | `production/qa/evidence/` |
| UI | Retained screenshot of each screen touched | `production/qa/evidence/` |
| Config/Data | Smoke check pass | `production/qa/smoke-*.md` |

## Rules for this project (from the ADRs)

- Tests of `sim/` code never need a window or scene tree (ADR-0001).
- Same hash at equal ticks across frame batching, speeds and save/load (ADR-0016).
- Golden values for `hash32` and `mulberry32` are pinned; changing them needs a generator-version bump (ADR-0002, ADR-0006).

## CI

Runs on every push to `main` and every pull request. A failed suite blocks merging.
