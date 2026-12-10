#!/usr/bin/env python3
"""
Le Dernier Glas : fabrique l'atlas des sprites dessinés (lot 12) à partir des planches GothicVania de Luis Zuno
(@ansimuz), domaine public (voir docs/ASSETS.md).

    python3 outils/atlas.py <dossier des packs décompressés>

Le dossier contient les archives d'OpenGameArt décompressées, chacune dans son sous-dossier (noms d'origine) :
  _gothicvania_patreon_collection/, gothicvania-cemetery-files_1/, gothicvania-town-files/,
  gothicvania_church_files/, gothicvania_swamp_files/

Produit :
  assets/sprites.png      toutes les images, rognées et rangées sur une seule planche
  js/atlas-donnees.js     G.ATLAS_DONNEES = { hd, echelles: { nom: hd }, anims: { nom: [[x, y, w, h, ax, ay], ...] } }
                          (ax, ay : le point d'appui, entre les pieds, en pixels de l'image rognée)

Chaque animation est tournée vers la droite (comme les sprites du jeu), éventuellement recolorée. Le jeu choisit
ensuite les images dont il a besoin (js/atlas.js) : ce script ne connaît pas les règles du jeu.
Il faut Pillow (pip install pillow).
"""
import colorsys
import json
import os
import sys

from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HD = 2  # les images sont dessinées à moitié de leur taille en unités de jeu, dans un tampon deux fois plus fin

P = '_gothicvania_patreon_collection/ gothicvania patreon collection/'
C = 'gothicvania-cemetery-files_1/gothicvania-cemetery-files/PNG/Sprites/'
V = 'gothicvania-town-files/GothicVania-town-files/PNG/spritesheets/'
E = 'gothicvania_church_files/gothicvania church files/SPRITES/'
M = 'gothicvania_swamp_files/Gothicvania Swamp files/Sprites/'

# Recolorations : (teinte de départ min, max en degrés) -> teinte d'arrivée, facteur de saturation, de luminosité
SANG = [((170, 260), 355, 1.1, 0.95)]                       # le bleu (chi du moine) devient du sang
TERRE = [((240, 330), 95, 0.55, 0.85), ((330, 360), 30, 0.7, 0.9), ((0, 20), 30, 0.7, 0.9)]  # violet -> mousse, rouge -> terre
NOYE = [((60, 160), 185, 0.6, 0.8)]                         # vert -> bleu-gris de noyé
NOYE_FEU = [((170, 220), 350, 1.0, 1.0)]                    # crinière bleue -> flammes de sang (le Fleuve Pourpre)
CENDRE = [((0, 60), 280, 0.6, 0.9), ((330, 360), 280, 0.6, 0.9)]  # feu -> flammes violettes (crâne de harpie)

