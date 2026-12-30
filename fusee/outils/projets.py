"""Nouveaux mondes et grands projets : python projets.py DOSSIER [nom ...] (même usage que decors.py)"""
from rendu import *
MODELS.clear()
GR = dict(view=(-24, 9), ground=True)
def antenne(x, y, z, h=.3): rod((x, y, z), (x, y, z + h), .008, 'gris'); ball(.014, 'lum:rouge:10', (x, y, z + h))
def demi(r, m, at=(0, 0, 0), sz=1): ball(r, m, at, sz, 0, 90)
@model(view=(-30, 18), scale=2.3)
def centrale():  # centrale solaire en orbite : deux grandes ailes et une antenne tournée vers la Terre
    truss((-1.0, 0, .1), (1.0, 0, .1), .1, .01, 'gris', 18, (0, 0, 1)); cyl(.13, .34, 'or:22', (0, 0, .1)); ring(.134, .04, 'accent', .2, 'z', (0, 0, .2)); box(.24, .24, .12, 'coque:blanc:3:3', (0, 0, .32), .02)
    for e in (-1, 1):
        for i in range(3): panel(.25, .82, (e * (.36 + i * .27), -.02, .1), (-64, 0, 0), 4, 12)
    dish(.42, (0, -.02, -.36), (180, 0, 0)); rod((0, 0, -.05), (0, 0, -.34), .03, 'gris'); [rod((.36 * cos(a), .36 * sin(a), -.44), (0, 0, -.74), .007, 'gris') for a in (.4, 2.5, 4.6)]; ball(.04, 'lum:cyan:7', (0, 0, -.74))
@model(scale=1.9, at=(0, 0, .79), **GR)
def cite():  # base lunaire habitée : trois dômes reliés, serre et mât
    for x, y, r in ((-.5, .1, .34), (.12, -.05, .46), (.68, .16, .27)):
        cyl(r * 1.08, .1, 'coque:gris:16:2', (x, y, .05), b=.02); torus(r * 1.06, .016, 'accent', (x, y, .1)); demi(r, 'coque:blanc:16:8', (x, y, .1), .86)
        [box(.085, .02, .06, 'lum:chaud:5', (x + r * .97 * sin(a), y - r * .97 * cos(a), .19), .008, (0, 0, a * 57.3)) for a in (-.75, -.3, .15, .6)]
    cyl(.1, .34, 'coque:blanc:6:3', (-.2, .02, .12), 'x'); cyl(.09, .3, 'coque:blanc:6:3', (.52, .08, .11), 'x'); demi(.17, 'bulle', (.12, -.05, .47), .8); cyl(.18, .04, 'fonce', (.12, -.05, .48)); [ball(.05, 'plante', (.12 + dx, -.05 + dy, .53)) for dx, dy in ((0, 0), (.07, .03), (-.07, -.02), (.02, -.08))]
    antenne(-.5, .1, .38, .4); dish(.13, (.68, .16, .4), (-35, 0, 20)); box(.2, .15, .08, 'coque:blanc:2:2', (-.62, -.42, .1), .02); [cyl(.045, .18, 'pneu', (x, -.42, .045), 'y') for x in (-.69, -.55)]; box(.08, .16, .05, 'verre', (-.6, -.42, .16), .015)
@model(view=(-26, 6), scale=2.1, at=(0, 0, .12))
def venus():  # station des nuages : un grand ballon et son pont habité
    ball(.62, 'coque:ivoire:16:9', (0, 0, .52), .62); [torus(.622 * cos(radians(l)), .006, 'gris', (0, 0, .52 + .62 * .62 * sin(radians(l)))) for l in (-30, 0, 30)]; torus(.622, .02, 'accent', (0, 0, .52), sq=1.6)
    [rod((.46 * cos(a), .46 * sin(a), .28), (.34 * cos(a), .34 * sin(a), -.24), .009, 'gris') for a in [i * pi / 4 for i in range(8)]]
    cyl(.4, .07, 'coque:gris:20:1', (0, 0, -.27), b=.015); torus(.4, .013, 'accent', (0, 0, -.24)); cyl(.27, .17, 'coque:blanc:14:2', (0, 0, -.15), b=.04); [box(.07, .02, .07, 'lum:chaud:6', (.268 * sin(a), -.268 * cos(a), -.14), .008, (0, 0, a * 57.3)) for a in (-1.1, -.66, -.22, .22, .66, 1.1)]
    cyl(.12, .2, 'coque:blanc:8:3', (0, 0, -.4)); cyl(.03, .4, 'gris', (0, 0, -.62)); ball(.05, 'or:20', (0, 0, -.84)); [(rod((0, 0, -.44), (e * .62, 0, -.44), .014, 'gris'), panel(.34, .2, (e * .5, -.01, -.46), (-50, 0, 0), 6, 3)) for e in (-1, 1)]
