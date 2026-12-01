import math
import camera_ref as ref

print("=== 1. Camera position & forward/right vectors ===")
t = (100.0, 0.0, 100.0)
c0 = ref.cam_pos(t, 0, 32, 100)
c90 = ref.cam_pos(t, 90, 32, 100)
print("yaw=0, pitch=32, D=100:", c0)
print("yaw=90, pitch=32, D=100:", c90)
# Check look direction at yaw=0:
look0 = (t[0]-c0[0], t[1]-c0[1], t[2]-c0[2])
print("look vector at yaw=0 (T - pos):", look0)
print("GDD Rule 2 says: 'default is 0 (looking toward increasing z, so the screen's up is the map's north, z decreasing; Formulas)'")
print("GDD Formulas says: 'forward = (-sin(yaw), 0, -cos(yaw))' -> at yaw=0, forward = (0, 0, -1) (z DECREASING!)")
print("Look at c0: z = 184.80, T.z = 100.0, so camera looks from +z toward -z (z DECREASING, north)!")

print("\n=== 2. Visible height / width at D=260, pitch=32, 16:9 ===")
for d in (15, 100, 260):
    vh = ref.visible_h(d)
    vw = vh * (1920/1080)
    ppm = ref.px_per_m(d)
    print(f"D={d}: visible_h={vh:.4f}, visible_w={vw:.4f}, px/m={ppm:.4f}, villager_px={1.8*ppm:.4f}")
# Projected height of a vertical 1.8m villager when pitched at 32 deg!
# At pitch 32 deg, a vertical segment of 1.8m projects onto camera up axis as 1.8 * cos(32 deg)
print("Vertical 1.8m projected perpendicular to view ray at pitch=32 deg:", 1.8 * math.cos(math.radians(32)) * ref.px_per_m(100), "px")
print("At pitch=25 deg:", 1.8 * math.cos(math.radians(25)) * ref.px_per_m(100), "px")
print("At pitch=55 deg:", 1.8 * math.cos(math.radians(55)) * ref.px_per_m(100), "px")

print("\n=== 3. Ground footprint visible at D=260, pitch=32, 16:9 ===")
t_mid = (102.4, 0.0, 102.4)
for name, u, v in [("top-mid", 960, 0), ("bot-mid", 960, 1079), ("left-mid", 0, 540), ("right-mid", 1919, 540)]:
    c, dv = ref.ray(t_mid, 0, 32, 260, u, v)
    h = ref.hit_flat(c, dv, 0.0)
    print(name, h)
c_tl, d_tl = ref.ray(t_mid, 0, 32, 260, 960, 0)
c_bl, d_bl = ref.ray(t_mid, 0, 32, 260, 960, 1079)
h_top = ref.hit_flat(c_tl, d_tl, 0.0)
h_bot = ref.hit_flat(c_bl, d_bl, 0.0)
print("Ground depth (z span) at D=260, pitch=32:", h_bot[2] - h_top[2], "m (map side = 204.8 m)")
c_l, d_l = ref.ray(t_mid, 0, 32, 260, 0, 540)
c_r, d_r = ref.ray(t_mid, 0, 32, 260, 1919, 540)
h_l = ref.hit_flat(c_l, d_l, 0.0)
h_r = ref.hit_flat(c_r, d_r, 0.0)
print("Ground width (x span at mid-screen) at D=260, pitch=32:", h_r[0] - h_l[0], "m (map side = 204.8 m)")

print("\n=== 4. Far plane check ===")
diag = math.sqrt(204.8**2 + 204.8**2)
print("Map diagonal (2D):", diag)
diag_3d = math.sqrt(204.8**2 + 204.8**2 + 9.6**2)
print("Map diagonal (3D with 9.6m height):", diag_3d)
print("260 + diag:", 260 + diag)
print("260 + 289.6:", 260 + 289.6)
# Actual max distance from camera to farthest corner when T=(0,9.6,0), cam at D=260 pointing away from (204.8, 0, 204.8)
# Camera at (-260*cos(25)*sin(45), 9.6+260*sin(25), -260*cos(25)*cos(45)) looking at (0,9.6,0), corner at (204.8, 0, 204.8):
cp = math.cos(math.radians(25)); sp = math.sin(math.radians(25))
cam_ext = (-260*cp*math.sqrt(0.5), 9.6+260*sp, -260*cp*math.sqrt(0.5))
corner = (204.8, 0.0, 204.8)
dist_corner = math.sqrt(sum((cam_ext[i]-corner[i])**2 for i in range(3)))
print("Exact max camera-to-corner distance (pitch=25, D=260):", dist_corner)

print("\n=== 5. Zoom smoothing & AC 5 ===")
s60 = 1 - math.exp(-10.0 / 60.0)
print("1 - exp(-10/60) =", s60)
print("100 + 12 * s60 =", 100 + 12 * s60)
print("100 + 12 * 0.1535 =", 100 + 12 * 0.1535)
print("Zoom rate: held key 'about 1.8 per second' vs 1.12^n -> log(1.8)/log(1.12) =", math.log(1.8)/math.log(1.12), "notches/s")
print("1.12^5 =", 1.12**5)

print("\n=== 6. Picking examples & AC 2 ===")
for name, u, v in [("centre (959,539)", 959, 539), ("centre (960,540)", 960, 540), ("top (960,100)", 960, 100), ("bottom (960,1000)", 960, 1000), ("left (100,539)", 100, 539)]:
    c, dv = ref.ray(t, 0, 32, 100, u, v)
    h = ref.hit_flat(c, dv, 0.0)
    print(name, "hit=", tuple(round(x, 4) for x in h), "tile=", ref.tile(h))

print("\n=== 7. Hill hit example ===")
c, dv = ref.ray(t, 0, 32, 100, 959, 539)
h3 = ref.hit_flat(c, dv, 3.0)
print("hit plane y=3:", h3, "rounded:", tuple(round(x, 2) for x in h3))

print("\n=== 8. Map clamp & tile boundary ===")
print("x=204.8 -> floor(204.8 / 1.6) =", math.floor(204.8 / 1.6), "(valid tiles are 0..127!)")
print("204.8 / 1.6 =", 204.8 / 1.6)
print("MAP_SIZE * 1.6 =", 128 * 1.6)

print("\n=== 9. Rotation & pan ===")
print("1.6 rad/s in deg/s:", math.degrees(1.6))
print("204.8 / 35 =", 204.8 / 35)
print("3 * 1/10 = 0.3s -> 1 - exp(-10*0.3) =", 1 - math.exp(-3))
print("0.005 rad/px in deg/px:", math.degrees(0.005))