# nom : (fichier ou liste de fichiers, nombre d'images (planche) ou None (une image par fichier), tourné vers la gauche ?, recoloration)
ANIMS = {
    # Héros 1 : le chevalier à la cape (Pénitent)
    'gh.idle': (P + 'Gothic-hero-Files/PNG/gothic-hero-idle.png', 4, False, None),
    'gh.run': (P + 'Gothic-hero-Files/PNG/gothic-hero-run.png', 12, False, None),
    'gh.jump': (P + 'Gothic-hero-Files/PNG/gothic-hero-jump.png', 5, False, None),
    'gh.attack': (P + 'Gothic-hero-Files/PNG/gothic-hero-attack.png', 6, False, None),
    'gh.jattack': (P + 'Gothic-hero-p2-Files/PNG/spritesheets/gothic-hero-jump-attack.png', 6, False, None),
    'gh.climb': (P + 'Gothic-hero-p2-Files/PNG/spritesheets/gothic-hero-jump-climb.png', 7, False, None),
    'gh.crouch': (P + 'Gothic-hero-p2-Files/PNG/spritesheets/gothic-hero-crouch.png', 3, False, None),
    'gh.hurt': (P + 'Gothic-hero-p2-Files/PNG/spritesheets/gothic-hero-hurt.png', 3, False, None),
    # Héros 2 : le chasseur à la faux (Chasseur), et sa version couleur de terre (Fossoyeuse)
    **{pre + '.' + a: ([C + 'hero/hero-%s/hero-%s%s.png' % (a, a, '' if n == 1 else '-%d' % i) for i in range(1, n + 1)], None, False, rec)
       for pre, rec in (('ch', None), ('ch2', TERRE))
       for a, n in (('idle', 4), ('run', 6), ('jump', 4), ('attack', 5), ('crouch', 1), ('hurt', 1))},
    # Héros 3 : le moine (Saignée), le chi devient du sang
    **{'mo.' + a: ([E + 'player/sprites/%s%d.png' % (a, i) for i in range(1, n + 1)], None, False, SANG)
       for a, n in (('idle', 4), ('walk', 6), ('jump', 2), ('fall', 2), ('punch', 6), ('kick', 5), ('flying-kick', 2), ('crouch', 2), ('crouch-kick', 5), ('hurt', 2))},
    # Ennemis
    'ville.chapeau': (V + 'hat-man-walk.png', 6, True, None),
    'ville.chapeauRepos': (V + 'hat-man-idle.png', 4, True, None),
    'ville.barbu': (V + 'bearded-walk.png', 6, True, None),
    'ville.barbuRepos': (V + 'bearded-idle.png', 5, True, None),
    'ville.vieux': (V + 'oldman-walk.png', 12, True, None),
    'goule': (E + 'burning-ghoul/spritesheet/v1/burning-ghoul.png', 8, True, None),
    'goule2': (E + 'burning-ghoul/spritesheet/v2/burning-ghoul.png', 16, True, None),
    'sorcier': (E + 'wizard/spritesheet/wizard.png', 15, True, None),
    'chien.run': (P + 'Hell-Hound-Files/PNG/hell-hound-run.png', 5, True, None),
    'chien.jump': (P + 'Hell-Hound-Files/PNG/hell-hound-jump.png', 6, True, None),
    'chien.idle': (P + 'Hell-Hound-Files/PNG/hell-hound-idle.png', 6, True, None),
    'spectre': (P + 'Ghost-Files/PNG/ghost-idle.png', 7, False, None),
    'spectre.cri': (P + 'Ghost-Files/PNG/ghost-shriek.png', 4, False, None),
    'bete.idle': (P + 'Hell-Beast-Files/PNG/without-stroke/hell-beast-idle.png', 6, True, None),
    'bete.souffle': (P + 'Hell-Beast-Files/PNG/without-stroke/hell-beast-breath.png', 4, True, None),
    'crane': (P + 'Fire-Skull-Files/PNG/fire-skull-no-fire.png', 4, True, None),
    'crane2': (P + 'Fire-Skull-Files/PNG/fire-skull-no-fire.png', 4, True, CENDRE),
    'chose': ([M + 'Thing/walk thing/thing%d.png' % i for i in range(1, 5)], None, True, None),
    'chose2': ([M + 'Thing/walk thing/thing%d.png' % i for i in range(1, 5)], None, True, NOYE),
    'fantome': ([M + 'Ghost/Flying/Ghost%d.png' % i for i in range(1, 5)], None, True, None),
    'araignee': ([M + 'Spider/walk/spider%d.png' % i for i in range(1, 5)], None, True, None),
    # Gardiens (lot 13) : le Bouc du Bûcher (cercle 1), l'Avare (3), le Destrier noyé (4), l'Hérésiarque (5), la Veuve (6)
    'bouc.repos': (P + 'Hell-Beast-Files/PNG/without-stroke/hell-beast-idle.png', 6, True, None),
    'bouc.souffle': (P + 'Hell-Beast-Files/PNG/without-stroke/hell-beast-breath.png', 4, True, None),
    'bouc.brasier': (P + 'Hell-Beast-Files/PNG/without-stroke/hell-beast-burn.png', 6, True, None),
    'bouc.boule': (P + 'Hell-Beast-Files/PNG/fire-ball.png', 3, False, None),
    'demon.repos': (P + 'demon-Files/PNG/demon-idle.png', 6, True, None),
    'demon.attaque': (P + 'demon-Files/PNG/demon-attack-no-breath.png', 8, True, None),
    'demon.souffle': (P + 'demon-Files/PNG/breath-fire.png', 5, True, None),
    'cheval.repos': (P + 'Nightmare-Files/PNG/nightmare-idle.png', 4, True, NOYE_FEU),
    'cheval.galop': (P + 'Nightmare-Files/PNG/nightmare-galloping.png', 4, True, NOYE_FEU),
    'ange.repos': ([E + 'angel/sprites/idle/angel%d.png' % i for i in range(1, 9)], None, False, None),
    'ange.attaque': ([E + 'angel/sprites/angel-attack/angel-attack-%d.png' % i for i in range(1, 4)], None, False, None),
    'veuve': ([C + 'ghost-halo/ghost-halo-%d.png' % i for i in range(1, 5)], None, False, None),
}
# Échelle propre (pixels d'image par unité de jeu) quand elle n'est pas HD : la Veuve, petite planche, est dessinée
# en gros pixels pour tenir son rôle de gardienne
ECHELLES = {'veuve': 1}
# Animations réduites de moitié avant d'entrer dans l'atlas (formes simples, trop grandes pour leur rôle)
REDUITES = {'crane', 'crane2'}
# Animations en l'air : le point d'appui suit le bas de chaque image (pas de sol commun)
EN_L_AIR = {'gh.jump', 'gh.jattack', 'gh.climb', 'gh.hurt', 'ch.jump', 'ch2.jump', 'mo.jump', 'mo.fall', 'mo.flying-kick',
            'crane', 'crane2', 'spectre', 'spectre.cri', 'fantome', 'bouc.boule', 'demon.repos', 'demon.attaque',
            'demon.souffle', 'ange.repos', 'ange.attaque', 'veuve'}


