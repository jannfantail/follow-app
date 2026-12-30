"""Décors de la maquette « base vivante » : python decors.py DOSSIER [nom ...] ; « python decors.py DOSSIER --paquet » écrit maquette/decor.js
La page attend tex.js (celui de web/) à côté d'elle."""
import modeles
from modeles import *
MODELS.clear()
def lampes(xs, y, z, m='lum:chaud:7'): [box(.1, .02, .025, m, (x, y, z), .004) for x in xs]
@model(view=(0, 5), scale=3.1, at=(0, 0, 1.45), ground=2, w=420)
def hall():
    box(1.5, 1.2, .06, 'beton', (0, 0, .0), .01); box(1.16, .06, 2.6, 'coque:gris:8:14', (0, .45, 1.3), .01)
    for e in (-1, 1):
        box(.16, .95, 2.62, 'coque:blanc:3:16', (e * .56, 0, 1.31), .02); box(.02, .02, 2.4, 'accent', (e * .56, -.485, 1.3), .003)
        for z in (.5, .95, 1.4, 1.85, 2.3): box(.2, .5, .025, 'fonce', (e * .38, .1, z), .004); rod((e * .29, -.14, z + .09), (e * .47, -.14, z + .09), .006, 'or:20'); box(.02, .02, .06, 'lum:chaud:9', (e * .46, .0, z + .2), .003)
    box(1.3, 1.02, .1, 'fonce', (0, 0, 2.66), .02); box(.9, .5, .12, 'coque:blanc:8:2', (0, .1, 2.77), .03); lampes((-.3, 0, .3), -.3, 2.6, 'lum:blanc:12')
    for z in (.3, .75, 1.2, 1.65, 2.1): [box(.08, .02, .12, 'lum:cyan:2.4', (x, .41, z), .006) for x in (-.3, .3)]
    box(.42, .7, .7, 'coque:blanc:5:6', (-.86, .1, .35), .02); [box(.07, .02, .07, 'lum:chaud:6', (-.98 + i * .12, -.262, .2 + j * .18), .006) for i in range(3) for j in range(3)]
    rod((.4, 0, 2.8), (.4, 0, 3.0), .008, 'gris'); ball(.02, 'lum:rouge:10', (.4, 0, 3.0)); dish(.1, (-.35, 0, 2.93), (35, 20, 0))
@model(view=(0, 5), scale=3.1, at=(0, 0, 1.45), ground=2, w=420)
def hallf():  # passerelles et pont roulant devant la fusée
    truss((-.48, -.45, 2.5), (.48, -.45, 2.5), .09, .008, 'or:30', 12, (0, 0, 1)); box(.14, .1, .09, 'accent', (.16, -.45, 2.42), .01); rod((.16, -.45, 2.4), (.16, -.45, 2.15), .005, 'gris')
    for z in (.72, 1.62):
        for e in (-1, 1): box(.22, .06, .022, 'fonce', (e * .37, -.42, z), .003); rod((e * .27, -.45, z + .08), (e * .48, -.45, z + .08), .006, 'or:20'); [rod((e * x, -.45, z), (e * x, -.45, z + .08), .004, 'or:20') for x in (.28, .36, .44)]
@model(view=(0, 7), scale=2.6, at=(0, 0, .4), ground=2, w=640, h=250)
def salle():  # atelier des satellites, en coupe
    box(2.5, .04, .86, 'coque:gris:18:5', (0, .42, .43), .005); box(2.56, .9, .05, 'beton', (0, 0, -.02), .005); box(2.56, .9, .06, 'fonce', (0, 0, .87), .01)
    for x in (-1.26, 1.26): box(.05, .9, .9, 'coque:blanc:3:3', (x, 0, .42), .01)
    lampes((-.95, -.5, -.05, .4, .85), .1, .83, 'lum:blanc:16'); [box(.2, .02, .13, 'lum:cyan:2.2', (x, .39, .55), .008) for x in (-.8, .2, .95)]; box(2.4, .02, .03, 'accent', (0, .39, .74), .003)
    for x in (-.55, .55):
        cyl(.07, .1, 'fonce', (x, .25, .05)); P = [(x, .25, .1), (x - .1, .2, .42), (x + .12, .05, .58), (x + .16, -.02, .4)]
        for a, b in zip(P, P[1:]): rod(a, b, .028, 'accent')
        [ball(.04, 'fonce', q) for q in P]
    box(.26, .2, .22, 'or:20', (-1.05, .2, .13), .02); box(.2, .2, .18, 'coque:blanc:3:3', (1.08, .22, .11), .02)
