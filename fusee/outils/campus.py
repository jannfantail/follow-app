"""Bâtiments du site de visite : python campus.py DOSSIER [nom ...] (même usage que projets.py)"""
from rendu import *
MODELS.clear()
V = dict(view=(-26, 13), ground=True)
def arbre(x, y, h=.3, r=.11, seed=0):
    rod((x, y, 0), (x, y, h), .014, 'fonce'); random.seed(seed + int(x * 90) + int(y * 70)); [ball(r * (.6 + random.random() * .4), 'plante', (x + (random.random() - .5) * r * 1.3, y + (random.random() - .5) * r * 1.3, h + random.random() * r)) for _ in range(5)]
def baies(r, z, m=5, h=.08, A=(-1.1, -.73, -.36, 0, .36, .73, 1.1)): [box(r * .2, .02, h, f'lum:chaud:{m}', (r * sin(a), -r * cos(a), z), .01, (0, 0, a * 57.3)) for a in A]
def socle(r=.95): cyl(r, .05, 'beton', (0, 0, .025), b=.01); torus(r, .014, 'accent', (0, 0, .045))
@model(scale=2.3, at=(0, 0, .42), **V)
def cmusee():  # musée : grande halle de verre avec une fusée à l'intérieur
    socle(); box(1.3, .8, .08, 'coque:blanc:8:4', (0, .05, .09), .02); [rod((x, -.33, .1), (x, -.33, .62), .022, 'gris') for x in (-.6, -.3, 0, .3, .6)]; box(1.24, .02, .5, 'verre', (0, -.3, .37), .01); box(1.3, .8, .06, 'coque:blanc:10:5', (0, .05, .66), .02); box(1.32, .82, .018, 'accent', (0, .05, .625), .005); box(1.2, .5, .46, 'coque:gris:8:4', (0, .2, .36), .02)
    [box(.2, .015, .34, 'lum:chaud:3', (x, -.285, .34), .01) for x in (-.45, -.15, .15, .45)]; pill(.075, .62, 'coque:blanc:8:6', (.44, -.62, .4), 'z', .5); [box(.012, .13, .12, 'accent', (.44 + .09 * cos(a), -.62 + .09 * sin(a), .13), .004, (0, 0, a * 57.3 + 90)) for a in (0, 1.57, 3.14, 4.71)]; [arbre(x, -.62, .16, .07, 3) for x in (-.62, -.38)]
@model(scale=2.4, at=(0, 0, .72), h=440, **V)
def chotel():  # hôtel : tour élancée aux balcons lumineux
    socle(.8); lathe([(.4, .04), (.38, .2), (.3, .8), (.27, 1.3), (.3, 1.42)], 'coque:blanc:24:14'); [(cyl(.36 - i * .012, .024, 'coque:gris:24:1', (0, 0, .3 + i * .19)), baies(.375 - i * .021, .38 + i * .19, 5, .09)) for i in range(6)]; torus(.31, .02, 'accent', (0, 0, 1.42)); cyl(.25, .03, 'verre', (0, 0, 1.45)); [ball(.05, 'plante', (.2 * cos(a), .2 * sin(a), 1.5)) for a in (0, 1.2, 2.4, 3.6, 4.8)]
    box(.4, .24, .03, 'coque:blanc:4:2', (0, -.5, .24), .01); [rod((x, -.59, .04), (x, -.59, .24), .012, 'gris') for x in (-.17, .17)]; cyl(.16, .03, 'verre', (.52, -.34, .06)); torus(.165, .014, 'blanc', (.52, -.34, .075)); [arbre(x, y, .2, .08, 5) for x, y in ((-.55, -.35), (-.62, .05), (.62, .1))]