@model(view=(-32, 14), scale=1.8)
def titanm():  # explorateur de Titan : coque d'hydravion, deux grandes hélices
    pill(.2, 1.15, 'coque:blanc:12:5', (0, 0, 0), 'x', .7); box(.3, .02, .11, 'lum:chaud:4', (.32, -.17, .07), .03, (0, 0, -.12)); ring(.203, .05, 'accent', -.12); ring(.203, .02, 'accent', -.2); cyl(.15, .3, 'or:18', (-.32, 0, .16), 'x', .05)
    for e in (-1, 1):
        rod((0, 0, .14), (0, e * .52, .24), .024, 'gris'); torus(.24, .02, 'coque:blanc:20:1', (0, e * .6, .26), sq=2.2); cyl(.04, .1, 'fonce', (0, e * .6, .26)); [box(.42, .035, .008, 'gris', (0, e * .6, .3), .003, (0, 7, a * 57.3)) for a in (.5, 2.07)]
        pill(.065, .8, 'coque:gris:10:3', (.02, e * .3, -.23), 'x', .7); [rod((x, e * .12, -.12), (x, e * .3, -.2), .012, 'gris') for x in (-.2, .24)]
    box(.2, .015, .22, 'coque:blanc:2:2', (-.55, 0, .2), .01); antenne(-.1, 0, .2, .24); dish(.1, (.1, 0, .24), (-30, 0, 0)); ball(.028, 'lum:blanc:14', (.6, 0, 0))
@model(view=(-22, 7), scale=2.5, at=(0, 0, .3), ground=2)
def ancre():  # pied de l'ascenseur spatial, en mer
    cyl(.95, .12, 'beton', (0, 0, 0)); torus(.96, .026, 'accent', (0, 0, .03)); [cyl(.06, .6, 'gris', (.7 * cos(a), .7 * sin(a), -.34)) for a in (.3, 1.35, 2.4, 3.45, 4.5, 5.55)]
    lathe([(.52, .06), (.46, .14), (.24, .5), (.16, .86), (.15, 1.1)], 'coque:blanc:18:10'); [ring(r, .025, 'accent', z, 'z', (0, 0, z)) for r, z in ((.365, .3), (.165, .86))]; [box(.05, .02, .05, 'lum:chaud:6', (.43 * sin(a), -.43 * cos(a), .19), .006, (0, 0, a * 57.3)) for a in (-.9, -.45, 0, .45, .9)]
    for a in (.6, 2.2, 3.9, 5.4): rod((.8 * cos(a), .8 * sin(a), .05), (.17 * cos(a), .17 * sin(a), .95), .02, 'gris')
    cyl(.17, .06, 'fonce', (0, 0, 1.12)); [rod((.05 * cos(a), .05 * sin(a), 1.0), (.05 * cos(a), .05 * sin(a), 1.6), .009, 'fonce') for a in (0, 2.1, 4.2)]; torus(.14, .015, 'lum:cyan:5', (0, 0, 1.16)); box(.3, .2, .17, 'coque:blanc:4:2', (-.68, -.3, .15), .03); cyl(.2, .02, 'fonce', (.62, -.34, .07)); torus(.15, .008, 'blanc', (.62, -.34, .085), sq=.4)
@model(view=(-24, 8), scale=1.35)
def nacelle():  # cabine de l'ascenseur
    pill(.27, .78, 'coque:blanc:12:7', (0, 0, 0), 'z', .5); [ring(.274, .06, 'fonce', z, 'z', (0, 0, z)) for z in (-.12, .12)]; [box(.09, .02, .1, 'lum:chaud:6', (.268 * sin(a), -.268 * cos(a), z), .02, (0, 0, a * 57.3)) for a in (-1.1, -.55, 0, .55, 1.1) for z in (0,)]; ring(.275, .025, 'accent', .2, 'z', (0, 0, .2))
    for z in (-.42, .42): cyl(.13, .12, 'fonce', (0, 0, z)); torus(.14, .02, 'gris', (0, 0, z)); [cyl(.045, .05, 'pneu', (.09 * e, -.09, z * 1.12), 'y') for e in (-1, 1)]
    for e in (-1, 1): rod((e * .2, 0, -.05), (e * .46, 0, -.05), .016, 'gris'); panel(.22, .4, (e * .5, -.01, -.05), (-20, 0, 0), 3, 6)
