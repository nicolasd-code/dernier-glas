#!/usr/bin/env python3
"""
Le Dernier Glas : fabrique l'atlas des sprites dessinés (lot 12) à partir des planches GothicVania de Luis Zuno
(@ansimuz), domaine public (voir docs/ASSETS.md).

    python3 outils/atlas.py <dossier des packs décompressés>

Le dossier contient les archives d'OpenGameArt décompressées, chacune dans son sous-dossier (noms d'origine) :
  _gothicvania_patreon_collection/, gothicvania-cemetery-files_1/, gothicvania-town-files/,
  gothicvania_church_files/, gothicvania_swamp_files/
et (lot 24) ars-notoria/ : spritesheets.zip de « Bosses and monsters spritesheets (Ars Notoria) » (Balmer, d'après
Stephen Challener / Redshrike, CC-BY 3.0), décompressé tel quel (ars-notoria/spritesheets/...)
et (lot 16) les packs itch.io de LuizMelo, CC0, décompressés tels quels : Huntress/, Hero Knight/, Fantasy Warrior/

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
# Lot 16 : trois packs de LuizMelo (itch.io, CC0), décompressés dans le même dossier
HU = 'Huntress/Sprites/'          # la Saignée
HK = 'Hero Knight/Sprites/'       # le Pénitent
FW = 'Fantasy Warrior/Sprites/'   # la Fossoyeuse

# Recolorations : (teinte de départ min, max en degrés) -> teinte d'arrivée, facteur de saturation, de luminosité
SAIGNEE = [((35, 120), 352, 1.25, 0.8)]                    # capuche et tunique olive -> pourpre de saignée
NOYE = [((60, 160), 185, 0.6, 0.8)]                         # vert -> bleu-gris de noyé
NOYE_FEU = [((170, 220), 350, 1.0, 1.0)]                    # crinière bleue -> flammes de sang (le Fleuve Pourpre)
# Lot 16 : les crânes volants sortaient de l'ombre comme sous un projecteur. Os -> brun sang, plus sombres
CRANE_SOMBRE = [((0, 360), 356, 1.5, 0.5, 'os')]     # corbeau : os rouge sang
CRANE2_SOMBRE = [((0, 360), 322, 1.4, 0.48, 'os')]   # harpie : lie-de-vin
# Lot 24 : l'Agonisant (Andromalius, d'Ars Notoria : chair verte -> chair à vif) ; ses tentacules et colonnes (violet
# -> sang)
CHAIR = [((50, 170), 352, 0.95, 1.05)]
SANG = [((200, 360), 352, 1.1, 0.8)]
AN = 'ars-notoria/spritesheets/'  # Bosses and monsters spritesheets (Ars Notoria), Balmer d'après Redshrike, CC-BY 3.0

# nom : (fichier ou liste de fichiers, nombre d'images (planche) ou None (une image par fichier), tourné vers la gauche ?, recoloration)
ANIMS = {
    # Le chasseur à la faux (Chasseur)
    **{'ch.' + a: ([C + 'hero/hero-%s/hero-%s%s.png' % (a, a, '' if n == 1 else '-%d' % i) for i in range(1, n + 1)], None, False, None)
       for a, n in (('idle', 4), ('run', 6), ('jump', 4), ('attack', 5), ('crouch', 1), ('hurt', 1))},
    # Lot 16 : la Saignée (Huntress), le Pénitent (Hero Knight), la Fossoyeuse (Fantasy Warrior), de LuizMelo, CC0
    **{'sa.' + a: (HU + f + '.png', n, False, SAIGNEE)
       for a, f, n in (('repos', 'Idle', 8), ('course', 'Run', 8), ('saut', 'Jump', 2), ('chute', 'Fall', 2), ('coup1', 'Attack1', 5),
                       ('coup2', 'Attack2', 5), ('coup3', 'Attack3', 7), ('blesse', 'Take hit', 3), ('genou', 'Death', 8))},
    **{'pe.' + a: (HK + f + '.png', n, False, None)
       for a, f, n in (('repos', 'Idle', 11), ('course', 'Run', 8), ('saut', 'Jump', 3), ('chute', 'Fall', 3), ('coup1', 'Attack1', 7),
                       ('coup2', 'Attack2', 7), ('blesse', 'Take Hit', 4), ('genou', 'Death', 11))},
    **{'fo.' + a: (FW + f + '.png', n, False, None)
       for a, f, n in (('repos', 'Idle', 10), ('course', 'Run', 8), ('saut', 'Jump', 3), ('chute', 'Fall', 3), ('coup1', 'Attack1', 7),
                       ('coup2', 'Attack2', 7), ('coup3', 'Attack3', 8), ('blesse', 'Take hit', 3), ('genou', 'Death', 7))},
    # Ennemis
    'ville.chapeau': (V + 'hat-man-walk.png', 6, False, None),  # les villageois regardent à droite (lot 16 : ils marchaient à reculons)
    'ville.chapeauRepos': (V + 'hat-man-idle.png', 4, False, None),
    'ville.barbu': (V + 'bearded-walk.png', 6, False, None),
    'ville.barbuRepos': (V + 'bearded-idle.png', 5, False, None),
    'ville.vieux': (V + 'oldman-walk.png', 12, False, None),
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
    'crane': (P + 'Fire-Skull-Files/PNG/fire-skull-no-fire.png', 4, True, CRANE_SOMBRE),
    'crane2': (P + 'Fire-Skull-Files/PNG/fire-skull-no-fire.png', 4, True, CRANE2_SOMBRE),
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
    # Lot 24 : les deux derniers boss dessinés à la main reçoivent un vrai sprite (planches en grille : (colonnes,
    # rangées, première image, nombre))
    'aldric.1': (AN + 'mage-1-85x94.png', (4, 2, 0, 8), False, None),     # Aldric, phase 1 : la robe qui flotte
    'aldric.2': (AN + 'mage-2-122x110.png', (4, 2, 0, 8), False, None),   # phase 2 : il incante
    'aldric.3': (AN + 'mage-3-87x110.png', (4, 2, 0, 8), False, None),    # phase 3 : il devient ronces
    'dieu.repos': (AN + 'andromalius-57x88.png', (8, 3, 0, 16), True, CHAIR),
    'dieu.face': (AN + 'andromalius-57x88.png', (8, 3, 16, 8), False, CHAIR),
    'tentacule.monte': (AN + 'tentacles-25x90.png', (8, 3, 8, 8), False, SANG),
    'tentacule.ondule': (AN + 'tentacles-25x90.png', (8, 3, 16, 8), False, SANG),
    'colonne.monte': (AN + 'acid2-14x67.png', (8, 3, 0, 8), False, SANG),
    'colonne.tient': (AN + 'acid2-14x67.png', (8, 3, 8, 8), False, SANG),
}
# Échelle propre (pixels d'image par unité de jeu) quand elle n'est pas HD : la Veuve, petite planche, est dessinée
# en gros pixels pour tenir son rôle de gardienne
ECHELLES = {'veuve': 1,
            # lot 24 : Aldric et le dieu de chair, ramenés à la taille de leur boîte (le gigantisme fait le reste)
            'aldric.1': 2.4, 'aldric.2': 2.4, 'aldric.3': 2.4, 'dieu.repos': 1.6, 'dieu.face': 1.6,
            'tentacule.monte': 1.6, 'tentacule.ondule': 1.6, 'colonne.monte': 1.2, 'colonne.tient': 1.2}
# Animations réduites de moitié avant d'entrer dans l'atlas (formes simples, trop grandes pour leur rôle)
REDUITES = {'crane', 'crane2'}
# Animations en l'air : le point d'appui suit le bas de chaque image (pas de sol commun)
EN_L_AIR = {'ch.jump', 'sa.saut', 'sa.chute', 'pe.saut', 'pe.chute', 'fo.saut', 'fo.chute',
            'crane', 'crane2', 'spectre', 'spectre.cri', 'fantome', 'bouc.boule', 'demon.repos', 'demon.attaque',
            'demon.souffle', 'ange.repos', 'ange.attaque', 'veuve', 'dieu.repos', 'dieu.face'}

# Héros des packs LuizMelo : toutes les planches d'un même personnage partagent le même cadre, donc le même point
# d'appui (celui du repos) : sans ça le héros glisse d'un pixel ou deux à chaque changement de pose. Les coups, joués
# comme images fixes, gardent ce sol mais se centrent chacun sur leurs jambes (le chevalier avance d'un pas en frappant)
ANCRES = {'sa.': 'sa.repos', 'pe.': 'pe.repos', 'fo.': 'fo.repos'}
# Les coups de ces planches portent leurs propres traînées (croissants blancs, éclairs cyan) : le jeu dessine déjà
# les siennes. On retire ces couleurs, puis les miettes détachées du corps.
NETTOYER = {'sa.': [], 'pe.': [], 'fo.': [(45, 255, 243)]}


def nettoyer(im, couleurs):
    """Retire les couleurs données puis les îlots de moins de 25 pixels détachés du corps (étincelles, traînées)."""
    im = im.copy()
    px = im.load()
    W, H = im.size
    if couleurs:
        for y in range(H):
            for x in range(W):
                if px[x, y][3] and px[x, y][:3] in couleurs:
                    px[x, y] = (0, 0, 0, 0)
    vu = set()
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0 or (x, y) in vu:
                continue
            ile, pile = [], [(x, y)]
            vu.add((x, y))
            while pile:
                a, b = pile.pop()
                ile.append((a, b))
                for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1), (a + 1, b + 1), (a - 1, b - 1), (a + 1, b - 1), (a - 1, b + 1)):
                    if 0 <= c < W and 0 <= d < H and (c, d) not in vu and px[c, d][3]:
                        vu.add((c, d))
                        pile.append((c, d))
            if len(ile) < 25:
                for a, b in ile:
                    px[a, b] = (0, 0, 0, 0)
    return im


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
            deg = h * 360
            for (lo, hi), vers, ks, kv, *mode in regles:
                if mode:  # 'os' : tout le sprite, gris compris, prend une teinte de sang et s'assombrit
                    s2 = max(s, 0.35) * ks
                    r2, g2, b2 = colorsys.hsv_to_rgb((vers % 360) / 360, min(1, s2), min(1, v * kv))
                    px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
                    break
                if s < 0.18:
                    break
                if lo <= deg < hi:
                    r2, g2, b2 = colorsys.hsv_to_rgb((vers % 360) / 360, min(1, s * ks), min(1, v * kv))
                    px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
                    break
    return im


def images(src, n, racine):
    if isinstance(src, list):
        return [Image.open(os.path.join(racine, f)).convert('RGBA') for f in src]
    im = Image.open(os.path.join(racine, src)).convert('RGBA')
    if isinstance(n, tuple):  # planche en grille, lue rangée par rangée
        cols, rangs, debut, nb = n
        fw, fh = im.width // cols, im.height // rangs
        return [im.crop(((k % cols) * fw, (k // cols) * fh, (k % cols + 1) * fw, (k // cols + 1) * fh)) for k in range(debut, debut + nb)]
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
    jeux = {}
    for nom, (src, n, gauche, rec) in ANIMS.items():
        fr = images(src, n, racine)
        if gauche:
            fr = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in fr]
        fr = [recolorer(f, rec) for f in fr]
        pre = nom.split('.')[0] + '.'
        if pre in NETTOYER:
            fr = [nettoyer(f, NETTOYER[pre]) for f in fr]
        if nom in REDUITES:
            fr = [reduire(f) for f in fr]
        jeux[nom] = fr
    for nom, fr in jeux.items():
        ref = ANCRES.get(nom.split('.')[0] + '.')
        ax, ay = appui(jeux[ref] if ref else fr)
        for i, f in enumerate(fr):
            b = f.getbbox() or (0, 0, 1, 1)
            if ref and '.coup' in nom:  # un coup sert d'image fixe : le corps reste centré sur le héros
                ax = appui([f])[0]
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
        f.write('/* Généré par outils/atlas.py : ne pas modifier à la main. Images : GothicVania, Luis Zuno (@ansimuz), domaine public ; Huntress, Hero Knight, Fantasy Warrior, LuizMelo, CC0. */\n')
        f.write('window.G = window.G || {};\nG.ATLAS_DONNEES = ' + json.dumps({'hd': HD, 'echelles': ECHELLES, 'anims': anims}, separators=(',', ':')) + ';\n')
    print('atlas : %d images, planche %d × %d' % (len(morceaux), L, H))


if __name__ == '__main__':
    main()
