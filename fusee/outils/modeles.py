"""Les objets du jeu, en volumes. 1 unité = une case de la station."""
from rendu import *
H = 'coque:blanc:8:6'
S = dict(view=STA, scale=1.3)

def hull(r, l, m=H, e=.45): pill(r, l, m, ax='x', e=e)
def ports(x, z):
    for e in (-1, 1): port((e * x, 0, 0), (e, 0, 0)); port((0, 0, e * z), (0, 0, e))
def rails(r, x, n=5):  # mains courantes et boîtiers : l'échelle humaine
    for a in (-35, 48):
        q = radians(a); y, z = -cos(q) * r * 1.03, sin(q) * r * 1.03; rod((-x, y, z), (x, y, z), .005, 'gris', 8)
        for i in range(n): u = -x + 2 * x * i / (n - 1); rod((u, y, z), (u, y * .95, z * .95), .004, 'gris', 6)

@model(**S)
def coeur():
    hull(.245, .84); ring(.247, .05, 'accent', -.24); ring(.247, .02, 'fonce', .25); ring(.247, .02, 'fonce', -.33); ports(.37, .22); rails(.245, .3)
    windows(.243, -.17, .2, 4, .05, .042, (4,)); ring(.25, .07, 'or:26', .33)
    cyl(.1, .07, 'coque:blanc:8:2', (.06, -.215, .13), rot=(58, 0, 0)); ball(.082, 'verre', (.06, -.245, .15), 1)
    for i in range(6): a = i * pi / 3; box(.03, .005, .034, 'lum:cyan:2.2', (.06 + .052 * cos(a), -.262 + .02 * sin(a), .175 + .045 * sin(a)), .004, (58, 0, 0))
    rod((-.12, 0, .24), (-.12, 0, .47), .008, 'gris'); dish(.085, (-.12, -.02, .43), (50, -20, 0)); rod((.2, .05, .22), (.2, .05, .46), .005, 'gris'); ball(.014, 'lum:rouge:8', (.2, .05, .465))
@model(**S)
def labom():
    hull(.215, .8, 'coque:blanc:7:8'); ring(.219, .13, 'or:30', -.2); ring(.219, .13, 'or:30', .2); ports(.35, .2); rails(.217, .32); windows(.213, -.1, .1, 3, .036, .036, (2,), 'lum:cyan:4')
    box(.42, .16, .03, 'fonce', (.02, -.02, .235), .008); box(.11, .1, .09, 'or:30', (-.1, -.02, .29), .01); box(.09, .1, .06, 'coque:blanc:2:2', (.04, -.02, .275), .01); cyl(.035, .1, 'fonce', (.16, -.02, .3)); cyl(.028, .012, 'verre', (.16, -.02, .352))
    P = [(.27, -.16, -.13), (.36, -.33, -.02), (.12, -.4, .11), (.06, -.37, .06)]  # bras robotique
    for a, b in zip(P, P[1:]): rod(a, b, .012, 'blanc')
    for q in P[:3]: ball(.021, 'gris', q)
@model(**S)
def hotel():
    for x in (-.17, .17): torus(.155, .1, 'coque:blanc:14:1', (x, 0, 0), 'x', sq=1.35)
    cyl(.2, .6, 'fonce', ax='x'); ring(.252, .05, 'accent', 0); cyl(.17, .72, 'coque:blanc:8:6', ax='x'); ports(.35, .22)
    for x in (-.17, .17): lathe([(.2565, -.036), (.2585, -.036), (.2585, .036), (.2565, .036)], 'noir', (x, 0, 0), 'x')
    for x in (-.17, .17):
        for i in range(22): a = i * 2 * pi / 22; o = box(.052, .01, .042, 'lum:chaud:5', (x, -cos(a) * .259, sin(a) * .259), .008, (-math.degrees(a), 0, 0))
@model(**S)
def verger():
    lathe([(.215, -.27), (.215, .27)], 'bulle', ax='x'); lathe([(.2, -.27), (.2, .27)], 'bulle', ax='x'); ports(.35, .21)
    for e in (-1, 1): cyl(.225, .08, 'coque:blanc:10:1', (e * .3, 0, 0), 'x'); ring(.226, .015, 'lum:vert:3', e * .255); cyl(.2, .1, 'fonce', (e * .33, 0, 0), 'x')
    for x in (-.13, 0, .13): torus(.216, .009, 'blanc', (x, 0, 0), 'x')
    for a in (0, 90, 180, 270): q = radians(a + 20); rod((-.27, cos(q) * .216, sin(q) * .216), (.27, cos(q) * .216, sin(q) * .216), .007, 'blanc')
    for z, y in ((-.1, -.02), (.03, .03)):
        box(.5, .27, .02, 'gris', (0, y, z - .022), .004)
        for i in range(46): ball(random.uniform(.018, .042), 'plante', (random.uniform(-.23, .23), y + random.uniform(-.12, .12), z + random.uniform(0, .035)), random.uniform(.8, 1.7))
        for i in range(7): ball(.011, 'lum:rouge:1.2', (random.uniform(-.2, .2), y - .12, z + random.uniform(.01, .05)))
    box(.5, .04, .012, 'lum:rose:12', (0, .02, .165), .002)
@model(**S)
def quai():
    ball(.2, 'coque:blanc:10:6'); torus(.2, .012, 'fonce'); torus(.2, .012, 'fonce', ax='x')
    for d in ((1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1)): cyl(.13, .12, 'coque:blanc:8:2', tuple(q * .2 for q in d), 'x' if d[0] else 'z'); port(tuple(q * .25 for q in d), d, .13, .14)
    cyl(.135, .16, 'coque:blanc:8:2', (0, -.19, 0), 'y'); port((0, -.26, 0), (0, -1, 0), .14, .12, 'chaud'); cyl(.06, .02, 'verre', (0, -.352, 0), 'y')
    for e in (-1, 1): box(.05, .03, .05, 'lum:blanc:9', (e * .13, -.24, .12), .01)
def hub():
    cyl(.12, .66, 'coque:blanc:8:6', ax='x'); ports(.33, .12); cyl(.15, .2, 'or:26', ax='x'); box(.16, .1, .12, 'fonce', (0, -.14, 0), .01); box(.02, .02, .02, 'lum:vert:8', (.04, -.2, .03), 0)
def ailes(y=.34, L=.86, c=.09):
    truss((0, y, -L - .1), (0, y, L + .1), .07, .007, 'gris', 26); rod((0, 0, 0), (0, y, 0), .045, 'fonce')
    for e in (-1, 1):
        for d in (-1, 1): panel(.27, L - .1, (d * .19, y, e * (.13 + L / 2)), (0, 0, 14), 6, 22)
        cyl(.055, .06, 'or:30', (0, y, e * .07))
@model(view=STA, scale=2.2)
def solaire(): hub(); ailes()
@model(**S)
def solaire_av(): hub()
@model(view=STA, scale=2.6)
def solaire_ar(): ailes()
@model(**S)
def tubeh(): cyl(.1, .5, 'coque:blanc:10:5', ax='x'); ring(.1, .03, 'fonce', -.1); ring(.1, .03, 'fonce', .1); ring(.101, .012, 'lum:cyan:2', 0)
@model(**S)
def tubev(): cyl(.1, .5, 'coque:blanc:10:5'); [ring(.1, .03, 'fonce', 0, 'z', (0, 0, z)) for z in (-.1, .1)]; ring(.101, .012, 'lum:cyan:2', 0, 'z', (0, 0, 0))

