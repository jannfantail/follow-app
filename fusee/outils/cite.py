"""Bâtiments de la Cité, la ville en temps réel : python cite.py DOSSIER [nom ...] (même usage que campus.py)"""
from campus import *
MODELS.clear()
def fenetres(R, z0, z1, n, m=14, w=.03, h=.05, col='lum:chaud:5', part=.72, seed=1):  # fenêtres allumées au hasard autour d'une tour ; R(z) = rayon
    random.seed(seed)
    for i in range(n):
        z = z0 + (z1 - z0) * i / max(1, n - 1); r = R(z)
        for k in range(m):
            a = (k / (m - 1) - .5) * 2.7
            if random.random() < part: box(w, .014, h, col, (r * sin(a), -r * cos(a), z), .004, (0, 0, a * 57.3))
def etages(R, z0, z1, n, m='coque:gris:24:1', t=.012): [cyl(R(z0 + (z1 - z0) * i / (n - 1)) + .012, t, m, (0, 0, z0 + (z1 - z0) * i / (n - 1))) for i in range(n)]
@model(scale=2.3, at=(0, 0, .34), **V)
def vqt():  # quartier des équipes : maisons en gradins, toits plantés
    socle(1)
    for x, y, w, h, q in ((-.52, .22, .5, .34, 6), (.05, .34, .5, .5, 0), (.56, .16, .46, .3, -8), (-.28, -.32, .44, .22, 4), (.34, -.36, .46, .2, -5)):
        box(w, .3, h, 'coque:blanc:8:4', (x, y, .05 + h / 2), .03, (0, 0, q)); box(w * .92, .26, .02, 'plante', (x, y, .06 + h), .01, (0, 0, q)); box(w * 1.04, .32, .014, 'accent', (x, y, .03 + h), .004, (0, 0, q))
        for j in range(max(1, int(h / .13))): [box(w * .15, .012, .06, 'lum:chaud:5' if (i + j) % 3 else 'verre', (x + (i - 1.5) * w * .22, y - .153, .13 + j * .13), .006, (0, 0, 0)) for i in range(4)]
    [arbre(x, y, .18, .08, 3) for x, y in ((-.78, -.1), (.02, -.12), (.76, -.2), (-.02, -.72), (.6, -.62), (-.6, -.6))]
@model(scale=2.5, at=(0, 0, .34), **V)
def vgare():  # gare à sustentation : voûte de verre et train
    socle(1); box(1.7, .5, .1, 'coque:gris:20:2', (0, .1, .12), .02)
    for i in range(13):
        x = -.72 + i * .12; P = [(x, .1 + .34 * cos(a), .17 + .5 * sin(a)) for a in [pi * j / 14 for j in range(15)]]; [rod(p, q, .014 if i % 3 else .024, 'blanc') for p, q in zip(P, P[1:])]
    for j in range(2, 13): a = pi * j / 14; box(1.42, .1, .008, 'verre', (0, .1 + .335 * cos(a), .17 + .49 * sin(a)), .003, (a * 57.3 - 90, 0, 0))
    box(2.1, .1, .05, 'coque:gris:30:1', (0, -.42, .3), .01); [rod((x, -.42, .05), (x, -.42, .28), .03, 'gris') for x in (-.8, -.27, .27, .8)]; pill(.075, 1.3, 'coque:blanc:20:6', (0, -.42, .41), 'x', .8); [box(.1, .012, .045, 'lum:chaud:5', (x, -.494, .43), .006) for x in (-.4, -.24, -.08, .08, .24, .4)]; box(1.1, .014, .012, 'accent', (0, -.495, .385), .003); [arbre(x, y, .16, .07, 2) for x, y in ((-.7, -.68), (.1, -.82), (.66, -.7))]
@model(scale=2.7, at=(0, 0, .95), h=480, **V)
def vhab():  # tours d'habitation reliées par une passerelle
    socle(.95)
    for x, y, h, r, s in ((-.38, .1, 1.75, .27, 3), (.36, .18, 1.35, .25, 8)):
        R = lambda z, h=h, r=r: r * (1 - .28 * (z / h) ** 2)
        lathe([(R(h * i / 12), .04 + h * i / 12) for i in range(13)], 'coque:blanc:26:18', (x, y, 0)); n = int(h / .13)
        random.seed(s)
        for i in range(n):
            z = .16 + i * .125; q = R(z); torus(q + .018, .016, 'coque:gris:24:1', (x, y, z - .045), sq=.5)
            [box(.05, .014, .06, 'lum:chaud:5' if random.random() < .7 else 'verre', (x + q * sin(a), y - q * cos(a), z + .015), .005, (0, 0, a * 57.3)) for a in (-1.15, -.82, -.49, -.16, .16, .49, .82, 1.15)]
        [ball(.055, 'plante', (x + .13 * cos(a), y + .13 * sin(a), h + .07)) for a in (0, 1.3, 2.5, 3.8, 5)]; torus(R(h) + .01, .016, 'accent', (x, y, h + .04))
    rod((-.2, .1, .92), (.2, .16, .92), .05, 'verre'); rod((-.2, .1, .87), (.2, .16, .87), .03, 'blanc'); antenne2(-.38, .1, 1.8); [arbre(a, b, .2, .09, 5) for a, b in ((-.7, -.35), (-.1, -.55), (.3, -.45), (.72, -.2))]
