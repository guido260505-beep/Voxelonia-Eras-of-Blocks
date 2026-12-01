import re

def scan_file(path, regex, label):
    with open(path, encoding="utf-8") as f:
        lines = f.readlines()
    pat = re.compile(regex, re.IGNORECASE)
    print(f"=== {label} ({path}) ===")
    for i, line in enumerate(lines, 1):
        if pat.search(line):
            print(f"  L{i}: {line.strip()}")

if __name__ == "__main__":
    scan_file(
        r"C:\Dev\voxelonia\design\gdd\terrain-biomes-modifiers.md",
        r"\bname\b|display",
        "Terrain GDD 'name' or 'display'",
    )
    scan_file(
        r"C:\Dev\voxelonia\design\gdd\content-database.md",
        r"no requirements|without requirements|start stock|starting stock|display name",
        "CDB requirements / start stock / display name",
    )