# ---------- satellites ----------
V = dict(view=(-30, 20), scale=1.85)
def aile(e, w=.62, h=.34, x=.3, nx=8, ny=4, tilt=-38, y=0, z=0):  # aile solaire horizontale
    rod((e * .1, y, z), (e * x, y, z), .014, 'gris'); panel(w / 2 - .01, h, (e * (x + w / 4), y, z), (tilt, 0, 0), nx // 2, ny); panel(w / 2 - .01, h, (e * (x + w * .75 + .01), y, z), (tilt, 0, 0), nx // 2, ny)
def corps(sx=.34, sy=.34, sz=.44, m='or:26'):
    box(sx, sy, sz, m, b=.015)
    for z in (-1, 1): box(sx * 1.04, sy * 1.04, .025, 'gris', (0, 0, z * sz / 2), .006)
@model(**V)
def meteo():
    corps(); aile(-1); aile(1); cyl(.1, .16, 'coque:blanc:6:2', (-.04, -.2, .06), 'y'); cyl(.078, .02, 'verre', (-.04, -.285, .06), 'y'); torus(.084, .008, 'lum:cyan:2', (-.04, -.283, .06), 'y'); dish(.15, (.03, 0, .27), (30, 10, 0)); cyl(.05, .12, 'fonce', (.1, -.19, -.12), 'y'); rod((-.12, 0, .22), (-.18, 0, .52), .006, 'gris'); ball(.014, 'lum:rouge:8', (-.18, 0, .53))
@model(**V)
def obs():
    corps(.36, .36, .3, 'argent:26'); aile(-1, z=.04); aile(1, z=.04); R = Matrix.Rotation(radians(118), 4, 'X'); cyl(.17, .5, 'coque:blanc:10:4', (0, -.16, -.16), R); lathe([(.172, 0), (.19, .02), (.19, .12), (.172, .14), (.13, .14), (.12, .02)], 'noir', (0, -.36, -.28), R); cyl(.13, .02, 'verre', (0, -.415, -.312), R); torus(.186, .007, 'lum:cyan:3', (0, -.41, -.31), R); box(.12, .12, .1, 'or:16', (.08, 0, .2), .01); dish(.09, (-.1, 0, .18), (20, -20, 0))
@model(view=(-30, 20), scale=2.08)
def nav():
    lathe([(0, -.2), (.24, -.2), (.24, .2), (0, .2)], 'or:26', n=6); [lathe([(.245, z - .012), (.25, z), (.245, z + .012)], 'gris', n=6) for z in (-.2, .2)]; aile(-1, .74, .3, .32); aile(1, .74, .3, .32); cyl(.2, .03, 'fonce', (0, 0, .225))
    for i in range(7): a = i * pi / 3; p = (0 if i == 6 else .125 * cos(a), 0 if i == 6 else .125 * sin(a)); lathe([(0, 0), (.036, 0), (.036, .02), (.022, .05), (.02, .24), (0, .26)], 'blanc', (*p, .24)); ring(.021, .02, 'accent', 0, 'z', (*p, .36))
    box(.1, .02, .06, 'lum:cyan:3', (.0, -.215, 0), .005)
@model(view=(-30, 20), scale=2.45)
def telecom():
    corps(.42, .4, .66, 'or:22'); box(.3, .02, .5, 'fonce', (0, -.21, 0), .01); aile(-1, 1.0, .4, .3, 12, 5, -24); aile(1, 1.0, .4, .3, 12, 5, -24)
    dish(.36, (-.36, -.2, .42), (62, -34, 0)); dish(.26, (.36, -.2, .4), (66, 30, 0)); rod((0, 0, .3), (-.34, -.16, .43), .015, 'gris'); rod((0, 0, .3), (.34, -.16, .41), .015, 'gris'); dish(.17, (0, -.24, -.3), (105, 0, 0)); box(.05, .02, .05, 'lum:vert:6', (.12, -.225, .18), .005); cyl(.08, .14, 'fonce', (0, 0, -.4), r2=.05)
@model(view=(-32, 26), scale=1.95)
def internet():
    for i, (x, y, z) in enumerate(((-.38, .3, .36), (0, 0, -.08), (.36, -.3, -.52))):
        box(.6, .42, .035, 'coque:blanc:6:4', (x, y, z), .01); box(.5, .32, .012, 'fonce', (x, y, z + .022), .004)
        for a in range(4): box(.1, .13, .014, 'coque:blanc:3:3', (x - .18 + a * .12, y - .07, z + .03), .004)
        cyl(.03, .05, 'or:30', (x + .2, y + .1, z + .04)); panel(.56, .34, (x + .02, y + .3, z + .2), (-24, 0, 0), 8, 5); rod((x, y + .2, z), (x, y + .36, z + .02), .012, 'gris'); box(.03, .012, .015, 'lum:cyan:8', (x - .2, y - .212, z), .002)
@model(view=(-34, 16), scale=2.0, at=(0, 0, -.1))
def science():
    R = Matrix.Rotation(radians(-12), 4, 'X'); v = [(-.95, 0), (-.5, .42), (.5, .42), (.95, 0), (.5, -.42), (-.5, -.42)]
    for i, m in enumerate(('argent:5', 'argent:7', 'cuivre', 'argent:6')): k = 1 - i * .035; z = -.42 - i * .05; obj('voile', [(x * k, y * k, z + .05 * abs(x)) for x, y in v], [(0, 1, 2, 3, 4, 5)], m, None, False)
    for q in range(-2, 3):
        for s in range(-2, 3):
            if abs(q + s) > 2 or (q == 0 and s == 0): continue
            x = .178 * (q + s / 2); z = .154 * s + .12; d = (x * x + (z - .12) ** 2) * .28; lathe([(0, -.012), (.094, -.012), (.099, -.004), (.099, .004), (.094, .01), (0, .01)], 'miroir', (x, -d, z), AX['y'] @ Matrix.Rotation(pi, 4, 'X') @ Matrix.Rotation(pi / 6, 4, 'Z'), 6)
    cyl(.05, .1, 'noir', (0, -.06, .12), 'y')
    for p in ((-.34, 0, -.2), (.34, 0, -.2), (0, 0, .52)): rod(p, (0, -.62, .1), .009, 'gris')
    cyl(.05, .05, 'argent:20', (0, -.62, .1), 'y'); truss((0, .1, -.4), (0, .1, -.1), .14, .008, 'gris', 4); box(.34, .26, .16, 'or:14', (0, 0, -.68), .01); panel(.5, .16, (0, -.2, -.72), (-40, 0, 0), 8, 3)
@model(view=(-28, 18), scale=2.35, at=(0, 0, -.12))
def sonde():
    lathe([(0, -.16), (.27, -.16), (.27, .12), (0, .12)], 'or:22', n=6); cyl(.16, .1, 'fonce', (0, 0, .15)); dish(.52, (0, 0, .2), (0, 0, 0)); [aile(e, .84, .36, .36, 10, 4, -30) for e in (-1, 1)]
    truss((0, .1, -.12), (.1, .5, -.95), .06, .006, 'gris', 14); cyl(.04, .1, 'blanc', (.1, .5, -.98)); cyl(.08, .16, 'fonce', (.02, -.05, -.24), r2=.045); box(.12, .1, .1, 'coque:blanc:2:2', (-.12, -.26, -.02), .01); cyl(.035, .03, 'verre', (-.12, -.32, -.02), 'y'); box(.05, .02, .03, 'lum:cyan:8', (.08, -.245, .03), .004)
@model(view=(-30, 22), scale=2.0)
def anneau():
    cyl(.16, 1.3, 'coque:blanc:8:8'); cyl(.21, .3, 'coque:blanc:10:2', (0, 0, .1)); torus(.72, .06, 'coque:blanc:40:1', (0, 0, .1)); lathe([(.782, .08), (.784, .1), (.782, .12)], 'lum:chaud:6')
    for i in range(4): a = i * pi / 2 + .5; rod((.18 * cos(a), .18 * sin(a), .1), (.68 * cos(a), .68 * sin(a), .1), .025, 'blanc')
    ring(.212, .05, 'accent', 0, 'z', (0, 0, .29)); dish(.3, (0, 0, .7)); cyl(.12, .16, 'or:16', (0, 0, -.5), r2=.19); cyl(.17, .1, 'fonce', (0, 0, -.7), r2=.1); cyl(.1, .16, 'fonce', (0, -.22, .14), 'y'); cyl(.082, .02, 'verre', (0, -.305, .14), 'y'); torus(.088, .007, 'lum:cyan:4', (0, -.303, .14), 'y'); [aile(e, .5, .26, .28, 8, 4, -30, z=-.42) for e in (-1, 1)]
def caps(m='peau:14:5'):
    lathe([(0, -.34), (.3, -.36), (.43, -.31), (.46, -.25)], 'tuile:40:8'); lathe([(.46, -.25), (.455, -.2), (.3, .3), (.24, .38), (.2, .4), (0, .4)], 'coque:blanc:14:5')
@model(view=(-26, 10), scale=1.3, at=(0, 0, -.02))
def capsule():
    caps(); cyl(.17, .05, 'fonce', (0, 0, .42)); torus(.15, .012, 'lum:cyan:3', (0, 0, .445)); lathe([(.462, -.235), (.464, -.2), (.45, -.17)], 'accent')
    for a in (-128, -101, -74, -47, -20): q = radians(a); nx = Vector((cos(q), sin(q), .31)).normalized(); R = nx.to_track_quat('Z', 'Y').to_matrix().to_4x4(); p = Vector((cos(q) * .385, sin(q) * .385, .02)); lathe([(0, 0), (.068, 0), (.068, .012), (.052, .018), (0, .014)], 'verre', p, R @ Matrix.Diagonal((1, .72, 1, 1))); lathe([(.06, .015), (.064, .018), (.068, .014)], 'gris', p, R @ Matrix.Diagonal((1, .72, 1, 1)))
    for a in (-115, -62): q = radians(a); box(.15, .06, .2, 'fonce', (cos(q) * .435, sin(q) * .435, -.12), .02, (-17, 0, a + 90)); [cyl(.024, .02, 'noir', (cos(q) * .47 + d * -sin(q), sin(q) * .47 + d * cos(q), -.12), Matrix.Rotation(q, 4, 'Z') @ AX['x']) for d in (-.035, .035)]
@model(view=(-30, 16), scale=1.7)
def cargo():
    R = AX['x']; cyl(.23, .6, 'coque:blanc:8:6', (-.1, 0, 0), 'x', .05); ring(.232, .05, 'accent', -.02); cyl(.2, .22, 'or:14', (.3, 0, 0), 'x'); cyl(.1, .1, 'fonce', (.46, 0, 0), 'x', r2=.15); port((-.4, 0, 0), (-1, 0, 0), .15, .12); windows(.23, -.3, -.12, 2, .05, .05, (4,), 'lum:cyan:3')
    for e in (-1, 1): rod((.3, 0, 0), (.3, 0, e * .33), .015, 'gris'); lathe([(0, 0), (.3, 0), (.3, .012), (0, .012)], 'solaire:20:4', (.3, -.02, e * .52), AX['y'] @ Matrix.Rotation(pi, 4, 'X'), 10)
@model(view=(-34, 14), scale=1.5)
def arche():
    torus(.5, .062, 'coque:blanc:36:1', ax='x'); cyl(.13, .62, 'coque:blanc:8:5', ax='x'); cyl(.16, .16, 'or:20', ax='x'); ports(.3, 0.0) if 0 else [port((e * .3, 0, 0), (e, 0, 0), .14, .1) for e in (-1, 1)]
    for i in range(6): a = i * pi / 3 + .3; rod((0, .1 * cos(a), .1 * sin(a)), (0, .46 * cos(a), .46 * sin(a)), .024, 'blanc')
    lathe([(.561, -.018), (.5625, -.016), (.5625, .016), (.561, .018)], 'noir', ax='x')
    for i in range(44): a = i * 2 * pi / 44; box(.022, .004, .04, 'lum:chaud:5', (0, cos(a) * .5625, sin(a) * .5625), 0, (math.degrees(a), 0, 0))
    ring(.133, .04, 'accent', -.2)

# ---------- au sol : le pied touche à 94 % de la hauteur ----------
def G(s, **k): return dict(view=GND, scale=s, at=(0, 0, .415 * s), ground=True, **k)
def jambes(r0, z0, r1, n=4, a0=.6, k=.02):
    for i in range(n): a = a0 + i * 2 * pi / n; p = (r1 * cos(a), r1 * sin(a), .02); rod((r0 * cos(a), r0 * sin(a), z0), p, k, 'gris'); rod((r0 * cos(a + .35), r0 * sin(a + .35), z0 * .6), p, k * .6, 'gris'); rod((r0 * cos(a - .35), r0 * sin(a - .35), z0 * .6), p, k * .6, 'gris'); cyl(k * 3.4, .03, 'argent:20', (*p[:2], .015))
@model(**G(1.9))
def lune():
    jambes(.42, .42, .72); lathe([(0, .2), (.5, .2), (.5, .5), (0, .5)], 'or:18', n=8); lathe([(.505, .19), (.515, .2), (.505, .215)], 'gris', n=8); cyl(.12, .16, 'fonce', (0, 0, .16), r2=.06); cyl(.36, .5, 'coque:blanc:12:4', (0, 0, .78), b=.08); ring(.362, .04, 'accent', 0, 'z', (0, 0, .62)); ball(.3, 'coque:blanc:12:4', (0, 0, 1.0), .5, 0); dish(.15, (.12, 0, 1.2), (35, 20, 0)); rod((.12, 0, 1.1), (.12, 0, 1.2), .012, 'gris')
    for a in (-120, -75): q = radians(a); R = Matrix.Rotation(q, 4, 'Z') @ AX['x']; p = (cos(q) * .355, sin(q) * .355, .82); cyl(.085, .03, 'gris', p, R); cyl(.066, .036, 'lum:chaud:4', p, R)
    panel(.4, .5, (.62, .1, .85), (-14, 0, 12), 5, 7); rod((.3, 0, .8), (.5, .1, .85), .014, 'gris'); [rod((-.18 + d, -.44, .5), (-.24 + d, -.72, .05), .012, 'blanc') for d in (0, .13)]; [rod((-.18 - i * .012, -.44 - i * .056, .5 - i * .09), (-.05 - i * .012, -.44 - i * .056, .5 - i * .09), .008, 'blanc') for i in range(5)]
@model(**G(2.0))
def mars():
    cyl(.82, .1, 'fonce', (0, 0, .05)); lathe([(.78, .08), (.8, .3), (.7, .62), (.5, .85), (.22, .97), (0, .99)], 'coque:blanc:16:5'); lathe([(.806, .28), (.814, .3), (.806, .32)], 'accent')
    for i in range(16): a = i * pi / 8 + .1; rod((.8 * cos(a), .8 * sin(a), .12), (.79 * cos(a), .79 * sin(a), .34), .02, 'blanc')
    for a in (-150, -45, -20): q = radians(a); nx = Vector((cos(q), sin(q), .25)); R = nx.to_track_quat('Z', 'Y').to_matrix().to_4x4(); p = (cos(q) * .76, sin(q) * .76, .46); lathe([(0, 0), (.13, 0), (.13, .02), (.105, .04), (.1, .02), (0, .02)], 'gris', p, R); lathe([(0, .024), (.1, .024)], 'lum:chaud:3.5', p, R)
    R = Matrix.Rotation(radians(-100), 4, 'Z') @ AX['x']; cyl(.24, .5, 'coque:blanc:10:4', (-.15, -.86, .27), R); box(.26, .05, .36, 'fonce', (-.19, -1.12, .22), .03, (0, 0, -10)); box(.07, .03, .1, 'lum:cyan:3', (-.19, -1.15, .3), .01, (0, 0, -10)); rod((.2, .1, .9), (.2, .1, 1.4), .012, 'gris'); ball(.025, 'lum:rouge:9', (.2, .1, 1.41)); dish(.14, (-.2, .1, 1.05), (40, -20, 0)); rod((-.2, .1, .9), (-.2, .1, 1.05), .012, 'gris')
@model(**G(1.9))
def mineur():
    jambes(.4, .55, .74, 4, .6, .026); box(.86, .6, .3, 'or:18', (0, 0, .62), .02); box(.9, .64, .04, 'gris', (0, 0, .78), .01); box(.5, .44, .26, 'coque:blanc:6:3', (-.14, 0, .93), .05); box(.3, .02, .1, 'verre', (-.2, -.225, .97), .02); box(.06, .02, .04, 'lum:chaud:8', (.05, -.23, .9), .01); truss((.26, 0, .1), (.26, 0, 1.4), .16, .012, 'accent:1:1', 8); cyl(.05, .75, 'argent:14', (.26, 0, .45)); lathe([(0, 0), (.02, .06), (.09, .2), (.06, .24), (.1, .32), (.05, .36), (0, .36)], 'gris', (.26, 0, 0)); cyl(.09, .14, 'fonce', (.26, 0, 1.0))
    for e in (-1, 1): panel(.34, .3, (e * .68, .05, .92), (-35, 0, 0), 5, 4); rod((e * .42, 0, .75), (e * .62, .05, .9), .014, 'gris')
    for e in (-.3, .02): box(.04, .02, .03, 'lum:blanc:14', (e, -.33, .78), .006)
@model(**G(2.1))
def atterr():
    jambes(.36, .5, .72, 4, .75, .024); cyl(.42, .34, 'or:20', (0, 0, .46)); [torus(.424, .012, 'gris', (0, 0, z)) for z in (.3, .62)]; [cyl(.07, .14, 'fonce', (.16 * cos(i * 2.1), .16 * sin(i * 2.1), .25), r2=.04) for i in range(3)]
    lathe([(.38, .64), (.4, .7), (.4, 1.15), (.34, 1.42), (.2, 1.56), (0, 1.6)], 'coque:blanc:12:6'); ring(.402, .05, 'accent', 0, 'z', (0, 0, .76)); cyl(.12, .06, 'fonce', (0, 0, 1.62)); torus(.1, .008, 'lum:cyan:3', (0, 0, 1.655))
    for a in (-125, -65): q = radians(a); nx = Vector((cos(q), sin(q), .24)); R = nx.to_track_quat('Z', 'Y').to_matrix().to_4x4(); lathe([(0, 0), (.1, 0), (.09, .02), (0, .024)], 'verre', (cos(q) * .385, sin(q) * .385, 1.22), R @ Matrix.Diagonal((.8, 1.2, 1, 1)))
    q = radians(-94); box(.2, .05, .3, 'fonce', (cos(q) * .395, sin(q) * .395, .94), .03, (0, 0, -4)); box(.12, .06, .02, 'lum:chaud:8', (cos(q) * .41, sin(q) * .41, 1.11), .004, (0, 0, -4))
    for d in (-.08, .08): rod((d - .03, -.43, .78), (d - .05, -.78, .03), .012, 'blanc')
    for i in range(8): rod((-.11, -.43 - i * .045, .74 - i * .095), (.05, -.43 - i * .045, .74 - i * .095), .008, 'blanc')
@model(**dict(G(3.0), ground=2))
def colon():
    R = .42; jambes(R, .5, .72, 4, .75, .03); lathe([(0, .3), (R, .3), (R, 1.75), (R * .93, 2.1), (R * .72, 2.42), (R * .4, 2.62), (0, 2.7)], 'acier:16'); ring(R, .07, 'accent', 0, 'z', (0, 0, 1.12)); [cyl(.08, .14, 'fonce', (.19 * cos(i * 2.1), .19 * sin(i * 2.1), .25), r2=.05) for i in range(3)]
    for e in (-1, 1): obj('aileron', [(e * R * .95, y, z) for y in (-.02, .02) for z in (.4, 1.0)] + [(e * R * 1.75, y, z) for y in (-.02, .02) for z in (.36, .55)], [(0, 1, 5, 4), (2, 6, 7, 3), (1, 3, 7, 5), (0, 4, 6, 2), (4, 5, 7, 6)], 'fonce', None, False); obj('canard', [(e * R * .85, y, z) for y in (-.02, .02) for z in (1.75, 2.2)] + [(e * R * 1.4, y, z) for y in (-.02, .02) for z in (1.72, 1.92)], [(0, 1, 5, 4), (2, 6, 7, 3), (1, 3, 7, 5), (0, 4, 6, 2), (4, 5, 7, 6)], 'fonce', None, False)
    for z, n in ((1.4, 7), (1.6, 7), (1.8, 6)):
        for i in range(n): q = radians(-150 + i * 120 / (n - 1)); r = R * (1 if z < 1.75 else .985); box(.09, .02, .1, 'lum:chaud:4.5', (cos(q) * r, sin(q) * r, z), .02, (0, 0, math.degrees(q) + 90))
    q = radians(-96); box(.24, .04, .36, 'fonce', (cos(q) * R, sin(q) * R, .72), .03, (0, 0, -6)); box(.16, .05, .02, 'lum:blanc:9', (cos(q) * R * 1.02, sin(q) * R * 1.02, .94), .004, (0, 0, -6))
@model(**G(1.1))
def dome():
    cyl(.47, .06, 'beton', (0, 0, .03)); torus(.44, .028, 'coque:blanc:30:1', (0, 0, .07)); lathe([(.442, .06), (.45, .068), (.442, .076)], 'lum:chaud:5'); ball(.42, 'bulle', (0, 0, .07), .86, 0)
    for i in range(6): a = i * pi / 6; lathe([(.424 * cos(radians(q * 6)), .365 * sin(radians(q * 6))) for q in range(31)], 'blanc', (0, 0, .07), AX['z'], 1, a, a + .012); lathe([(-.424 * cos(radians(q * 6)), .365 * sin(radians(q * 6))) for q in range(16)], 'blanc', (0, 0, .07), AX['z'], 1, a, a + .012)
    for z in (.18, .3): torus(.424 * math.sqrt(1 - ((z - .07) / .365) ** 2), .005, 'blanc', (0, 0, z))
    for x, y, h in ((-.2, .02, .16), (-.05, -.12, .11), (.1, .08, .24), (.22, -.06, .13), (-.08, .16, .2)): box(.12, .12, h, 'coque:blanc:3:3', (x, y, .07 + h / 2), .015); [box(.022, .01, .022, 'lum:chaud:7', (x + d, y - .063, .07 + h * f), .002) for d in (-.03, .005, .04) for f in (.35, .7)]
    cyl(.07, .14, 'coque:blanc:6:2', (-.1, -.47, .08), 'y'); cyl(.05, .02, 'lum:cyan:2.5', (-.1, -.54, .08), 'y')
@model(view=GND, scale=1.3, at=(0, 0, .5), ground=True)
def serre():
    box(1.12, .8, .05, 'beton', (0, 0, .025), .02); lathe([(.32, -.5), (.32, .5)], 'bulle', (0, 0, .05), 'x', 96, pi / 2, pi * 1.5)
    for x in (-.5, -.25, 0, .25, .5): lathe([(.322 + .012 * cos(k * pi / 6), x + .012 * sin(k * pi / 6)) for k in range(13)], 'blanc', (0, 0, .05), 'x', 64, pi / 2, pi * 1.5)
    for a in (0, 35, 70, 110, 145, 180): q = radians(a); rod((-.5, cos(q) * .32, .05 + sin(q) * .32), (.5, cos(q) * .32, .05 + sin(q) * .32), .006, 'blanc')
    for y, z in ((-.17, .07), (0, .11), (.16, .15)):
        box(.94, .1, .04, 'gris', (0, y, z - .02), .004); [ball(random.uniform(.03, .055), 'plante', (random.uniform(-.44, .44), y + random.uniform(-.03, .03), z + random.uniform(.0, .05)), random.uniform(.9, 1.9)) for i in range(26)]
    box(.9, .04, .015, 'lum:rose:14', (0, .02, .33), .002); box(.2, .12, .24, 'coque:blanc:3:3', (-.2, -.36, .12), .02); box(.09, .02, .17, 'lum:cyan:2.5', (-.2, -.425, .11), .01)
@model(view=GND, scale=1.5, at=(0, 0, .62), ground=True)
def reacteur():
    cyl(.36, .06, 'beton', (0, 0, .03)); cyl(.22, .8, 'coque:blanc:10:6', (0, 0, .5), b=.09); ring(.223, .05, 'accent', 0, 'z', (0, 0, .62)); [ring(.223, .02, 'lum:cyan:5', 0, 'z', (0, 0, z)) for z in (.36, .41, .46)]
    for i in range(6): a = i * pi / 3 + .2; rod((.3 * cos(a), .3 * sin(a), .05), (.23 * cos(a), .23 * sin(a), .75), .02, 'gris')
    cyl(.07, .3, 'fonce', (.05, 0, 1.0)); cyl(.1, .34, 'argent:14', (.36, -.1, .2)); rod((.36, -.1, .34), (.2, 0, .6), .022, 'gris'); ball(.015, 'lum:rouge:10', (.05, 0, 1.165))
@model(view=GND, scale=1.0, at=(0, 0, .36), ground=True)
def champ(): cyl(.1, .03, 'beton', (0, 0, .015)); rod((0, 0, 0), (0, 0, .3), .022, 'gris'); panel(.82, .5, (0, -.02, .42), (-38, 0, 0), 10, 5)
@model(view=(0, 0), scale=1.0, w=360, ground=True)
def rover():  # 1 = largeur de l'image ; les roues sont dessinées à part
    for y in (-.16, .16): rod((-.3, y, -.27), (-.16, y, -.13), .016, 'gris'); rod((-.16, y, -.13), (0, y, -.27), .016, 'gris'); rod((-.16, y, -.13), (.14, y, -.1), .016, 'gris'); rod((.14, y, -.1), (.3, y, -.27), .016, 'gris'); [cyl(.03, .05, 'fonce', (x, y, -.27), 'y') for x in (-.3, 0, .3)]
    box(.6, .3, .15, 'coque:blanc:8:2', (-.03, 0, -.03), .03); box(.61, .305, .03, 'accent', (-.03, 0, -.075), .004); box(.24, .02, .07, 'or:24', (.05, -.15, -.015), .006); box(.12, .02, .06, 'fonce', (-.2, -.152, -.015), .006); [box(.012, .012, .012, 'lum:vert:8', (-.24 + i * .03, -.165, 0), 0) for i in range(3)]
    panel(.56, .3, (-.08, 0, .075), (-78, 0, 0), 9, 5); rod((.2, 0, .04), (.2, 0, .27), .016, 'gris'); box(.13, .08, .075, 'coque:blanc:2:2', (.215, 0, .305), .016); cyl(.027, .03, 'fonce', (.29, 0, .305), 'x'); cyl(.02, .034, 'lum:cyan:6', (.292, 0, .305), 'x'); cyl(.028, .02, 'verre', (.22, -.045, .305), 'y')
    rod((-.3, 0, .04), (-.3, 0, .32), .005, 'gris'); ball(.012, 'lum:rouge:9', (-.3, 0, .325)); dish(.06, (-.2, 0, .14), (30, 30, 0)); rod((.27, -.05, -.03), (.37, -.05, .03), .012, 'blanc'); rod((.37, -.05, .03), (.41, -.05, -.12), .012, 'blanc'); cyl(.024, .05, 'fonce', (.41, -.05, -.14)); box(.02, .06, .03, 'lum:blanc:12', (.275, 0, -.0), .004)
@model(view=(0, 0), scale=1.06, w=128, ground=True)
def roue():
    lathe([(.36, -.13), (.46, -.15), (.5, -.12), (.5, .12), (.46, .15), (.36, .13), (.36, -.13)], 'pneu', ax='y'); cyl(.1, .3, 'gris', ax='y'); torus(.38, .025, 'argent:20', (0, -.14, 0), 'y')
    for i in range(24): a = i * pi / 12; box(.03, .28, .03, 'gris', (.5 * cos(a), 0, .5 * sin(a)), .005, (0, -math.degrees(a), 0))
    for i in range(6): a = i * pi / 3; b = a + .45; rod((.08 * cos(a), -.1, .08 * sin(a)), (.37 * cos(b), -.12, .37 * sin(b)), .022, 'blanc')

@model(view=(-34, 18), scale=1.0, ground=True, w=300)
def roverv():  # vue de trois quarts pour les listes
    rover()
    for x in (-.3, 0, .3):
        for y in (-.2, .2): cyl(.11, .09, 'pneu', (x, y, -.27), 'y'); cyl(.075, .1, 'gris', (x, y, -.27), 'y'); cyl(.03, .11, 'blanc', (x, y, -.27), 'y')

LV, LF = [], []
def feuille(m, x, y, z, R):  # petite feuille orientée au hasard, sur une boule de feuillage
    d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); p = Vector((x, y, z)) + d * R * random.uniform(.8, 1.12); u = d.cross(Vector((random.random(), random.random(), .3))).normalized() * .026; v = (d.cross(u).normalized() + d * random.uniform(-.7, .7)) * .017; k = len(LV); LV.extend([tuple(p - u), tuple(p - v), tuple(p + u), tuple(p + v)]); LF.append((k, k + 1, k + 2, k + 3))
