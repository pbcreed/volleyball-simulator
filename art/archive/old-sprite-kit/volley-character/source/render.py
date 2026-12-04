import numpy as np, math, json
from PIL import Image

FW, FH = 64, 64
GROUND = 62          # y of the lowest pixel row of the feet
PX, PY = 32, 62      # pivot (feet centre) in each frame

# ---- palette (fixed slots; the game swaps colors by slot) ----
SLOTS = ['clear','outline','skin_hi','skin','skin_sh','hair_hi','hair','hair_sh',
         'top_hi','top','top_sh','shorts_hi','shorts','shorts_sh','gear','gear_sh','white','eye']
IDX = {n:i for i,n in enumerate(SLOTS)}
def hexrgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def shade(rgb,k): return tuple(max(0,min(255,round(c*k))) for c in rgb)
def mix(a,b,t): return tuple(round(a[i]+(b[i]-a[i])*t) for i in range(3))
def ramp(h, warm=False):
    m=hexrgb(h); hi=mix(m,(255,250,235),0.32); sh=shade(m,0.72)
    return hi,m,sh
def make_palette(skin='#E3B48A', hair='#2A2630', top='#E2574A', shorts='#1F8FC4', gear='#E2A93B', outline='#1B1424', eye='#1B1424'):
    p=[(0,0,0)]*len(SLOTS)
    p[1]=hexrgb(outline)
    p[2],p[3],p[4]=ramp(skin); p[4]=mix(shade(hexrgb(skin),0.78),(150,60,60),0.12)
    p[5],p[6],p[7]=ramp(hair); p[5]=mix(hexrgb(hair),(255,255,255),0.22) if sum(hexrgb(hair))<200 else p[5]
    p[8],p[9],p[10]=ramp(top)
    p[11],p[12],p[13]=ramp(shorts)
    p[14]=hexrgb(gear); p[15]=shade(hexrgb(gear),0.72)
    p[16]=(247,243,232); p[17]=hexrgb(eye)
    return p

# material groups: each has (hi, mid, shadow) slots
MAT = {'skin':(2,3,4),'hair':(5,6,7),'top':(8,9,10),'shorts':(11,12,13),'gear':(14,14,15),'white':(16,16,16)}

class Canvas:
    def __init__(s):
        s.mat=np.zeros((FH,FW),dtype=np.int16)   # part id (0 = empty)
        s.col=np.zeros((FH,FW),dtype=np.int16)   # palette index when fixed
        s.parts=[]                              # part id -> material name
        s.layer=np.zeros((FH,FW),dtype=np.int16)
    def new(s,mat):
        s.parts.append(mat); return len(s.parts)
    def put(s,pid,x,y,fixed=0):
        x=int(x); y=int(y)
        if 0<=x<FW and 0<=y<FH:
            s.mat[y,x]=pid; s.col[y,x]=fixed

def seg_fill(cv,pid,a,b,r):
    (x0,y0),(x1,y1)=a,b
    minx=int(math.floor(min(x0,x1)-r-1)); maxx=int(math.ceil(max(x0,x1)+r+1))
    miny=int(math.floor(min(y0,y1)-r-1)); maxy=int(math.ceil(max(y0,y1)+r+1))
    dx,dy=x1-x0,y1-y0; L2=dx*dx+dy*dy or 1e-9
    for y in range(miny,maxy+1):
        for x in range(minx,maxx+1):
            px,py=x+0.5,y+0.5
            t=max(0,min(1,((px-x0)*dx+(py-y0)*dy)/L2))
            qx,qy=x0+t*dx,y0+t*dy
            if (px-qx)**2+(py-qy)**2 <= r*r: cv.put(pid,x,y)

def poly_fill(cv,pid,pts):
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
    for y in range(int(min(ys))-1,int(max(ys))+2):
        for x in range(int(min(xs))-1,int(max(xs))+2):
            px,py=x+0.5,y+0.5; inside=False; n=len(pts)
            for i in range(n):
                (ax,ay),(bx,by)=pts[i],pts[(i+1)%n]
                if (ay>py)!=(by>py):
                    xi=ax+(py-ay)*(bx-ax)/(by-ay)
                    if px<xi: inside=not inside
            if inside: cv.put(pid,x,y)

def stamp(cv,pid_by_char,rows,ox,oy,flip=False):
    """paste a hand-drawn bitmap; chars map to (part id, fixed color or 0)"""
    for j,row in enumerate(rows):
        for i,ch in enumerate(row):
            if ch in pid_by_char:
                pid,fixed=pid_by_char[ch]
                xx = ox+(len(row)-1-i if flip else i)
                cv.put(pid,xx,oy+j,fixed)

