#!/usr/bin/env python3
"""
Le Dernier Glas : fabrique les fonds dessinés des cercles (décors, lot 12 bis) à partir des planches GothicVania de
Luis Zuno (@ansimuz), domaine public (voir docs/ASSETS.md).

    python3 outils/decors.py <dossier des packs décompressés>   (le même que pour outils/atlas.py)

Produit :
  assets/fonds/<cercle>-<n>.png   les calques, recolorés et assombris pour l'ambiance du cercle
  assets/tuiles.png               les tuiles des sols : une rangée par cercle, [haut, haut, plein, plein]
  js/decors-donnees.js            G.DECORS_DONNEES = { cercle: { calques: [{ src, f, fy }], garder: [n], tuiles: rangée } }
                                  f, fy : vitesse de défilement (parallaxe) ; garder : calques procéduraux conservés
                                  par-dessus (silhouettes proches)

Les fonds sont dessinés à un pixel d'image par pixel de jeu : plus grossiers que les personnages (deux fois plus fins),
ce qui les repousse dans le lointain. La Gorge du Dieu (cercle 7) garde son fond fait en code : rien ne lui ressemble.
Il faut Pillow (pip install pillow).
"""
import colorsys
import json
import os
import sys

from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = '_gothicvania_patreon_collection/ gothicvania patreon collection/'
C = 'gothicvania-cemetery-files_1/gothicvania-cemetery-files/PNG/Environment/'
V = 'gothicvania-town-files/GothicVania-town-files/PNG/environment/layers/'
E = 'gothicvania_church_files/gothicvania church files/ENVIRONMENT/'
M = 'gothicvania_swamp_files/Gothicvania Swamp files/Evironment/'
N = P + 'night-town-background-files/layers/'

# Recoloration d'un calque : teinte cible (degrés) et force (0 : garder, 1 : remplacer), saturation, luminosité,
# et en option un voile (couleur, part) qui teinte aussi les gris et les blancs (vitraux trop clairs)
CERCLES = {
    1: {'calques': [(V + 'background.png', 0.08, 0.08, (355, 0.35, 0.9, 0.55)),
                    (V + 'middleground.png', 0.3, 0.3, (350, 0.3, 0.85, 0.5))], 'garder': [2]},
    2: {'calques': [(E + 'backgrounds.png', 0.25, 0.2, (285, 0.4, 0.9, 0.5))], 'garder': [2]},
    3: {'calques': [(C + 'background.png', 0.04, 0.05, (150, 0.85, 0.6, 0.55)),
                    (C + 'mountains.png', 0.15, 0.15, (150, 0.8, 0.5, 0.45)),
                    (C + 'graveyard.png', 0.35, 0.3, (140, 0.6, 0.6, 0.5))], 'garder': [2]},
    4: {'calques': [(M + 'background.png', 0.03, 0.05, (345, 0.9, 0.8, 0.5)),
                    (M + 'mid-layer-01.png', 0.2, 0.2, (340, 0.85, 0.8, 0.45)),
                    (M + 'mid-layer-02.png', 0.4, 0.35, (350, 0.85, 0.8, 0.5))], 'garder': [2]},
    5: {'calques': [(P + 'Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-background.png', 0.2, 0.2, (18, 0.85, 0.9, 0.5, ('#4a1406', 0.5)))], 'garder': [2]},
    6: {'calques': [(N + 'night-town-background-sky.png', 0.0, 0.0, (160, 0.5, 0.4, 0.6)),
                    (N + 'night-town-background-mountains.png', 0.05, 0.05, (160, 0.5, 0.4, 0.55)),
                    (M + 'trees.png', 0.3, 0.3, (90, 0.6, 0.35, 0.45))], 'garder': [2]},
}


