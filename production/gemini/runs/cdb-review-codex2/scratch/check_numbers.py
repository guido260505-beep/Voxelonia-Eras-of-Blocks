from math import ceil
D=dict(size=128,centre=1184,wander=160,width=80,variation=32,shallow=2,ford=3,hill=23,height=96,mount=65,threshold=350,foot=28,flat=8,blend=15,level=16,gap=19,radius=40,biome_blend=12,near=20,area=32,lane=8,tbase=480,noise=150,lapse_start=16,lapse=6,arctic=100,snow=300)
def metrics(d):
 b=29*d['wander']//512+1+40*d['variation']//512+1
 g=16*d['gap']-(16+b)*d['flat']-8
 lo=d['centre']-d['wander']-(d['width']+511*d['variation']//512)
 hi=d['centre']+511*d['wander']//512-(d['width']-d['variation'])
 return b,g,(g+15)//16,lo,hi,lo//16-d['gap'],hi//16-d['gap']
def valid(d):
 b,g,m,lo,hi,zlo,zhi=metrics(d); rv=d['radius']+d['biome_blend']
 return all([d['radius']>=d['area'],rv<=d['size']-1-d['size']//2-8,d['tbase']-d['noise']-max(0,31-d['lapse_start'])*d['lapse']>=d['arctic'],d['snow']>d['arctic'],d['near']<d['area'],4<=d['lane']<=16,d['hill']<=23,d['height']>=72,d['mount']<=d['height']-31,0<=d['threshold']<=1022,d['blend']<=d['foot']<rv,zlo-d['blend']>=0,zhi+d['blend']<=d['size']-1,d['size']//2-d['blend']>=0,d['size']//2+d['blend']<=d['size']-1,m>=1,d['level']<=4+3*m,b<=16*d['shallow'],1<=d['ford']<=6])
assert valid(D) and metrics(D)==(13,64,4,913,1295,38,61)
bad=[dict(lane=x) for x in [0,3,17]]+[dict(hill=24),dict(height=71,mount=40),dict(mount=66),dict(threshold=1023),dict(foot=14),dict(foot=52),dict(radius=44),dict(size=96,radius=32,biome_blend=8),dict(radius=31),dict(centre=814),dict(wander=240),dict(gap=15,level=4),dict(shallow=1,wander=240,level=10),dict(tbase=300),dict(snow=100),dict(snow=150,arctic=200)]
good=[dict(lane=x) for x in [4,16]]+[dict(hill=23),dict(height=72,mount=41),dict(mount=65),dict(threshold=0),dict(threshold=1022),dict(foot=15),dict(foot=51),dict(size=96,radius=32,biome_blend=7),dict(size=256,radius=40,biome_blend=20),dict(centre=815),dict(gap=16,level=7),dict(shallow=1,wander=224,level=10),dict(radius=43),dict(tbase=340),dict(ford=1),dict(ford=6)]
for f in bad: assert not valid(D|f), f
for f in good: assert valid(D|f),f
for s,r in [(1,.04),(27,1.05),(255,9.96)]: assert abs(s*10/256-r)<.005
assert [150/10,80/10,200/10,300/10]==[15,8,20,30]
assert 8*5/10==4 and 10/8==1.25 and 300*10/10==300
huts=ceil(10/3); totals=[huts*30+2*40+200,2*10+100,10*20+200]
assert totals==[400,120,400]
assert [ceil((t-s)/a) for t,s,a in zip(totals,[50,0,50],[40,60,25])]==[9,2,14]
assert [ceil(t/a) for t,a in zip(totals,[40,60,25])]==[10,2,16]
assert [n*3 for n in [9,2,14]]==[27,6,42]
assert sum([3,3,4,6,8,4,5])==33 and 18*8==144
assert [m-1-m//2-8 for m in [96,128,256]]==[39,55,119]
assert next(m for m in range(1,100) if m-1-m//2-8>=1)==19
assert next(m for m in range(1,100) if m-1-m//2-8>=2)==21
for minima in [(27,6,42),(30,6,45)]: assert all(a>=3*b for a,b in zip(minima,[9,2,14]))
for minima in [(26,6,42),(27,5,42),(27,6,41)]: assert any(a<3*b for a,b in zip(minima,[9,2,14]))
assert all(c<=1024 for c in [563,225,205,184,12]) and 1025>1024
counterexamples={'snow':dict(arctic=1100,snow=1200,tbase=1500),'no_deep_core':dict(width=32,variation=0),'pad_below_land':dict(level=0),'ford_outside':dict(size=21,centre=176,wander=0,width=48,variation=0,shallow=1,ford=6,flat=0,blend=1,level=10,gap=2,radius=1,biome_blend=1,near=0,area=1,foot=1)}
for name,f in counterexamples.items(): assert valid(D|f),(name,metrics(D|f))
assert 1500-150-15*6==1260 and 1023<1100
assert 32-16*2==0 and not any(abs(16*z+8-1184)<=0 for z in range(128))
assert min(0,max(10,20))==0 and 21//4-6==-1
bands=[('lowland',0,True),('blocked',16,False),('highland',32,False),('mountain',48,False),('peak',72,False)]
assert all(a[1]<b[1] for a,b in zip(bands,bands[1:]))
assert not any(not a[2] and b[2] for a,b in zip(bands,bands[1:]))
assert not [b for b in bands if b[1]<=16][-1][2]
assert ceil(350/1)*3==1050 and 30<1050
print('PASS: default arithmetic; %s rejected and %s accepted numeric fixtures; economy, displays, counts, V8 minima, W1 boundaries, chance bounds.'%(len(bad),len(good)))
for name,f in counterexamples.items(): print(name,f,metrics(D|f),'accepted by numeric checks')
print('PASS: custom non-walkable band and changed-node-amount counterexamples.')
print('Arithmetic model only. No production loader, gdUnit4, full map generation or profiling executed.')
