import math
from camera_ref import cam_pos, ray, hit_flat, tile, villager_px, dist_for_px

t = (100.0, 0.9, 100.0)
print("cam pos yaw0 pitch32 dist100:", [round(v, 4) for v in cam_pos(t, 0, 32, 100)])
print("cam pos yaw90 pitch32 dist100:", [round(v, 4) for v in cam_pos(t, 90, 32, 100)])
print("cam pos yaw-90 pitch32 dist100:", [round(v, 4) for v in cam_pos(t, -90, 32, 100)])

for name, (u, v) in [("centre", (959, 539)), ("top", (960, 100)), ("bottom", (960, 1000)), ("left", (100, 539))]:
    c, dv = ray(t, 0, 32, 100, u, v)
    h = hit_flat(c, dv, gy=0.9)
    print(f"{name} ({u},{v}): hit={[round(x, 4) for x in h]}, tile={tile(h)}")

# Raised ground examples from T=(100, 0.9, 100):
c, dv = ray(t, 0, 32, 100, 959, 539)
for gy in (3.0, 3.9):
    h = hit_flat(c, dv, gy=gy)
    print(f"centre hit at gy={gy}: {[round(x, 4) for x in h]}, tile={tile(h)}")

print("villager_px at T.y=0.9:", {d: round(villager_px(d, t=t), 2) for d in (15, 87, 100, 260)})
print("dist_for_px(45):", round(dist_for_px(45), 2))
print("1/sqrt(2) =", 1/math.sqrt(2))
for d in (15, 87, 100):
    s = 0.35 * d
    print(f"pan D={d}: straight={s:.4f}, diag_axis={s/math.sqrt(2):.4f}")
