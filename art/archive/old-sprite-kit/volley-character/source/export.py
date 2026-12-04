import json, os, shutil
from render import *
from poses import ANIMS
OUT='out/volley-character'; os.makedirs(OUT,exist_ok=True)
HAIRS=['short','buzz','ponytail','long','curly','bun']; GEARS=['headband','visor','cap']
COLS=8; ROWS=len(ANIMS)
pal=make_palette()

def save_indexed(arr,path,pal=pal):
    im=Image.fromarray(arr.astype(np.uint8),'P')
    flat=[]
    for c in pal: flat+=list(c)
    im.putpalette(flat+[0]*(768-len(flat)))
    im.info['transparency']=0
    im.save(path,transparency=0,optimize=True)

def blank(): return np.zeros((ROWS*FH,COLS*FW),dtype=np.int16)
sheets={'base':blank(),'arm':blank()}
for h in HAIRS: sheets['hair_'+h]=blank()
for g in GEARS: sheets['gear_'+g]=blank()
frames=[]; tags=[]; n=0
for r,(name,dur,fr) in enumerate(ANIMS):
    tags.append({'name':name,'from':n,'to':n+len(fr)-1,'direction':'forward','loop': name in ('idle','ready','run','shuffle','dejected')})
    for c,p in enumerate(fr):
        x0,y0=c*FW,r*FH
        b,S=render(p,('base',)); a,_=render(p,('arm',))
        sheets['base'][y0:y0+FH,x0:x0+FW]=b; sheets['arm'][y0:y0+FH,x0:x0+FW]=a
        for h in HAIRS: sheets['hair_'+h][y0:y0+FH,x0:x0+FW]=render(p,('hair',),hair=h)[0]
        for g in GEARS: sheets['gear_'+g][y0:y0+FH,x0:x0+FW]=render(p,('gear',),gear=g)[0]
        ct=None; k=p.get('c')
        if k=='hand': ct=S['n_hand']
        elif k=='fhand': ct=S['f_hand']
        elif k=='plat': e,h_=S['n_el'],S['n_hand']; ct=((e[0]+h_[0])/2,(e[1]+h_[1])/2-1.5)
        fd={'filename':f'{name} {c}','frame':{'x':x0,'y':y0,'w':FW,'h':FH},'rotated':False,'trimmed':False,
            'spriteSourceSize':{'x':0,'y':0,'w':FW,'h':FH},'sourceSize':{'w':FW,'h':FH},'duration':dur,
            'pivot':{'x':PX,'y':PY},'airborne':'air' in p and p['air']>0}
        if ct: fd['contact']={'x':round(ct[0]),'y':round(ct[1]-(1.5 if k!='plat' else 0))}
        frames.append(fd); n+=1
for k,v in sheets.items(): save_indexed(v,f'{OUT}/layer_{k}.png')
# baked default look
def bake(hair,gear,palette,path):
    comp=composite([sheets['base'],sheets['hair_'+hair]]+([sheets['gear_'+gear]] if gear else [])+[sheets['arm']])
    save_indexed(comp,path,palette); return comp
bake('short','headband',pal,f'{OUT}/volley-player.png')

# ball: 12x12, 4 spin frames + shadow, generic yellow/blue panels
BALL_PAL=[(0,0,0),(27,20,36),(247,243,232),(214,206,190),(242,196,59),(196,146,30),(31,116,196),(22,78,140),(27,20,36)]
B=12; ball=np.zeros((B,B*5),dtype=np.int16)
pat=np.zeros((B,B),dtype=np.int16)
for y in range(B):
    for x in range(B):
        dx,dy=x+0.5-6,y+0.5-6; d=math.hypot(dx,dy)
        if d<=5.0:
            ang=math.atan2(dy,dx); band=int(((ang+math.pi)/(2*math.pi))*6+(d/5.0)*1.4)%3
            pat[y,x]=[2,4,6][band]
        elif d<=6.0: pat[y,x]=1
for k in range(4):
    f=np.rot90(pat,-k).copy()
    for y in range(B):
        for x in range(B):
            dx,dy=x+0.5-6,y+0.5-6
            if f[y,x] in (2,4,6) and dx+dy>2.5: f[y,x]={2:3,4:5,6:7}[f[y,x]]
    f[3,4]=f[3,5]=f[4,3]=2
    ball[:,k*B:(k+1)*B]=f
for y in range(B):            # shadow
    for x in range(B):
        if ((x+0.5-6)/5.5)**2+((y+0.5-9)/2.2)**2<=1: ball[y,4*B+x]=8
im=Image.fromarray(ball.astype(np.uint8),'P'); flat=sum((list(c) for c in BALL_PAL),[]); im.putpalette(flat+[0]*(768-len(flat)))
im.save(f'{OUT}/ball.png',transparency=0)

meta={'app':'Eli\'s Volley Career sprite tools','version':'1.0','image':'volley-player.png','format':'I8','size':{'w':COLS*FW,'h':ROWS*FH},'scale':'1',
 'frameTags':tags,'layers':[{'name':'base'},{'name':'hair_<style>'},{'name':'gear_<style>'},{'name':'arm'}],
 'layerOrder':['layer_base.png','layer_hair_<style>.png','layer_gear_<style>.png (optional)','layer_arm.png'],
 'hairStyles':HAIRS,'gearStyles':GEARS,'facing':'right','pivotNote':'pivot = centre of the feet on the ground; contact = where the ball meets the body on that frame',
 'paletteSlots':{n:'#%02X%02X%02X'%pal[i] for i,n in enumerate(SLOTS) if i}}
json.dump({'frames':frames,'meta':meta},open(f'{OUT}/volley-player.json','w'),indent=1)
json.dump({'frames':[{'filename':f'ball {k}','frame':{'x':k*B,'y':0,'w':B,'h':B},'duration':80} for k in range(4)]+[{'filename':'shadow','frame':{'x':4*B,'y':0,'w':B,'h':B}}],
           'meta':{'image':'ball.png','size':{'w':5*B,'h':B},'frameTags':[{'name':'spin','from':0,'to':3,'direction':'forward'}]}},open(f'{OUT}/ball.json','w'),indent=1)
print(n,'frames')