def V(a): return (math.sin(math.radians(a)), math.cos(math.radians(a)))
def add(p,v,k=1): return (p[0]+v[0]*k,p[1]+v[1]*k)

# ---------------- hand-drawn head + hair + headwear (facing right) ----------------
# head origin = top-left of a 12x12 box; head "centre" sits at (6,6)
HEAD = {
 'fwd': [
  "............",
  "...ssssss...",
  "..ssssssss..",
  ".ssssssssss.",
  ".ssssssssss.",
  ".sssssssbbs.",
  ".ssddssseSs.",
  ".ssdsssseSss",
  ".ssssssssss.",
  "..sssssssm..",
  "..dsssssss..",
  "...dddsss...",
 ],
 'up': [
  "............",
  "...ssssss...",
  "..ssssssss..",
  ".ssssssssss.",
  ".sssssssbbs.",
  ".ssssssseSs.",
  ".ssddssseSs.",
  ".ssdsssssSss",
  ".ssssssssss.",
  "..sssssssm..",
  "..dsssssss..",
  "...dddsss...",
 ],
 'shut': [   # effort / eyes squeezed (spike contact, dive)
  "............",
  "...ssssss...",
  "..ssssssss..",
  ".ssssssssss.",
  ".ssssssssss.",
  ".sssssssbbs.",
  ".ssddsssssS.",
  ".ssdssseeSss",
  ".ssssssssss.",
  "..sssssmmm..",
  "..dsssssss..",
  "...dddsss...",
 ],
 'joy': [
  "............",
  "...ssssss...",
  "..ssssssss..",
  ".ssssssssss.",
  ".ssssssssss.",
  ".sssssssbbs.",
  ".ssddssseSs.",
  ".ssdssssSsss",
  ".ssssssmmms.",
  "..ssssswws..",
  "..dssssmms..",
  "...dddsss...",
 ],
}
# hair layers, same 12x12 box but may spill outside (offset given)
HAIR = {
 'short': (0,-1,[
  "...hhhhhh....",
  "..hHHHHhhh...",
  ".hHhhhhhhhh..",
  "hhhhhhhhhhh..",
  "Dhhhhhhhh....",
  "DDhhh.h......",
  "DDhh.........",
  ".DD..........",
 ]),
 'buzz': (0,0,[
  "...DDDDDD...",
  "..DhhhhhhD..",
  ".Dhhhhhhhh..",
  ".DDhhhh.....",
  ".DD.........",
 ]),
 'ponytail': (-4,-1,[
  ".......hhhhhh....",
  "......hHHHHhhh...",
  ".....hHhhhhhhhh..",
  "...ggDhhhhhhhhh..",
  "..hhgDhhhhhh.....",
  ".hHhhDDhhh.......",
  ".hhhhDDh.........",
  ".Dhhh.DD.........",
  "..Dhh............",
  "..DDh............",
  "...D.............",
 ]),
 'long': (-1,-1,[
  "....hhhhhh....",
  "...hHHHHhhh...",
  "..hHhhhhhhhh..",
  ".hhhhhhhhhhh..",
  ".hhhhhhhhh....",
  "hhhhhh.h......",
  "hhhhh.........",
  "Dhhhh.........",
  "DDhhh.........",
  "DDhhh.........",
  ".DDhh.........",
  "..DD..........",
  "..D...........",
 ]),
 'curly': (-1,-3,[
  "....h.hh.h....",
  "..hhhHhHhhh...",
  ".hHHhhhhhHhh..",
  ".hhhhhhhhhhhh.",
  "hhhDhhhDhhhhh.",
  "hhhhhhhhhhhh..",
  "Dhhhhhhhhh....",
  "DhhDhh.hh.....",
  "DDhhh.........",
  ".DDhD.........",
  "..D...........",
 ]),
 'bun': (-1,-3,[
  "..hhh.........",
  ".hHhhh........",
  ".hhhhD........",
  "..DhhhhhhD....",
  "...hHHHHhhh...",
  "..hHhhhhhhhh..",
  ".hhhhhhhhhhh..",
  ".Dhhhhhhhh....",
  ".DDhhh.h......",
  ".DDhh.........",
  "..DD..........",
 ]),
}
GEAR = {
 'none': (0,0,[]),
 'headband': (-2,3,[
  "...gggggggggg.",
  "..gGGGGGGGGGG.",
  ".gG...........",
  "gG............",
 ]),
 'visor': (0,2,[
  ".ggggggggg.....",
  ".GGGGGGGGGgggg.",
  "..........GGG..",
 ]),
 'cap': (0,-1,[
  "...gggggg.....",
  "..gggwgggg....",
  ".ggggggggggg..",
  ".gggggggggggg.",
  ".GGGGGGGGGGGGgg",
  "..........GGGG.",
 ]),
}

