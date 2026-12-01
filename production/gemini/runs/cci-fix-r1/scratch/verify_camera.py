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

def px_per_m(dist, h=H):
    return h / visible_h(dist)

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

def project_y(t, yaw, pitch, dist, p):
    c = cam_pos(t, yaw, pitch, dist)
    f = [t[i] - c[i] for i in range(3)]
    n = math.sqrt(sum(x * x for x in f))
    f = [x / n for x in f]
    r = [-f[2], 0.0, f[0]]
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

print("2*tan(12 deg) =", round(2 * TAN, 6))
for d in (15, 87, 100, 260):
    print(f"D={d}: visible_h={visible_h(d):.2f}, px/m={px_per_m(d):.2f}, villager_px(32)={villager_px(d):.2f}, pan={0.35*d:.2f}, near={0.1*d:.2f}")
print("dist_for_px(45, 32) =", round(dist_for_px(45, 32), 2))
print("cross 204.8 m at D=87:", round(204.8 / (0.35 * 87), 2), "s")
print("zoom from 87: 1 out =", round(87 * 1.12, 2), ", 1 in =", round(87 / 1.12, 2), ", 87->260 notches =", round(math.log(260/87)/math.log(1.12), 2))
print("zoom key 1.12^5 =", round(1.12**5, 4), ", 100 * 1.12^5 =", round(100 * 1.12**5, 2), ", 100 / 1.12^5 =", round(100 / (1.12**5), 2))
print("smoothing after 1s on 12m diff:", 12 * math.exp(-10 * 1.0))
print("clearance fixture T.y=0.9 D=15 pitch=25 -> cam_y =", round(cam_pos((100, 0.9, 100), 0, 25, 15)[1], 4))

# Ground span at D=260, pitch=32, target=(102.4, 0, 102.4)
tc = (102.4, 0.0, 102.4)
h_top = hit_flat(*ray(tc, 0, 32, 260, W/2 - 0.5, -0.5))
h_bot = hit_flat(*ray(tc, 0, 32, 260, W/2 - 0.5, H - 0.5))
h_left = hit_flat(*ray(tc, 0, 32, 260, -0.5, H/2 - 0.5))
h_right = hit_flat(*ray(tc, 0, 32, 260, W - 0.5, H/2 - 0.5))
print(f"D=260 span: N-S = {h_bot[2] - h_top[2]:.2f} m, E-W mid = {h_right[0] - h_left[0]:.2f} m")
