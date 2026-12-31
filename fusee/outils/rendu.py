"""Images 3D du jeu, calculées avec Blender (module Python « bpy »).
   python rendu.py DOSSIER [nom ...]   rend les modèles nommés (tous sans nom) en PNG transparent
Puis : python images.py DOSSIER        les range, compressées, dans web/tex.js"""
import bpy, math, sys, os, random
from math import pi, sin, cos, radians
from mathutils import Vector, Matrix
D = bpy.data
FRONT, STA, GND = (0, 8), (-28, 20), (-24, 9)   # angles de vue (rotation, plongée) en degrés

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear(); random.seed(4)
MATS = {}
class N:  # petit constructeur de matériaux
    def __init__(s, name, **kw):
        s.m = D.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = next(n for n in s.t.nodes if n.type == 'BSDF_PRINCIPLED'); s.set(**kw)
    def set(s, **kw):
        for k, v in kw.items(): s.b.inputs[{'color': 'Base Color', 'metal': 'Metallic', 'rough': 'Roughness', 'emit': 'Emission Color', 'power': 'Emission Strength', 'coat': 'Coat Weight', 'trans': 'Transmission Weight', 'alpha': 'Alpha', 'ior': 'IOR'}[k]].default_value = (*v, 1) if isinstance(v, tuple) else v
    def n(s, kind, **kw):
        x = s.t.nodes.new('ShaderNode' + kind)
        for k, v in kw.items():
            if hasattr(x, k) and k not in x.inputs: setattr(x, k, v)
            else: x.inputs[k.replace('_', ' ')].default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and x.inputs[k.replace('_', ' ')].type == 'RGBA' else v
        return x
    def l(s, a, b): s.t.links.new(a, b)