def recolorer(im, regles):
    if not regles:
        return im
    im = im.copy()
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if s < 0.18:
                continue
            deg = h * 360
            for (lo, hi), vers, ks, kv in regles:
                if lo <= deg < hi:
                    r2, g2, b2 = colorsys.hsv_to_rgb((vers % 360) / 360, min(1, s * ks), min(1, v * kv))
                    px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
                    break
    return im


def images(src, n, racine):
    if isinstance(src, list):
        return [Image.open(os.path.join(racine, f)).convert('RGBA') for f in src]
    im = Image.open(os.path.join(racine, src)).convert('RGBA')
    fw = im.width // n
    return [im.crop((i * fw, 0, (i + 1) * fw, im.height)) for i in range(n)]


def reduire(im):
    """Moitié de la taille, en gardant des pixels nets : chaque bloc de 2 × 2 prend sa couleur la plus fréquente
    (la plus sombre en cas d'égalité, pour garder les contours)."""
    from collections import Counter
    W, H = im.width // 2, im.height // 2
    out = Image.new('RGBA', (W, H))
    s, o = im.load(), out.load()
    for y in range(H):
        for x in range(W):
            pleins = [s[2 * x + i, 2 * y + j] for j in (0, 1) for i in (0, 1) if s[2 * x + i, 2 * y + j][3] > 128]
            if len(pleins) < 2:
                continue
            cnt = Counter(pleins).most_common()
            o[x, y] = cnt[0][0] if cnt[0][1] > 1 else min(pleins, key=lambda c: c[0] + c[1] + c[2])
    return out


def appui(frames):
    """Point d'appui commun à une animation : x = moyenne du centre des jambes (bas du sprite), y = le plus bas des pieds."""
    xs, bas = [], 0
    for f in frames:
        b = f.getbbox()
        if not b:
            continue
        bas = max(bas, b[3])
        a = f.split()[3].load()
        y0 = b[3] - max(3, (b[3] - b[1]) // 4)
        tot = sx = 0
        for y in range(y0, b[3]):
            for x in range(b[0], b[2]):
                if a[x, y] > 0:
                    tot += 1
                    sx += x
        if tot:
            xs.append(sx / tot)
    return (sum(xs) / len(xs) if xs else frames[0].width / 2), bas


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    racine = sys.argv[1]
    morceaux = []  # (nom, index, image rognée, ax, ay)
    for nom, (src, n, gauche, rec) in ANIMS.items():
        fr = images(src, n, racine)
        if gauche:
            fr = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in fr]
        fr = [recolorer(f, rec) for f in fr]
        if nom in REDUITES:
            fr = [reduire(f) for f in fr]
        ax, ay = appui(fr)
        for i, f in enumerate(fr):
            b = f.getbbox() or (0, 0, 1, 1)
            morceaux.append((nom, i, f.crop(b), ax - b[0], (b[3] if nom in EN_L_AIR else ay) - b[1]))
    # rangement en étagères, les plus hautes d'abord
    L = 1024
    ordre = sorted(range(len(morceaux)), key=lambda k: -morceaux[k][2].height)
    x = y = h_etagere = 0
    places = {}
    for k in ordre:
        im = morceaux[k][2]
        if x + im.width + 1 > L:
            x, y, h_etagere = 0, y + h_etagere + 1, 0
        places[k] = (x, y)
        x += im.width + 1
        h_etagere = max(h_etagere, im.height)
    H = y + h_etagere
    planche = Image.new('RGBA', (L, H), (0, 0, 0, 0))
    anims = {}
    for k, (nom, i, im, ax, ay) in enumerate(morceaux):
        px, py = places[k]
        planche.alpha_composite(im, (px, py))
        anims.setdefault(nom, []).append([px, py, im.width, im.height, round(ax, 1), ay])
    os.makedirs(os.path.join(RACINE, 'assets'), exist_ok=True)
    planche.save(os.path.join(RACINE, 'assets', 'sprites.png'), optimize=True)
    with open(os.path.join(RACINE, 'js', 'atlas-donnees.js'), 'w', encoding='utf-8') as f:
        f.write('/* Généré par outils/atlas.py : ne pas modifier à la main. Images : GothicVania, Luis Zuno (@ansimuz), domaine public. */\n')
        f.write('window.G = window.G || {};\nG.ATLAS_DONNEES = ' + json.dumps({'hd': HD, 'echelles': ECHELLES, 'anims': anims}, separators=(',', ':')) + ';\n')
    print('atlas : %d images, planche %d × %d' % (len(morceaux), L, H))


if __name__ == '__main__':
    main()
