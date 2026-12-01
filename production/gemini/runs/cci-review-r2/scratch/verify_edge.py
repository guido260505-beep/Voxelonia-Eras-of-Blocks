import math

# Check if near plane (0.1 * D) ever clips a mountain slope (max 3 cubes per 16-cube tile = 0.3m / 1.6m)
# when clearance raises cam_y to surface_height_m + 1.5
D = 15.0
near = 0.1 * D  # 1.5 m
clearance = 1.5
max_slope = 0.3 / 1.6  # 0.1875 m per m
pitch = math.radians(25.0)
# Target at lowland 0.9m, camera horizontal dist = D*cos(25) = 13.59m
T = (0.0, 0.9, 0.0)
cam_z = D * math.cos(pitch)
ground_at_cam = 9.0
cam_y = ground_at_cam + clearance  # 10.5 m
# Camera forward vector f toward T
fx, fy, fz = -0.0, T[1] - cam_y, -cam_z
fn = math.sqrt(fx*fx + fy*fy + fz*fz)
f = (fx/fn, fy/fn, fz/fn)
# Check ground points along -z from cam_z (rising at max_slope toward T)
min_z_cam = 999.0
for step in range(1, 50):
    dz = step * 0.1  # metres toward T
    gy = min(9.6, ground_at_cam + dz * max_slope)
    # vector from cam to ground point
    vx, vy, vz = 0.0, gy - cam_y, -dz
    z_cam = vx*f[0] + vy*f[1] + vz*f[2]
    # angle from f
    vlen = math.sqrt(vx*vx + vy*vy + vz*vz)
    ang = math.degrees(math.acos(max(-1.0, min(1.0, z_cam / vlen))))
    if ang <= 12.0:  # inside 24 deg vertical FOV
        min_z_cam = min(min_z_cam, z_cam)
print("Min z_cam inside 24 deg FOV at D=15, pitch=25 over max-slope mountain:", round(min_z_cam, 3), "m (near =", near, "m)")
