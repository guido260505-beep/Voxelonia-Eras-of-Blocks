# Copy of production/pathfinding-ref/camera_ref.py + independent verification script
import math

FOV = 24.0
W, H = 1920, 1080
TAN = math.tan(math.radians(FOV / 2))

def cam_pos(t, yaw, pitch, dist):
    cp = math.cos(math.radians(pitch))
    sp = math.sin(math.radians(pitch))
    y = math.radians(yaw)
    return (t[0] + dist * cp * math.sin(y), t[1] + dist * sp, t[2] + dist * cp * math.cos(y))

def visible_h(dist):
    return 2 * dist * TAN

def ray(t, yaw, pitch, dist, u, v):
    c = cam_pos(t, yaw, pitch, dist)
    f = [t[i] - c[i] for i in range(3)]
    n = math.sqrt(sum(x * x for x in f))
    f = [x / n for x in f]
    up0 = (0, 1, 0)
    r = [f[1]*up0[2] - f[2]*up0[1], f[2]*up0[0] - f[0]*up0[2], f[0]*up0[1] - f[1]*up0[0]]
    n = math.sqrt(sum(x * x for x in r))
    r = [x / n for x in r]
    up = [r[1]*f[2] - r[2]*f[1], r[2]*f[0] - r[0]*f[2], r[0]*f[1] - r[1]*f[0]]
    asp = W / H
    x = (2 * (u + 0.5) / W - 1) * TAN * asp
    y = (1 - 2 * (v + 0.5) / H) * TAN
    d = [f[i] + x * r[i] + y * up[i] for i in range(3)]
    n = math.sqrt(sum(a * a for a in d))
    d = [a / n for a in d]
    return c, d

def hit_flat(c, d, gy=0.0):
    if d[1] >= 0:
        return None
    s = (gy - c[1]) / d[1]
    return (c[0] + s * d[0], gy, c[2] + s * d[2])

TILE = 1.6
MAP = 204.8

def tile(p):
    return (math.floor(p[0] / TILE), math.floor(p[2] / TILE))

def project_y(t, yaw, pitch, dist, p):
    c = cam_pos(t, yaw, pitch, dist)
    f = [t[i] - c[i] for i in range(3)]
    n = math.sqrt(sum(x * x for x in f))
    f = [x / n for x in f]
    r = [f[1]*0 - f[2]*1, 0.0, f[0]*1 - f[1]*0]
    n = math.sqrt(sum(x * x for x in r))
    r = [x / n for x in r]
    up = [r[1]*f[2] - r[2]*f[1], r[2]*f[0] - r[0]*f[2], r[0]*f[1] - r[1]*f[0]]
    d = [p[i] - c[i] for i in range(3)]
    z = sum(d[i] * f[i] for i in range(3))
    y = sum(d[i] * up[i] for i in range(3))
    return (y / z) / TAN * H / 2

def villager_px(dist, pitch=32.0, height=1.8, t=(100.0, 0.0, 100.0)):
    return abs(project_y(t, 0, pitch, dist, (t[0], t[1] + height, t[2])) - project_y(t, 0, pitch, dist, t))

def dist_for_px(px, pitch=32.0):
    lo, hi = 5.0, 400.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if villager_px(mid, pitch) > px:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2

print("=== 1. Basic camera positions (AC 1) ===")
t = (100.0, 0.0, 100.0)
print("D=100 yaw=0 pitch=32:", [round(v, 4) for v in cam_pos(t, 0, 32, 100)])
print("D=100 yaw=90 pitch=32:", [round(v, 4) for v in cam_pos(t, 90, 32, 100)])
print("D=100 yaw=-90 pitch=32:", [round(v, 4) for v in cam_pos(t, -90, 32, 100)])

print("\n=== 2. Yaw direction check (Core Rule 4 vs Core Rule 1) ===")
print("Coordinate system: +X = east (right on map), +Z = south (down on map), -Z = north (up on map)")
for y in (0, 30, 90, -30, -90):
    p = cam_pos((0, 0, 0), y, 32, 100)
    print(f"yaw={y:4d} deg -> cam offset (x={p[0]:+7.2f}, z={p[2]:+7.2f})")

print("\n=== 3. Visible height & Villager px ===")
print("2*tan(12 deg) =", round(2 * TAN, 6))
for d in (15, 87, 100, 260):
    print(f"D={d:3d}: visible_h={visible_h(d):.4f} m, villager_px={villager_px(d):.4f} px, pan={0.35*d:.2f} m/s, near={0.1*d:.2f} m")
print("dist for exact 45 px:", round(dist_for_px(45), 4))
print("map crossing time at 87m:", round(204.8 / (0.35 * 87), 4), "s; at 100m:", round(204.8 / (0.35 * 100), 4), "s")