# ---------------- skeleton ----------------
T, THIGH, SHIN, UARM, FARM = 11, 9, 9, 8, 7

def skeleton(p):
    lean=p.get('lean',0); u=(math.sin(math.radians(lean)),-math.cos(math.radians(lean)))
    nl=p.get('nl',(0,0)); fl=p.get('fl',(0,0))
    hip0=(0.0,0.0)
    def leg(ang,side):
        hx=hip0[0]+(0.6 if side=='n' else -0.6)
        k=add((hx,hip0[1]),V(ang[0]),THIGH); a=add(k,V(ang[1]),SHIN); return (hx,hip0[1]),k,a
    hn,kn,an=leg(nl,'n'); hf,kf,af=leg(fl,'f')
    if 'air' in p: hipy = GROUND-1-THIGH-SHIN - p['air'] + (THIGH+SHIN - max(an[1],af[1]))*0  # airborne: fixed height
    else: hipy = GROUND-1-max(an[1],af[1])
    if 'air' in p: hipy = (GROUND-1-(THIGH+SHIN)) - p['air']
    ox=PX+p.get('dx',0)-0.5; oy=hipy
    T_=lambda q:(q[0]+ox,q[1]+oy)
    hip=T_(hip0); neck=add(hip,u,T); sh=add(hip,u,T-1.6)
    S={'hip':hip,'neck':neck,'u':u,'lean':lean,
       'n_hip':T_(hn),'n_knee':T_(kn),'n_ank':T_(an),'f_hip':T_(hf),'f_knee':T_(kf),'f_ank':T_(af)}
    for side,key,off in (('n','na',(-0.4,0.4)),('f','fa',(-1.6,-0.3))):
        a=p.get(key,(0,0)); s0=(sh[0]+off[0],sh[1]+off[1])
        e=add(s0,V(a[0]),UARM); h=add(e,V(a[1]),FARM)
        S[side+'_sh'],S[side+'_el'],S[side+'_hand']=s0,e,h
    return S

def foot(cv,pid,ank,pt=0):
    # flat foot pointing forward; pt>0 points the toe down (airborne / push-off)
    if pt: seg_fill(cv,pid,(ank[0]+0.3,ank[1]),(ank[0]+1.8,ank[1]+1.6),1.05)
    else:  seg_fill(cv,pid,(ank[0],ank[1]+0.5),(ank[0]+2.6,ank[1]+0.9),1.0)

