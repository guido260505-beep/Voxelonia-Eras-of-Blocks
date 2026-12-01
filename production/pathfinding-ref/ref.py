# Reference model for the Pathfinding & Movement GDD (numbers for examples and acceptance criteria).
import heapq
SUB=256
UP=15; DOWN=5; DOWNMAX=30
TERR={'grass':0,'sand':25,'earth':-10,'rock':30,'snow':70,'shallow':40}
MINC=50
def cost(terr,d):
    sl = UP*d if d>0 else (0 if d==0 else -min(DOWN*-d,DOWNMAX))
    return max(50,min(400,100+TERR[terr]+sl))
def eff(speed,c): return max(1,min(255,speed*100//c))
class Map:
    def __init__(s,w,h,terr,hgt,walk=None,occ=()):
        s.w,s.h,s.t,s.hg=w,h,terr,hgt; s.occ=set(occ); s.walk=walk or (lambda x,z:True)
    def ok(s,x,z): return 0<=x<s.w and 0<=z<s.h and s.walk(x,z) and (x,z) not in s.occ
def astar(m,start,goals):
    goals=set(goals)
    def hh(t): return MINC*min(abs(t[0]-g[0])+abs(t[1]-g[1]) for g in goals)
    idx=lambda t:t[1]*m.w+t[0]
    g={start:0}; par={}; openh=[(hh(start),hh(start),idx(start),start)]; done=set()
    while openh:
        f,h,_,t=heapq.heappop(openh)
        if t in done: continue
        done.add(t)
        if t in goals:
            p=[t]
            while p[-1]!=start: p.append(par[p[-1]])
            return p[::-1][1:],g[t]
        x,z=t
        for dx,dz in ((0,-1),(-1,0),(1,0),(0,1)):   # N,W,E,S
            n=(x+dx,z+dz)
            if not m.ok(*n) or n in done: continue
            c=cost(m.t[n],m.hg[n]-m.hg[t]); ng=g[t]+c
            if ng<g.get(n,10**9):
                g[n]=ng; par[n]=t; hn=hh(n)
                heapq.heappush(openh,(ng+hn,hn,idx(n),n))
    return None,None
def run(m,start_tile,path,speed,off=(SUB//2,SUB//2)):
    pos=[start_tile[0]*SUB+off[0],start_tile[1]*SUB+off[1]]; path=list(path); ticks=0; log=[]
    while path:
        ticks+=1
        cur=(pos[0]//SUB,pos[1]//SUB)
        nxt=next((t for t in path if t!=cur),None)
        c=100 if nxt is None else cost(m.t[nxt],m.hg[nxt]-m.hg[cur])
        step=eff(speed,c)
        tx,tz=path[0][0]*SUB+SUB//2,path[0][1]*SUB+SUB//2
        left=step
        for a,tv in ((0,tx),(1,tz)):
            d=tv-pos[a]
            mv=min(abs(d),left)
            pos[a]+= mv if d>0 else -mv
            left-=mv
        if pos[0]==tx and pos[1]==tz: path.pop(0)
        log.append((ticks,tuple(pos),c,step))
    return ticks,pos,log
def flat(w,h,t='grass',hg=0,occ=()):
    return Map(w,h,{(x,z):t for x in range(w) for z in range(h)},{(x,z):hg for x in range(w) for z in range(h)},occ=occ)
if __name__=='__main__':
    m=flat(8,8)
    p,c=astar(m,(1,1),[(2,1)]); print('1 tile east',p,c,run(m,(1,1),p,27)[0])
    p,c=astar(m,(1,1),[(4,1)]); print('3 tiles east',p,c,run(m,(1,1),p,27)[0])
    p,c=astar(m,(1,1),[(4,4)]); print('diag 3,3',p,c,run(m,(1,1),p,27)[0])
    # uphill 3 cubes into last tile
    m2=flat(8,8); m2.hg[(2,1)]=3
    p,c=astar(m2,(1,1),[(2,1)]); t,pos,log=run(m2,(1,1),p,27); print('uphill',p,c,t,pos); print(log)
    # descent: start high
    m3=flat(8,8); m3.hg[(1,1)]=3
    p,c=astar(m3,(1,1),[(2,1)]); t,pos,log=run(m3,(1,1),p,27); print('downhill',p,c,t); print(log)
    # sand vs detour: row 1 is sand between, rows around grass
    m4=flat(7,5); 
    for x in (2,3,4): m4.t[(x,2)]='sand'
    p,c=astar(m4,(0,2),[(6,2)]); print('sand strip',p,c)
    # water ford: river column x=3 shallow all rows; deep at z=0..1,3..4? (deep not walkable)
    m5=Map(7,5,{(x,z):('shallow' if x==3 else 'grass') for x in range(7) for z in range(5)},{(x,z):0 for x in range(7) for z in range(5)},walk=lambda x,z: not (x==3 and z!=2))
    p,c=astar(m5,(0,0),[(6,0)]); print('ford',p,c)
    # blocked by building wall -> unreachable
    m6=flat(7,5,occ=[(3,z) for z in range(5)]) if False else None
    # extra fixtures
    m7=flat(8,5,occ=[(3,2)])
    goals=[n for n in ((3,1),(2,2),(4,2),(3,3)) if m7.ok(*n)]
    p,c=astar(m7,(0,2),goals); print('adjacent of building (3,2)',p,c)
    m8=flat(7,5,occ=[(3,z) for z in range(5)])
    print('wall unreachable',astar(m8,(0,2),[(6,2)]))
    m9=flat(7,5,occ=[(3,z) for z in range(4)])
    p,c=astar(m9,(0,0),[(6,0)]); print('gap at z=4',p,c)
    # sand detour: wide sand block so detour wins
    m10=flat(9,5)
    for x in range(2,7):
        for z in (1,2,3): m10.t[(x,z)]='sand'
    p,c=astar(m10,(0,2),[(8,2)]); print('sand block',p,c)
    # speed 27 on rock uphill 2: single step cost
    print('costs', cost('grass',3),cost('grass',-3),cost('snow',3),cost('earth',0),cost('earth',-3),cost('shallow',0),cost('rock',3),cost('sand',0))
    t,pos,log=run(m7,(0,2),[(1,2),(2,2)],27); print('2 tiles',t)
    # start off-centre unit
    t,pos,log=run(flat(5,5),(1,1),[(2,1)],27,off=(10,200)); print('off-centre',t,pos,log[:3])