def mat(name):
    if name in MATS: return MATS[name]
    kind, *a = name.split(':'); M = None
    COL = {'blanc': (.74, .75, .75), 'gris': (.36, .38, .4), 'noir': (.018, .02, .024), 'fonce': (.075, .085, .095), 'ivoire': (.68, .63, .54), 'accent': (.55, .045, .015), 'peau': (.8, .8, .8), 'bande': (.8, .8, .8), 'cuivre': (.6, .25, .1)}
    if kind in ('coque', 'peau', 'accent', 'bande'):  # tôle peinte : panneaux, joints, légère usure
        sx, sy = (float(a[1]), float(a[2])) if len(a) > 2 else (5, 5); base = COL[a[0]] if kind == 'coque' else COL[kind]
        M = N(name, rough=.34, coat=.25); uv = M.n('TexCoord'); br = M.n('TexBrick', offset=.5, offset_frequency=3, Scale=1.0, Mortar_Size=.0014, Mortar_Smooth=.1, Brick_Width=1 / sx, Row_Height=1 / sy, Bias=0.0)
        M.l(uv.outputs['UV'], br.inputs['Vector']); v = lambda k: tuple(min(1, q * k) for q in base); br.inputs['Color1'].default_value = (*v(1.04), 1); br.inputs['Color2'].default_value = (*v(.93), 1); br.inputs['Mortar'].default_value = (*v(.3), 1)
        no = M.n('TexNoise', Scale=7.0, Detail=8.0, Roughness=.65); M.l(uv.outputs['Object'], no.inputs['Vector']); ra = M.n('ValToRGB'); ra.color_ramp.elements[0].position = .35; ra.color_ramp.elements[0].color = (.66, .64, .62, 1); ra.color_ramp.elements[1].position = .6
        M.l(no.outputs[0], ra.inputs[0]); mx = M.n('Mix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = .55; M.l(br.outputs['Color'], mx.inputs[6]); M.l(ra.outputs[0], mx.inputs[7]); M.l(mx.outputs[2], M.b.inputs['Base Color'])
        bu = M.n('Bump', Strength=.35, Distance=.01); bu.invert = True; M.l(br.outputs['Fac'], bu.inputs['Height']); M.l(bu.outputs[0], M.b.inputs['Normal'])
    elif kind in ('or', 'argent'):  # couverture isolante froissée
        M = N(name, color=(1, .47, .12) if kind == 'or' else (.75, .77, .8), metal=1.0, rough=.24); uv = M.n('TexCoord'); vo = M.n('TexVoronoi', Scale=float(a[0]) if a else 16.0); M.l(uv.outputs['Object'], vo.inputs['Vector']); bu = M.n('Bump', Strength=.55, Distance=.05); M.l(vo.outputs['Distance'], bu.inputs['Height']); M.l(bu.outputs[0], M.b.inputs['Normal'])
    elif kind == 'acier':  # inox brossé, soudures en anneaux
        sy = float(a[0]) if a else 14; M = N(name, color=(.62, .64, .66), metal=1.0, rough=.3); uv = M.n('TexCoord'); br = M.n('TexBrick', offset=.5, Scale=1.0, Mortar_Size=.0016, Mortar_Smooth=.1, Brick_Width=.5, Row_Height=1 / sy); M.l(uv.outputs['UV'], br.inputs['Vector']); br.inputs['Color1'].default_value = (.7, .72, .74, 1); br.inputs['Color2'].default_value = (.58, .6, .63, 1); br.inputs['Mortar'].default_value = (.24, .25, .26, 1); M.l(br.outputs['Color'], M.b.inputs['Base Color'])
        no = M.n('TexNoise', Scale=5.0, Detail=6.0); M.l(uv.outputs['Object'], no.inputs['Vector']); mr = M.n('MapRange'); mr.inputs[3].default_value = .2; mr.inputs[4].default_value = .46; M.l(no.outputs[0], mr.inputs[0]); M.l(mr.outputs[0], M.b.inputs['Roughness']); bu = M.n('Bump', Strength=.22, Distance=.02); M.l(no.outputs[0], bu.inputs['Height']); M.l(bu.outputs[0], M.b.inputs['Normal'])
    elif kind == 'tuile':  # bouclier thermique
        M = N(name, rough=.5, coat=.2); uv = M.n('TexCoord'); br = M.n('TexBrick', offset=.5, Scale=1.0, Mortar_Size=.0025, Brick_Width=1 / float(a[0]), Row_Height=1 / float(a[1])); M.l(uv.outputs['UV'], br.inputs['Vector']); br.inputs['Color1'].default_value = (.022, .024, .028, 1); br.inputs['Color2'].default_value = (.045, .048, .054, 1); br.inputs['Mortar'].default_value = (.2, .2, .2, 1); M.l(br.outputs['Color'], M.b.inputs['Base Color'])
    elif kind == 'solaire':  # cellules photovoltaïques
        nx, ny = float(a[0]), float(a[1]); M = N(name, rough=.16, coat=1.0, metal=.35); uv = M.n('TexCoord'); br = M.n('TexBrick', offset=0.0, Scale=1.0, Mortar_Size=.0035, Brick_Width=1 / nx, Row_Height=1 / ny); M.l(uv.outputs['UV'], br.inputs['Vector']); br.inputs['Color1'].default_value = (.012, .03, .1, 1); br.inputs['Color2'].default_value = (.022, .052, .17, 1); br.inputs['Mortar'].default_value = (.5, .42, .3, 1); M.l(br.outputs['Color'], M.b.inputs['Base Color'])
    elif kind == 'lum':
        c = {'chaud': (1, .62, .26), 'cyan': (.2, .85, 1), 'rouge': (1, .07, .03), 'rose': (1, .35, .8), 'blanc': (1, .95, .85), 'vert': (.25, 1, .45)}[a[0]]; M = N(name, color=(0, 0, 0), emit=c, power=(float(a[1]) if len(a) > 1 else 5.0) * (.42 if a[0] in ('chaud', 'rose', 'vert', 'cyan') else .7))
    elif kind == 'miroir': M = N(name, color=(1, .5, .1), metal=1.0, rough=.2, emit=(1, .42, .06), power=.12)
    elif kind == 'vert': M = N(name, color=(.01, .1, .05), rough=.35, coat=.6)
    elif kind == 'suie':  # traces de rentrée : sombre en bas, transparent en haut
        M = N(name, color=(.02, .018, .016), rough=.8); uv = M.n('TexCoord'); se = M.n('SeparateXYZ'); no = M.n('TexNoise', Scale=6.0, Detail=5.0); ma = M.n('MapRange'); ma.inputs[1].default_value = 1; ma.inputs[2].default_value = 0; ma.inputs[4].default_value = .8; mu = M.n('Math', operation='MULTIPLY'); M.l(uv.outputs['UV'], se.inputs[0]); M.l(se.outputs[1], ma.inputs[0]); M.l(uv.outputs['Object'], no.inputs['Vector']); M.l(ma.outputs[0], mu.inputs[0]); M.l(no.outputs[0], mu.inputs[1]); M.l(mu.outputs[0], M.b.inputs['Alpha'])
    elif kind == 'verre': M = N(name, color=(.02, .035, .045), rough=.04, coat=1.0, metal=.2)
    elif kind == 'vitre': M = N(name, color=(.07, .2, .28), rough=.14, coat=1.0, metal=.55)
    elif kind == 'visiere': M = N(name, color=(1, .56, .16), rough=.07, metal=1.0, coat=1.0)
    elif kind == 'bulle': M = N(name, color=(.85, .95, 1), rough=.03, alpha=.16, coat=1.0)
    elif kind == 'plante':
        M = N(name, rough=.7); no = M.n('TexNoise', Scale=30.0); ra = M.n('ValToRGB'); ra.color_ramp.elements[0].color = (.03, .13, .02, 1); ra.color_ramp.elements[1].color = (.22, .5, .06, 1); 
        if a: ra.color_ramp.elements[0].color = (.09, .02, .14, 1); ra.color_ramp.elements[1].color = (.5, .16, .5, 1)
        M.l(no.outputs[0], ra.inputs[0]); M.l(ra.outputs[0], M.b.inputs['Base Color'])
    elif kind == 'tissu':
        M = N(name, color=(.72, .72, .7), rough=.8); no = M.n('TexNoise', Scale=9.0, Detail=5.0); bu = M.n('Bump', Strength=.5, Distance=.05); M.l(no.outputs[0], bu.inputs['Height']); M.l(bu.outputs[0], M.b.inputs['Normal'])
    elif kind == 'pneu':
        M = N(name, color=(.16, .17, .18), rough=.45, metal=.7)
    elif kind == 'beton':
        M = N(name, rough=.8); no = M.n('TexNoise', Scale=4.0, Detail=9.0); ra = M.n('ValToRGB'); ra.color_ramp.elements[0].color = (.17, .17, .175, 1); ra.color_ramp.elements[1].color = (.42, .41, .4, 1); M.l(no.outputs[0], ra.inputs[0]); M.l(ra.outputs[0], M.b.inputs['Base Color'])
    else: M = N(name, color=COL[kind], rough=.38, metal=.75 if kind in ('gris', 'fonce', 'cuivre') else .1)
    MATS[name] = M.m; return M.m

# --- volumes ---
AX = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-pi / 2, 4, 'X')}
def obj(name, v, f, m, uv=None, smooth=True, at=(0, 0, 0), ax='z', rot=None):
    me = D.meshes.new(name); me.from_pydata(v, [], f); o = D.objects.new(name, me); bpy.context.collection.objects.link(o)
    if uv:
        la = me.uv_layers.new()
        for i, q in enumerate(uv): la.data[i].uv = q
    me.materials.append(mat(m) if isinstance(m, str) else m); me.validate(); me.update()
    if smooth:
        for p in me.polygons: p.use_smooth = True
        try: me.set_sharp_from_angle(angle=radians(32))
        except Exception: pass
    R = AX[ax] if isinstance(ax, str) else ax
    if rot: R = Matrix.Rotation(radians(rot[2]), 4, 'Z') @ Matrix.Rotation(radians(rot[1]), 4, 'Y') @ Matrix.Rotation(radians(rot[0]), 4, 'X') @ R
    o.matrix_world = Matrix.Translation(at) @ R; return o
