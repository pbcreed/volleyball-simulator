#!/usr/bin/env python3
"""Produce nearest-neighbor review artifacts from the master and candidate."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
meta=json.loads((ROOT/'master-atlas.json').read_text())
original=Image.open(ROOT/'master-atlas.png').convert('RGBA')
candidate=Image.open(HERE/'atlas-candidate.png').convert('RGBA')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
smallfont=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
bg='#e7e4dc'; ink='#1b2340'
def cell(image, name):
 p=meta['frames'][name]
 return image.crop((p['x'],p['y'],p['x']+48,p['y']+48))
def paste_rgba(target,img,xy): target.paste(img,xy,img)
items=list(meta['frames'])
sheet=Image.new('RGB',(3072,3296),bg);d=ImageDraw.Draw(sheet)
for i,name in enumerate(items):
 x=(i%8)*384;y=(i//8)*412
 d.text((x+5,y+4),f'{i+1:02} {name}',font=font,fill=ink)
 paste_rgba(sheet,cell(candidate,name).resize((384,384),Image.Resampling.NEAREST),(x,y+28))
sheet.save(HERE/'candidate-8x-labeled.png',optimize=True)
# Native frame in the header of each panel, exact 8x below it.
seq=['hands-on-knees','brush-sand-1','brush-sand-2']
comp=Image.new('RGB',(1152,880),bg);d=ImageDraw.Draw(comp)
for row,(label,im) in enumerate([('APPROVED',original),('CANDIDATE',candidate)]):
 for i,name in enumerate(seq):
  x=i*384;y=row*440;d.text((x+5,y+5),f'{label} {name}',font=font,fill=ink)
  f=cell(im,name);paste_rgba(comp,f,(x+325,y+1));paste_rgba(comp,f.resize((384,384),Image.Resampling.NEAREST),(x,y+35))
comp.save(HERE/'brush-before-after-8x.png',optimize=True)
sequences=dict(meta['animations'])
sequences['brush-entry']=['hands-on-knees','brush-sand-1','brush-sand-2']
sequences['pass']=['ready-1','pass','pass-finish']
sequences['set']=['ready-1','set','set-finish']
sequences['celebration']=['celebrate-1','celebrate-2']
adir=HERE/'candidate-animations';adir.mkdir(exist_ok=True)
for name,frames in sequences.items():
 out=[]
 for n in frames:
  canvas=Image.new('RGB',(430,130),bg);d=ImageDraw.Draw(canvas);f=cell(candidate,n)
  for i,h in enumerate((20,24,32)):
   scale=h/32;size=round(48*scale);resized=f.resize((size,size),Image.Resampling.NEAREST)
   x=18+i*80+(48-size)//2;y=66-round(38*scale)
   paste_rgba(canvas,resized,(x,y));d.text((19+i*80,82),f'{h} px',font=smallfont,fill=ink)
  enlarged=f.resize((96,96),Image.Resampling.NEAREST);paste_rgba(canvas,enlarged,(276,4))
  d.text((5,110),n,font=smallfont,fill=ink);out.append(canvas)
 out[0].save(adir/(name+'.gif'),save_all=True,append_images=out[1:],duration=180,loop=0,disposal=2,optimize=False)
# Before/after animated brush entry with actual output sizes and full 2x views.
frames=[]
for n in seq:
 canvas=Image.new('RGB',(430,260),bg);d=ImageDraw.Draw(canvas)
 for row,(label,im) in enumerate([('Original',original),('Candidate',candidate)]):
  f=cell(im,n);y0=row*130;d.text((5,y0+5),label,font=smallfont,fill=ink)
  for i,h in enumerate((20,24,32)):
   scale=h/32;size=round(48*scale);z=f.resize((size,size),Image.Resampling.NEAREST)
   paste_rgba(canvas,z,(18+i*80+(48-size)//2,y0+66-round(38*scale)));d.text((19+i*80,y0+82),f'{h} px',font=smallfont,fill=ink)
  paste_rgba(canvas,f.resize((96,96),Image.Resampling.NEAREST),(276,y0+4));d.text((5,y0+110),n,font=smallfont,fill=ink)
 frames.append(canvas)
frames[0].save(HERE/'brush-before-after.gif',save_all=True,append_images=frames[1:],duration=400,loop=0,disposal=2,optimize=False)
# Static match-size comparison. Scaling is relative to idle's 32px height;
# crouched bodies intentionally occupy less vertical space.
small=Image.new('RGB',(720,330),bg);d=ImageDraw.Draw(small)
for row,n in enumerate(('brush-sand-1','brush-sand-2')):
 for col,(label,img) in enumerate((('Original',original),('Candidate',candidate))):
  x=col*360;y=row*165;d.text((x+5,y+5),f'{label}: {n}',font=font,fill=ink);f=cell(img,n)
  for i,h in enumerate((20,24,32)):
   scale=h/32;size=round(48*scale);z=f.resize((size,size),Image.Resampling.NEAREST)
   paste_rgba(small,z,(x+35+i*95+(48-size)//2,y+85-round(38*scale)))
   d.text((x+36+i*95,y+99),f'{h} px',font=smallfont,fill=ink)
small.save(HERE/'brush-before-after-match-sizes.png')