@model(view=(0, 12), scale=1.0, w=360, h=72, ground=2)
def tapis():
    box(1.1, .22, .03, 'fonce', (0, 0, .035), .004); box(1.1, .02, .035, 'accent', (0, -.12, .01), .003); [cyl(.022, .2, 'gris', (-.5 + i * .1, 0, .015), 'y') for i in range(11)]; [box(.02, .02, .09, 'gris', (x, -.1, -.05), .002) for x in (-.4, 0, .4)]
@model(view=(0, 8), scale=1.3, ground=2, w=420, h=150)
def porteur():
    box(1.1, .5, .1, 'coque:blanc:10:2', (0, 0, .06), .02); box(1.12, .52, .025, 'accent', (0, 0, .02), .003); box(.5, .4, .05, 'fonce', (0, 0, .13), .01); [cyl(.065, .56, 'pneu', (-.45 + i * .15, 0, -.06), 'y') for i in range(7)]; [box(.05, .02, .03, 'lum:chaud:9', (e * .5, -.27, .07), .003) for e in (-1, 1)]
@model(view=(0, 9), scale=2.0, at=(0, 0, -.35), ground=2, w=460)
def plateforme():
    box(1.7, .9, .1, 'beton', (0, 0, 0), .01); box(1.74, .94, .05, 'accent', (0, 0, -.05), .005); torus(.24, .012, 'blanc', (-.32, -.05, .055), sq=.4)
    for x in (-.7, 0, .7):
        for y in (-.35, .35): cyl(.045, 1.2, 'gris', (x, y, -.65))
    for a, b in ((-.7, 0), (0, .7)): rod((a, -.35, -.1), (b, -.35, -.8), .018, 'gris'); rod((b, -.35, -.1), (a, -.35, -.8), .018, 'gris'); rod((a, -.35, -.8), (b, -.35, -.8), .018, 'gris')
    [box(.03, .02, .03, 'lum:chaud:10', (x, -.47, .02), .003) for x in (-.8, -.4, 0, .4, .8)]; box(.2, .2, .16, 'coque:blanc:3:2', (.72, .2, .12), .01)
@model(view=(0, 8), scale=2.0, ground=2, w=460, h=160)
def barge():
    v = [(-.95, .16), (-.8, -.12), (.78, -.12), (.95, .16)]; F = [(x, y, z) for y in (-.3, .3) for x, z in v]; obj('coque', F, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1), (3, 2, 6, 7)], 'fonce', None, False); box(1.92, .62, .03, 'accent', (0, 0, .15), .004); box(1.86, .56, .03, 'beton', (0, 0, .175), .004); box(.24, .3, .2, 'coque:blanc:3:3', (.74, 0, .28), .02); box(.2, .02, .06, 'lum:chaud:6', (.74, -.155, .32), .005)
ROUTE = dict(view=(0, 7), ground=2, w=300, h=150)
def roues(xs, r=.1, z=-.17): [(cyl(r, .5, 'pneu', (x, 0, z), 'y'), cyl(r * .55, .52, 'gris', (x, 0, z), 'y')) for x in xs]
@model(scale=1.5, **ROUTE)
def camion():  # camion-citerne, roule vers la droite
    cyl(.17, .82, 'coque:blanc:8:4', (-.18, 0, .1), 'x', .06); box(.84, .03, .04, 'accent', (-.18, -.17, .1), .004); box(1.3, .3, .05, 'fonce', (0, 0, -.1), .01); box(.3, .34, .36, 'coque:blanc:2:2', (.44, 0, .1), .05); box(.12, .02, .14, 'verre', (.5, -.172, .17), .02); box(.03, .1, .04, 'lum:chaud:12', (.6, -.1, -.03), .005); [torus(.172, .008, 'gris', (x, 0, .1), 'x') for x in (-.42, -.18, .06)]; roues((-.5, -.3, .42))