def lathe(P, m, at=(0, 0, 0), ax='z', n=96, a0=0, a1=2 * pi, rot=None):  # solide de révolution : P = [(rayon, z)]
    full = abs(a1 - a0 - 2 * pi) < 1e-6; v = [(r * cos(a0 + (a1 - a0) * i / n), r * sin(a0 + (a1 - a0) * i / n), z) for r, z in P for i in range(n + 1)]; f = []; uv = []; L = [0]
    for (r, z), (R, Z) in zip(P, P[1:]): L.append(L[-1] + math.hypot(R - r, Z - z))
    T = L[-1] or 1; w = n + 1
    for j in range(len(P) - 1):
        for i in range(n): f.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i)); uv += [(i / n, L[j] / T), ((i + 1) / n, L[j] / T), ((i + 1) / n, L[j + 1] / T), (i / n, L[j + 1] / T)]
    return obj('tour', v, f, m, uv, True, at, ax, rot)
def cyl(r, h, m, at=(0, 0, 0), ax='z', b=None, r2=None, rot=None, n=72):  # cylindre centré, arêtes adoucies
    R = r if r2 is None else r2; b = min(r, R, h / 2) * .12 if b is None else b
    P = [(0, -h / 2), (r - b, -h / 2), (r - b * .3, -h / 2 + b * .3), (r, -h / 2 + b), (R, h / 2 - b), (R - b * .3, h / 2 - b * .3), (R - b, h / 2), (0, h / 2)]; return lathe(P, m, at, ax, n, rot=rot)
