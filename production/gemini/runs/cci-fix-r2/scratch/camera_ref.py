# Reference model for the Camera & Input GDD (numbers for formulas and acceptance criteria). Units: metres, degrees.
import math
FOV=24.0; W,H=1920,1080
TAN=math.tan(math.radians(FOV/2))
def cam_pos(t,yaw,pitch,dist):
    cp=math.cos(math.radians(pitch)); sp=math.sin(math.radians(pitch)); y=math.radians(yaw)
    return (t[0]+dist*cp*math.sin(y), t[1]+dist*sp, t[2]+dist*cp*math.cos(y))
def visible_h(dist): return 2*dist*TAN
def px_per_m(dist,h=H): return h/visible_h(dist)
def ray(t,yaw,pitch,dist,u,v):
    c=cam_pos(t,yaw,pitch,dist)
    f=[t[i]-c[i] for i in range(3)]; n=math.sqrt(sum(x*x for x in f)); f=[x/n for x in f]
    up0=(0,1,0)
    r=[f[1]*up0[2]-f[2]*up0[1], f[2]*up0[0]-f[0]*up0[2], f[0]*up0[1]-f[1]*up0[0]]; n=math.sqrt(sum(x*x for x in r)); r=[x/n for x in r]
    up=[r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]]
    asp=W/H
    x=(2*(u+0.5)/W-1)*TAN*asp; y=(1-2*(v+0.5)/H)*TAN
    d=[f[i]+x*r[i]+y*up[i] for i in range(3)]; n=math.sqrt(sum(a*a for a in d)); d=[a/n for a in d]
    return c,d
def hit_flat(c,d,gy=0.0):
    if d[1]>=0: return None
    s=(gy-c[1])/d[1]; return (c[0]+s*d[0],gy,c[2]+s*d[2])
TILE=1.6; MAP=204.8
def tile(p): return (math.floor(p[0]/TILE), math.floor(p[2]/TILE))

def project_y(t,yaw,pitch,dist,p):
    c=cam_pos(t,yaw,pitch,dist)
    f=[t[i]-c[i] for i in range(3)]; n=math.sqrt(sum(x*x for x in f)); f=[x/n for x in f]
    r=[f[1]*0-f[2]*1, 0.0, f[0]*1-f[1]*0]; n=math.sqrt(sum(x*x for x in r)); r=[x/n for x in r]
    up=[r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]]
    d=[p[i]-c[i] for i in range(3)]; z=sum(d[i]*f[i] for i in range(3)); y=sum(d[i]*up[i] for i in range(3))
    return (y/z)/TAN*H/2
def villager_px(dist,pitch=32.0,height=1.8,t=(100.0,0.9,100.0)):
    return abs(project_y(t,0,pitch,dist,(t[0],t[1]+height,t[2]))-project_y(t,0,pitch,dist,t))
def dist_for_px(px,pitch=32.0):
    lo,hi=5.0,400.0
    for _ in range(80):
        mid=(lo+hi)/2
        if villager_px(mid,pitch)>px: lo=mid
        else: hi=mid
    return (lo+hi)/2