@model(scale=2.4, at=(0, 0, .42), **V)
def vfus():  # centrale à fusion : anneau de plasma sous une couronne
    socle(1); cyl(.72, .16, 'coque:gris:30:2', (0, 0, .13), b=.02); torus(.46, .13, 'coque:blanc:30:4', (0, 0, .36)); torus(.46, .05, 'lum:cyan:9', (0, 0, .5)); [box(.05, .34, .36, 'coque:gris:4:2', (.46 * cos(a), .46 * sin(a), .37), .02, (0, 0, a * 57.3 + 90)) for a in [i * pi / 5 for i in range(10)]]
    lathe([(.17, .2), (.13, .5), (.15, .78)], 'coque:blanc:16:6'); ball(.12, 'lum:cyan:7', (0, 0, .82)); torus(.16, .018, 'accent', (0, 0, .78)); [lathe([(.17, .05), (.12, .3), (.14, .5)], 'coque:blanc:16:4', (x, y, 0)) for x, y in ((-.78, .34), (.78, .34))]; [arbre(x, y, .16, .07, 9) for x, y in ((-.8, -.35), (.82, -.3))]
@model(scale=2.5, at=(0, 0, .42), **V)
def vuni():  # université : amphithéâtre en ailes et coupole d'observation
    socle(1)
    for s in (-1, 1):
        for i in range(7): a = .25 + i * .2; box(.22, .32, .5 - i * .05, 'coque:blanc:6:4', (s * (.1 + .62 * sin(a)), .42 - .55 * (1 - cos(a)), .05 + (.5 - i * .05) / 2), .02, (0, 0, -s * a * 40)); 
        for i in range(7): a = .25 + i * .2; [box(.12, .016, .05, 'lum:chaud:5', (s * (.1 + .62 * sin(a)) - s * .0, .42 - .55 * (1 - cos(a)) - .165, .14 + j * .12), .005, (0, 0, -s * a * 40)) for j in range(max(1, 4 - i // 2))]
    cyl(.3, .3, 'coque:blanc:18:3', (0, .1, .2)); baies(.302, .2, 5, .12); torus(.305, .016, 'accent', (0, .1, .36)); ball(.27, 'coque:ivoire:20:8', (0, .1, .36), 1, 0, 90); box(.07, .3, .012, 'verre', (0, -.06, .57), .004, (52, 0, 0)); cyl(.2, .014, 'verre', (0, -.6, .06)); torus(.21, .02, 'beton', (0, -.6, .06)); [arbre(x, y, .18, .08, 6) for x, y in ((-.55, -.5), (.55, -.5), (-.8, -.22), (.8, -.22))]
@model(scale=2.5, at=(0, 0, .72), h=440, **V)
def vserre():  # serres verticales : spirale de jardins sous verre
    socle(.85); cyl(.1, 1.45, 'coque:blanc:12:12', (0, 0, .76))
    for i in range(6):
        z = .2 + i * .22; r = .56 - i * .062; cyl(r, .03, 'coque:blanc:26:1', (0, 0, z)); torus(r, .014, 'accent' if i == 0 else 'blanc', (0, 0, z + .01)); cyl(r * .93, .05, 'plante', (0, 0, z + .035)); [ball(.05 + .015 * (k % 3), 'plante', (r * .78 * cos(a), r * .78 * sin(a), z + .09)) for k, a in enumerate([k * 2 * pi / 13 for k in range(13)])]; torus(r * .9, .008, 'lum:cyan:6', (0, 0, z + .19))
    ball(.17, 'verre', (0, 0, 1.53)); ball(.08, 'lum:chaud:5', (0, 0, 1.53)); [arbre(x, y, .16, .08, 7) for x, y in ((-.68, -.3), (.7, -.2))]
@model(scale=2.9, at=(0, 0, 1.08), h=500, **V)
def vaff():  # quartier d'affaires : trois tours vrillées
    socle(.95)
    for x, y, h, w, tw, s in ((-.42, .16, 1.5, .34, 40, 2), (.05, .3, 2.05, .38, 55, 5), (.46, .06, 1.2, .32, -35, 7)):
        n = int(h / .1); random.seed(s)
        for i in range(n):
            q = tw * i / n - 20; k = 1 - .3 * i / n; z = .1 + i * .1; box(w * k, w * k, 0.088, 'vitre', (x, y, z), .02, (0, 0, q)); box(w * k * 1.05, w * k * 1.05, .014, 'coque:blanc:6:1', (x, y, z + .05), .008, (0, 0, q))
            for f in (0, 90, -90):
                a = radians(q + f); u = w * k * .505
                [box(.045, .01, .05, 'lum:chaud:5' if f == 0 or random.random() < .5 else 'lum:cyan:3', (x + u * sin(a) + e * cos(a), y - u * cos(a) + e * sin(a), z), .003, (0, 0, q + f)) for e in (-.09 * k, 0, .09 * k) if random.random() < .62]
        antenne2(x, y, .1 + n * .1)
    box(.7, .24, .1, 'coque:blanc:8:2', (0, -.4, .1), .03); box(.6, .012, .05, 'lum:chaud:4', (0, -.525, .1), .005); [arbre(a, b, .18, .08, 4) for a, b in ((-.7, -.35), (.68, -.4), (-.45, -.65), (.4, -.7))]
@model(scale=2.5, at=(0, 0, .42), **V)
def vnav():  # astroport : navettes sur leurs plateformes et tour de contrôle
    socle(1); cyl(.5, .1, 'coque:gris:30:2', (-.3, -.12, .12), b=.02); torus(.4, .012, 'lum:cyan:7', (-.3, -.12, .175)); torus(.5, .014, 'accent', (-.3, -.12, .16)); box(.34, .05, .008, 'blanc', (-.3, -.12, .176), .002)
    lathe([(.02, .62), (.09, .54), (.13, .36), (.14, .24), (.1, .2)], 'coque:blanc:12:6', (-.3, -.12, 0)); [box(.02, .22, .16, 'accent', (-.3 + .16 * cos(a), -.12 + .16 * sin(a), .28), .008, (0, 0, a * 57.3 + 90)) for a in (.5, 2.6, 4.71)]; [box(.05, .012, .05, 'lum:cyan:4', (-.3 + x, -.245, .42), .01) for x in (-.05, .05)]
    lathe([(.12, .05), (.07, .4), (.08, .82), (.2, .9), (.22, .94)], 'coque:blanc:14:9', (.55, .2, 0)); lathe([(.21, .94), (.18, 1.05)], 'verre', (.55, .2, 0)); [box(.05, .012, .07, 'lum:chaud:5', (.55 + .197 * sin(a), .2 - .197 * cos(a), .995), .005, (0, 0, a * 57.3)) for a in (-.9, -.45, 0, .45, .9)]; cyl(.23, .025, 'coque:blanc:14:1', (.55, .2, 1.06)); antenne2(.55, .2, 1.07); box(.6, .3, .2, 'coque:blanc:8:2', (.52, -.36, .15), .04); [box(.1, .012, .1, 'lum:chaud:4', (.32 + i * .13, -.515, .15), .006) for i in range(4)]
@model(scale=4, at=(0, 0, 1.62), w=360, h=620, **V)
def vspire():  # la Spire : l'aiguille qui domine la ville
    socle(.95); H = 3.1; R = lambda z: .42 * max(0, 1 - z / H) ** 1.35 + .035
    lathe([(R(H * i / 26), .04 + H * i / 26) for i in range(27)], 'coque:blanc:30:34')
    for k in range(3):
        P = [((R(z) + .05) * cos(z * 2.3 + k * 2.094), (R(z) + .05) * sin(z * 2.3 + k * 2.094), z + .04) for z in [H * .97 * i / 60 for i in range(61)]]; [rod(p, q, .02, 'accent' if k == 0 else 'argent:9', 10) for p, q in zip(P, P[1:])]
    fenetres(lambda z: R(z) + .004, .2, 1.9, 22, 11, .034, .04, part=.68, seed=6)
    for z, r in ((1.02, .4), (2.05, .24)): lathe([(R(z), z - .06), (r, z), (r + .02, z + .03)], 'coque:blanc:24:2'); lathe([(r, z + .03), (r * .94, z + .12)], 'verre'); torus(r * .99, .01, 'lum:chaud:8', (0, 0, z + .075)); cyl(r + .025, .02, 'coque:blanc:24:1', (0, 0, z + .135))
    rod((0, 0, H), (0, 0, H + .28), .012, 'gris'); ball(.03, 'lum:rouge:14', (0, 0, H + .3)); [lathe([(.16, .05), (.12, .2), (0, .27)], 'coque:blanc:12:3', (.66 * cos(a), .66 * sin(a), 0)) for a in (3.6, 4.3, 5.1, 5.8)]; [arbre(.8 * cos(a), .8 * sin(a), .2, .08, 3) for a in (3.95, 4.7, 5.45)]
if __name__ == '__main__':
    out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in names or MODELS: f, view, scale, at, kw = MODELS[k]; reset(); f(); stage(view, scale, at, **dict(kw)); shoot(f'{out}/{k}.png')