# Tuiles des sols (16 × 16, pixels de jeu) : 'haut' porte la surface sur sa première ligne, 'plein' est la matière
# juste en dessous. (fichier, x, y) en pixels de la planche ; deux variantes de chaque, choisies au hasard par case.
VS = V + 'sliced-tileset/'
CT = C + 'tileset.png'
TUILES = {
    1: {'haut': [(VS + 'ground.png', 0, 8), (VS + 'ground-b.png', 0, 8)], 'plein': [(VS + 'ground.png', 0, 26), (VS + 'ground-b.png', 0, 28)],
        'regle': (355, 0.3, 0.9, 0.75)},
    2: {'haut': [(E + 'tileset.png', 16, 160), (E + 'tileset.png', 80, 160)], 'plein': [(E + 'tileset.png', 112, 104), (E + 'tileset.png', 128, 120)],
        'regle': (285, 0.3, 0.8, 0.58)},
    3: {'haut': [(CT, 80, 72), (CT, 96, 72)], 'plein': [(CT, 80, 80), (CT, 96, 80)], 'regle': (150, 0.5, 0.55, 0.62)},
    4: {'haut': [(M + 'tileset.png', 48, 4), (M + 'tileset.png', 64, 4)], 'plein': [(M + 'tileset.png', 144, 16), (M + 'tileset.png', 160, 20)],
        'regle': (345, 0.85, 0.8, 0.65)},
    5: {'haut': [(P + 'Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-tileset.png', 64, 84), (P + 'Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-tileset.png', 80, 84)],
        'plein': [(P + 'Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-tileset.png', 320, 192), (P + 'Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-tileset.png', 336, 192)],
        'regle': (15, 0.8, 0.3, 0.75)},
    6: {'haut': [(CT, 112, 72), (CT, 32, 72)], 'plein': [(CT, 16, 80), (CT, 112, 80)], 'regle': (90, 0.5, 0.35, 0.65)},
}


def aligner(im, x, y):
    """Remonte ou descend la découpe d'une tuile de surface jusqu'à la première ligne presque pleine."""
    a = im.split()[3]
    for yy in range(max(0, y - 6), min(im.height - 16, y + 12)):
        if sum(1 for i in range(16) if a.getpixel((x + i, yy)) > 0) >= 14:
            return yy
    return y


def recolorer(im, regle):
    teinte, force, ks, kv = regle[:4]
    voile = regle[4] if len(regle) > 4 else None
    vc = tuple(int(voile[0][i:i + 2], 16) for i in (1, 3, 5)) if voile else None
    im = im.copy()
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if teinte is not None:
                d = ((teinte / 360 - h + 0.5) % 1) - 0.5  # écart de teinte le plus court
                h = (h + d * force) % 1
            r2, g2, b2 = colorsys.hsv_to_rgb(h, min(1, s * ks), min(1, v * kv))
            r2, g2, b2 = r2 * 255, g2 * 255, b2 * 255
            if vc:
                k = voile[1]
                r2, g2, b2 = r2 + (vc[0] - r2) * k, g2 + (vc[1] - g2) * k, b2 + (vc[2] - b2) * k
            px[x, y] = (round(r2), round(g2), round(b2), a)
    return im


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    racine = sys.argv[1]
    dossier = os.path.join(RACINE, 'assets', 'fonds')
    os.makedirs(dossier, exist_ok=True)
    donnees = {}
    for cercle, d in CERCLES.items():
        calques = []
        for n, (src, f, fy, regle) in enumerate(d['calques']):
            im = recolorer(Image.open(os.path.join(racine, src)).convert('RGBA'), regle)
            nom = '%d-%d.png' % (cercle, n)
            im.save(os.path.join(dossier, nom), optimize=True)
            calques.append({'src': 'assets/fonds/' + nom, 'f': f, 'fy': fy})
        donnees[cercle] = {'calques': calques, 'garder': d['garder']}
        print('cercle %d : %d calques' % (cercle, len(calques)))
    # planche des tuiles : une rangée par cercle, [haut0, haut1, plein0, plein1]
    planche = Image.new('RGBA', (16 * 4, 16 * len(TUILES)), (0, 0, 0, 0))
    for r, (cercle, t) in enumerate(sorted(TUILES.items())):
        for i, (src, x, y) in enumerate(t['haut'] + t['plein']):
            im = Image.open(os.path.join(racine, src)).convert('RGBA')
            if i < len(t['haut']):
                y = aligner(im, x, y)
            tu = im.crop((x, y, x + 16, y + 16))
            planche.alpha_composite(recolorer(tu, t['regle']), (i * 16, r * 16))
        donnees[cercle]['tuiles'] = r
    planche.save(os.path.join(RACINE, 'assets', 'tuiles.png'), optimize=True)
    with open(os.path.join(RACINE, 'js', 'decors-donnees.js'), 'w', encoding='utf-8') as fh:
        fh.write('/* Généré par outils/decors.py : ne pas modifier à la main. Images : GothicVania, Luis Zuno (@ansimuz), domaine public. */\n')
        fh.write('window.G = window.G || {};\nG.DECORS_DONNEES = ' + json.dumps(donnees, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main()
