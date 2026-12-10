# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), numérotation [SemVer](https://semver.org/lang/fr/).

## [3.2.0] « Les Gardiens » : 2026-12-10

### Ajouté
- **Un gardien par cercle** (lot 13). Cinq nouveaux, deux phases chacun, une cinématique et une page de bestiaire :
  - cercle 1, **Maître Ansel, le Bouc du Bûcher** : boules de feu, bonds, charge qui l'assomme contre le mur ; en
    seconde phase, le bûcher s'allume (colonnes de feu), puis s'éteint le temps de souffler ;
  - cercle 3, **le Trésorier des Ossuaires** : vole, crache, jette des oboles qui rebondissent, plonge et reste à
    terre ; en seconde phase, il compte (chaînes au sol) et appelle des corbeaux ;
  - cercle 4, **le Destrier du Batelier** : charges qui l'assomment au mur, cabrades en ondes, sauts ; en seconde
    phase, deux charges d'affilée et une traînée de flammes ;
  - cercle 5, **Sœur Ysolde, l'Hérésiarque** : éventail de plumes, colonnes de lumière, plongeon ; en seconde phase,
    elle se téléporte et croise des rayons ;
  - cercle 6, **la Veuve à la Lanterne** : se balance au bout de sa corde, lance sa lanterne, fait tomber des nœuds
    coulants ; en seconde phase, elle lâche la corde, vole et appelle des ombres.
- **Décors dessinés** : les fonds des cercles 1 à 6 viennent des décors GothicVania (ville, église, cimetière,
  marais, château, ville de nuit), recolorés à l'ambiance de chaque cercle, avec des **tuiles** de sol et de roche
  tirées des mêmes packs. Réglage **Décors dessinés** (Jeu) pour revenir aux fonds faits en code.
- **Difficulté** (lot 14), dans Paramètres → Jeu : *Chasse facile* (coups deux fois moins lourds, monstres −20 %,
  gardiens −25 %), *Ordinaire*, *Nuit sans fin* (coups ×1,5, monstres +30 %, gardiens +25 %). Se change en pleine
  partie.
- **Ta nuit en chiffres** : temps, morts et morts face au gardien, cercle par cercle, dans les Chroniques (toutes les
  parties) et sur l'écran de fin (la partie, avec la difficulté). Rien ne quitte l'appareil.
- Outils : `outils/decors.py` (fonds et tuiles), `outils/essai-gardiens.js`, `outils/essai-difficulte.js`.

### Modifié
- `js/boss.js` devient un registre de gardiens (`G.Boss.TYPES`) ; les nouveaux vivent dans `js/gardiens.js`.
- Chaque cercle se termine par l'arène de son gardien.
- Les projectiles peuvent traverser la roche ou persister après avoir touché (colonnes, rayons, chaînes).
- La sauvegarde garde le détail par cercle (`parCercle`, facultatif : les sauvegardes 3.1 restent valides).

## [3.1.0] « Les Visages » : 2026-12-10

### Ajouté
- **Sprites dessinés** : le héros et douze ennemis utilisent les planches GothicVania de Luis Zuno (domaine public),
  assemblées en un atlas (`assets/sprites.png`) par `outils/atlas.py`. Une silhouette par classe (Pénitent, Chasseur,
  Fossoyeuse recolorée terre, Saignée recolorée sang), animations de course, saut, chute, mur, ruée, frappe, soin.
- **Rendu deux fois plus fin** : le jeu dessine à 2× ; les planches gardent tout leur détail à la taille du jeu.
- Réglage **Sprites dessinés** (Affichage) pour revenir aux sprites procéduraux ; repli automatique si l'image manque.
- **Descendre d'une planche** en maintenant *bas* (en plus de bas + saut), et une ruée vers le bas les traverse ;
  une bulle l'explique la première fois.

### Modifié
- Règles de mouvement des classes (correctif 3.0.1) : double saut et une ruée pour tous ; double ruée (Chasseur),
  grande ruée deux fois plus longue (Saignée), la ruée rend les sauts (Pénitent), triple saut et le saut rend la ruée
  (Fossoyeuse).
- Les ennemis volants et les pleureuses ne vous repèrent plus à travers les murs, et lâchent la poursuite après 2,5 s
  sans vous voir (correctif 3.0.2).
- Les gardiens, les décors et les effets restent procéduraux.

## [3.0.0] « La Ruée » : 2026-12-10

Version majeure : le combat, la vie et le format de sauvegarde changent (les sauvegardes 2.x sont migrées).
Elle répond au premier playtest (voir [PLAN.md](PLAN.md), section 4).

