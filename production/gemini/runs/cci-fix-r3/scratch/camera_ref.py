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
if __name__=='__main__':
    t=(100.0,0.0,100.0)
    print('cam pos yaw0 pitch32 dist100', cam_pos(t,0,32,100))
    print('cam pos yaw90', cam_pos(t,90,32,100))
    print('visible h at 100', visible_h(100), 'px/m', px_per_m(100), 'unit px', 1.8*px_per_m(100))
    d45=H/(45/1.8)/(2*TAN); print('dist for unit 45px', d45)
    for dd in (15,100,260): print('dist',dd,'visible h',round(visible_h(dd),2),'unit px',round(1.8*px_per_m(dd),1),'near',dd*0.1,'pan m/s',round(dd*0.35,2))
    c,dv=ray(t,0,32,100,959,539); print('centre hit',hit_flat(c,dv), tile(hit_flat(c,dv)))
    c,dv=ray(t,0,32,100,960,100); h=hit_flat(c,dv); print('top-centre hit',h,tile(h))
    c,dv=ray(t,0,32,100,960,1000); h=hit_flat(c,dv); print('bottom hit',h,tile(h))
    c,dv=ray(t,0,32,100,100,539); h=hit_flat(c,dv); print('left hit',h,tile(h))
    print('zoom notches 100->260', math.log(2.6)/math.log(1.12))
    print('zoom 100 after 1 notch in', 100/1.12, 'out', 100*1.12)
    print('far plane need', 260+289.6)
    # smoothing
    import math as m
    print('zoom smoothing 1 frame at 60fps', 1-m.exp(-10/60))
    # clearance: camera at pitch 32 dist 15 over ground 5 m high at camera xz
    print('cam y at target y=0:', cam_pos((100,0,100),0,32,15)[1])
    # ray hits a hill: flat ground at y=3.0
    print('hit plane y=3', hit_flat(*ray(t,0,32,100,959,539),gy=3.0))

# ---- added after review 1: vertical object height on screen, with pitch foreshortening and perspective
def project_y(t,yaw,pitch,dist,p):
    c=cam_pos(t,yaw,pitch,dist)
    f=[t[i]-c[i] for i in range(3)]; n=math.sqrt(sum(x*x for x in f)); f=[x/n for x in f]
    r=[f[1]*0-f[2]*1, 0.0, f[0]*1-f[1]*0]; n=math.sqrt(sum(x*x for x in r)); r=[x/n for x in r]
    up=[r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]]
    d=[p[i]-c[i] for i in range(3)]; z=sum(d[i]*f[i] for i in range(3)); y=sum(d[i]*up[i] for i in range(3))
    return (y/z)/TAN*H/2
def villager_px(dist,pitch=32.0,height=1.8,t=(100.0,0.0,100.0)):
    return abs(project_y(t,0,pitch,dist,(t[0],t[1]+height,t[2]))-project_y(t,0,pitch,dist,t))
def dist_for_px(px,pitch=32.0):
    lo,hi=5.0,400.0
    for _ in range(80):
        mid=(lo+hi)/2
        if villager_px(mid,pitch)>px: lo=mid
        else: hi=mid
    return (lo+hi)/2
if __name__=='__main__':
    print('villager px (pitch 32):',{d:round(villager_px(d),2) for d in (15,87,100,260)}, 'dist for 45 px:',round(dist_for_px(45),2))
    print('clearance fixture: T.y 0.9, D 15, pitch 25 -> cam y', cam_pos((100,0.9,100),0,25,15)[1])
    print('zoom key: 1.12^5 =',1.12**5,' per frame at 60 fps', 1.12**(5/60))
# Scratch-only horizontal companion to project_y; pixel-index coordinates.
def project_x(t,yaw,pitch,dist,p):
    c=cam_pos(t,yaw,pitch,dist)
    f=[t[i]-c[i] for i in range(3)]; n=math.sqrt(sum(a*a for a in f)); f=[a/n for a in f]
    r=[-f[2],0.0,f[0]]; n=math.sqrt(sum(a*a for a in r)); r=[a/n for a in r]
    delta=[p[i]-c[i] for i in range(3)]
    return W/2-0.5+sum(delta[i]*r[i] for i in range(3))/sum(delta[i]*f[i] for i in range(3))/TAN*H/2
