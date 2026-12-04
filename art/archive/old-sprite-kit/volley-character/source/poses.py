G=62
def air_for_hip(hipy): return (G-1-18)-hipy
ANIMS = [
 ('idle',  160, [
   dict(lean=4, nl=(8,-2),  fl=(-8,-12), na=(-6,8),  fa=(8,18)),
   dict(lean=5, nl=(12,-6), fl=(-4,-16), na=(-4,10), fa=(10,20)),
   dict(lean=5, nl=(14,-8), fl=(-2,-18), na=(-3,12), fa=(11,22)),
   dict(lean=5, nl=(12,-6), fl=(-4,-16), na=(-4,10), fa=(10,20)),
 ]),
 ('ready', 220, [
   dict(lean=22, nl=(32,-12), fl=(-12,-34), na=(28,58), fa=(34,62)),
   dict(lean=23, nl=(35,-15), fl=(-9,-37),  na=(30,62), fa=(36,66)),
 ]),
 ('run', 85, [
   dict(lean=14, nl=(42,8),   fl=(-28,-75), na=(-42,30), fa=(48,105)),
   dict(lean=16, nl=(26,-12), fl=(-12,-85), na=(-22,50), fa=(28,95)),
   dict(lean=14, nl=(4,-8),   fl=(22,-55),  na=(5,65),   fa=(-5,60)),
   dict(lean=14, nl=(-28,-75),fl=(42,8),    na=(48,105), fa=(-42,30)),
   dict(lean=16, nl=(-12,-85),fl=(26,-12),  na=(28,95),  fa=(-22,50)),
   dict(lean=14, nl=(22,-55), fl=(4,-8),    na=(-5,60),  fa=(5,65)),
 ]),
 ('shuffle', 110, [
   dict(lean=20, nl=(34,-8),  fl=(-22,-36), na=(30,60), fa=(36,64)),
   dict(lean=21, nl=(18,-18), fl=(-4,-30),  na=(30,62), fa=(36,66), air=-3),
   dict(lean=20, nl=(30,-12), fl=(-18,-40), na=(30,60), fa=(36,64)),
   dict(lean=21, nl=(14,-20), fl=(-2,-28),  na=(30,62), fa=(36,66), air=-3),
 ]),
 ('bump', 110, [
   dict(lean=28, nl=(38,-12), fl=(-14,-38), na=(52,52), fa=(52,52), c='plat'),
   dict(lean=20, nl=(28,-4),  fl=(-10,-24), na=(68,68), fa=(68,68), c='plat'),
   dict(lean=10, nl=(14,0),   fl=(-8,-12),  na=(86,86), fa=(86,86), c='plat'),
 ]),
 ('set', 120, [
   dict(lean=2, nl=(22,-12), fl=(-12,-30), na=(108,178), fa=(100,172), head='up', hdx=-1, c='hand'),
   dict(lean=0, nl=(14,-4),  fl=(-8,-18),  na=(120,172), fa=(112,166), head='up', hdx=-1, c='hand'),
   dict(lean=-2,nl=(5,0),    fl=(-5,-6),   na=(150,160), fa=(144,156), head='up', hdx=-1, c='hand'),
 ]),
 ('spike', 90, [
   dict(lean=20, nl=(38,2),   fl=(-30,-65),  na=(-35,20),   fa=(40,85)),
   dict(lean=32, nl=(46,12),  fl=(8,-30),    na=(-70,-55),  fa=(-62,-48)),
   dict(lean=26, nl=(42,-28), fl=(32,-30),   na=(-110,-85), fa=(-100,-80)),
   dict(lean=6,  nl=(6,-4),   fl=(-4,-14),   na=(168,174),  fa=(162,170), air=5, npt=1, fpt=1, head='up', hdx=-1),
   dict(lean=-10,nl=(-8,-62), fl=(12,-42),   na=(205,285),  fa=(150,152), air=11, npt=1, fpt=1, head='up', hdx=-1, c='hand'),
   dict(lean=8,  nl=(10,-40), fl=(-6,-50),   na=(158,158),  fa=(60,30),   air=11, hdx=-1, npt=1, fpt=1, head='shut', c='hand'),
   dict(lean=22, nl=(22,-22), fl=(-4,-36),   na=(70,40),    fa=(20,10),   air=6,  npt=1, fpt=1),
   dict(lean=26, nl=(42,-22), fl=(26,-30),   na=(40,20),    fa=(30,12)),
 ]),
 ('block', 110, [
   dict(lean=8, nl=(36,-26), fl=(26,-30), na=(115,172), fa=(108,168)),
   dict(lean=0, nl=(4,0),    fl=(-4,-6),  na=(172,174), fa=(166,170), air=8,  npt=1, fpt=1, head='up', hdx=-1),
   dict(lean=6, nl=(6,-8),   fl=(-2,-12), na=(150,150), fa=(144,144), air=11, npt=1, fpt=1, c='hand'),
   dict(lean=8, nl=(34,-24), fl=(24,-30), na=(140,160), fa=(134,156)),
 ]),
 ('dive', 100, [
   dict(lean=45, nl=(62,8),   fl=(-42,-70),  na=(82,86), fa=(76,80), c='hand'),
   dict(lean=84, nl=(-82,-86),fl=(-76,-96),  na=(94,94), fa=(90,90), air=air_for_hip(G-12), hdx=4, hdy=5, c='hand', head='up'),
   dict(lean=88, nl=(-88,-94),fl=(-84,-100), na=(90,90), fa=(87,87), air=air_for_hip(G-3), hdx=4, hdy=6, head='shut', c='hand'),
   dict(lean=40, nl=(78,2),   fl=(-15,-95),  na=(30,10), fa=(20,5)),
 ]),
 ('serve', 120, [
   dict(lean=6,  nl=(16,-4),  fl=(-12,-16), na=(25,70),  fa=(78,96), c='fhand'),
   dict(lean=2,  nl=(14,-2),  fl=(-14,-18), na=(-60,-25),fa=(162,172), head='up', hdx=-1, c='fhand'),
   dict(lean=-6, nl=(20,-6),  fl=(-16,-22), na=(205,285),fa=(150,160), head='up', hdx=-1),
   dict(lean=10, nl=(24,0),   fl=(-6,-26),  na=(170,170),fa=(40,30), c='hand'),
   dict(lean=18, nl=(30,2),   fl=(-22,-62), na=(110,98), fa=(10,0)),
 ]),
 ('celebrate', 130, [
   dict(lean=14, nl=(30,-22), fl=(20,-28), na=(-20,70),  fa=(20,40), head='joy'),
   dict(lean=0,  nl=(4,-2),   fl=(-6,-14), na=(158,168), fa=(196,190), air=6, npt=1, fpt=1, head='joy'),
   dict(lean=-2, nl=(2,-6),   fl=(-8,-18), na=(164,176), fa=(200,194), air=8, npt=1, fpt=1, head='joy'),
   dict(lean=6,  nl=(22,-10), fl=(-10,-26),na=(40,165),  fa=(-10,12), head='joy'),
 ]),
 ('dejected', 300, [
   dict(lean=52, nl=(16,-6), fl=(-6,-16), na=(28,16), fa=(22,12)),
   dict(lean=54, nl=(16,-6), fl=(-6,-16), na=(28,16), fa=(22,12), hdy=1),
 ]),
]
