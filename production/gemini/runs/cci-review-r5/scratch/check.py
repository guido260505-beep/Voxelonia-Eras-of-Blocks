import math,itertools,json
import camera_ref as r
t=(100,.9,100)
out={}
out['positions']=[r.cam_pos(t,y,32,100) for y in (0,90)]
out['heights']={d:[r.visible_h(d),r.villager_px(d)] for d in (15,87,100,260)}
out['distance45']=r.dist_for_px(45)
out['ground']=[(p,r.hit_flat(*r.ray(t,0,32,100,*p),gy=.9),r.tile(r.hit_flat(*r.ray(t,0,32,100,*p),gy=.9))) for p in ((959,539),(960,100),(960,1000),(100,539))]
out['raised']=r.hit_flat(*r.ray(t,0,32,100,959,539),gy=3.9)
out['zoom']=[87*1.12,87/1.12,math.log(260/87,1.12),math.log(2.6,1.12),100*1.12**5,100/1.12**5,100+12*(1-math.exp(-10/60)),112-12*math.exp(-10),100/1.12+(100-100/1.12)*math.exp(-10)]
out['pan']={d:[.35*d,.35*d/math.sqrt(2)] for d in (15,87,100,260)}
out['clearance']=r.cam_pos(t,0,25,15)[1]
out['span260']=[r.visible_h(260)*1920/1080,abs(r.hit_flat(*r.ray(t,0,32,260,959.5,-.5),gy=.9)[2]-r.hit_flat(*r.ray(t,0,32,260,959.5,1079.5),gy=.9)[2])]
def project(p):
    c=r.cam_pos(t,0,32,87); a=math.radians(32)
    depth=-(p[1]-c[1])*math.sin(a)-(p[2]-c[2])*math.cos(a)
    return 959.5+(p[0]-c[0])/depth/r.TAN*540
out['bounds13']={x:[min(project(p) for p in itertools.product((x-.3,x+.3),(.9,2.7),(99.7,100.3))),max(project(p) for p in itertools.product((x-.3,x+.3),(.9,2.7),(99.7,100.3)))] for x in (100,100.625,101.25)}
c,d=r.ray(t,0,32,87,978,515); s=(1.8-c[1])/d[1]
out['ray13']=[c[i]+s*d[i] for i in range(3)]
def boxhit(c,d,lo,hi):
    ent=-math.inf; ext=math.inf
    for i in range(3):
        if abs(d[i])<1e-14:
            if not lo[i]<=c[i]<=hi[i]: return None
        else:
            a,b=sorted(((lo[i]-c[i])/d[i],(hi[i]-c[i])/d[i]));ent=max(ent,a);ext=min(ext,b)
    return max(0,ent) if ext>=max(0,ent) else None
out['hits13']={x:boxhit(c,d,(x-.3,.9,99.7),(x+.3,2.7,100.3)) for x in (100,100.625,101.25)}
out['grazing21']=boxhit((.095,.999,.190),(2/3,-1/3,2/3),(.1,0,.1),(.2,1,.2))
out['far_bound']=260+math.sqrt(2*204.8**2+9.6**2)
# Sweep extremal target heights, camera-column heights, corners and allowed angles.
maxdepth=0
for tx,tz,ty,ground,pitch,yaw in itertools.product((0,204.8),(0,204.8),(.8,9.6),(.8,9.6),range(25,56),range(360)):
    target=(tx,ty,tz); cam=list(r.cam_pos(target,yaw,pitch,260));cam[1]=max(cam[1],ground+1.5)
    v=[target[i]-cam[i] for i in range(3)]; n=math.sqrt(sum(a*a for a in v));v=[a/n for a in v]
    for p in itertools.product((0,204.8),(0,9.6),(0,204.8)):
        maxdepth=max(maxdepth,sum((p[i]-cam[i])*v[i] for i in range(3)))
out['sampled_max_depth18']=maxdepth
print(json.dumps(out,indent=2))
