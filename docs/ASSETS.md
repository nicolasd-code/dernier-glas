# Sprites libres de droits et gratuits

Le jeu n'utilise **aucune image externe** aujourd'hui : tous les sprites sont dessinés en code (`js/sprites.js`).
Cette page recense des planches **gratuites** repérées pour un éventuel remplacement (lot 7 du [plan](../PLAN.md)),
et explique comment les intégrer sans casser le jeu.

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

## Comment les intégrer (lot 7)

1. **Une famille à la fois** : remplacer tous les ennemis d'un cercle, ou le héros entier, jamais un sprite isolé
   (sinon les styles se mélangent).
2. **Même échelle** : le jeu affiche 192 pixels de haut ; un héros fait environ 26 px. Réduire ou choisir des planches
   de cette taille (16 à 32 px). Ne pas agrandir avec lissage.
3. **Même palette** : recolorer la planche avec les rampes de `js/pixel.js` (`G.Pixel.variante` le fait déjà pour les
   sprites procéduraux ; le chargeur d'atlas fera la même chose sur une image).
4. **Chargeur avec repli** : `js/atlas.js` (à écrire) lira `assets/<famille>.json` + `.png` et produira les mêmes
   objets que `G.Pixel.construire` (`{ d, g, w, h, ax }`). Si le fichier manque, le sprite procédural reste : le jeu
   marche toujours, même sans les images.
5. **Créditer** ici, dans une section « Utilisés dans le jeu », avec l'auteur, la licence et le lien, même pour du CC0.