### Ajouté
- **La ruée est l'attaque** : zone de contact élargie (surtout en l'air), chaîne **Coupure → Revers → Estoc**,
  rebond (pogo) sur les pics et les ennemis, les boucliers arrêtent la ruée.
- **Base commune : double saut et une ruée.** Chaque classe change une règle du mouvement : double ruée (Chasseur),
  grande ruée deux fois plus longue et suspension (Saignée), la ruée rend les sauts, plus météore, ricochet et
  brise-garde (Pénitent), triple saut et le saut rend la ruée, plus piétinement (Fossoyeuse) ; une trace de ruée par
  classe.
- **Cœurs** : 5 cœurs, quarts de cœur, un coup = 1 cœur, un gros coup = 2 ; fiole = 2 cœurs ; riposte = ½ cœur.
- **Ex-voto** : 3 par cercle, sur les hauteurs ; 4 = un cœur de plus.
- **Plans de descente variés** (3 à 5 rangées, zigzag ou cascade, puits à chicanes) et **un sol par cercle**.
- **Agent explorateur** et **mode construction** (`#construction-<cercle>-<graine>`) : chaque niveau est vérifié
  jouable de bout en bout, les problèmes sont nommés par case (`V3-H7`).
- Bouton de pause **« Je suis coincé : revenir à la dernière cloche »**.
- **Manette dans les menus** (croix, A, B, Start), indicateur de connexion.
- Réglages **Frappe classique** et **Boutons tactiles** (grands par défaut).
- Outils : `explorer.js`, `essai-ruee.js`, `essai-manette.js`.

### Modifié
- Toutes les classes ont la même vitesse, les mêmes dégâts et le même nombre de cœurs.
- Le bouton Frappe devient le bouton **Art** (frappe classique en option).
- Vigueur : +1 cœur tous les 3 points. Seconde peau : 25 % d'esquive.
- Sauvegarde au format v3.

### Retiré
- Vagues de survie (arènes hors gardiens) et énigmes des clochettes (herse, reliquaires).
- Barre de vie (remplacée par les cœurs).

## [2.0.0] « Les Sept Cercles » : 2026-12-09

Version majeure : la structure du monde et le format de sauvegarde changent (les sauvegardes 1.x sont migrées).

### Ajouté
- **Paramètres** (titre et pause) : jeu, audio, commandes, accessibilité.
- **Touches remappables**, deux par action, lues par position physique (AZERTY et QWERTY).
- **Coyote time**, mémoire du saut et coyote mural, en trois niveaux d'aide.
- **Sept cercles** inspirés de Dante, chacun en trois rangées en zigzag descendant reliées par des puits ; décors du
  Fleuve Pourpre, de la Cité de Dis et du Bois des Pendus ; ennemis noyé, damné, harpie.
- **Zones calmes** (seuil et sanctuaires) : ni ennemi ni projectile, sauvegarde, musique apaisée.
- **RPG** : quatre attributs, douze talents, écran d'autel « Communier », titre de rang, évolution visuelle du héros.
- **Monde narratif** : stèles, témoins mourants, bulles de texte, inscriptions et témoins dans les Chroniques.
- **Pièges** : jets de flammes, broyeurs, pics rétractables (ils blessent aussi les ennemis).
- **Énigme** des clochettes, herse et reliquaire.
- **Sang** réglable (sobre, normal, carnage), lambeaux, flaques, éclaboussures à l'écran.
- **Impact frames** sur les combos de ruée et les coups viscéraux.
- **Bain de sang** (tuer au contact soigne) et **rang de style** D → SSS, inspirés d'*Ultrakill*.
- **Cinématiques** avant les gardiens (zoom, caméra, bandes noires, bulles, chorégraphie du premier choc).
- **La Fossoyeuse**, quatrième classe.
- Numéro de version sur l'écran titre ; README, plan de développement, bible du lore, sources de sprites libres.
- Outils : validateur de niveaux, carte des cercles, test de fumée, essai automatisé des systèmes v2.

### Modifié
- L'ancienne quatrième zone (la Gorge) devient le cercle 7.
- Tous les dégâts du héros passent par une seule fonction (`G.Joueur.puissance`).
- Sauvegarde au format v2 (point de retour, profil, énigmes, échos cumulés).

### Corrigé
- Police pixel : le « É » était tronqué et les majuscules accentuées (« ÂMES ») ne s'affichaient pas.

## [1.0.0] : version d'origine (artefact)

Quatre zones, trois classes (Chasseur, Saignée, Pénitent), deux gardiens, reliques, l'Envers, Chroniques.
