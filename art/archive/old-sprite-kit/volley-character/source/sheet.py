import sys
from render import *
from poses import ANIMS
def render_layers(p,hair,gear):
    return {l:render(p,(l,),hair=hair,gear=gear)[0] for l in ('base','hair','gear','arm')}
def contact_sheet(hair='short',gear='headband',scale=3,pal=None,out='contact.png'):
    pal=pal or make_palette()
    cols=max(len(f) for _,_,f in ANIMS); rows=len(ANIMS)
    W=Image.new('RGBA',(cols*FW*scale,rows*FH*scale),(214,196,150,255))
    from PIL import ImageDraw
    d=ImageDraw.Draw(W)
    for r,(name,dur,frames) in enumerate(ANIMS):
        for c,p in enumerate(frames):
            L=render_layers(p,hair,gear)
            im=to_img(composite([L['base'],L['hair'],L['gear'],L['arm']]),pal,scale)
            W.alpha_composite(im,(c*FW*scale,r*FH*scale))
            d.rectangle([c*FW*scale,r*FH*scale,(c+1)*FW*scale-1,(r+1)*FH*scale-1],outline=(160,140,100))
            d.line([c*FW*scale,(r*FH+GROUND+1)*scale,(c+1)*FW*scale,(r*FH+GROUND+1)*scale],fill=(170,150,110))
        d.text((4,r*FH*scale+4),name,fill=(60,40,20))
    W.save(out)
if __name__=='__main__':
    contact_sheet(*(sys.argv[1:3] if len(sys.argv)>2 else ()))