@model(view=(-26, 16), scale=2.4)
def port():  # port orbital au sommet du câble
    torus(.72, .085, 'coque:blanc:40:6', sq=1); torus(.72, .088, 'accent', sq=.12); [box(.05, .02, .05, 'lum:chaud:6', (.808 * sin(a), -.808 * cos(a), .012), .008, (0, 0, a * 57.3)) for a in [-1.35 + i * .225 for i in range(13)]]
    [cyl(.045, .5, 'coque:blanc:8:2', (.42 * cos(a), .42 * sin(a), 0), 'x', rot=(0, 0, a * 57.3)) if 0 else rod((.14 * cos(a), .14 * sin(a), 0), (.66 * cos(a), .66 * sin(a), 0), .045, 'coque:blanc:8:2') for a in (.5, 1.547, 2.594, 3.642, 4.689, 5.736)]
    pill(.2, .9, 'coque:blanc:12:8', (0, 0, .05), 'z', .5); ring(.204, .05, 'accent', .24, 'z', (0, 0, .24)); [box(.06, .02, .06, 'lum:cyan:5', (.198 * sin(a), -.198 * cos(a), .12), .01, (0, 0, a * 57.3)) for a in (-.8, -.27, .27, .8)]; cyl(.09, .3, 'fonce', (0, 0, -.5)); dish(.2, (0, 0, .6), (-20, 0, 20))
    for e in (-1, 1): rod((0, 0, .42), (e * .86, 0, .42), .014, 'gris'); panel(.46, .26, (e * .62, -.01, .42), (-40, 0, 0), 8, 4)
def oeil(n):  # télescope géant : ossature, puis trois couronnes de miroirs, puis le pare-soleil
    hexs = [(0, 0)] + [(q, r) for q in range(-3, 4) for r in range(-3, 4) if (q or r) and max(abs(q), abs(r), abs(q + r)) <= 3]; k = .148
    for q, r in hexs:
        d = max(abs(q), abs(r), abs(q + r)); x = k * 1.732 * (q + r / 2); y = k * 1.5 * r; z = (x * x + y * y) * .26
        if d and d <= n: lathe([(0, -.018), (k * .97, -.018), (k * .97, .018), (0, .018)], 'miroir', (x, y, z), n=6, a0=pi / 6, a1=pi / 6 + 2 * pi, rot=(-y * 28, x * 28, 0))
        elif d and d <= max(1, n): pass
    for a in [i * pi / 3 for i in range(6)]: rod((.1 * cos(a), .1 * sin(a), -.12), (.78 * cos(a), .78 * sin(a), .06), .016, 'gris'); rod((.78 * cos(a), .78 * sin(a), .06), (.78 * cos(a + pi / 3), .78 * sin(a + pi / 3), .06), .013, 'gris'); rod((.42 * cos(a), .42 * sin(a), -.04), (.42 * cos(a + pi / 3), .42 * sin(a + pi / 3), -.04), .01, 'gris')
    cyl(.13, .26, 'or:20', (0, 0, -.2)); box(.34, .34, .16, 'coque:blanc:4:3', (0, 0, -.38), .03); ring(.134, .03, 'accent', -.1, 'z', (0, 0, -.1))
    if n > 1: [rod((.7 * cos(a), .7 * sin(a), .12), (.03 * cos(a), .03 * sin(a), 1.0), .012, 'fonce') for a in (pi / 2, pi / 2 + 2.094, pi / 2 + 4.189)]; cyl(.09, .06, 'or:20', (0, 0, 1.0))
    if n > 3: [lathe([(0, 0), (1.12 - i * .05, 0), (1.12 - i * .05, .006), (0, .006)], 'argent:9', (0, 0, -.52 - i * .07), n=6, smooth=False) if 0 else lathe([(0, 0), (1.12 - i * .05, 0), (1.12 - i * .05, .006), (0, .006)], 'argent:9', (0, 0, -.52 - i * .07), n=6) for i in range(3)]
    for e in (-1, 1): panel(.2, .5, (e * .32, 0, -.4), (-90, 0, 0), 3, 7) if n > 0 else None
