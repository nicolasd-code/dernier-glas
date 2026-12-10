# Sprites libres de droits et gratuits

Depuis la version 3.1.0, le héros et la plupart des ennemis utilisent les planches **GothicVania** de Luis Zuno
(domaine public), voir « Utilisés dans le jeu » plus bas. Les gardiens, les décors et les effets restent dessinés en
code (`js/sprites.js`), et le jeu retombe sur les sprites procéduraux si l'image manque ou si le réglage
**Sprites dessinés** est coupé. Cette page recense aussi d'autres planches **gratuites** repérées.

> **Toujours relire la licence sur la page avant de télécharger.** Les auteurs changent parfois leurs conditions, et
> « gratuit » ne veut pas toujours dire « libre ». Les indications ci-dessous sont celles affichées lors de la
> recherche (décembre 2026). Garder une copie de la page de licence avec les fichiers.

Légende : **CC0 / domaine public** = aucune obligation (le crédit reste une politesse) ; **à vérifier** = gratuit mais
la licence n'était pas claire.

## Le plus cohérent avec le jeu (gothique, pixel art, plateforme)

| Pack | Contenu | Licence | Lien |
|------|---------|---------|------|
| GothicVania Patreon Collection (ansimuz) | 13 mini-collections gothiques : héros, monstres, décors | CC0 (sur OpenGameArt) | [OpenGameArt](https://opengameart.org/content/gothicvania-patreons-collection) |
| GothicVania Town (ansimuz) | bourg gothique (décor, personnages), parfait pour le cercle 1 | domaine public, crédit facultatif | [OpenGameArt](https://opengameart.org/content/gothicvania-town) |
| GothicVania Cemetery (ansimuz) | cimetière, morts-vivants, pour les Ossuaires | CC0 sur OpenGameArt ; usage commercial permis sur itch.io (les versions payantes ne se redistribuent pas) | [itch.io](https://ansimuz.itch.io/gothicvania-cemetery) |
| GothicVania Swamp (ansimuz) | marais, pour le Fleuve Pourpre | à vérifier | [OpenGameArt](https://opengameart.org/content/gotthicvania-swamp) |
| GothicVania Church Pack (ansimuz) | église, pour la Cathédrale | à vérifier (la musique demande un crédit) | [itch.io](https://ansimuz.itch.io/gothicvania-church-pack) |

## Héros

| Pack | Contenu | Licence | Lien |
|------|---------|---------|------|
| Pixel Knight 32×32 (PolygonDan) | chevalier, fichiers Aseprite, sans animation | CC0 | [OpenGameArt](https://opengameart.org/content/pixel-knight-32x32) |
| Mini Knight | petit chevalier animé | indiqué domaine public / CC0 (relire la page) | [OpenGameArt](https://opengameart.org/content/mini-knight) |
| Knight spritesheet (marqueeplier) | chevalier, dont une version sombre `dark_knight.png` | à vérifier | [OpenGameArt](https://opengameart.org/content/knight-spritesheet) |
| The Knight free sprite | chevalier animé | à vérifier | [OpenGameArt](https://opengameart.org/content/the-knight-free-sprite) |

## Monstres

| Pack | Contenu | Licence | Lien |
|------|---------|---------|------|
| Pixel Monsters Enemies Asset Pack (elesrech) | ennemis de plateforme (pack encore en développement) | CC0 | [itch.io](https://elesrech.itch.io/pixel-monsters-enemies-asset-pack) |
| 2D Enemy Characters Pack 20×20 | petits ennemis de plateforme | CC0 | [OpenGameArt](https://opengameart.org/content/2d-enemy-characters-pack-20x20) |
| CC0 2D Platform Creatures & Characters | créatures et personnages | CC0 | [OpenGameArt](https://opengameart.org/content/cc0-2d-platform-creatures-characters) |
| Monster Pack FREE (Empty Shells) | 5 monstres + variantes de couleur, horreur / dark fantasy | à vérifier | [itch.io](https://empty-shells.itch.io/monster-pack-free) |
| Monsters Creatures Fantasy (Luiz Melo) | squelette, gobelin, champignon, œil volant, très bien animés | gratuit, à vérifier pour la redistribution | [itch.io](https://luizmelo.itch.io/monsters-creatures-fantasy) |
| Collection « CC0 sprites » (itch.io) | liste de packs CC0 | selon chaque pack | [itch.io](https://itch.io/c/2702955/cc0-sprites) |

**Écartés** : le *Pixel Monsters Mega Pack* (blacis) est indiqué CC0 mais contient des éléments générés par IA ;
le *Gothic Enemies Pack* (Toy Master) est payant.

## Comment les intégrer (fait au lot 12)

1. **Une famille à la fois** : remplacer tous les ennemis d'un cercle, ou le héros entier, jamais un sprite isolé
   (sinon les styles se mélangent).
2. **Même échelle** : les planches GothicVania (héros de 40 à 50 px) sont affichées à **demi-taille dans un rendu
   deux fois plus fin** (le jeu dessine en 2× : 20 unités de monde, tout le détail conservé). Les réduire de moitié
   les rendait illisibles. Ne jamais agrandir avec lissage.
3. **Même palette** : recolorer la planche avec les rampes de `js/pixel.js` (`G.Pixel.variante` le fait déjà pour les
   sprites procéduraux ; le chargeur d'atlas fera la même chose sur une image).
4. **Chargeur avec repli** : `outils/atlas.py` assemble les planches en un seul atlas (`assets/sprites.png` +
   `js/atlas-donnees.js`) ; `js/atlas.js` le charge et produit les mêmes objets que `G.Pixel.construire`. Si l'image
   manque, le sprite procédural reste : le jeu marche toujours, même sans les images.
5. **Créditer** ici, dans une section « Utilisés dans le jeu », avec l'auteur, la licence et le lien, même pour du CC0.

## Utilisés dans le jeu

Toutes les images de `assets/sprites.png` viennent des packs **GothicVania** de **Luis Zuno (@ansimuz)**. Licence
des fichiers : *« Public domain and free to use on whatever you want, personal or commercial. Credit is not required
but appreciated. »* Le texte est recopié dans [`assets/LICENCE-sprites.txt`](../assets/LICENCE-sprites.txt).
Merci à lui : [patreon.com/ansimuz](https://www.patreon.com/ansimuz), [pixelgameart.org](http://www.pixelgameart.org).

| Pack | Pris dans le pack | Devient dans le jeu |
|------|-------------------|---------------------|
| [GothicVania Patreon Collection](https://opengameart.org/content/gothicvania-patreons-collection) | Gothic Hero, Hell Hound, Ghost, Fire Skull (et Hell Beast, dans l'atlas mais pas encore utilisé) | le Pénitent ; la Bête (le chien), la Pleureuse (le spectre), le Corbeau et la Harpie (le crâne, recoloré cendre) |
| [GothicVania Cemetery](https://opengameart.org/content/gothicvania-cemetery-pack) | héros du cimetière | le Chasseur ; la Fossoyeuse (recolorée terre) |
| [GothicVania Church](https://ansimuz.itch.io/gothicvania-church-pack) | moine joueur, goule brûlante, sorcier | la Saignée (recolorée sang) ; le Damné ; le Porte-Cloche |
| [GothicVania Town](https://opengameart.org/content/gothicvania-town) | homme au chapeau, barbu, vieillard | le Fiévreux, le Porte-Torche, le Pèlerin |
| [GothicVania Swamp](https://opengameart.org/content/gotthicvania-swamp) | Thing, Ghost, Spider | le Noyé (recoloré), l'Ombre, la Gargouille |

**Non utilisé** : la musique des packs (Pascal Belisle) demande un crédit ; le jeu garde ses sons synthétisés.
**Pour reconstruire l'atlas** : télécharger les cinq packs, les dézipper dans un dossier, puis
`python3 outils/atlas.py <dossier>`.
