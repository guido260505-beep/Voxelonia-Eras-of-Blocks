"""Independent arithmetic checks of the GDD text, not implementation tests.
All constants below were transcribed from the permitted GDD sections.
"""
from math import ceil

def eq(label, got, expected):
    assert got == expected, (label, got, expected)
    print(f'PASS {label}: {got}')

for speed, shown in [(1,.04),(27,1.05),(255,9.96)]:
    actual=speed*10/256
    assert abs(actual-shown)<=.005
    print(f'PASS AC12 speed {speed}: {actual}, display {shown}')
eq('table counts / names', (3+3+4+6,8+4+5,3+3+4+6+8+4+5), (16,17,33))
eq('housing / huts', (ceil((15-5)/3),5+4*3), (4,17))
eq('gross wood stone food',(4*30+2*40+200,2*10+100,10*20+200),(400,120,400))
eq('net wood stone food',(400-50,120,400-50),(350,120,350))
eq('gross nodes',(ceil(400/40),ceil(120/60),ceil(400/25)),(10,2,16))
eq('net nodes',(ceil(350/40),ceil(120/60),ceil(350/25)),(9,2,14))
eq('W1 minimums',tuple(3*n for n in (9,2,14)),(27,6,42))
eq('times seconds',tuple(n/10 for n in (150,80,200,300,3000)),(15,8,20,30,300))
eq('gather units/s, load seconds, fir loads',(10/8,5*8/10,40//5),(1.25,4,8))
eq('palette colours',18*8,144)

def req(food=200,wood=200,stone=100,pop=15,camps=2):
    return food>=200 and wood>=200 and stone>=100 and pop>=15 and camps>=2
for kwargs, expected in [({},True),({'stone':99},False),({'pop':14},False),({'camps':1},False)]:
    eq('AC13 '+str(kwargs),req(**kwargs),expected)

D=dict(MAP_SIZE=128,RIVER_CENTRE_CUBES=1184,RIVER_WANDER_CUBES=160,
RIVER_HALF_WIDTH_CUBES=80,RIVER_WIDTH_VARIATION_CUBES=32,SHALLOW_BAND=2,
FORD_HALF_LENGTH=3,HILL_AMPLITUDE=23,HEIGHT_MAX=96,MOUNT_AMP=65,
MOUNT_THRESHOLD=350,FOOT_START=28,PAD_BLEND_END=15,PAD_FLAT_RADIUS=8,
PAD_LEVEL_MAX=16,START_RIVER_GAP=19,START_BIOME_RADIUS=40,START_BIOME_BLEND=12,
NEAR_RADIUS=20,AREA_RADIUS=32,LANE_SPACING=8,T_BASE=480,T_NOISE_AMP=150,
LAPSE_START=16,LAPSE_PER_CUBE=6,ARCTIC_TEMP=100,SNOW_TEMP=300,
TREE_CHANCE=563,BUSH_CHANCE=225,ROCK_SLOPE_CHANCE=205,ROCK_OUTCROP_CHANCE=184,
STRAY_CHANCE=12,INLAND_RAMP=14,MOUNT_P=24,WATER_REACH=24,
MIN_COST_PCT=50,MAX_COST_PCT=400,MIN_RATE_PCT=10,MAX_RATE_PCT=300)

def numbers(d):
    size=d['MAP_SIZE']; wander=d['RIVER_WANDER_CUBES']; var=d['RIVER_WIDTH_VARIATION_CUBES']
    B=29*wander//512+1+40*var//512+1
    G=16*d['START_RIVER_GAP']-(16+B)*d['PAD_FLAT_RADIUS']-8
    lo=d['RIVER_CENTRE_CUBES']-wander-(d['RIVER_HALF_WIDTH_CUBES']+511*var//512)
    hi=d['RIVER_CENTRE_CUBES']+511*wander//512-(d['RIVER_HALF_WIDTH_CUBES']-var)
    return dict(B=B,G=G,m=(G+15)//16,nb_lo=lo,nb_hi=hi,
        sz_lo=lo//16-d['START_RIVER_GAP'],sz_hi=hi//16-d['START_RIVER_GAP'],
        sx=size//2,limit=size-1-size//2-8,RV=d['START_BIOME_RADIUS']+d['START_BIOME_BLEND'],
        cold=d['T_BASE']-d['T_NOISE_AMP']-max(0,31-d['LAPSE_START'])*d['LAPSE_PER_CUBE'])

def numeric_refusals(d):
    n=numbers(d); bad=[]
    def reject(k,cond):
        if cond: bad.append(k)
    reject('V7/W14',d['START_BIOME_RADIUS']<d['AREA_RADIUS'])
    reject('V8/W13',n['RV']>n['limit'])
    reject('V9',n['cold']<d['ARCTIC_TEMP'])
    reject('V12',d['SNOW_TEMP']<=d['ARCTIC_TEMP'])
    reject('W3',d['NEAR_RADIUS']>=d['AREA_RADIUS'])
    reject('W4',any(d[k]>1024 for k in ('TREE_CHANCE','BUSH_CHANCE','ROCK_SLOPE_CHANCE','ROCK_OUTCROP_CHANCE','STRAY_CHANCE')))
    reject('W6',not 4<=d['LANE_SPACING']<=16)
    reject('W7',d['HILL_AMPLITUDE']>23)
    reject('W8',d['HEIGHT_MAX']<72)
    reject('W9',d['MOUNT_AMP']>d['HEIGHT_MAX']-31)
    reject('W10',not 0<=d['MOUNT_THRESHOLD']<=1022)
    reject('W11',not d['PAD_BLEND_END']<=d['FOOT_START']<n['RV'])
    p=d['PAD_BLEND_END']; end=d['MAP_SIZE']-1
    reject('W15',n['sz_lo']-p<0 or n['sz_hi']+p>end or n['sx']-p<0 or n['sx']+p>end)
    reject('W17',n['m']<1 or d['PAD_LEVEL_MAX']>4+3*n['m'] or n['B']>16*d['SHALLOW_BAND'])
    return bad

eq('default numeric validations',numeric_refusals(D),[])
eq('default derived values',numbers(D),dict(B=13,G=64,m=4,nb_lo=913,nb_hi=1295,sz_lo=38,sz_hi=61,sx=64,limit=55,RV=52,cold=240))
for size,limit in [(96,39),(128,55),(256,119)]:
    eq(f'V8 limit size {size}',numbers(dict(D,MAP_SIZE=size))['limit'],limit)
rejected=[({'LANE_SPACING':x},'W6') for x in (0,3,17)]+[
({'HILL_AMPLITUDE':24},'W7'),({'HEIGHT_MAX':71,'MOUNT_AMP':40},'W8'),
({'MOUNT_AMP':66},'W9'),({'MOUNT_THRESHOLD':1023},'W10'),
({'FOOT_START':14},'W11'),({'FOOT_START':52},'W11'),
({'START_BIOME_RADIUS':44},'V8/W13'),
({'MAP_SIZE':96,'START_BIOME_RADIUS':32,'START_BIOME_BLEND':8},'V8/W13'),
({'START_BIOME_RADIUS':31},'V7/W14'),({'RIVER_CENTRE_CUBES':814},'W15'),
({'RIVER_WANDER_CUBES':240},'W17'),
({'START_RIVER_GAP':15,'PAD_LEVEL_MAX':4},'W17'),
({'SHALLOW_BAND':1,'RIVER_WANDER_CUBES':240,'PAD_LEVEL_MAX':10},'W17'),
({'T_BASE':300},'V9')]
for delta,bad in rejected:
    eq('rejected '+str(delta),numeric_refusals(dict(D,**delta)),[bad])
accepted=[{'LANE_SPACING':x} for x in (4,16)]+[
{'HILL_AMPLITUDE':23},{'HEIGHT_MAX':72,'MOUNT_AMP':41},{'MOUNT_AMP':65},
{'MOUNT_THRESHOLD':0},{'MOUNT_THRESHOLD':1022},{'FOOT_START':15},{'FOOT_START':51},
{'MAP_SIZE':96,'START_BIOME_RADIUS':32,'START_BIOME_BLEND':7},
{'MAP_SIZE':256,'START_BIOME_RADIUS':40,'START_BIOME_BLEND':20},
{'RIVER_CENTRE_CUBES':815},{'START_RIVER_GAP':16,'PAD_LEVEL_MAX':7},
{'SHALLOW_BAND':1,'RIVER_WANDER_CUBES':224,'PAD_LEVEL_MAX':10},
{'START_BIOME_RADIUS':43},{'T_BASE':340}]
for delta in accepted:
    eq('accepted '+str(delta),numeric_refusals(dict(D,**delta)),[])
for delta in ({'RIVER_WANDER_CUBES':240},{'RIVER_CENTRE_CUBES':814},{'RIVER_CENTRE_CUBES':815},{'START_RIVER_GAP':15,'PAD_LEVEL_MAX':4},{'START_RIVER_GAP':16,'PAD_LEVEL_MAX':7},{'SHALLOW_BAND':1,'RIVER_WANDER_CUBES':224,'PAD_LEVEL_MAX':10}):
    print('DERIVED',delta,numbers(dict(D,**delta)))
for kind,net,near,area in [('tree',9,4,30),('rock',2,1,6),('bush',14,3,45)]:
    assert 0<=near<=area and area>=3*net
    assert 3*net-1<3*net
    print('PASS W1/W2',kind,'boundary',3*net,'refusal',3*net-1)

# Counterexamples: these satisfy the listed numeric checks and generic bounds.
for delta in ({'FORD_HALF_LENGTH':128},{'RIVER_HALF_WIDTH_CUBES':32}, {'MIN_COST_PCT':50,'MAX_COST_PCT':1}, {'ARCTIC_TEMP':1100,'SNOW_TEMP':1200,'T_BASE':1500}):
    eq('gap passes listed numeric rules '+str(delta),numeric_refusals(dict(D,**delta)),[])
    print('GAP derived',numbers(dict(D,**delta)))
# Fixed W1 misses a balance edit, unlike the World computed-net rule.
eq('smaller fir amount net count',ceil(350/1),350)
print('GAP fixed W1 accepts tree AREA_MIN 30; recomputed rule needs',3*ceil(350/1))
print('Completed arithmetic checks; no game code or loader was executed.')
