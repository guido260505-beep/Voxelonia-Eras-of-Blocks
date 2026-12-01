import math,itertools,json
import camera_ref as r
T=(100,.9,100)
print('positions',r.cam_pos(T,0,32,100),r.cam_pos(T,90,32,100))
print('heights',[(d,r.visible_h(d),r.villager_px(d)) for d in (15,87,100,260)],'exact45',r.dist_for_px(45))
for uv in [(959,539),(960,100),(960,1000),(100,539)]:
 p=r.hit_flat(*r.ray(T,0,32,100,*uv),gy=.9); print('pick',uv,p,r.tile(p))
print('hill',r.hit_flat(*r.ray(T,0,32,100,959,539),gy=3.9))
print('zoom',87*1.12,87/1.12,math.log(260/87,1.12),math.log(2.6,1.12),100*1.12**5,100/1.12**5)
print('smooth',1-math.exp(-10/60),100+12*(1-math.exp(-10/60)),112-12*math.exp(-10),100/1.12+(100-100/1.12)*math.exp(-10))
print('pan',[(d,.35*d,.35*d/math.sqrt(2),204.8/(.35*d)) for d in (15,87,100,260)])
print('clearance',r.cam_pos(T,0,25,15)[1],11.1)
print('tilt',32+math.degrees(.6),32-math.degrees(.6))
c=r.cam_pos(T,0,32,87); f=tuple((T[i]-c[i])/87 for i in range(3)); right=(1,0,0)
def project_x(p):
 delta=tuple(p[i]-c[i] for i in range(3)); depth=sum(delta[i]*f[i] for i in range(3)); return 959.5+delta[0]/depth/r.TAN*540
for x in (100,100.625,101.25):
 bounds=[project_x(p) for p in itertools.product((x-.3,x+.3),(.9,2.7),(99.7,100.3))]
 print('bounds',x,min(bounds),max(bounds))
c,d=r.ray(T,0,32,87,978,515); s=(1.8-c[1])/d[1]; print('ray_y1.8',tuple(c[i]+s*d[i] for i in range(3)))
def boxhit(c,d,lo,hi):
 a,b=0,float('inf')
 for i in range(3):
  if abs(d[i])<1e-14:
   if not lo[i]<=c[i]<=hi[i]: return None
  else:
   v=sorted(((lo[i]-c[i])/d[i],(hi[i]-c[i])/d[i])); a=max(a,v[0]); b=min(b,v[1])
 return a if a<=b else None
print('entity_hits',[boxhit(c,d,(x-.3,.9,99.7),(x+.3,2.7,100.3)) for x in (100,100.625,101.25)])
print('graze',boxhit((.095,.999,.190),(2/3,-1/3,2/3),(.1,0,.1),(.2,1,.2)))
# Flat ground frustum span, yaw 0, target at centre. Infinite-plane footprint.
pts=[r.hit_flat(*r.ray(T,0,32,260,u,v),gy=.9) for u,v in [(959.5,0-.5),(959.5,1080-.5),(0-.5,539.5),(1920-.5,539.5)]]
print('span',pts,'horizontal',pts[3][0]-pts[2][0],'northsouth',pts[1][2]-pts[0][2])
# Sweep finite yaw/pitch samples, all corners, terrain vertical bounds, maximum lift.
worst=(-1,None)
for tx,tz,y,ya,pi in itertools.product((0,204.8),(0,204.8),(.8,9.6),range(360),range(25,56)):
 target=(tx,y,tz); cam=list(r.cam_pos(target,ya,pi,260)); cam[1]=max(cam[1],11.1)
 forward=[target[i]-cam[i] for i in range(3)]; n=math.sqrt(sum(v*v for v in forward)); forward=[v/n for v in forward]
 for p in itertools.product((0,204.8),(0,9.6),(0,204.8)):
  depth=sum((p[i]-cam[i])*forward[i] for i in range(3))
  if depth>worst[0]: worst=(depth,(target,ya,pi,p))
print('far_sample',worst,'analytic_bound',260+math.sqrt(2*204.8**2+9.6**2)+11.1)
print('focus',[ (u,1-(1-u)**3) for u in (0,.25,.5,.75,1)])
