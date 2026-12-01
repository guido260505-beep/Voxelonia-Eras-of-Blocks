import math,json
import camera_ref as r
t=(100.,.9,100.)
out={}
out['camera']=[r.cam_pos(t,y,32,100) for y in (0,90)]
out['projection']={d:{'visible_h':r.visible_h(d),'villager_px':r.villager_px(d,t=t),'near':d*.1,'pan':d*.35,'diagonal':d*.35/math.sqrt(2)} for d in (15,87,100,260)}
out['exact_45']=r.dist_for_px(45)
out['picks']=[]
for u,v in ((959,539),(960,100),(960,1000),(100,539)):
 p=r.hit_flat(*r.ray(t,0,32,100,u,v),gy=.9)
 out['picks'].append([u,v,p,r.tile(p)])
p=r.hit_flat(*r.ray(t,0,32,100,959,539),gy=3.9)
out['raised']=[p,r.tile(p)]
out['zoom']={str(d):{'out':d*1.12,'in':d/1.12,'notches_to_260':math.log(260/d)/math.log(1.12)} for d in (87,100)}
out['held_zoom']={'no_initial_notch':[100*1.12**5,100/1.12**5],'with_initial_notch':[100*1.12**6,100/1.12**6]}
out['smoothing']={'factor':1-math.exp(-10/60),'frame':100+12*(1-math.exp(-10/60)),'one_second_out':112-12*math.exp(-10),'one_second_in':100/1.12+(100-100/1.12)*math.exp(-10),'ground_frame_factor':1-math.exp(-8/60),'remaining_at_.3s':math.exp(-3)}
out['clearance']=[r.cam_pos(t,0,25,15)[1],9.6+1.5]
out['map']={'side':128*1.6,'diagonal':128*1.6*math.sqrt(2),'far_bound':260+math.sqrt(2*(128*1.6)**2+9.2**2),'last_sub':128*256-1,'last_column':(128*256-1)//16,'cross_seconds':[204.8/(d*.35) for d in (87,100)]}
# Continuous pixel coordinates corresponding to image borders under reference pixel-centre convention.
a=r.hit_flat(*r.ray(t,0,32,260,959.5,-.5),gy=.9)
b=r.hit_flat(*r.ray(t,0,32,260,959.5,1079.5),gy=.9)
out['far_view']={'horizontal':r.visible_h(260)*1920/1080,'north_south':b[2]-a[2]}
out['rotation_deg_s']=math.degrees(1.6)
out['focus']={u:1-(1-u)**3 for u in (0,.25,.5,.75,1)}
out['fast_unit']={'tick_metres':200/160,'half_tick':100/160}
# Local column corner: neighbouring heights differ by only one cube.
c=(.095,.999,.19); direction=(2/3,-1/3,2/3)
def height(p): return 1.0 if .1<=p[0]<.2 and .1<=p[2]<.2 else .9
def point(s): return tuple(c[i]+s*direction[i] for i in range(3))
out['march_counterexample']={'entry_s':.0075,'exit_s':.015,'points':[[s,point(s),height(point(s)),point(s)[1]<=height(point(s))] for s in (0,.0076,.1,.2,.3)]}
print(json.dumps(out,indent=2))