for i in range(1, 5): MODELS[f'oeil{i}'] = ((lambda i=i: oeil(i)), (-34, 38), 2.5, (0, 0, .12), dict(w=420))
@model(view=(-22, 7), scale=2.5, at=(0, 0, .92), ground=True, h=460)
def tourm():  # tour-ville martienne : jardins en étages
    lathe([(.52, 0), (.5, .1), (.36, .5), (.29, 1.0), (.25, 1.5), (.21, 1.72)], 'coque:blanc:24:18'); torus(.53, .024, 'accent', (0, 0, .05))
    for i, (r, z) in enumerate(((.45, .3), (.365, .62), (.32, .94), (.29, 1.26))): cyl(r + .09, .035, 'coque:gris:24:1', (0, 0, z)); torus(r + .085, .01, 'accent', (0, 0, z + .015)); [ball(.034 + (j * 7 % 3) * .008, 'plante', ((r + .055) * cos(a), (r + .055) * sin(a), z + .045)) for j, a in enumerate([q * 2 * pi / 20 for q in range(20)])]; [box(.05, .02, .07, 'lum:chaud:6', ((r - .018) * sin(a), -(r - .018) * cos(a), z + .13), .008, (0, 0, a * 57.3)) for a in (-1.1, -.73, -.36, 0, .36, .73, 1.1)]
    demi(.21, 'bulle', (0, 0, 1.72), 1.1); cyl(.215, .03, 'fonce', (0, 0, 1.72)); ball(.09, 'plante', (0, 0, 1.79)); antenne(0, 0, 1.94, .16)
@model(view=(-22, 10), scale=2.5, at=(0, 0, .5), ground=True)
def bulle():  # grande bulle : un quartier entier sous verre
    cyl(1.0, .1, 'coque:gris:30:1', (0, 0, .05), b=.02); torus(1.0, .028, 'accent', (0, 0, .09)); cyl(.95, .02, 'plante', (0, 0, .11))
    for i, (x, y, h, w) in enumerate(((-.42, .2, .5, .15), (-.12, .36, .72, .17), (.22, .26, .58, .16), (.5, .1, .38, .15), (-.6, -.12, .28, .14), (.02, -.05, .4, .15), (.34, -.3, .24, .14))):
        box(w, w, h, 'coque:blanc:4:9', (x, y, .11 + h / 2), .02); [box(w * .7, .012, .018, 'lum:chaud:5', (x, y - w / 2 - .002, .2 + j * .085), .002) for j in range(int((h - .1) / .085))]
    random.seed(9); [ball(.045 + random.random() * .03, 'plante', (cos(a) * r, sin(a) * r, .17)) for a, r in [(random.random() * 6.28, .35 + random.random() * .5) for _ in range(34)]]
    demi(.97, 'bulle', (0, 0, .1), .92); [torus(.97 * cos(radians(l)), .008, 'gris', (0, 0, .1 + .97 * .92 * sin(radians(l)))) for l in (22, 45, 66)]
    for i in range(6):
        a = i * pi / 3; P = [(.975 * cos(radians(l)) * cos(a), .975 * cos(radians(l)) * sin(a), .1 + .975 * .92 * sin(radians(l))) for l in range(0, 91, 9)]; [rod(p, q, .007, 'gris', 8) for p, q in zip(P, P[1:])]
@model(view=(-30, 58), scale=1.7)
def essaim():  # miroir de l'essaim solaire
    for i in range(6):  # six voiles tendues, légèrement creusées, avec leurs coutures
        a, b = i * pi / 3 + .03, (i + 1) * pi / 3 - .03; f = lambda r, q: (r * cos(q), r * sin(q), .2 * r * r - .05); R = [.09, .26, .43, .6, .74]
        for r0, r1 in zip(R, R[1:]): k = [f(r0 + .012, a), f(r1, a), f(r1, b), f(r0 + .012, b)]; obj('voile', k, [(0, 1, 2, 3)], 'miroir' if (i + R.index(r0)) % 3 else 'or:7', None, False)
        rod(f(.05, i * pi / 3), f(.76, i * pi / 3), .012, 'gris'); rod(f(.75, a), f(.75, b), .01, 'gris'); ball(.018, 'lum:cyan:7', f(.77, i * pi / 3))
    cyl(.1, .1, 'or:22', (0, 0, -.04)); box(.2, .2, .1, 'coque:blanc:3:2', (0, 0, -.14), .02); cyl(.05, .03, 'verre', (0, 0, .02)); [panel(.14, .32, (e * .26, .05, -.2), (-70, 0, 0), 2, 5) for e in (-1, 1)]
if __name__ == '__main__':
    out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in names or MODELS: f, view, scale, at, kw = MODELS[k]; reset(); f(); stage(view, scale, at, **dict(kw)); shoot(f'{out}/{k}.png')