def lot(m): obj('feuilles', list(LV), list(LF), m, None, False); LV.clear(); LF.clear()
def arbre(m):
    rod((0, 0, 0), (.02, 0, .5), .035, 'cuivre')
    for i in range(6): a = i * 1.1; rod((.01, 0, .28 + i * .03), (.2 * cos(a), .2 * sin(a), .5 + i * .03), .014, 'cuivre')
    for i in range(12): a = i * 2.4; cx, cy, cz, R = .2 * cos(a) * (i % 3) / 2, .2 * sin(a) * (i % 3) / 2, .5 + .3 * i / 12, random.uniform(.1, .15); [feuille(m, cx, cy, cz, R) for _ in range(150)]
    lot(m)
for k, col in (('arbre', 'plante'), ('arbrev', 'plante:v')): MODELS[k] = ((lambda col=col: arbre(col)), GND, 1.15, (0, 0, .5), dict(ground=2, w=200))

# ---------- astronaute : dix images (huit pas, debout, bras levé) ----------
def astronaute(ph, wave):
    s = 0 if ph is None else sin(ph); c0 = 0 if ph is None else cos(ph); T = 'tissu'
    def limb(P, r):
        for a, b, q, p in zip(P, P[1:], r, r[1:]): d = Vector(b) - Vector(a); L = d.length; lathe([(0, -q * .5), (q * .7, -q * .3), (q, 0), (p, L), (0, L + p * .3)], T, a, d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), 32); ball(p, T, b)
    for e in (-1, 1):  # marche vers +X ; la caméra regarde de trois quarts
        k = s * e; lift = max(0, -c0 * e) * .07 if ph is not None else 0; y = -e * .085; hip = (0, y, .4); kn = (.11 * k + lift * .9, y, .235 + lift * .4); an = (.17 * k - lift * .9, y, .07 + lift)
        limb([hip, kn, an], [.082, .07, .066]); box(.19, .115, .07, 'gris', (an[0] + .035, y, an[2] - .03), .03, (0, lift * 260, 0)); torus(.07, .012, 'bande', an[:2] + (an[2] + .04,))
        ys = -e * .165; sh = (0, ys, .7)
        if wave and e == 1: P = [sh, (.06, ys - .1, .66), (.1, ys - .13, .84)]
        else: P = [sh, (-.07 * k + .01, ys - e * .03, .56), (-.12 * k + .07, ys - e * .02, .44)]
        limb(P, [.064, .056, .05]); ball(.05, 'gris', P[-1])
    lathe([(0, .36), (.14, .38), (.17, .45), (.165, .56), (.185, .68), (.15, .77), (0, .79)], T, (0, 0, 0), Matrix.Diagonal((.86, 1, 1, 1)), 48); lathe([(.168, .425), (.18, .44), (.18, .47), (.168, .485)], 'bande', (0, 0, 0), Matrix.Diagonal((.88, 1, 1, 1)), 48)
    box(.13, .3, .4, 'coque:blanc:2:3', (-.2, 0, .62), .035); box(.05, .16, .1, 'fonce', (.16, 0, .61), .015); box(.02, .035, .025, 'lum:cyan:6', (.185, -.035, .625), .003); box(.02, .035, .025, 'lum:chaud:6', (.185, .035, .625), .003)
    torus(.13, .022, 'gris', (0, 0, .78)); ball(.165, 'blanc', (0, 0, .9)); o = ball(.15, 'visiere', (.045, 0, .905)); torus(.128, .014, 'gris', (.082, 0, .905), 'x'); [box(.04, .02, .035, 'lum:blanc:10', (.075, e * .128, .985), .006) for e in (-1, 1)]
