# Plan de développement : Le Dernier Glas

Ce document dit **pourquoi** le jeu est fait comme il est, **comment** on le fait évoluer, et **ce qui reste à faire**.
Il est écrit pour l'équipe (même si l'équipe, c'est une personne) et se met à jour à chaque lot.

---

## 1. Vision

**Une phrase** : un action-plateforme gothique où l'on descend les sept cercles d'une ville damnée, en devenant
peu à peu ce que l'on chasse.

### Les piliers (toute idée doit en servir au moins un, et n'en trahir aucun)

1. **Nervosité** : le contrôle répond tout de suite, le combat se joue en mouvement (ruée qui se recharge au contact,
   saut mural, soin en tuant). On ne recule pas, on traverse.
2. **Le poids du sang** : chaque coup se voit, s'entend et se sent (arrêt sur image, secousse, sang qui reste collé
   au décor). La violence a une conséquence visible, et une conséquence narrative.
3. **La descente** : chaque cercle est plus bas, plus sombre, plus étouffant. La structure (Dante) porte le récit.
4. **La tentation** : la progression du joueur (communier, devenir plus fort grâce au sang) *est* le péché de l'Ordre.
   Le système RPG raconte l'histoire.

### Ce que le jeu n'est pas

Pas un *Souls-like* punitif (les morts coûtent peu, l'Envers donne une seconde chance), pas un *roguelike* (le monde
est généré à partir d'une graine mais la progression reste), pas une histoire racontée par des pavés de texte (le récit
est dans le décor, les stèles, les témoins et les répliques courtes).

---

## 2. Méthode

### MDA : on conçoit à l'envers

On part de l'**émotion** voulue (Aesthetics), on en déduit le **comportement** du joueur (Dynamics), puis les
**règles** (Mechanics). Exemple concret pour le bain de sang :

| Émotion | Dynamique | Mécanique |
|---------|-----------|-----------|
| Frénésie, ivresse du combat | le joueur fonce dans la mêlée au lieu de reculer | tuer à moins de 56 px soigne |
| Fierté, maîtrise | il varie ses attaques | style D → SSS, la répétition s'use |
| Angoisse qui monte | il ralentit, tend l'oreille | moins de lumière à chaque rangée, musique qui s'emballe |
| Répit | il respire, lit, réfléchit | zones calmes : aucun ennemi, sauvegarde, autel |

### La boucle principale (core loop) et ses boucles secondaires

```
  combattre (secondes) --> récolter des échos --> communier à l'autel (minutes) --> devenir plus fort
        ^                                                                                  |
        +-------------------- descendre un cercle (dizaines de minutes) <------------------+
```

Chaque boucle a sa récompense : le **juice** à la seconde, le **rang** à la minute, la **relique** et le **cercle
suivant** à la dizaine de minutes, la **fin** au bout.

### Rythme : tension et relâchement

Chaque rangée d'un cercle suit le même schéma : **zone calme → exploration et combats → pièce à mécanique (récit,
énigme ou piège) → puits vers la rangée suivante**. Le cercle se termine par l'épreuve (arène ou gardien). C'est la
courbe d'intérêt classique : la tension monte par paliers, retombe dans les sanctuaires, culmine au gardien.

### Lots verticaux

On ne développe pas « tout le moteur, puis tout le contenu ». Chaque lot est une **tranche verticale** jouable :
conçue, codée, testée, documentée, commitée. Le jeu reste jouable entre deux lots. Un lot a :

- un **objectif de design** (quel pilier il sert, quelle émotion),
- un **périmètre** (ce qui est dedans, et surtout ce qui n'y est pas),
- des **risques** identifiés avant de commencer,
- une **définition de « fini »** commune (ci-dessous).

### Définition de « fini » (pour chaque lot)

- [ ] `node outils/verifier-niveaux.js` passe.
- [ ] `node outils/fumee.js 1,4,7` passe pour les quatre classes (aucune erreur JavaScript).
- [ ] `node outils/essai-elements.js` passe (systèmes v2).
- [ ] Vérifié à l'œil sur capture (le rendu, pas seulement la logique).
- [ ] Réglable si ça touche au confort (secousses, flashs, sang, difficulté de saut).
- [ ] Les nouvelles données ont leur commentaire « comment en ajouter ».
- [ ] La sauvegarde reste compatible (sinon : `VERSION_SAUVE` + migration).
- [ ] README et CHANGELOG à jour, commit avec un message qui dit le *pourquoi*.

### Playtest et itération

Les tests automatiques vérifient que **ça marche**, seuls des joueurs disent si **c'est bien**. Après chaque lot :
une session de 20 minutes, sans aide, en notant (1) où le joueur meurt, (2) où il hésite, (3) ce qu'il dit à voix
haute. Les chiffres d'équilibrage sont tous regroupés en tête de fichier ou dans les tables (`CLASSES`, `DEFS`,
`ATTRIBUTS`, `ACTIONS`, `AIDE_SAUT`) pour être changés sans toucher à la logique.

### Le développeur responsable

- **Anticiper le changement** : tables de données plutôt que `if` en cascade, un seul point de vérité par règle
  (`G.Joueur.puissance` pour tous les dégâts du héros, `G.Reglages.sang()` pour toute la quantité de sang).
- **Isoler** : un module par système, une interface courte et commentée en tête de fichier.
- **Ne jamais casser une sauvegarde** : format versionné, migration testée.
- **Mesurer avant d'optimiser** : particules en tableaux typés, ennemis hors écran figés, rendu en basse résolution
  agrandi ; le reste est simple tant que ça tient 60 images/s sur un téléphone moyen.
