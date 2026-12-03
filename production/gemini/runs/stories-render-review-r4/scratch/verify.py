import re
from pathlib import Path

root = Path(r"C:\Dev\voxelonia")
gdd_path = root / "design/gdd/voxel-rendering-models.md"
stories_dir = root / "production/epics/voxel-rendering-models"
tr_path = root / "docs/architecture/tr-registry.yaml"

# 1. Parse GDD ACs
gdd_text = gdd_path.read_text(encoding="utf-8")
gdd_acs = {}
for line in gdd_text.splitlines():
    m = re.match(r"^\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*([ARVN])\s*\|$", line)
    if m:
        num = int(m.group(1))
        text = m.group(2).strip()
        typ = m.group(3).strip()
        gdd_acs[num] = (text, typ)

print(f"GDD ACs found: {len(gdd_acs)} (min={min(gdd_acs)}, max={max(gdd_acs)})")

# 2. Parse TR registry
tr_text = tr_path.read_text(encoding="utf-8")
tr_status = {}
cur_id = None
for line in tr_text.splitlines():
    m = re.match(r"^- id:\s*(\S+)", line)
    if m:
        cur_id = m.group(1)
    m2 = re.match(r"^\s+status:\s*(.+)$", line)
    if m2 and cur_id:
        tr_status[cur_id] = m2.group(1).strip()

# 3. Parse all 12 stories
story_files = sorted(stories_dir.glob("story-*.md"))
print(f"Story files found: {len(story_files)}")

seen_acs = {}
deps = {}
unlocks = {}

for sf in story_files:
    txt = sf.read_text(encoding="utf-8")
    rel = sf.relative_to(root).as_posix()
    
    # Extract ACs
    acs = []
    for line in txt.splitlines():
        m = re.match(r"^- \[ \]\s*\*\*AC\s+(\d+)\*\*:\s*(.*)$", line)
        if m:
            num = int(m.group(1))
            ac_txt = m.group(2).strip()
            acs.append((num, ac_txt))
            if num in seen_acs:
                print(f"DUPLICATE AC {num}: in {seen_acs[num]} and {sf.name}")
            seen_acs[num] = sf.name
            if num not in gdd_acs:
                print(f"UNKNOWN AC {num} in {sf.name}")
            else:
                if ac_txt != gdd_acs[num][0]:
                    print(f"AC MISMATCH in {sf.name} AC {num}:")
                    print(f"  GDD  : {gdd_acs[num][0]!r}")
                    print(f"  STORY: {ac_txt!r}")
    
    # Count ACs
    if not (2 <= len(acs) <= 4):
        print(f"AC COUNT OUT OF RANGE in {sf.name}: {len(acs)}")
    
    # Extract TR-IDs
    m_tr = re.search(r"^\*\*Requirement\*\*:\s*(.+)$", txt, re.M)
    trs = re.findall(r"TR-[a-z0-9-]+-\d+", m_tr.group(1)) if m_tr else []
    for t in trs:
        if t not in tr_status:
            print(f"MISSING TR in {sf.name}: {t}")
        elif tr_status[t] != "active":
            print(f"NON-ACTIVE TR in {sf.name}: {t} ({tr_status[t]})")
    
    # Extract Depends on / Unlocks within this epic
    d_list = []
    u_list = []
    in_deps = False
    for line in txt.splitlines():
        if line.startswith("## Dependencies"):
            in_deps = True
            continue
        if in_deps and line.startswith("## "):
            break
        if in_deps:
            if line.startswith("- Depends on:"):
                for p in re.findall(r"production/epics/voxel-rendering-models/story-\d+-[a-z0-9-]+\.md", line):
                    d_list.append(p)
            elif line.startswith("- Unlocks:"):
                for p in re.findall(r"production/epics/voxel-rendering-models/story-\d+-[a-z0-9-]+\.md", line):
                    u_list.append(p)
    deps[rel] = d_list
    unlocks[rel] = u_list

    # Check open markers
    for marker in ["TBD", "TODO", "UNRESOLVED"]:
        if re.search(rf"\b{marker}\b", txt):
            print(f"MARKER {marker} found in {sf.name}")

    # Check Manifest Version
    m_mv = re.search(r"^\> \*\*Manifest Version\*\*:\s*(.+)$", txt, re.M)
    mv = m_mv.group(1).strip() if m_mv else None
    if mv != "2026-12-02":
        print(f"MANIFEST VERSION MISMATCH in {sf.name}: {mv}")

print("\nMissing ACs from stories (1..34):", sorted(set(gdd_acs.keys()) - set(seen_acs.keys())))

# Check dependency symmetry (Depends on <-> Unlocks)
print("\nChecking Depends on <-> Unlocks symmetry:")
for s, ds in deps.items():
    for d in ds:
        if d not in unlocks:
            print(f"  BROKEN DEP: {s} depends on missing {d}")
        elif s not in unlocks[d]:
            print(f"  ASYMMETRIC: {s} depends on {d}, but {d} does NOT list {s} in Unlocks")
for s, us in unlocks.items():
    for u in us:
        if u not in deps:
            print(f"  BROKEN UNLOCK: {s} unlocks missing {u}")
        elif s not in deps[u]:
            print(f"  ASYMMETRIC: {s} unlocks {u}, but {u} does NOT list {s} in Depends on")

# Check cycles
visited = {}
def dfs(node, path):
    visited[node] = 1
    for nxt in deps.get(node, []):
        if visited.get(nxt) == 1:
            print(f"CYCLE: {path + [nxt]}")
        elif visited.get(nxt, 0) == 0:
            dfs(nxt, path + [nxt])
    visited[node] = 2

for s in deps:
    if visited.get(s, 0) == 0:
        dfs(s, [s])
print("Cycle check complete.")