def pill(r, h, m, at=(0, 0, 0), ax='z', e=.35):  # fuselage à bouts bombés ; e = part du bombé
    k = r * e; P = [(r * sin(q * pi / 16), -h / 2 + k - k * cos(q * pi / 16)) for q in range(9)] + [(r * cos(q * pi / 16), h / 2 - k + k * sin(q * pi / 16)) for q in range(9)]; return lathe(P, m, at, ax)
def ball(r, m, at=(0, 0, 0), sz=1, lo=-90, hi=90):
    return lathe([(r * cos(radians(lo + (hi - lo) * i / 24)), r * sz * sin(radians(lo + (hi - lo) * i / 24))) for i in range(25)], m, at)
def torus(R, r, m, at=(0, 0, 0), ax='z', n=120, sq=1, rot=None):
    return lathe([(R + r * cos(q * pi / 12), r * sq * sin(q * pi / 12)) for q in range(25)], m, at, ax, n, rot=rot)
def box(sx, sy, sz, m, at=(0, 0, 0), b=.02, rot=None):
    x, y, z = sx / 2, sy / 2, sz / 2; v = [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]; f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    uv = [q for F in f for q in ([(0, 0), (0, 1), (1, 1), (1, 0)] if F in ((0, 1, 3, 2),) else [(0, 0), (1, 0), (1, 1), (0, 1)])]; o = obj('bloc', v, f, m, uv, False, at, 'z', rot)
    if b: q = o.modifiers.new('b', 'BEVEL'); q.width = b; q.segments = 3; q.limit_method = 'ANGLE'
    return o
def rod(a, b, r, m, n=16):  # barre entre deux points
    a, b = Vector(a), Vector(b); d = b - a; return lathe([(0, 0), (r, 0), (r, d.length), (0, d.length)], m, a, d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), n)