@model(scale=2.2, at=(0, 0, .3), **V)
def cjardin():  # jardin : bassin, arbres et allées
    socle(); cyl(.9, .03, 'plante', (0, 0, .06)); torus(.5, .045, 'beton', (0, 0, .06), sq=.3); cyl(.3, .05, 'beton', (0, 0, .08)); cyl(.26, .02, 'verre', (0, 0, .11)); cyl(.05, .2, 'coque:blanc:6:2', (0, 0, .2)); ball(.06, 'lum:cyan:3', (0, 0, .33)); [rod((.04 * cos(a), .04 * sin(a), .33), (.17 * cos(a), .17 * sin(a), .13), .005, 'lum:cyan:2') for a in [i * .785 for i in range(8)]]
    [arbre(.68 * cos(a), .68 * sin(a), .24 + (i % 3) * .06, .13, i) for i, a in enumerate((.2, .9, 1.6, 2.3, 3.0, 3.6, 5.9))]; [box(.16, .05, .02, 'accent', (.44 * cos(a), .44 * sin(a), .11), .005, (0, 0, a * 57.3 + 90)) for a in (4.2, 5.2)]; [rod((.62 * cos(a), .62 * sin(a), .05), (.62 * cos(a), .62 * sin(a), .24), .008, 'gris') for a in (4.3, 5.1)]; [ball(.024, 'lum:chaud:9', (.62 * cos(a), .62 * sin(a), .25)) for a in (4.3, 5.1)]
@model(scale=2.2, at=(0, 0, .3), **V)
def cresto():  # restaurant : soucoupe vitrée et terrasse
    socle(); cyl(.24, .24, 'coque:gris:10:2', (0, .06, .16)); lathe([(.24, .26), (.56, .36), (.6, .42), (.58, .46)], 'coque:blanc:24:3', (0, .06, 0)); lathe([(.55, .46), (.52, .6)], 'verre', (0, .06, 0)); [box(.09, .02, .1, 'lum:chaud:5', (.52 * sin(a), .06 - .52 * cos(a), .53), .01, (0, 0, a * 57.3)) for a in (-1.2, -.8, -.4, 0, .4, .8, 1.2)]; lathe([(.6, .6), (.58, .64), (.2, .74), (0, .76)], 'coque:blanc:24:4', (0, .06, 0)); torus(.6, .016, 'accent', (0, .06, .61)); antenne2(0, .06, .76)
    for x, y in ((-.55, -.5), (-.1, -.68), (.42, -.56)): cyl(.07, .012, 'coque:blanc:6:1', (x, y, .15)); rod((x, y, .04), (x, y, .36), .008, 'gris'); lathe([(.15, .32), (.02, .39), (0, .395)], 'accent', (x, y, 0))
def antenne2(x, y, z): rod((x, y, z), (x, y, z + .2), .008, 'gris'); ball(.014, 'lum:rouge:10', (x, y, z + .2))
@model(scale=2.2, at=(0, 0, .4), **V)
def cdome():  # planétarium : grand dôme cuivré et son anneau
    socle(); cyl(.68, .2, 'coque:blanc:24:2', (0, 0, .14), b=.02); torus(.69, .016, 'accent', (0, 0, .24)); baies(.685, .14, 4, .1); ball(.62, 'coque:ivoire:20:9', (0, 0, .24), .95, 0, 90); [torus(.625 * cos(radians(l)), .006, 'or:20', (0, 0, .24 + .59 * sin(radians(l)))) for l in (20, 42, 64)]; torus(.86, .016, 'or:20', (0, 0, .5), rot=(24, 12, 0)); ball(.055, 'lum:chaud:4', (.8, -.22, .39)); ball(.04, 'lum:cyan:4', (-.76, -.3, .6)); box(.3, .16, .02, 'coque:blanc:3:1', (0, -.72, .22), .01); [rod((x, -.78, .04), (x, -.78, .22), .012, 'gris') for x in (-.13, .13)]