def render(p, layers=('base','hair','gear','arm'), hair='short', gear='headband'):
    S=skeleton(p); cv=Canvas()
    far=set(); auto=set(); front_order=[]
    def part(mat,isfar=False,isauto=True):
        pid=cv.new(mat)
        if isfar: far.add(pid)
        if isauto: auto.add(pid)
        return pid
    hp=p.get('head','fwd')
    if 'base' in layers:
        # far arm
        pid=part('skin',True); seg_fill(cv,pid,S['f_sh'],S['f_el'],1.45); seg_fill(cv,pid,S['f_el'],S['f_hand'],1.3)
        pid=part('skin',True); seg_fill(cv,pid,S['f_hand'],S['f_hand'],1.6)
        # far leg
        pid=part('skin',True); seg_fill(cv,pid,S['f_hip'],S['f_knee'],1.9); seg_fill(cv,pid,S['f_knee'],S['f_ank'],1.5); foot(cv,pid,S['f_ank'],p.get('fpt',0))
        pid=part('shorts',True); seg_fill(cv,pid,S['f_hip'],add(S['f_hip'],V(p.get('fl',(0,0))[0]),4.2),2.5)
        # near leg
        pid=part('skin'); seg_fill(cv,pid,S['n_hip'],S['n_knee'],1.9); seg_fill(cv,pid,S['n_knee'],S['n_ank'],1.5); foot(cv,pid,S['n_ank'],p.get('npt',0))
        # shorts
        pid=part('shorts'); seg_fill(cv,pid,add(S['hip'],(-0.3,-1.2)),add(S['hip'],(0.3,0.3)),3.4)
        seg_fill(cv,pid,S['n_hip'],add(S['n_hip'],V(p.get('nl',(0,0))[0]),4.4),2.6)
        # torso (tank top)
        u=S['u']; f=(-u[1],u[0]); f=(abs(f[0])*1 if True else f[0], f[1])
        f=(math.cos(math.radians(S['lean'])), math.sin(math.radians(S['lean'])))
        H,N=S['hip'],S['neck']
        top_c=add(H,u,T-1); mid=add(H,u,5); low=add(H,u,0.5)
        pts=[add(top_c,f,3.6),add(add(mid,f,4.9),u,1.5),add(low,f,3.6),add(low,f,-3.4),add(mid,f,-4.1),add(top_c,f,-3.8)]
        pid=part('top'); poly_fill(cv,pid,pts)
        pid=part('skin'); seg_fill(cv,pid,add(N,u,-0.6),add(N,u,1.2),1.6)   # neck
        # head
        hx=int(round(N[0]+p.get('hdx',0)-5.5)); hy=int(round(N[1]+p.get('hdy',0)-11.5))
        S['head_o']=(hx,hy)
        sk=part('skin',isauto=False)
        stamp(cv,{'s':(sk,IDX['skin']),'S':(sk,IDX['skin_hi']),'d':(sk,IDX['skin_sh']),'m':(sk,IDX['skin_sh']),
                  'e':(sk,IDX['eye']),'w':(sk,IDX['white']),'b':(sk,IDX['hair_sh'])},HEAD[hp],hx,hy)
    else:
        N=S['neck']; S['head_o']=(int(round(N[0]+p.get('hdx',0)-5.5)),int(round(N[1]+p.get('hdy',0)-11.5)))
    hx,hy=S['head_o']
    if 'hair' in layers and hair in HAIR:
        ox,oy,rows=HAIR[hair]; pid=part('hair',isauto=False)
        g2=cv.new('gear')
        stamp(cv,{'h':(pid,IDX['hair']),'H':(pid,IDX['hair_hi']),'D':(pid,IDX['hair_sh']),'g':(g2,IDX['gear'])},rows,hx+ox,hy+oy)
    if 'gear' in layers and gear in GEAR:
        ox,oy,rows=GEAR[gear]; pid=part('gear',isauto=False)
        stamp(cv,{'g':(pid,IDX['gear']),'G':(pid,IDX['gear_sh']),'w':(pid,IDX['white'])},rows,hx+ox,hy+oy)
    if 'arm' in layers:
        pid=part('skin'); seg_fill(cv,pid,S['n_sh'],S['n_el'],1.5); seg_fill(cv,pid,S['n_el'],S['n_hand'],1.35)
        if p.get('band'):  # wristband on the near forearm
            b=part('gear',isauto=False)
            w=add(S['n_el'],( (S['n_hand'][0]-S['n_el'][0])*0.62,(S['n_hand'][1]-S['n_el'][1])*0.62))
            seg_fill(cv,b,w,w,1.2)
            cv.col[cv.mat==b]=IDX['gear']
        pid=part('skin'); seg_fill(cv,pid,S['n_hand'],S['n_hand'],1.65)
    return finish(cv,far,auto), S

def finish(cv,far,auto):
    m=cv.mat; out=np.zeros_like(m)
    inb=lambda x,y:0<=x<FW and 0<=y<FH
    def same(x,y,pid): return inb(x,y) and m[y,x]==pid
    for y in range(FH):
        for x in range(FW):
            pid=m[y,x]
            if not pid: continue
            mat=cv.parts[pid-1]; hi,mid,sh=MAT[mat]
            if pid in auto:
                c=mid
                if not same(x-1,y,pid) or not same(x,y+1,pid): c=sh
                elif not same(x,y-1,pid) and same(x,y+1,pid) and same(x+1,y+1,pid): c=hi
                if pid in far: c = sh if c!=hi else mid
            else:
                c=cv.col[y,x]
            # internal edge: this pixel borders a part drawn in front of it
            for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                xx,yy=x+dx,y+dy
                if inb(xx,yy) and m[yy,xx]>pid:
                    q=m[yy,xx]; qm=cv.parts[q-1]
                    if pid in auto and (qm==mat or pid in far) and q in auto: c=IDX['outline']; break
                    if pid in auto and qm!=mat: c=sh
            out[y,x]=c
    # outer outline
    o=out.copy()
    for y in range(FH):
        for x in range(FW):
            if out[y,x]==0:
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    xx,yy=x+dx,y+dy
                    if inb(xx,yy) and out[yy,xx]!=0: o[y,x]=IDX['outline']; break
    return o

def to_img(idx,pal,scale=1):
    rgba=np.zeros((FH,FW,4),dtype=np.uint8)
    for i,c in enumerate(pal):
        if i==0: continue
        rgba[idx==i]=(*c,255)
    im=Image.fromarray(rgba,'RGBA')
    return im.resize((FW*scale,FH*scale),Image.NEAREST) if scale>1 else im

def composite(layers_idx):
    out=np.zeros_like(layers_idx[0])
    for L in layers_idx: out=np.where(L!=0,L,out)
    return out
