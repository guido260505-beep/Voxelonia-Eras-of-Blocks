"""Check for the data-convert example: the JSON has the 15 pure functions and each name is in the document."""
import json

d = json.load(open("production/gemini-trial/terrain-functions.json", encoding="utf-8"))
t = open("design/gdd/terrain-biomes-modifiers.md", encoding="utf-8").read()
assert len(d) == 15, len(d)
for x in d:
    assert x["name"] in t, x["name"]
    assert x["signature"].startswith(x["name"]), x
print("ok", len(d))
