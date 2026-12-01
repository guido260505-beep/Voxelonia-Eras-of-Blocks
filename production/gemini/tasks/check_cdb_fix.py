"""Sanity check after the Content Database fix (not a review): placeholders, palette range, decisions file."""
import re

t = open("design/gdd/content-database.md", encoding="utf-8").read()
assert "[To be designed]" not in t, "placeholder left"
assert re.search(r"0 (to|\.\.) ?17", t), "palette range 0 to 17 not stated"
assert "base 17" in t or "base `17`" in t or "17 (deep" in t.lower() or "deep_water" in t, "deep water base"
d = open("design/gdd/reviews/content-database-auto-decisions.md", encoding="utf-8").read()
assert "2026-12-01" in d, "no dated decisions section"
print("sanity ok")
