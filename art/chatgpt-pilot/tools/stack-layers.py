# Stacks Clover's layers (pieces/) on the master body and the 8 female bodies, checks them, and writes the dressed atlases.
#   python3 art/chatgpt-pilot/tools/stack-layers.py   (run from the repo root after node tools/fit-bases.js for each layer; needs Pillow)
# Writes pieces/top/tank/master.png and pieces/shorts/short/master.png (the row sheets in atlas layout), pieces/hair/offsets.json,
# characters/clover-atlas.png, characters/clover-<base>.png and pieces/review-all-bases.png. Prints the per-frame checks.
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import json
from PIL import Image, ImageDraw
J=json.load(open('master-atlas.json'));M=Image.open('master-atlas.png').convert('RGBA');names=list(J['frames'])
HP=Image.open('pieces/hair/ponytail.png').convert('RGBA')
PAL={'top':{(0xf4,0x6a,0x55),(0xd8,0x46,0x3b),(0x8e,0x30,0x39),(0xf7,0xf3,0xe8),(0x1b,0x23,0x40)},'shorts':{(0x46,0x51,0x6e),(0x30,0x39,0x57),(0xf7,0xf3,0xe8),(0x1b,0x23,0x40)}}
SK={(0x53,0x53,0x63):(0xac,0x69,0x49),(0x74,0x74,0x7f):(0xe5,0x9a,0x69),(0xa4,0xa4,0xb0):(0xff,0xc1,0x8d),(0xd4,0xd4,0xdc):(0xff,0xc1,0x8d)}
# assemble row sheets into atlas-layout layers (retired frames' cells are left empty)
LIVE={(f['x'],f['y']) for f in J['frames'].values()}
LOCK={'idle-2':'idle-1','idle-3':'idle-1','idle-4':'idle-1','stand':'idle-1'}
for L,p in (('top','pieces/top/tank'),('shorts','pieces/shorts/short')):
  a=Image.new('RGBA',(384,384))
  for r in range(8):
    s=Image.open(f'{p}/master-r{r+1}.png').convert('RGBA');assert s.size==(192,96),(p,r,s.size)
    for i in range(8):
      if (i*48,r*48) in LIVE: a.alpha_composite(s.crop(((i%4)*48,(i//4)*48,(i%4)*48+48,(i//4)*48+48)),(i*48,r*48))
  # frames whose torso is pixel-identical to another frame wear that frame's clothes, so a loop doesn't flicker
  # (idle 2-4 and stand only blink or breathe; ChatGPT drew their shorts 2-3 rows longer than idle-1's)
  for dst,src in LOCK.items():
    fs,fd=J['frames'][src],J['frames'][dst];piece=a.crop((fs['x'],fs['y'],fs['x']+48,fs['y']+48))
    a.paste(Image.new('RGBA',(48,48)),(fd['x'],fd['y']));a.paste(piece,(fd['x'],fd['y']))
  a.save(f'{p}/master.png')
T=Image.open('pieces/top/tank/master.png');S=Image.open('pieces/shorts/short/master.png')
def cell(im,n): f=J['frames'][n];return im.crop((f['x'],f['y'],f['x']+48,f['y']+48))
def occ(im): return {(x,y) for y in range(48) for x in range(48) if im.getpixel((x,y))[3]>128}
idle=occ(cell(M,'idle-1'));HT=[p for p in idle if 6<=p[1]<=19 and 17<=p[0]<=34]
sf=occ(cell(M,'set-finish'));TT=[p for p in sf if 6<=p[1]<=16 and 22<=p[0]<=32]
def best(T,o,R=14): return max(((sum(1 if (x+dx,y+dy) in o else -1.4 for x,y in T),dx,dy) for dy in range(-R,R+1) for dx in range(-R,R+1)))[1:]
FIX={'landing':(1,5),'fists-up':(0,0)}
def hair_for(n,o):
  if n=='set': return 1,(0,0)
  if n=='set-finish': return 2,(0,0)
  if n=='jump': return 2,best(TT,o,8)
  return 0,FIX.get(n) or best(HT,o)
def paste(dst,src,o):
  h=Image.new('RGBA',(48,48));h.paste(src.crop((max(0,-o[0]),max(0,-o[1]),48,48)),(max(0,o[0]),max(0,o[1])));dst.alpha_composite(h)
def holes_loose(L,bo):
  h=l=0
  for y in range(1,47):
    for x in range(1,47):
      nb=sum((x+a,y+c) in L for a,c in ((1,0),(-1,0),(0,1),(0,-1)))
      if (x,y) not in L and nb>=3 and (x,y) in bo: h+=1
      if (x,y) in L and nb==0: l+=1
  return h,l
rep={};HAIR={}
for n in names:
  b=cell(M,n);bo=occ(b);issues=[]
  for L,im in (('top',T),('shorts',S)):
    c=cell(im,n);lo=occ(c)
    if not lo: issues.append(L+' empty');continue
    off=[p for p in lo if c.getpixel(p)[:3] not in PAL[L]]
    if off: issues.append(f'{L} {len(off)} off-palette')
    far=[p for p in lo if min(abs(p[0]-q[0])+abs(p[1]-q[1]) for q in bo)>2]
    if far: issues.append(f'{L} {len(far)} px >2 past body')
    h,l=holes_loose(lo,bo)
    if h: issues.append(f'{L} {h} holes')
    if l: issues.append(f'{L} {l} loose')
  HAIR[n]=hair_for(n,bo);rep[n]=issues
json.dump(HAIR,open('pieces/hair/offsets.json','w'))
for n in names: print('%-22s %s'%(n,'; '.join(rep[n]) or 'ok'))

# Z-order: the hair goes on top, except over the NEAR arm. Where the hair covers body pixels outside the head, each covered patch
# is judged by the gray body's shading: the near arm is drawn in the light shades (#a4a4b0, #d4d4dc), the far arm in the darker ones.
# A light patch is the near arm, so the body (recolored skin) and the outline around it are drawn over the hair; a dark patch stays under it.
LIGHT={(0xa4,0xa4,0xb0),(0xd4,0xd4,0xdc)};DARK={(0x53,0x53,0x63),(0x74,0x74,0x7f)};OLC=(0x1b,0x23,0x40)
IDLEHEAD={p for p in occ(cell(M,'idle-1')) if p[1]<=19}
def near_over_hair(f,b,ci,o):
  bo=occ(b);hp={(x+o[0],y+o[1]) for (x,y) in occ(HP.crop((ci*48,0,ci*48+48,48)))}
  head={(x+o[0],y+o[1]) for (x,y) in IDLEHEAD} if ci==0 else {p for p in bo if p[1]<=max(y for _,y in hp)}
  hid={p for p in hp if p in bo and p not in head and 0<=p[0]<48 and 0<=p[1]<48};fill={p for p in hid if b.getpixel(p)[:3]!=OLC};seen=set();px=f.load()
  for p0 in fill:
    if p0 in seen: continue
    comp=[];st=[p0];seen.add(p0)
    while st:
      q=st.pop();comp.append(q)
      for a in (-1,0,1):
        for c in (-1,0,1):
          r=(q[0]+a,q[1]+c)
          if r in fill and r not in seen: seen.add(r);st.append(r)
    lt=sum(b.getpixel(q)[:3] in LIGHT for q in comp);dk=sum(b.getpixel(q)[:3] in DARK for q in comp)
    if lt<=dk: continue
    ring={(q[0]+a,q[1]+c) for q in comp for a in (-1,0,1) for c in (-1,0,1)}
    for q in comp+[r for r in ring if r in hid and b.getpixel(r)[:3]==OLC]:
      v=b.getpixel(q)[:3];px[q]=(SK.get(v,v))+(255,)
  return f
def dressed(body,n,top,sh):
  f=cell(body,n).copy();px=f.load()
  for y in range(48):
    for x in range(48):
      p=px[x,y]
      if p[3]>128 and p[:3] in SK: px[x,y]=SK[p[:3]]+(255,)
  f.alpha_composite(cell(sh,n));f.alpha_composite(cell(top,n))
  ci,o=HAIR[n];paste(f,HP.crop((ci*48,0,ci*48+48,48)),o);return near_over_hair(f,cell(body,n),ci,o)
out=Image.new('RGBA',(384,384))
for n in names: f=J['frames'][n];out.alpha_composite(dressed(M,n,T,S),(f['x'],f['y']))
out.save('characters/clover-atlas.png')
# the 8 female bodies (layers fitted by tools/fit-bases.js); the hair follows each body's head up or down
from PIL import ImageDraw
bases=['adult-f-short','adult-f-average','adult-f-tall','adult-f-lean','adult-f-sturdy','teen-f-short','teen-f-average','teen-f-tall']
pick=['idle-1','pass','set','approach-plant','swing-contact','block','jump','serve','run-2','dive-flight','fists-up','hands-on-hips','point','dive-sand']
Z=5;c=Image.new('RGBA',(len(pick)*48*Z,len(bases)*(48*Z+14)+14),(236,232,222,255));d=ImageDraw.Draw(c)
for i,n in enumerate(pick): d.text((i*48*Z+4,2),n,fill=(140,20,20))
for r,b in enumerate(bases):
  B=Image.open(f'bodies/{b}.png').convert('RGBA');Tb=Image.open(f'pieces/top/tank/{b}.png');Sb=Image.open(f'pieces/shorts/short/{b}.png');full=Image.new('RGBA',(384,384))
  for n in names:
    ci,o=HAIR[n];hp=HP.crop((ci*48,0,ci*48+48,48));ho={(x+o[0],y+o[1]) for (x,y) in occ(hp)};fo=occ(cell(B,n))
    head={p for p in occ(cell(M,n)) if any((p[0]+a,p[1]+q) in ho for a in (-1,0,1) for q in (-1,0,1))}
    sy=max(range(-4,5),key=lambda s:sum(1 for (x,y) in head if (x,y+s) in fo)-0.01*abs(s))
    f=cell(B,n).copy();px=f.load()
    for y in range(48):
      for x in range(48):
        p=px[x,y]
        if p[3]>128 and p[:3] in SK: px[x,y]=SK[p[:3]]+(255,)
    f.alpha_composite(cell(Sb,n));f.alpha_composite(cell(Tb,n));paste(f,hp,(o[0],o[1]+sy));f=near_over_hair(f,cell(B,n),ci,(o[0],o[1]+sy))
    F=J['frames'][n];full.alpha_composite(f,(F['x'],F['y']))
    if n in pick: c.alpha_composite(f.resize((48*Z,48*Z),Image.NEAREST),(pick.index(n)*48*Z,28+r*(48*Z+14)))
  full.save(f'characters/clover-{b}.png');d.text((4,14+r*(48*Z+14)),b,fill=(140,20,20))
c.save('pieces/review-all-bases.png');print('Saved characters/clover-atlas.png, 8 characters/clover-<base>.png and pieces/review-all-bases.png')