- **Accessibilité dès la conception**, pas en fin de projet.

---

## 3. Lots réalisés (version 2.0.0)

| Lot | Objectif de design | Contenu | Risque principal, et parade |
|-----|--------------------|---------|-----------------------------|
| **0. Import** | partir d'une base saine | artefact v1 importé tel quel, premier commit | régression invisible : on garde l'état d'origine dans l'historique |
| **1. Confort** | *Nervosité* : le jeu pardonne ce que le joueur croit avoir fait | onglet Paramètres, touches remappables (2 par action), coyote time, mémoire du saut, coyote mural, réglages audio et accessibilité | réglages éparpillés : un seul magasin validé (`G.Reglages`) avec écouteurs |
| **2. Descente** | *La descente* : Dante, la spirale vers le bas | 7 cercles au lieu de 4, chacun en 3 rangées en zigzag reliées par des puits ; 3 nouveaux décors, 3 nouveaux ennemis (variantes recolorées) ; outils de validation et de carte | niveaux impraticables : validateur de morceaux + carte rendue + test de fumée sur chaque cercle |
| **3. Repos et progression** | *La tentation* : devenir fort par le sang | zones calmes, sauvegarde v2 avec migration, RPG (4 attributs, 12 talents), écran d'autel, évolution visuelle (couleur, aura, yeux, couronne) | sauvegardes v1 perdues : migration testée automatiquement |
| **4. Le monde raconte** | *Le poids du sang* et *la descente* par le récit | stèles, témoins, sanctuaires, pièges (flammes, broyeurs, pics), énigme des clochettes, bulles de texte, lore relié au système de progression | texte illisible sur téléphone : bulles en HTML, contraintes à l'écran |
| **5. Juice** | *Nervosité* et *poids du sang*, inspiration *Ultrakill* | sang réglable (lambeaux, flaques, éclaboussures d'écran), impact frames, bain de sang, rang de style D → SSS | photosensibilité : tout est coupé avec le réglage « flashs » |
| **6. Mise en scène et variété** | rejouabilité, moments forts | cinématiques des gardiens (zoom, caméra entre les personnages, bandes noires, chorégraphie), 4ᵉ classe : la Fossoyeuse | cinématiques qui agacent : une fois par arène, toujours passables, désactivables |

---

## 4. Lots suivants (proposés)

Priorités selon l'impact sur l'expérience et le risque. Chaque lot reste une tranche jouable.

### Lot 7 : sprites externes (optionnel, sans casser le style procédural)

- **But** : permettre de remplacer un sprite procédural par une planche d'images libre de droits (voir
  [docs/ASSETS.md](docs/ASSETS.md)) sans toucher au code de jeu.
- **Comment** : un chargeur d'atlas (`js/atlas.js`) qui lit un fichier JSON (nom de l'animation → cases de la
  planche) et produit les mêmes objets que `G.Pixel.construire` (`{d, g, w, h, ax}`). Si l'image manque ou échoue,
  on garde le sprite procédural (**repli** automatique) : le jeu ne casse jamais.
- **Risque** : mélange de styles (tailles de pixel, palettes). Parade : recolorer les planches avec les rampes de
  `pixel.js` à l'import, ne remplacer qu'une famille entière à la fois (tous les ennemis d'un cercle).
- **Fini quand** : un ennemi complet remplacé par une planche CC0, avec crédit dans `docs/ASSETS.md`.

### Lot 8 : gardiens des cercles 3 à 6

- Aujourd'hui, seuls les cercles 2 et 7 ont un gardien ; les autres finissent par une épreuve à vagues.
- Un gardien par péché (l'Avare des Ossuaires, le Batelier du Fleuve, l'Hérésiarque de Dis, la Pendue du Bois),
  chacun avec deux phases et une cinématique (il suffit d'écrire ses répliques dans `R.cinematiques`).
- Méthode : prototype en boîte grise (rectangles), réglage des télégraphes d'attaque, puis habillage.

### Lot 9 : équilibrage et difficulté

- Télémétrie locale (morts par cercle, temps par rangée, rang moyen) affichée dans les Chroniques, exportable.
- Mode « Chasse facile » (dégâts reçus ×0,6) et « Nuit sans fin » (après la fin, rejouer avec les ennemis du cercle 7
  partout), réglés par `jeu.difficulte` qui existe déjà.

### Lot 10 : manette et finitions

- Manette (API Gamepad) branchée sur la même table d'actions que le clavier.
- Écran de fin enrichi : rang de style moyen, titre RPG final, comparaison avec les meilleures nuits.
- Traduction anglaise : tous les textes sont déjà regroupés dans `recit.js` et `recit-v2.js`.

### Lot 11 : performance et diffusion

- Mesure sur téléphone d'entrée de gamme ; mise en cache des images de morceaux hors écran.
- Application web installable (manifeste, service worker) pour jouer hors ligne.

---

## 5. Risques transverses

| Risque | Probabilité | Impact | Parade |
|--------|-------------|--------|--------|
| Le projet grossit sans test | moyenne | fort | définition de « fini », trois outils de test, captures |
| Sauvegarde incompatible | faible | fort | `VERSION_SAUVE` + `migrer()` + essai automatisé |
| Trop d'effets (lisibilité, nausée, épilepsie) | moyenne | fort | tout est réglable, valeurs par défaut sobres sur les flashs |
| Style graphique hétérogène avec des sprites externes | forte | moyen | lot 7 avec repli procédural et recoloration |
| Équilibrage des 4 classes | forte | moyen | chiffres en tables, playtests par classe |
