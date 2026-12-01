import math
import camera_ref as cr

t = (100.0, 0.9, 100.0)
gy = 0.9

print("=== 1. Camera pos (AC 1 & Examples) ===")
p0 = cr.cam_pos(t, 0, 32, 100)
p90 = cr.cam_pos(t, 90, 32, 100)
print(f"yaw 0:  {tuple(round(x, 4) for x in p0)}  (GDD: 100.0, 53.89, 184.80)")
print(f"yaw 90: {tuple(round(x, 4) for x in p90)}  (GDD: 184.80, 53.89, 100.0)")

print("\n=== 2. Framing at D=260, pitch=32, yaw=0 (Core Rule 2 & Game Feel) ===")
t_mid = (102.4, 0.9, 102.4)
# Horizontal span at mid-screen (v = 539.5, u=0..1920)
c, dl = cr.ray(t_mid, 0, 32, 260, -0.5, 539.5)
c, dr = cr.ray(t_mid, 0, 32, 260, 1919.5, 539.5)
hl = cr.hit_flat(c, dl, 0.9)
hr = cr.hit_flat(c, dr, 0.9)
print(f"D=260 horiz span at mid-screen: {hr[0] - hl[0]:.2f} m (GDD: about 196 m)")
# North-south span (u = 959.5, v=0..1080)
c, dt_ = cr.ray(t_mid, 0, 32, 260, 959.5, -0.5)
c, db = cr.ray(t_mid, 0, 32, 260, 959.5, 1079.5)
ht = cr.hit_flat(c, dt_, 0.9)
hb = cr.hit_flat(c, db, 0.9)
print(f"D=260 N-S span: {hb[2] - ht[2]:.2f} m (GDD: about 236 m)")
print(f"2 * tan(12 deg) = {2 * cr.TAN:.6f} (GDD: 0.4251)")
print(f"visible_h(87) = {cr.visible_h(87):.4f} (GDD: 36.98 m)")

print("\n=== 3. Villager height projection (Formulas & Examples & AC 19) ===")
for d in (15, 87, 100, 260):
    vpx = cr.villager_px(d, 32.0, 1.8, t)
    print(f"D={d:3d}: {vpx:.4f} px")
print(f"dist for exact 45 px: {cr.dist_for_px(45, 32.0):.4f} m (GDD: 87.13 m)")

print("\n=== 4. Ground picking (Examples & AC 2) ===")
for u, v, expected in [
    (959, 539, (62, 62)),
    (960, 100, (62, 34)),
    (960, 1000, (62, 79)),
    (100, 539, (41, 62)),
]:
    c, dv = cr.ray(t, 0, 32, 100, u, v)
    h = cr.hit_flat(c, dv, gy)
    tl = cr.tile(h)
    print(f"px ({u},{v}) -> hit {tuple(round(x, 3) for x in h)} -> tile {tl} (GDD: {expected}) MATCH={tl == expected}")

print("\n=== 5. Raised ground hit at y=3.9 m (Examples) ===")
c, dv = cr.ray(t, 0, 32, 100, 959, 539)
h_raised = cr.hit_flat(c, dv, 3.9)
print(f"hit at y=3.9: {tuple(round(x, 4) for x in h_raised)}, tile {cr.tile(h_raised)} (GDD: (99.98, 3.9, 104.77), tile (62, 65))")

print("\n=== 6. Zoom numbers (Core Rule 5, Formulas, Examples, AC 4, AC 5, AC 20) ===")
print(f"87 * 1.12 = {87 * 1.12:.4f} (GDD: 97.44), 87 / 1.12 = {87 / 1.12:.4f} (GDD: 77.68)")
print(f"notches 87 -> 260 = {math.log(260/87)/math.log(1.12):.4f} (GDD: 9.7)")
print(f"100 * 1.12 = {100 * 1.12:.4f} (GDD: 112.0), 100 / 1.12 = {100 / 1.12:.4f} (GDD: 89.29)")
print(f"notches 100 -> 260 = {math.log(260/100)/math.log(1.12):.4f} (GDD: 8.4)")
print(f"1.12^5 = {1.12**5:.6f} (GDD: 1.7623)")
print(f"100 * 1.12^5 = {100 * 1.12**5:.4f} (GDD: 176.23)")
print(f"100 / 1.12^5 = {100 / 1.12**5:.4f} (GDD: 56.74)")

