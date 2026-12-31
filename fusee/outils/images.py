"""Range les images calculées par modeles.py dans web/tex.js, compressées : python images.py DOSSIER"""
import sys, io, base64, os, glob, re
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../web/tex.js')
def size(k):  # plus grand côté, en pixels
    if re.match(r'(moineau|faucon|condor|titan|p\d)_', k): return 996
    if k.startswith('nef'): return 640
    if k.startswith('tour') and k in ('tour', 'tourc'): return 900
    if k == 'poutre': return 420
    d = dict(hall=620, hallf=620, grue=620, barge=440, salle=480, plateforme=480, porteur=240, bateau=300, camion=240, navette=240, usine=300, usine1=300, plein=360, oeil1=440, oeil2=440, oeil3=440, oeil4=440, tourm=440, bulle=440, ancre=420, port=440, nacelle=240, cjardin=300, cbout=300, cresto=300, cmusee=300, chotel=330, cdome=300, ctour=330, cstat=330, venus=360, titanm=360, essaim=200, vqt=300, vgare=300, vhab=330, vfus=300, vuni=300, vserre=320, vaff=330, vnav=300, vspire=330)  # décors de la base vivante
    if k in d: return d[k]
    if k.startswith('astro'): return 200
    if k.startswith('tete') or k in ('champ', 'roue', 'arbre', 'arbrev', 'moteur', 'coque', 'elec', 'panneau'): return 150
    if k == 'solaire_ar': return 560
    if k in ('coeur', 'labom', 'hotel', 'verger', 'quai', 'solaire_av', 'capsule', 'colon', 'atterr', 'mars', 'arche', 'rover'): return 320
    if k in ('tubeh', 'tubev'): return 240
    return 256
L = []; tot = 0
for f in sorted(glob.glob(src + '/*.png')):
    k = os.path.basename(f)[:-4]; m = k.endswith('.m'); a = Image.open(f).convert('RGBA'); n = size(k[:-2] if m else k)
    if m:  # calque : moitié de la taille, sans transparence
        b = Image.new('RGB', a.size); b.paste(a, (0, 0), a); a = b; n = n / 2
    s = min(1, n / max(a.size)); a = a.resize((round(a.width * s), round(a.height * s)), Image.LANCZOS); o = io.BytesIO(); a.save(o, 'WEBP', quality=60 if m else 80, method=6, alpha_quality=80); q = base64.b64encode(o.getvalue()).decode(); tot += len(q); L.append((k.replace('.m', '_m'), q))
t = open(out).read(); i = t.find('\n// --- images ---'); t = (t if i < 0 else t[:i]).rstrip('\n')
open(out, 'w').write(t + "\n// --- images --- calculées par outils/modeles.py, rangées par outils/images.py\nconst ART = {\n" + ''.join(f"{k}: '{q}',\n" for k, q in L) + '};\n')
print(len(L), 'images,', tot // 1024, 'Ko'); print(sorted(((len(q) // 1024, k) for k, q in L), reverse=True)[:14])
