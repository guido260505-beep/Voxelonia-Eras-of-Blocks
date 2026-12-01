import math
import camera_ref as ref

def project(t, yaw, pitch, dist, p):
    c = ref.cam_pos(t, yaw, pitch, dist)
    f = [t[i]-c[i] for i in range(3)]
    nf = math.sqrt(sum(x*x for x in f))
    f = [x/nf for x in f]
    up0 = (0, 1, 0)
    r = [f[1]*up0[2]-f[2]*up0[1], f[2]*up0[0]-f[0]*up0[2], f[0]*up0[1]-f[1]*up0[0]]
    nr = math.sqrt(sum(x*x for x in r))
    r = [x/nr for x in r]
    up = [r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]]
    v = [p[i]-c[i] for i in range(3)]
    z_cam = sum(v[i]*f[i] for i in range(3))
    x_cam = sum(v[i]*r[i] for i in range(3))
    y_cam = sum(v[i]*up[i] for i in range(3))
    asp = ref.W / ref.H
    ndc_x = x_cam / (z_cam * ref.TAN * asp)
    ndc_y = y_cam / (z_cam * ref.TAN)
    u = (ndc_x + 1) * 0.5 * ref.W
    v_px = (1 - ndc_y) * 0.5 * ref.H
    return u, v_px, z_cam

t = (100.0, 0.0, 100.0)
for d in (15, 100, 260):
    _, v_feet, z_f = project(t, 0, 32, d, (100.0, 0.0, 100.0))
    _, v_head, z_h = project(t, 0, 32, d, (100.0, 1.8, 100.0))
    px_h = abs(v_feet - v_head)
    print(f"D={d:3d}, pitch=32: actual projected height = {px_h:.2f} px (GDD claims {1.8*ref.px_per_m(d):.1f} px; diff = {1.8*ref.px_per_m(d) - px_h:.2f} px)")

# What distance D actually gives 45 px at pitch=32?
# Binary search
lo, hi = 10.0, 200.0
for _ in range(60):
    mid = (lo + hi) / 2
    _, v_feet, _ = project(t, 0, 32, mid, (100.0, 0.0, 100.0))
    _, v_head, _ = project(t, 0, 32, mid, (100.0, 1.8, 100.0))
    if abs(v_feet - v_head) > 45.0:
        lo = mid
    else:
        hi = mid
print(f"Actual D for 45.0 px at pitch=32: {lo:.2f} m (GDD claims 101.6 m)")

# Also check Core Rule 2 claim: "at 260 m the whole 204.8 m map side is in view"
print("\n=== Map visibility at D=260, pitch=32, target=(102.4, 0, 102.4) ===")
t_mid = (102.4, 0.0, 102.4)
for name, pt in [("NW (0,0,0)", (0,0,0)), ("NE (204.8,0,0)", (204.8,0,0)), ("SW (0,0,204.8)", (0,0,204.8)), ("SE (204.8,0,204.8)", (204.8,0,204.8))]:
    u, v_px, z_c = project(t_mid, 0, 32, 260, pt)
    in_screen = (0 <= u <= 1920) and (0 <= v_px <= 1080)
    print(f"  {name:18s}: screen=({u:7.1f}, {v_px:7.1f}), in_screen={in_screen}")

# Check at pitch=55 as well
print("=== Map visibility at D=260, pitch=55, target=(102.4, 0, 102.4) ===")
for name, pt in [("NW (0,0,0)", (0,0,0)), ("NE (204.8,0,0)", (204.8,0,0)), ("SW (0,0,204.8)", (0,0,204.8)), ("SE (204.8,0,204.8)", (204.8,0,204.8))]:
    u, v_px, z_c = project(t_mid, 0, 32, 260, pt)
    u55, v55, _ = project(t_mid, 0, 55, 260, pt)
    in_screen = (0 <= u55 <= 1920) and (0 <= v55 <= 1080)
    print(f"  {name:18s}: screen=({u55:7.1f}, {v55:7.1f}), in_screen={in_screen}")