@model(scale=1.5, **ROUTE)
def navette():  # navette des astronautes
    box(1.15, .4, .4, 'coque:blanc:6:3', (0, 0, .08), .09); box(1.16, .41, .05, 'accent', (0, 0, -.05), .01); [box(.17, .02, .15, 'lum:chaud:3', (-.4 + i * .22, -.196, .15), .02) for i in range(4)]; box(.1, .02, .2, 'verre', (.5, -.19, .14), .02); box(.03, .1, .04, 'lum:chaud:12', (.58, -.1, -.03), .005); roues((-.36, .36), .11, -.15); box(.3, .2, .05, 'gris', (-.2, 0, .3), .01)
@model(view=(0, 5), scale=2.9, at=(0, 0, 1.33), ground=2, w=480)
def grue():  # grue du quai, flèche vers la droite
    box(.34, .4, .12, 'beton', (0, 0, .06), .01); truss((0, 0, .1), (0, 0, 2.2), .15, .014, 'accent:1:1', 15, (0, 1, 0)); box(.22, .24, .2, 'coque:blanc:2:2', (.02, 0, 2.2), .02); box(.14, .02, .1, 'lum:chaud:3', (.06, -.13, 2.22), .01)
    truss((-.55, 0, 2.36), (1.2, 0, 2.36), .11, .011, 'accent:1:1', 16, (0, 0, 1)); box(.24, .2, .2, 'beton', (-.46, 0, 2.26), .01); rod((0, 0, 2.3), (0, 0, 2.62), .02, 'accent'); rod((0, 0, 2.62), (1.0, 0, 2.4), .007, 'gris'); rod((0, 0, 2.62), (-.5, 0, 2.4), .007, 'gris'); ball(.025, 'lum:rouge:12', (0, 0, 2.64))
@model(view=(0, 7), scale=2.0, at=(0, 0, .14), ground=2, w=360, h=170)
def bateau():  # visiteurs venus voir les tirs
    v = [(-.8, .1), (-.66, -.14), (.62, -.14), (.92, .14)]; F = [(x, y, z) for y in (-.22, .22) for x, z in v]; obj('coque', F, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1), (3, 2, 6, 7)], 'blanc', None, False); box(1.5, .43, .03, 'accent', (0, 0, .03), .004); box(.9, .34, .18, 'coque:blanc:8:1', (-.1, 0, .2), .03); [box(.09, .02, .08, 'lum:chaud:3', (-.44 + i * .14, -.172, .21), .01) for i in range(6)]; box(.5, .3, .03, 'fonce', (-.1, 0, .31), .005); box(.2, .24, .13, 'coque:blanc:2:1', (.2, 0, .37), .02); rod((-.3, 0, .3), (-.3, 0, .56), .008, 'gris')
@model(view=(-30, 16), scale=1.75)
def plein():  # vaisseau-citerne
    cyl(.24, .86, 'coque:blanc:10:6', (0, 0, 0), 'x', .08); ring(.243, .05, 'accent', .2); ring(.243, .05, 'accent', -.2); [ball(.17, 'or:14', (x, y, z)) for x in (-.2, .2) for y, z in ((-.26, -.12), (-.1, .3))]; cyl(.1, .16, 'fonce', (-.5, 0, 0), 'x', r2=.15); port((.46, 0, 0), (1, 0, 0), .13, .1)
    for e in (-1, 1): rod((-.1, 0, 0), (-.1, 0, e * .5), .02, 'gris'); box(.62, .02, .26, 'solaire:8:3', (-.1, 0, e * .58), .004)
if __name__ == '__main__':
    out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    if names == ['--paquet']:
        import base64, io; from PIL import Image; q = []
        for k in sorted(MODELS): o = io.BytesIO(); Image.open(f'{out}/{k}.png').save(o, 'WEBP', quality=80, method=6, alpha_quality=80); q.append(f"  {k}: '{base64.b64encode(o.getvalue()).decode()}',\n")
        open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../maquette/decor.js'), 'w').write('// calculé par outils/decors.py\nconst DECOR = {\n' + ''.join(q) + '};\n'); sys.exit()
    for k in names or MODELS: f, view, scale, at, kw = MODELS[k]; reset(); f(); stage(view, scale, at, **dict(kw)); shoot(f'{out}/{k}.png')