for i in range(10): MODELS[f'astro{i}'] = ((lambda i=i: astronaute(i * pi / 4 if i < 8 else None, i == 9)), (32, 5), 1.16, (0, 0, .5), dict(w=200, h=260, ground=True, mask=('_', 'bande'), spp=48))
def tete(k):
    c = [(1, .56, .16), (.12, .6, .8), (.75, .25, .6), (.3, .7, .25)][k]; astronaute(None, False); mat('visiere'); n = next(x for x in MATS['visiere'].node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); n.inputs['Base Color'].default_value = (*c, 1)
for i in range(4): MODELS[f'tete{i}'] = ((lambda i=i: tete(i)), (62, 4), .56, (0, 0, .84), dict(w=160, ground=True))

# ---------- fusées : 1 unité = 20 unités du dessin ; pied au bas de l'image ----------
U = 1 / 20
def grille(x, z, k, e): box(.09 * k, .5 * k, .02, 'fonce', (x, 0, z), .004) if 0 else [box(.26 * k, .012, .012, 'gris', (x + e * .13 * k, -.02, z - .12 * k + i * .06 * k), 0) for i in range(5)] + [box(.012, .012, .25 * k, 'gris', (x + e * i * .065 * k, -.02, z), 0) for i in range(5)]
def premier(w, B, steel, petit=False, x=0):
    w, B = w * U, B * U; z0 = .28; m = 'acier:18' if steel else 'peau:8:12'; lathe([(w, z0), (w, B - .22)], m, (x, 0, 0)); lathe([(w * .995, B - .23), (w * 1.0, B - .2), (w * 1.0, B), (0, B)], 'noir', (x, 0, 0)); lathe([(w * 1.02, z0 - .06), (w * 1.03, z0), (w * 1.03, z0 + .16), (w * 1.002, z0 + .2)], 'fonce', (x, 0, 0)); cyl(w * 1.0, .06, 'noir', (x, 0, z0 - .05))
    ks = [(0, 0)] if petit else [(.72 * cos(i * pi / 6), .72 * sin(i * pi / 6)) for i in range(12)] + [(.32 * cos(i * 2.09), .32 * sin(i * 2.09)) for i in range(3)] if steel else [(.62 * cos(i * pi / 4), .62 * sin(i * pi / 4)) for i in range(8)] + [(0, 0)]
    r = w * (.5 if petit else .16 if steel else .24)
    for a, b in ks: lathe([(r * .45, .24), (r * .55, .18), (r * .85, .09), (r, .02), (r * .9, .02), (r * .4, .2)], 'cuivre' if petit else 'gris', (x + a * w, b * w, 0))
    if steel:
        for i in range(22): a = i * 2 * pi / 22; box(.05, .02, .13, 'noir', (x + cos(a) * w, sin(a) * w, B - .3), .004, (0, 0, math.degrees(a) + 90))
        for e in (-1, 1): grille(x + e * w, B - .48, 1.35, e)
        for a in (-140, -100, -40): q = radians(a); box(.07, .05, B * .3, 'fonce', (x + cos(q) * w, sin(q) * w, B * .22), .015, (0, 0, a + 90))
    elif not petit:
        for e in (-1, 1): grille(x + e * w, B - .42, .95, e)
        for a in (-135, -45): q = radians(a); lathe([(0, 0), (.09, 0), (.07, B * .3), (.03, B * .36), (0, B * .36)], 'coque:gris:3:3' if 0 else 'fonce', (x + cos(q) * w * .96, sin(q) * w * .96, z0 + .02), 'z', 24)
    q = radians(-112); rod((x + cos(q) * w, sin(q) * w, z0 + .3), (x + cos(q) * w, sin(q) * w, B - .3), .016, 'blanc'); lathe([(w * 1.001, z0 + .2), (w * 1.001, z0 + B * .34)], 'suie', (x, 0, 0))
