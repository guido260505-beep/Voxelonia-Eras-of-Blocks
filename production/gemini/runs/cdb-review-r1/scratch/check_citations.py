import re

with open(r"C:\Dev\voxelonia\design\gdd\content-database.md", encoding="utf-8") as f:
    lines = f.readlines()

pat = re.compile(r".{0,45}(?:Core Rules?\s+\d+(?:\s*(?:to|and|,)\s*\d+)*|Acceptance Criteri(?:on|a)\s+\d+(?:\s*(?:to|and|,)\s*\d+)*|\bAC\s+\d+|\bR[1-9]\b).{0,45}", re.IGNORECASE)
for i, line in enumerate(lines, 1):
    for m in pat.finditer(line):
        print(f"L{i}: ...{m.group(0).strip()}...")