def truss(a, b, s, r=.008, m='gris', n=8, up=(0, 1, 0)):  # poutre treillis
    a, b, up = Vector(a), Vector(b), Vector(up); d = (b - a).normalized(); u = d.cross(up).normalized() * s / 2; w = d.cross(u).normalized() * s / 2; C = [u + w, u - w, -u - w, w - u]
    for q in C: rod(a + q, b + q, r, m, 10)
    for i in range(n):
        p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n)
        for j in range(4): rod(p + C[j], q + C[(j + 1) % 4], r * .6, m, 8); rod(p + C[j], p + C[(j + 1) % 4], r * .6, m, 8)
def panel(w, h, at, rot=(0, 0, 0), nx=6, ny=10, t=.012):  # panneau solaire vertical, face vers -Y
    R = Matrix.Rotation(radians(rot[2]), 4, 'Z') @ Matrix.Rotation(radians(rot[1]), 4, 'Y') @ Matrix.Rotation(radians(rot[0]), 4, 'X'); at = Vector(at); f = lambda x, y, z: at + (R @ Vector((x, y, z)))
    box(w, t, h, 'fonce', at, .004, rot); v = [(-w / 2 + .008, 0, -h / 2 + .008), (w / 2 - .008, 0, -h / 2 + .008), (w / 2 - .008, 0, h / 2 - .008), (-w / 2 + .008, 0, h / 2 - .008)]
    obj('cellules', v, [(0, 1, 2, 3)], f'solaire:{nx}:{ny}', [(0, 0), (1, 0), (1, 1), (0, 1)], False, f(0, -t * .5 - .002, 0), 'z', rot)
    for e in (-1, 1): rod(f(e * w / 2, 0, -h / 2), f(e * w / 2, 0, h / 2), .006, 'argent', 8)
def port(at, d, r=.13, l=.12, lum='cyan'):  # collier d'amarrage, d = direction
    d = Vector(d); R = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); a = Vector(at); lathe([(0, 0), (r * .82, 0), (r * .82, l * .5), (r, l * .55), (r, l * .92), (r * .9, l), (r * .55, l), (r * .5, l * .7), (0, l * .7)], 'fonce', a, R); lathe([(r * 1.005, l * .66), (r * 1.02, l * .7), (r * 1.005, l * .74)], f'lum:{lum}:3', a, R)
def windows(r, x0, x1, n, w, h, ang=(-1,), m='lum:chaud:5'):  # hublots le long d'un cylindre d'axe x, face à la caméra
    for a in ang:
        for i in range(n):
            x = x0 + (x1 - x0) * (i + .5) / n; q = radians(a); p = (x, -cos(q) * r, sin(q) * r); box(w * 1.35, .02, h * 1.4, 'noir', p, .012, (-a, 0, 0)); box(w, .03, h, m, p, .012, (-a, 0, 0))
def ring(r, w, m, x, ax='x', at=None): lathe([(r * .97, -w / 2), (r * 1.012, -w / 2), (r * 1.012, w / 2), (r * .97, w / 2)], m, at or (x, 0, 0), ax)
def dish(R, at, rot=(0, 0, 0), m='coque:blanc:12:3'):  # antenne parabolique ouverte vers +Z local
    P = [(R * i / 14, R * .32 * (i / 14) ** 2) for i in range(15)]; lathe(P + [(R * 1.02, R * .33), (R, R * .3)] + [(r, z - R * .03) for r, z in P[::-1]], m, at, rot=rot); M = Matrix.Rotation(radians(rot[2]), 4, 'Z') @ Matrix.Rotation(radians(rot[1]), 4, 'Y') @ Matrix.Rotation(radians(rot[0]), 4, 'X'); at = Vector(at); t = at + (M @ Vector((0, 0, R * .75)))
    for i in range(3): rod(at + (M @ Vector((R * .75 * cos(i * 2.094), R * .75 * sin(i * 2.094), R * .18))), t, R * .018, 'gris', 8)
    cyl(R * .09, R * .16, 'fonce', t, rot=rot)

