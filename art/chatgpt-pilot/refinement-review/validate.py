#!/usr/bin/env python3
"""Validate candidate dimensions, colors, alignment, differences and preview."""
from pathlib import Path
from collections import deque
import hashlib, json
from PIL import Image
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
meta=json.loads((ROOT/'master-atlas.json').read_text())
cmeta=json.loads((HERE/'atlas-candidate.json').read_text())
master=Image.open(ROOT/'master-atlas.png').convert('RGBA')
candidate=Image.open(HERE/'atlas-candidate.png').convert('RGBA')
preview=Image.open(HERE/'candidate-8x-labeled.png').convert('RGB')
assert hashlib.sha256((ROOT/'master-atlas.png').read_bytes()).hexdigest() == '756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36'
assert master.size == candidate.size == (384,384)
assert meta['cell'] == cmeta['cell'] == 48 and len(meta['frames']) == cmeta['count'] == 57
assert cmeta['image'] == 'atlas-candidate.png'
palette={(27,35,64,255),(83,83,99,255),(116,116,127,255),(164,164,176,255),(212,212,220,255)}
assert set(candidate.getdata()) <= palette|{(0,0,0,0)}
def crop(img,p): return img.crop((p['x'],p['y'],p['x']+48,p['y']+48))
def count_diff(a,b): return sum(x!=y for x,y in zip(a.getdata(),b.getdata()))
def hole_pixels(img):
 empty={(x,y) for y in range(48) for x in range(48) if img.getpixel((x,y))[3]==0}
 frontier=deque(p for p in empty if p[0] in (0,47) or p[1] in (0,47)); seen=set(frontier)
 while frontier:
  x,y=frontier.popleft()
  for p in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
   if p in empty and p not in seen: seen.add(p);frontier.append(p)
 return empty-seen
changes={}
for i,(name,p) in enumerate(meta['frames'].items()):
 assert (p['x'],p['y'],p['w'],p['h']) == (i%8*48,i//8*48,48,48)
 old=crop(master,p);new=crop(candidate,p);count=count_diff(old,new)
 if count: changes[name]=count
 box=new.getbbox(); assert box and box[0]>=1 and box[1]>=1 and box[2]<=47 and box[3]==38, (name,box)
 rgba=Image.new('RGBA',(48,48),(231,228,220,255));rgba.alpha_composite(new)
 expected=rgba.convert('RGB').resize((384,384),Image.Resampling.NEAREST)
 actual=preview.crop((i%8*384,i//8*412+28,i%8*384+384,i//8*412+412))
 assert not count_diff(expected,actual), name+' preview is not exact 8x'
 if name in ('brush-sand-1','brush-sand-2'):
  assert not hole_pixels(new), name+' contains an enclosed transparent pixel'
  for y in range(48):
   for x in range(48):
    if new.getpixel((x,y))[3]:
     assert any(0<=x+dx<48 and 0<=y+dy<48 and new.getpixel((x+dx,y+dy))[3] for dx in (-1,0,1) for dy in (-1,0,1) if (dx,dy)!=(0,0)), (name,x,y)
  knees=crop(master,meta['frames']['hands-on-knees'])
  assert list(new.crop((0,35,48,38)).getdata())==list(knees.crop((0,35,48,38)).getdata()), name+' feet shifted'
assert changes=={'brush-sand-1':278,'brush-sand-2':303},changes
brush1=crop(candidate,meta['frames']['brush-sand-1'])
brush2=crop(candidate,meta['frames']['brush-sand-2'])
assert brush1.tobytes()==crop(master,meta['frames']['hands-on-knees']).tobytes()
assert all(brush1.getpixel((x,y))==brush2.getpixel((x,y)) for y in range(48) for x in range(48) if not (26<=x<=32 and 23<=y<=35)), 'brush movement exceeds arm region'
assert not candidate.crop((48,336,384,384)).getbbox(), 'unused cells contain pixels'
for name,seq in {**meta['animations'],'brush-entry':['hands-on-knees','brush-sand-1','brush-sand-2'],'pass':['ready-1','pass','pass-finish'],'set':['ready-1','set','set-finish'],'celebration':['celebrate-1','celebrate-2']}.items():
 im=Image.open(HERE/'candidate-animations'/f'{name}.gif');assert im.n_frames==len(seq),(name,im.n_frames,len(seq))
print('PASS: 57 cells, five colors, binary transparency, margin and ground row; 55 cells unchanged')
print('PASS: changed frames:', changes)
print('PASS: no enclosed holes or isolated pixels in edited frames; planted feet match approved hands-on-knees')
print('PASS: between brush frames, changed pixels are confined to the near-arm region')
print('PASS: every labeled candidate cell is an exact 8x reproduction; all animation GIFs contain expected frames')