def second(w, h, B, steel):
    w, h, B = w * U, h * U, B * U; cyl(w * .3, .2, 'fonce', (0, 0, B - .14), r2=w * .12)
    if steel:
        prof = [(w, B), (w, h - 1.15), (w * .97, h - .85), (w * .86, h - .5), (w * .62, h - .2), (w * .32, h - .04), (0, h)]; lathe(prof, 'acier:14', a0=pi * .62, a1=pi * 1.62); lathe(prof, 'tuile:46:52', a0=-pi * .38, a1=pi * .62)
        for i in range(6): a = i * pi / 3; lathe([(.08, 0), (.1, -.1), (.07, -.02)], 'gris', (cos(a) * w * .5, sin(a) * w * .5, B))
        for e in (-1, 1): F = [(0, 1, 5, 4), (2, 6, 7, 3), (1, 3, 7, 5), (0, 4, 6, 2), (4, 5, 7, 6)]; obj('aile', [(e * w * .96, y, z) for y in (-.03, .03) for z in (B + .18, B + 1.1)] + [(e * (w + .46), y, z) for y in (-.03, .03) for z in (B + .16, B + .5)], F, 'fonce', None, False); obj('canard', [(e * w * .93, y, z) for y in (-.03, .03) for z in (h - 1.42, h - .85)] + [(e * (w + .25), y, z) for y in (-.03, .03) for z in (h - 1.44, h - 1.15)], F, 'fonce', None, False)
        for i in range(5): q = radians(-152 + i * 11); box(.07, .02, .1, 'verre', (cos(q) * w * .985, sin(q) * w * .985, h - 1.0), .02, (0, 0, math.degrees(q) + 90))
        lathe([(w * 1.004, h - 2.3), (w * 1.006, h - 2.2), (w * 1.004, h - 2.1)], 'bande:6:1', a0=pi * .62, a1=pi * 1.62)
    else:
        f = w + 2 * U; lathe([(w, B), (w, h - 1.7)], 'peau:8:5'); lathe([(w * .995, h - 1.85), (f, h - 1.55), (f, h - .8), (f * .95, h - .56), (f * .78, h - .3), (f * .5, h - .1), (f * .2, h - .01), (0, h)], 'peau:2:4'); lathe([(w * 1.004, h - 2.3), (w * 1.012, h - 2.28), (w * 1.012, h - 2.12), (w * 1.004, h - 2.1)] if h - B > 2.4 else [(f * 1.004, h - 1.5), (f * 1.012, h - 1.48), (f * 1.012, h - 1.34), (f * 1.004, h - 1.32)], 'bande:6:1'); lathe([(w * 1.002, B), (w * 1.002, B + .06)], 'fonce')