print("\n=== 4. Ground span in view at D=260, pitch=32, 1920x1080 (Core Rule 2 & Game Feel) ===")
t_center = (102.4, 0.0, 102.4)
c_left, d_left = ray(t_center, 0, 32, 260, 0, 539.5)
c_right, d_right = ray(t_center, 0, 32, 260, 1919, 539.5)
c_top, d_top = ray(t_center, 0, 32, 260, 959.5, 0)
c_bot, d_bot = ray(t_center, 0, 32, 260, 959.5, 1079)
h_left = hit_flat(c_left, d_left, 0.0)
h_right = hit_flat(c_right, d_right, 0.0)
h_top = hit_flat(c_top, d_top, 0.0)
h_bot = hit_flat(c_bot, d_bot, 0.0)
print("Horizontal span at mid-screen:", round(h_right[0] - h_left[0], 2), "m")
print("North-South span (top to bottom):", round(h_bot[2] - h_top[2], 2), "m")
print("  top z:", round(h_top[2], 2), "bottom z:", round(h_bot[2], 2))
print("  Exact frustum width at D=260:", round(visible_h(260) * (16/9), 2), "m")
# Check exact edge without 0.5 pixel inset
asp = 16 / 9
# At mid-screen, distance to target is D, horizontal span = 2 * D * tan(FOV/2) * asp
print("  2*260*tan(12)*16/9 =", round(2 * 260 * TAN * asp, 2), "m")
# N-S span on flat ground: camera at z = D*cos(32), y = D*sin(32)
# top ray angle below horizontal = 32 - 12 = 20 deg, bottom ray angle = 32 + 12 = 44 deg
z_top_exact = 260 * math.cos(math.radians(32)) - 260 * math.sin(math.radians(32)) / math.tan(math.radians(20))
z_bot_exact = 260 * math.cos(math.radians(32)) - 260 * math.sin(math.radians(32)) / math.tan(math.radians(44))
print("  Exact N-S span (20 deg to 44 deg):", round(z_bot_exact - z_top_exact, 2), "m")

print("\n=== 5. Ground picking fixtures (AC 2 & Examples) ===")
for gy in (0.0, 0.8, 0.9, 3.0):
    print(f"-- flat ground y={gy} --")
    for (u, v) in [(959, 539), (960, 100), (960, 1000), (100, 539)]:
        c, dv = ray(t, 0, 32, 100, u, v)
        h = hit_flat(c, dv, gy)
        print(f"  px({u:4d},{v:4d}) -> pos=({h[0]:.2f}, {h[1]:.2f}, {h[2]:.2f}), tile={tile(h)}")

print("\n=== 6. Zoom formulas & ACs 4, 5, 20 ===")
print("87 * 1.12 =", round(87 * 1.12, 4), "87 / 1.12 =", round(87 / 1.12, 4))
print("87 -> 260 notches:", round(math.log(260/87) / math.log(1.12), 4))
print("100 * 1.12 =", round(100 * 1.12, 4), "100 / 1.12 =", round(100 / 1.12, 4))
print("100 -> 260 notches:", round(math.log(260/100) / math.log(1.12), 4))
print("1.12^5 =", round(1.12**5, 6), "100 * 1.12^5 =", round(100 * 1.12**5, 4), "100 / 1.12^5 =", round(100 / 1.12**5, 4))
print("1 - exp(-10/60) =", round(1 - math.exp(-10/60), 6))
print("AC 5: 100 + 12*(1 - exp(-10/60)) =", round(100 + 12 * (1 - math.exp(-10/60)), 4))
print("AC 4 after 1s settling (out):", round(100 + (112 - 100) * (1 - math.exp(-10)), 6))
print("AC 4 after 1s settling (in):", round(100 + (100/1.12 - 100) * (1 - math.exp(-10)), 6))
# Discrete 60 frames of held zoom key
d_out = 100.0
d_in = 100.0
for _ in range(60):
    d_out *= 1.12 ** (5 / 60)
    d_in *= 1.12 ** (-5 / 60)
print("AC 20 (60 frames): out =", round(d_out, 4), "in =", round(d_in, 4))

print("\n=== 7. Clearance & Far Plane ===")
print("Clearance fixture: 0.9 + 15*sin(25) =", round(0.9 + 15 * math.sin(math.radians(25)), 4))
print("Map diagonal:", round(204.8 * math.sqrt(2), 4))
print("260 + 289.63 =", round(260 + 204.8 * math.sqrt(2), 4))
print("Rotate speed 1.6 rad/s in deg/s:", round(math.degrees(1.6), 2))

print("\n=== 8. Unit conversion & clamping ===")
print("1 tile = 1.6 m = 256 sub -> 1 m =", 256 / 1.6, "sub")
print("204.8 * 160 =", 204.8 * 160, "clamped to", 128 * 256 - 1, "-> col", (128 * 256 - 1) // 16)
print("AC 13 speed 200 sub/tick:", 200 * 0.00625, "m/tick, half-tick:", 200 * 0.00625 * 0.5, "m")