# AC 4: 1 notch out / in from 100 m, settled for 1 s!
# Wait: check what D actually is after 1 s of smoothing with ZOOM_SMOOTH = 10!
# Continuous: D(1) = D_wanted - (D_wanted - D0) * exp(-10 * 1)
# Discrete 60 fps: 60 steps of D += (D_wanted - D) * (1 - exp(-10/60))
d_out = 100.0
d_in = 100.0
k = 1 - math.exp(-10 / 60)
for _ in range(60):
    d_out += (112.0 - d_out) * k
    d_in += (100.0 / 1.12 - d_in) * k
print(f"AC 4 check: after 1 s (60 frames), d_out = {d_out:.6f} (diff from 112.0: {abs(112.0 - d_out):.6f})")
print(f"AC 4 check: after 1 s (60 frames), d_in  = {d_in:.6f} (diff from 89.2857: {abs(100/1.12 - d_in):.6f}, diff from 89.29: {abs(89.29 - d_in):.6f})")
print(f"AC 5 check: 1 - exp(-10/60) = {k:.6f} (GDD: 0.1535); 100 + 12*k = {100 + 12*k:.6f} (GDD: 101.84)")

# AC 20: 60 frames of 1/60 s held zoom key
dw_out = 100.0
dw_in = 100.0
for _ in range(60):
    dw_out *= 1.12 ** (5 / 60)
    dw_in *= 1.12 ** (-5 / 60)
print(f"AC 20 check: dw_out = {dw_out:.6f} (GDD: 176.23), dw_in = {dw_in:.6f} (GDD: 56.74)")

print("\n=== 7. Pan speed (Core Rule 3, Examples, AC 6) ===")
for d in (15, 87, 100, 260):
    v = 0.35 * d
    diag = v / math.sqrt(2)
    cross = 204.8 / v
    print(f"D={d:3d}: v={v:.4f} m/s, diag/axis={diag:.4f} m/s, cross 204.8m={cross:.2f} s")

print("\n=== 8. Rotate speed (Core Rule 4) ===")
print(f"1.6 rad/s in deg/s = {math.degrees(1.6):.2f} deg/s (GDD: about 92 deg/s)")

print("\n=== 9. Clearance fixture (Examples & AC 7) ===")
cy = cr.cam_pos((100, 0.9, 100), 0, 25, 15)[1]
print(f"T.y=0.9, D=15, pitch=25 -> cam_y = {cy:.4f} (GDD: 7.24 m)")
print(f"9.6 + 1.5 = {9.6 + 1.5:.2f} (GDD: 11.1 m)")

print("\n=== 10. Far plane & diagonal (Core Rule 8 & Tuning Knobs) ===")
diag_map = 204.8 * math.sqrt(2)
print(f"map diag = {diag_map:.4f} m (GDD: 289.6 m)")
print(f"260 + diag = {260 + diag_map:.4f} m (GDD: 549.6 m)")
# Wait: what about 3D distance from camera at D=260, pitch=55, raised by clearance, to farthest corner at y=9.6 or y=0.4?
# Max 3D distance from camera at corner (0, 9.6, 0) looking at (0, 9.6, 0) from (-x, y, -z) to opposite corner (204.8, 0.4, 204.8):
# Horizontal dist <= 260 * cos(25) + 289.63 = 525.27, vertical <= 260 * sin(55) + 9.6 = 222.6 -> 3D dist = sqrt(525.27^2 + 222.6^2) = 570.5 m? Wait:
for pitch in (25, 32, 55):
    c_corner = cr.cam_pos((0, 9.6, 0), 225, pitch, 260) # cam at (-x, +y, -z) looking toward (0,9.6,0) and beyond to (204.8, 0.4, 204.8)
    dist_3d = math.dist(c_corner, (204.8, 0.4, 204.8))
    print(f"pitch={pitch}: cam at {tuple(round(x,1) for x in c_corner)} to (204.8, 0.4, 204.8): 3D dist = {dist_3d:.2f} m")

print("\n=== 11. AC 13 fast unit speed ===")
speed = 200 # sub-tile units/tick
m_per_tick = speed * 0.00625
print(f"200 sub/tick = {m_per_tick} m/tick (GDD: 1.25 m/tick), half-tick = {m_per_tick/2} m (GDD: 0.625 m)")

print("\n=== 12. Unit conversion & sub-tile clamp (Core Rule 6, Formulas, AC 8) ===")
print(f"1 tile = 1.6 m = 256 sub -> 1 m = {256/1.6} sub")
print(f"204.8 * 160 = {204.8 * 160}, MAP_SIZE*256 - 1 = {128*256 - 1}, column = {(128*256 - 1) // 16}")