FR = [('moineau', 6, 96, 58, 0), ('faucon', 7, 140, 88, 0), ('condor', 13, 160, 92, 1), ('titan', 17, 164, 94, 1), ('p0', 5.5, 104, 62, 0), ('p1', 7, 130, 80, 0), ('p2', 8.5, 150, 93, 0), ('p3', 10, 160, 99, 0)]
for k, w, h, B, st in FR:
    fw = 60 if st else 50; kw = dict(w=round(fw * 6), h=166 * 6, ground=2, mask=('peau', 'bande'), spp=64); at = (0, 0, 81 * U)
    MODELS[k + '_b'] = ((lambda w=w, B=B, st=st, k=k: premier(w, B, st, k in ('moineau', 'p0'))), (0, 0), 166 * U, at, dict(kw)); MODELS[k + '_u'] = ((lambda w=w, h=h, B=B, st=st: second(w, h, B, st)), (0, 0), 166 * U, at, dict(kw))
def nez(): w = 7 * U; lathe([(w, 0), (w, .1), (w * .9, .4), (w * .62, .7), (w * .25, .84), (0, .86)], 'peau:4:3')
MODELS['nez'] = (nez, (0, 0), 1.0, (0, 0, .5), dict(w=180, ground=2, mask=('peau', '_'))) 