@model(scale=2.5, at=(0, 0, .82), h=460, **V)
def ctour():  # belvédère : tour d'observation des lancements
    socle(.7); lathe([(.16, .04), (.09, .4), (.08, 1.2), (.14, 1.32)], 'coque:blanc:14:12'); [rod((.5 * cos(a), .5 * sin(a), .05), (.08 * cos(a), .08 * sin(a), .85), .018, 'gris') for a in (.5, 2.6, 4.7)]; lathe([(.14, 1.3), (.4, 1.38), (.42, 1.42)], 'coque:blanc:20:3'); lathe([(.4, 1.42), (.37, 1.56)], 'verre'); [box(.07, .02, .1, 'lum:chaud:5', (.375 * sin(a), -.375 * cos(a), 1.49), .01, (0, 0, a * 57.3)) for a in (-1.1, -.66, -.22, .22, .66, 1.1)]; lathe([(.43, 1.56), (.4, 1.6), (0, 1.68)], 'coque:blanc:20:3'); torus(.425, .014, 'accent', (0, 0, 1.57)); antenne2(0, 0, 1.68); cyl(.03, 1.2, 'verre', (.12, -.12, .7)); [arbre(x, y, .16, .07, 8) for x, y in ((-.5, -.3), (.52, -.2))]
@model(scale=2.1, at=(0, 0, .28), **V)
def cbout():  # boutique : pavillon à toit courbe et enseignes
    socle(.9); box(1.05, .6, .36, 'coque:blanc:6:3', (0, .12, .23), .03); box(.9, .02, .24, 'verre', (0, -.19, .22), .01); [box(.17, .015, .2, 'lum:chaud:4', (x, -.2, .22), .01) for x in (-.33, -.11, .11, .33)]; [box(1.16, .115, .03, 'coque:blanc:8:1', (0, .12 + .62 * sin(radians(q)), -.08 + .62 * cos(radians(q))), .008, (-q, 0, 0)) for q in range(-35, 36, 10)]; box(1.02, .5, .1, 'coque:blanc:6:1', (0, .12, .44), .01); box(1.17, .02, .02, 'accent', (0, -.245, .43), .005); [box(.13, .2, .012, 'accent' if i % 2 else 'blanc', (-.39 + i * .13, -.3, .39), .003, (20, 0, 0)) for i in range(7)]; pill(.05, .34, 'coque:blanc:6:4', (.62, -.42, .24), 'z', .5); [ball(.05, c, (x, -.5, .12 + dz)) for c, x, dz in (('accent', -.62, .22), ('lum:cyan:2', -.54, .28), ('or:20', -.7, .27))]; [rod((-.62, -.5, .05), (x, -.5, .28 + dz), .004, 'gris') for x, dz in ((-.62, .02), (-.54, .08), (-.7, .07))]
@model(scale=2.4, at=(0, 0, .78), h=460, **V)
def cstat():  # monument : la première fusée sur une vague d'acier
    socle(.75); cyl(.4, .1, 'coque:gris:16:1', (0, 0, .1), b=.02); torus(.4, .014, 'or:20', (0, 0, .15)); P = [(-.34 + .4 * t * t + .02, .02, .14 + 1.0 * t ** .75) for t in [i / 14 for i in range(15)]]; [rod(p, q, .05 * (1.15 - i / 16), 'argent:9') for i, (p, q) in enumerate(zip(P, P[1:]))]; [ball(.05 * (1.15 - i / 16), 'argent:9', p) for i, p in enumerate(P)]
    pill(.09, .62, 'coque:blanc:8:6', (.09, .02, 1.36), 'z', .6); ring(.092, .04, 'accent', 1.42, 'z', (.09, .02, 1.42)); [box(.014, .15, .17, 'accent', (.09 + .11 * cos(a), .02 + .11 * sin(a), 1.12), .004, (0, 0, a * 57.3 + 90)) for a in (0, 1.57, 3.14, 4.71)]; [ball(.03, 'lum:chaud:8', (.4 * cos(a), .4 * sin(a), .17)) for a in (3.9, 4.7, 5.5)]; [arbre(x, y, .14, .07, 4) for x, y in ((-.55, -.2), (.55, -.15))]
if __name__ == '__main__':
    out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in names or MODELS: f, view, scale, at, kw = MODELS[k]; reset(); f(); stage(view, scale, at, **dict(kw)); shoot(f'{out}/{k}.png')