# --- lumière, caméra, rendu ---
def stage(view, scale, at=(0, 0, 0), w=384, h=None, ground=False, spp=72):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 12; s.render.film_transparent = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('FILS', 4))
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .35
    wo = D.worlds.new('ciel'); s.world = wo; wo.use_nodes = True; t = wo.node_tree; bg = next(n for n in t.nodes if n.type == 'BACKGROUND'); co = t.nodes.new('ShaderNodeTexCoord'); se = t.nodes.new('ShaderNodeSeparateXYZ'); ra = t.nodes.new('ShaderNodeValToRGB'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1
    E = ra.color_ramp.elements; cols = [(0, (.16, .08, .045)), (.47, (.3, .16, .1)), (.53, (.85, .5, .3)), (.68, (.2, .22, .3)), (1, (.03, .06, .1))] if ground else [(0, (.1, .32, .5)), (.35, (.05, .16, .26)), (.5, (.02, .03, .045)), (.72, (.12, .13, .15)), (1, (.02, .025, .03))]
    if ground == 2: cols = [(0, (.12, .11, .11)), (.47, (.2, .19, .19)), (.53, (.62, .58, .55)), (.68, (.24, .27, .32)), (1, (.05, .08, .12))]
    while len(E) < len(cols): E.new(.5)
    for e, (p, q) in zip(E, cols): e.position = p; e.color = (*q, 1)
    t.links.new(co.outputs['Generated'], se.inputs[0]); t.links.new(se.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], ra.inputs[0]); t.links.new(ra.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .9
    yaw, pit = map(radians, view); d = Vector((sin(yaw) * cos(pit), -cos(yaw) * cos(pit), sin(pit))); at = Vector(at); ca = D.cameras.new('cam'); ca.type = 'ORTHO'; ca.ortho_scale = scale; o = D.objects.new('cam', ca); s.collection.objects.link(o); o.location = at + d * 40; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); ca.clip_end = 200; s.camera = o
    q = o.rotation_euler.to_matrix(); right, up, back = q.col[0], q.col[1], q.col[2]
    def lamp(dir, power, size, col, kind='SUN'):
        l = D.lights.new('l', kind); l.color = col; l.energy = power
        if kind == 'SUN': l.angle = radians(size)
        else: l.shape = 'RECTANGLE'; l.size = size; l.size_y = size * .35
        x = D.objects.new('l', l); s.collection.objects.link(x); v = (right * dir[0] + up * dir[1] + back * dir[2]).normalized(); x.location = at + v * scale * 2.2; x.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler()
    lamp((-.75, .62, .5), 5.2 if not ground else 4.4, 1.2, (1, .94, .85) if not ground else (1, .82, .62) if ground == 1 else (1, .93, .85)); lamp((.8, -.55, .25), 1.1, 20, (.35, .68, 1) if ground != 1 else (1, .6, .4)); lamp((.55, .5, -.7), 2.6, 6, (.75, .88, 1))
    lamp((-.3, .55, 1), 9 * scale * scale, scale * 1.5, (1, 1, 1), 'AREA')
    r = s.render; r.resolution_percentage = int(os.environ.get('TAILLE', 100)); r.resolution_x = w; r.resolution_y = h or w; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
def shoot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
def mask(path, tags):  # calque des zones peintes : rouge = couleur de l'entreprise, vert = accent
    s = bpy.context.scene
    for o in list(D.objects):
        if o.type == 'MESH' and o.data.materials[0].name.startswith('suie'): D.objects.remove(o)
    for m in D.materials:
        k = m.name.split(':')[0].split('.')[0]; t = m.node_tree; o = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 0, 0, 1) if k == tags[0] else (0, 1, 0, 1) if k == tags[1] else (0, 0, 0, 1); t.links.new(e.outputs[0], o.inputs[0])
    s.cycles.samples = 12; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; shoot(path)

MODELS = {}
def model(view=STA, scale=1.3, at=(0, 0, 0), **kw):
    def deco(f): MODELS[f.__name__] = (f, view, scale, at, kw); return f
    return deco