# ---------- base ----------
@model(view=(-18, 8), scale=1.3, at=(0, 0, .5), ground=True, w=300)
def usine(on=False):
    box(1.0, 1.0, .03, 'beton', (0, 0, .015), .005); box(.86, .84, .5, 'coque:gris:10:4', (0, 0, .28), .03); lathe([(.43, -.44), (.43, .44)], 'coque:blanc:14:5', (0, 0, .5), Matrix.Diagonal((1, 1, .62, 1)) @ AX['y'], 64); lathe([(0, -.435), (.415, -.435)], 'verre', (0, 0, .5), Matrix.Diagonal((1, 1, .62, 1)) @ AX['y'], 64)
    [rod((x, -.445, .5), (x, -.445, .5 + .262 * math.sqrt(1 - (x / .42) ** 2)), .006, 'blanc') for x in (-.28, -.14, 0, .14, .28)]; box(.88, .06, .022, 'lum:chaud:5', (0, -.43, .505), .004)
    box(.62, .03, .4, 'fonce', (0, -.42, .24), .02); box(.56, .035, .36, 'lum:chaud:3' if on else 'coque:gris:1:8', (0, -.425, .225), .01); [box(.57, .045, .005, 'fonce', (0, -.428, .08 + i * .06), 0) for i in range(6)]; box(.02, .05, .4, 'accent', (-.36, -.42, .24), .004); box(.02, .05, .4, 'accent', (.36, -.42, .24), .004)
    for y in (-.2, .1): panel(.3, .26, (-.26, y, .73), (-62, 0, -18), 5, 4)
    rod((.2, .1, .7), (.2, .1, 1.02), .007, 'gris'); ball(.015, 'lum:rouge:10', (.2, .1, 1.02)); dish(.08, (.05, 0, .84), (30, 20, 0))
MODELS['usine1'] = ((lambda: usine(True)), (-18, 8), 1.3, (0, 0, .5), dict(ground=True, w=300))
def cuve(col):
    cyl(.4, .05, 'beton', (0, 0, .025)); lathe([(.3, .16), (.33, .2), (.33, .84), (.3, .95), (.2, 1.02), (0, 1.05)], 'coque:blanc:10:6'); ring(.332, .05, f'lum:{col}:1.6', 0, 'z', (0, 0, .78)); [rod((.27 * cos(a), .27 * sin(a), .04), (.27 * cos(a), .27 * sin(a), .25), .03, 'gris') for a in (i * pi / 3 for i in range(6))]
    for i in range(12): a = -1.2 + i * .17; b = a + .17; rod((.37 * cos(a), .37 * sin(a), .22 + i * .055), (.37 * cos(b), .37 * sin(b), .22 + (i + 1) * .055), .009, 'gris')
    rod((-.33, -.1, .2), (-.45, -.1, .06), .025, 'argent:20'); cyl(.05, .06, 'fonce', (0, 0, 1.06))
for k, col in (('cuvek', 'rouge'), ('cuvem', 'cyan')): MODELS[k] = ((lambda col=col: cuve(col)), (-18, 8), 1.24, (0, 0, .53), dict(ground=True, w=220))
def tour(w=.09, bras=False):
    truss((0, 0, 0), (0, 0, .97), w, .0055, 'gris', 15); box(w * .45, w * .45, .95, 'coque:gris:2:20', (.012, .01, .48), .003); [box(w * 1.6, w * 1.6, .008, 'fonce', (0, 0, z), .001) for z in (.2, .4, .6, .8, .965)]; rod((0, 0, .97), (0, 0, 1.03), .003, 'gris'); [box(.008, .004, .008, 'lum:chaud:8', (-w * .6, -w * .7, z + .02), 0) for z in (.2, .4, .6, .8)]
MODELS['tour'] = ((lambda: tour()), (-32, 0), 1.1, (0, 0, .53), dict(ground=True, w=260, h=1000)); MODELS['tourc'] = ((lambda: tour(.13)), (-32, 0), 1.1, (0, 0, .53), dict(ground=True, w=300, h=1000))
@model(view=(0, 0), scale=1.0, w=420, h=80, ground=True)
def poutre(): truss((-.5, 0, 0), (.5, 0, 0), .085, .008, 'gris', 14, (0, 1, .001)); box(1.0, .1, .012, 'coque:gris:16:1', (0, 0, .05), .002)

# ---------- vaisseau-arche assemblé (1 à 4 sections, six positions des roues) ----------
def grande(n, tour):
    cyl(.06, .27, 'coque:blanc:8:5', (-.33, 0, 0), 'x'); ring(.0605, .02, 'accent', -.25); cyl(.075, .05, 'or:30', (-.3, 0, 0), 'x')
    for i in range(6): a = i * pi / 3; rod((-.46, .05 * cos(a), .05 * sin(a)), (-.4, .04 * cos(a), .04 * sin(a)), .018, 'argent:20')
    for d, k in ((0, 0), (.034, .034), (-.034, .034), (.034, -.034), (-.034, -.034)): cyl(.024, .06, 'fonce', (-.485, d, k), 'x', r2=.012); torus(.02, .003, 'lum:cyan:3', (-.515, d, k), 'x')
    for e in (-1, 1): [panel(.075, .19, (-.42 + d * .08, 0, e * .165), (0, 0, 0), 4, 10, .004) for d in (0, 1)]; rod((-.38, 0, e * .05), (-.38, 0, e * .26), .006, 'gris')
    def roue(x, lum):
        torus(.22, .026, 'coque:blanc:40:1', (x, 0, 0), 'x', sq=1.25); cyl(.062, .09, 'coque:blanc:10:2', (x, 0, 0), 'x')
        for i in range(4): a = tour * pi / 12 + i * pi / 2; rod((x, .05 * cos(a), .05 * sin(a)), (x, .205 * cos(a), .205 * sin(a)), .013, 'blanc')
        lathe([(.2465, -.009), (.2475, -.008), (.2475, .008), (.2465, .009)], 'noir', (x, 0, 0), 'x')
        for i in range(48): a = tour * pi / 12 + i * 2 * pi / 48; q = cos(a), sin(a); box(.009, .002, .017, lum, (x, q[0] * .2475, q[1] * .2475), 0, (math.degrees(a), 0, 0)); box(.002, .008, .012, lum, (x - .0325, q[0] * .22, q[1] * .22), 0, (math.degrees(a), 0, 0))
    if n > 1: truss((-.2, 0, 0), (.05, 0, 0), .05, .004, 'gris', 10); cyl(.03, .25, 'or:40', (-.08, 0, 0), 'x'); roue(-.09, 'lum:chaud:5')
    if n > 2: cyl(.045, .2, 'coque:blanc:8:4', (.15, 0, 0), 'x'); roue(.14, 'lum:vert:3')
    if n > 3:
        lathe([(.05, 0), (.066, .03), (.066, .13), (.058, .2), (.036, .26), (0, .28)], 'coque:blanc:12:6', (.24, 0, 0), 'x'); ring(.067, .015, 'accent', .3); [box(.03, .01, .012, 'lum:cyan:6', (.36 + i * .034, -.066 + i * .004, .012), .002) for i in range(3)]; windows(.066, .29, .35, 3, .008, .008, (-20, 25), 'lum:chaud:5'); rod((.3, 0, .06), (.3, 0, .16), .003, 'gris')
for n in (1, 2, 3): MODELS[f'nef{n}'] = ((lambda n=n: grande(n, 0)), (-30, 12), 1.1, (0, 0, 0), dict(w=640, h=360))
for i in range(6): MODELS[f'nef4{i}'] = ((lambda i=i: grande(4, i)), (-30, 12), 1.1, (0, 0, 0), dict(w=640, h=360, spp=56))

# ---------- pièces de l'usine ----------
P_ = dict(view=(-28, 16), scale=1.3, w=200)
@model(**P_)
def moteur():
    lathe([(.1, .12), (.12, .06), (.2, -.12), (.3, -.34), (.35, -.5), (.33, -.5), (.18, -.12), (.08, .1)], 'cuivre'); [torus(r, .009, 'gris', (0, 0, z)) for r, z in ((.165, -.04), (.23, -.18), (.285, -.3), (.33, -.44))]; cyl(.13, .16, 'gris', (0, 0, .2)); cyl(.1, .1, 'argent:20', (0, 0, .34)); torus(.19, .035, 'gris', (0, 0, .1))
    for e in (-1, 1): cyl(.075, .24, 'argent:16', (e * .22, -.02, .28)); rod((e * .22, 0, .16), (e * .18, 0, .02), .03, 'cuivre'); rod((e * .2, 0, .42), (0, 0, .4), .025, 'gris')
    cyl(.17, .05, 'fonce', (0, 0, .46))
@model(**P_)
def coque(): cyl(.4, .84, 'acier:7', b=.01); [torus(.402, .014, 'gris', (0, 0, z)) for z in (-.4, .4)]; ring(.402, .08, 'accent', 0, 'z', (0, 0, .1)); lathe([(.36, .35), (.36, .43)], 'noir'); box(.16, .02, .2, 'fonce', (0, -.4, -.18), .02)
@model(**P_)
def elec():
    R = (0, 0, 0); box(.95, .06, .8, 'vert', (0, 0, 0), .02); box(.3, .07, .3, 'noir', (.02, -.05, .03), .01); box(.2, .02, .2, 'argent:26', (.02, -.09, .03), .005); [box(.09, .06, .16, 'noir', (-.33, -.04, .22 - i * .22), .008) for i in range(3)]; [cyl(.045, .1, 'argent:30', (.33, -.07, .25 - i * .13), 'y') for i in range(3)]; [box(.05, .07, .07, 'cuivre', (-.36 + i * .1, 0, -.4), .004) for i in range(8)]; [box(.03, .02, .02, f'lum:{q}:8', (.27 + i * .06, -.04, -.2), .002) for i, q in enumerate(('vert', 'cyan', 'rouge'))]
@model(**P_)
def panneau(): [panel(.42, .96, (e * .23, 0, 0), (0, 0, 0), 5, 11) for e in (-1, 1)]; [rod((-.48, .03, z), (.48, .03, z), .014, 'gris') for z in (-.3, .3)]

if __name__ == '__main__':
    out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in names or MODELS:
        f, view, scale, at, kw = MODELS[k]; reset(); f(); tags = kw.pop('mask', None); stage(view, scale, at, **kw); shoot(f'{out}/{k}.png')
        if tags: mask(f'{out}/{k}.m.png', tags)
        print('rendu', k, flush=True)
