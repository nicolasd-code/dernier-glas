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

## 4. Version 3 : « La Ruée » (retours du premier playtest)

### Ce que le playtest a dit, et ce qu'on en conclut

| Retour | Diagnostic de game designer | Décision |
|--------|-----------------------------|----------|
| « On marche toujours sur la même tuile grise » | le dessus des blocs (là où l'œil se pose 90 % du temps) était peint pareil dans les 7 cercles | un **sol par cercle** (pavés, damier de marbre, ossements, planches mouillées, fer riveté, mousse et racines, chair) et des variantes tirées au hasard |
| « Manque de classes avec des ruées différentes » ; « mêmes vitesses, mêmes dégâts, des effets qui changent la façon de jouer » | les classes ne se distinguaient que par des chiffres : on ne *sent* pas un +10 % | **chiffres identiques** (vitesse, dégâts, cœurs) ; chaque classe a des **verbes** à elle (voir tableau) |
| « Supprimer peut-être les attaques, forcer les ruées » | le meilleur moment du jeu est la traversée ; la frappe est un deuxième système concurrent | **la ruée est l'attaque** ; le bouton Frappe devient Art (moins de boutons). La frappe reste en option dans Paramètres pour comparer |
| « Hitbox de la ruée trop précise, surtout en l'air » | 4 px de marge : il faut viser au pixel, en mouvement ; c'est de la frustration, pas de la maîtrise | boîte de ruée **élargie** (+10 px autour, +6 px de plus en l'air) et **allongée devant** |
| « Combo de ruées : coupure, puis coupure dans l'autre sens » | enchaîner doit se lire : le joueur a besoin de voir qu'il est « dans le combo » | **chaîne de ruées** : Coupure → Revers (entaille croisée) → Estoc (arrêt sur image, gros dégâts) |
| « Niveau de vie : un nombre de cœurs » | une barre se lit mal en plein mouvement ; des cœurs se comptent d'un coup d'œil | **5 cœurs** (quarts de cœur pour les petits soins) ; un coup = 1 cœur, un gros coup = 2 |
| « Jeu nerveux : pas de vagues de survie ; garder les boss ; pas d'énigmes, mais des collectibles » | les vagues et les énigmes cassent le rythme ; l'exploration doit récompenser le mouvement | vagues et énigmes **supprimées** ; **3 ex-voto** cachés par cercle, sur les hauteurs : 4 fragments = 1 cœur de plus |
| « Toujours la même construction pour la descente » | toujours 3 rangées en zigzag, puits au bout | **plans variés** : 3 à 5 rangées, longueurs au hasard, rangées en cascade (même sens) ou en zigzag, puits droits ou à chicanes |
| « Effet visuel de ruée différent selon la classe » | la couleur seule ne suffit pas | une **signature** par classe (entailles en X, brume de sang, rayons dorés, feux follets et mottes de terre) |
| « Bouton pas assez gros » ; « La manette ? » | sur téléphone, les doigts ratent ; la manette marchait en jeu mais pas dans les menus | boutons **plus gros** + réglage de taille ; manette **dans les menus** aussi, et indicateur de connexion |

### Les classes de la v3 : des verbes, pas des chiffres

Base commune (précisée au deuxième retour : « tous ont déjà le double saut, certains le triple ; tous ont un dash,
certains un double ») : **double saut**, **1 ruée en l'air**, saut mural, 5 cœurs, mêmes vitesse et dégâts. Toucher en
ruée rend la ruée et les sauts (on reste en l'air tant qu'on frappe juste). Chaque classe change **une règle** du
mouvement, puis ajoute un geste à elle :

| Classe | Règle de mouvement | Geste en plus | Ce que ça change dans la façon de jouer |
|--------|--------------------|---------------|------------------------------------------|
| **Chasseur** | **Double ruée** : deux ruées en l'air, recharge plus courte | — | le plus libre à l'horizontale ; on enchaîne les ennemis dispersés |
| **Saignée** | **Grande ruée** : la ruée va deux fois plus loin (plus longue et plus rapide) | **Suspension** : une ruée qui touche la fige un instant en l'air | traverse les salles d'un trait, puis jongle sur place |
| **Pénitent** | **La ruée rend les sauts** : chaque ruée en l'air recharge le double saut | **Météore** (ruée vers le bas, onde de choc), **Ricochet** sur les murs, brise les boucliers | vertical : saut, saut, ruée, saut ; il tombe sur les groupes |
| **Fossoyeuse** | **Triple saut**, et **le saut rend la ruée** : chaque saut en l'air recharge la ruée | **Piétinement** : retomber sur un ennemi l'étourdit et rend tous les sauts | elle grimpe en alternant saut et ruée, de tête en tête |

Idées gardées en réserve pour d'autres classes ou des reliques : ruée vers le haut gratuite, saut qui plane,
ruée qui traverse les murs fins, accroche aux plafonds, ruée qui laisse un point de retour.

### Lots de la v3

| Lot | Objectif de design | Contenu | Risque, et parade |
|-----|--------------------|---------|-------------------|
| **7. La Ruée** | *Nervosité* : un seul verbe, profond | hitbox élargie, chaîne Coupure/Revers/Estoc, ruée vers le bas qui rebondit (pogo), mode « ruée seule » par défaut, classes à verbes, signatures visuelles, chiffres unifiés | perdre la frappe déçoit : elle reste en option ; niveaux trop durs avec 1 seul saut : saut un peu plus haut, essai de fumée sur chaque classe |
| **8. Les Cœurs** | lisibilité | 5 cœurs, quarts de cœur, dégâts 1 ou 2, fioles (+2), riposte (½ cœur), bain de sang (¼), Vigueur (+1 cœur tous les 3 points), sauvegarde v3 | régression de tous les calculs de vie : tout passe par `blesser` et `soigner`, essai automatisé |
| **9. Le Monde** | *La descente* et le rythme | fin des vagues et des énigmes, ex-voto, plans de descente variés, sols par cercle | niveaux impraticables : validateur, carte, fumée sur 7 cercles × 4 classes |
| **10. Construction des mondes** | *La descente* doit toujours se finir | un **agent explorateur** parcourt chaque niveau **sans ennemis**, avec des déplacements simplifiés, et signale les problèmes **case par case** (voir ci-dessous) ; mode `#construction` dans le jeu ; outil `outils/explorer.js` | l'agent est plus permissif ou plus strict que le vrai héros : ses portées viennent des mesures du jeu, et un contrôle (`--controle`) vérifie qu'il détecte bien une porte murée |
| **11. Les Mains** | accessibilité | gros boutons tactiles (réglage 3 tailles), manette dans les menus, aide manette | — |

### Lot 10 en détail : l'agent explorateur

Le joueur restait coincé : un passage trop haut, un coffre impossible à ouvrir. On ne veut plus le découvrir en jouant.

- **Quadrillage.** Chaque niveau est découpé en cases de 16 × 12 tuiles, nommées `V<rangée>-H<colonne>` (V pour vertical,
  H pour horizontal), et ces noms sont écrits sur la carte du mode construction.
- **Un héros simplifié.** L'agent ne simule pas la physique image par image (trop lent, trop fragile). Il se déplace par
  « sauts de puce » sur une grille, avec des portées **mesurées dans le jeu** (un saut monte de 4,8 tuiles ; saut + ruée
  vers le haut : 9 tuiles ; saut + ruée de côté : 8,9 tuiles) : marcher, se coller à une paroi et la monter, se laisser
  tomber à travers une plateforme, tomber en dérivant, et des arcs de saut (8 haut/2 côté, 6/4, 4/6, 2/8) qui vérifient
  que la roche ne bouche pas le chemin. Un niveau entier est analysé en 0,2 s. L'agent n'a qu'**un** saut (pas le double saut de la base) : il est volontairement plus faible que
  n'importe quelle classe, donc ce qu'il réussit, tout le monde le réussit.
- **Ce qu'il vérifie.** Depuis le départ, tout ce qu'il atteint ; depuis la porte (ou l'arène du gardien), tout ce d'où
  on peut la rejoindre. Problèmes signalés : **saut impossible** vers une case, **passage bouché par la roche**,
  **cul-de-sac** (on peut y tomber sans pouvoir revenir), **ex-voto inaccessible**.
- **Le rapport** : `problème case V3-H7 (vertical 3, horizontal 7) : saut impossible vers la case V2-H7 (6 tuiles de haut)`.
- **Où le lancer.** `node outils/explorer.js [cercles] [--graines=1,42,777]` (35 niveaux en quelques secondes), ou dans le
  navigateur avec `index.html#construction-<cercle>-<graine>` : pas d'ennemis, cases atteintes en vert, problèmes en
  rouge, la touche Art téléporte au problème suivant.
- **Il sert aussi au jeu** : les ex-voto ne sont posés que sur des endroits que l'agent a atteints, et le bouton de pause
  « Je suis coincé » ramène à la dernière cloche si malgré tout on se bloque.

---

## 5. Lots suivants (proposés)

### Lot 12 : sprites externes : FAIT (3.1.0)

- **Fait** : héros (4 classes) et 12 ennemis en planches GothicVania (Luis Zuno, domaine public), voir
  [docs/ASSETS.md](docs/ASSETS.md). `outils/atlas.py` assemble l'atlas (recolorations, retournements, ancrage au sol),
  `js/atlas.js` le charge et produit les mêmes objets que `G.Pixel.construire`, avec **repli** sur le procédural.
- **Choix d'échelle** : réduire les planches de moitié les rendait illisibles ; le jeu dessine donc à 2× et affiche
  les planches à demi-taille dans ce rendu fin (hitbox inchangée).
- **Reste à faire** : héroïnes dessinées pour la Saignée et la Fossoyeuse (elles empruntent aujourd'hui des
  silhouettes recolorées). Les gardiens et les décors sont faits en 3.2.0 (lot 13).

### Lot 13 : gardiens des cercles 1, 3 à 6 : FAIT (3.2.0)

- **Fait** : un gardien par cercle. `js/boss.js` devient un registre (`G.Boss.TYPES`) ; `js/gardiens.js` y ajoute
  le Bouc du Bûcher (1), le Trésorier des Ossuaires (3), le Destrier du Batelier (4), Sœur Ysolde l'Hérésiarque (5) et
  la Veuve à la Lanterne (6), dessinés avec les planches GothicVania (Hell Beast, Demon, Nightmare, Angel, fantôme
  du cimetière). Chacun a deux phases, une cinématique, une entrée au bestiaire, et des **fenêtres** claires où il est
  à terre, assommé ou essoufflé. `outils/essai-gardiens.js` les fait combattre par un héros-robot.
- **Fait aussi** : décors dessinés. `outils/decors.py` recolore les fonds GothicVania (ville, église, cimetière,
  marais, château, ville de nuit) et en tire des tuiles de sol ; `js/decor.js` les emploie, avec repli procédural.
- Prévu au départ : aujourd'hui, seuls les cercles 2 et 7 ont un gardien. Un gardien par péché (l'Avare des Ossuaires, le Batelier du
  Fleuve, l'Hérésiarque de Dis, la Pendue du Bois), deux phases, une cinématique chacun.
- Méthode : prototype en boîte grise, réglage des télégraphes, puis habillage. Avec la ruée comme seule attaque, chaque
  gardien doit offrir des **fenêtres de traversée** lisibles.

### Lot 14 : équilibrage, difficulté, finitions : FAIT en partie (3.2.0)

- **Fait** : réglage **Difficulté** (`G.Reglages.difficulte()` : poids des coups, vie des monstres, vie des
  gardiens), lu à chaque coup, donc changeable en pleine partie. Télémétrie locale par cercle (temps, morts, morts
  face au gardien) dans la sauvegarde et dans le stock `telemetrie`, affichée dans les Chroniques (« Ta nuit en
  chiffres ») et sur l'écran de fin, avec la difficulté. `outils/essai-difficulte.js` le vérifie.
- **Reste** : régler les chiffres avec de vraies parties (la télémétrie sert à ça), rang de style moyen, traduction
  anglaise.

### Lot 15 : le sang et le rock : FAIT (3.3.0)

- Retour de playtest : « il faut DU ROCK, ça manque de SANG, ENCORE PLUS NERVEUX », et un gardien qui sortait de
  son arène (corrigé, avec un garde-fou et un essai).
- **Fait** : musique rock synthétisée (`js/son.js`, table `ROCK`), réglages Style de musique et Vitesse du jeu,
  Frénésie, geysers de sang, héros ensanglanté (`G.Pixel.souillure`), Carnage par défaut et niveau Déluge.
- **À écouter en vrai** : les riffs et les niveaux sonores sont réglés à la mesure (pics, spectres), pas à l'oreille.

### Lot 16 : la grille : FAIT (3.4.0)

- Retour de playtest : des humains qui marchent à reculons, des sprites de classe qui ne collent pas, une intro qui
  dise pourquoi on descend.
- **Fait** : scène du cachot (`js/cinematique.js`, plans `ouverture`, `jet`, `fermeture`, `apparition`, `depart` ;
  `jeu.grille` dessinée et infranchissable dans `js/jeu.js` ; textes `R.cachot`), un mot par classe devant chaque
  gardien (`R.motifs`), sprites LuizMelo (CC0) pour trois classes dans `outils/atlas.py` (nettoyage des traînées,
  point d'appui commun, poses à genoux), villageois remis à l'endroit, crânes assombris.
- **Reste** : une pelle pour la Fossoyeuse et une lanterne pour le Pénitent (accessoires dessinés par-dessus les
  sprites), une vraie chute pour le héros jeté dehors (planches de roulade).

## 5 bis. Version 4 : « Cinq fois plus vite » (retours du playtest de la 3.4)

> **Règle d'or du jeu : « Si ça ne marche pas, as-tu essayé en allant cinq fois plus vite ? »**

Ce que le joueur a demandé : une accélération continue (plus on va vite, plus on frappe fort), quelques dixièmes de
seconde pour rebondir sur un mur sans perdre son élan, une **vraie** musique rock (enregistrée, pas synthétisée), un
héros **énervé** qui se rit de tout au lieu d'être triste, et une fin à deux voies : prendre la cloche, ou prendre
de l'élan et tuer le dieu d'un **coup de boule**. L'intro au cachot marche visuellement : on n'y touche pas, seules
ses répliques changent.

**Ce que la règle d'or impose à tout le reste** (critère de recette de chaque lot) :
- tout obstacle, ennemi ou gardien doit pouvoir se résoudre en allant plus vite ; la vitesse n'est jamais punie
  pour elle-même (pas d'arrêt forcé, pas d'énigme lente, pas de piège invisible qu'on ne peut lire qu'à l'arrêt) ;
- à pleine vitesse, ce qui bloquait cède : boucliers, portes friables, ennemis légers ;
- si un passage ne se franchit qu'à petite vitesse, c'est un défaut de niveau, signalé par l'agent explorateur.

### Lot 17 : l'élan : FAIT EN PARTIE (3.5.0)

Fait : jauge à cinq paliers (gain continu, pertes, annonces, traînée), vitesse ×5, dégâts ×3, boucliers et contact
dès le palier 3, rebond mural réglable (saut ou ruée), ruée qui garde la vitesse, caméra qui regarde plus loin,
musique qui suit, jauge dans le HUD, `essai-elan.js`. Reste : le **dézoom** (le tampon de rendu est à taille fixe :
à faire avec le lot 22), et **le monde à ×5** (couloirs, paires de murs, chapelets d'ennemis, explorateur aux
nouvelles vitesses), à reprendre après le lot 18 quand on aura joué l'élan.


- **Jauge d'élan, cinq paliers** (×1 à ×5 de la vitesse de base ; **sept en Frénésie**, voir la Gnôle au lot 18) : on accélère en continu tant qu'on avance sans
  heurt (course, ruée, sauts, rebond sur les têtes) ; chaque mise à mort et chaque rebond mural en ajoutent. Noms
  affichés à chaque palier, traînée et couleur qui montent, champ de vision qui s'élargit (la caméra regarde plus
  loin devant et dézoome un peu). La Frénésie du lot 15 devient celle de la Gnôle (lot 18).
- **On perd l'élan** en s'arrêtant, en faisant demi-tour au sol, en heurtant un mur sans rebondir ; un coup reçu
  coûte un palier, pas tout. Les verbes et les Arts ne coupent jamais l'élan (lot 18).
- **Plus vite = plus fort** : dégâts × (1 + 0,5 par palier au-dessus du premier), soit ×3 au palier 5 et ×4 au
  palier 7 ; recul, impact frame
  et sang suivent. Dès le palier 3, la ruée traverse les boucliers et les ennemis légers éclatent au contact ; au
  palier 5, même les élites.
- **Rebond mural** : toucher un mur au-dessus d'une vitesse seuil ouvre une fenêtre de 0,25 s (réglable dans les
  Paramètres, en aide) ; Saut ou Ruée pendant la fenêtre renvoie dans l'autre sens avec tout l'élan, plus un bonus.
  Fenêtre manquée : on rebondit mollement et on perd un palier. Signes : éclair, étincelles, micro-ralenti de 50 ms,
  un « clang ». Le ricochet du Pénitent devient sa version améliorée (fenêtre plus longue, onde de choc).
- **Technique** : physique en sous-pas pour ne pas traverser les murs à ×5, sons et secousses plafonnés pour ne pas
  saturer, réglage pour réduire le dézoom (nausée).
- **Le monde à ×5** : couloirs plus longs, paires de murs pour enchaîner les rebonds, ennemis alignés en « chapelets »,
  obstacles annoncés plus tôt. L'agent explorateur rejoue chaque niveau avec les nouvelles vitesses.
- **Essai** `outils/essai-elan.js` : courbe d'accélération, dégâts par palier, fenêtre de rebond, pas de traversée de
  mur à ×5.

### Lot 18 : les verbes à pleine vitesse (Hurlement, Gnôle, résurrection) : FAIT (3.6.0)

Fait comme décrit ci-dessous ; écarts : la vitesse ne monte que d'un demi par palier au-delà de 5 (×6 au palier 7,
au-delà on ne lit plus l'écran), la Frénésie dure 6 s, la gnôle rend un cœur. Les sprites de flasque (au lieu des
fioles rouges) restent à dessiner.

**Défaut constaté** : les Arts actuels (tromblon, Hémorragie, Sentence, Exhumation) se lancent à l'arrêt ou presque.
Ils cassent l'élan, donc ils contredisent la règle d'or. Tout verbe doit se lancer **en pleine course** et devenir
plus fort avec la vitesse.

- **L'Art devient le Hurlement** : le héros hurle sans ralentir, une **onde de choc** part devant lui (et un peu
  autour), d'autant plus large et violente que l'élan est haut. Elle renverse, étourdit, brise les boucliers et
  les projectiles. Chaque classe garde sa touche dans l'onde :
  - Chasseur : le tromblon part dans le cri, une gerbe de plombs portée par l'onde ;
  - Saignée : l'onde fait éclater le sang des ennemis qu'elle traverse, et soigne ;
  - Pénitent : l'onde rebondit sur les murs (deux fois), comme ses ricochets ;
  - Fossoyeuse : les morts jaillissent du sol tout le long de la trajectoire de l'onde.
  La Ferveur reste la ressource ; elle se remplit plus vite à haute vitesse.
- **La Gnôle** (le bouton Fiole) : rien de magique, de l'alcool. Le héros boit **sans s'arrêter** (une gorgée
  au vol, il s'essuie la bouche) et entre en **Frénésie** : la limite d'élan passe de 5 à **7 paliers** pendant
  quelques secondes, l'écran se trouble et rougit sur les bords, la musique s'emballe. Elle rend aussi un peu de
  vie. Lore : le héros n'a jamais bu le Sang Clair ; lui, il boit de la gnôle (le contraste avec les fidèles est
  voulu). Les fioles de sang deviennent des flasques ; les ex-voto et les autels restent.
- **La résurrection dans la flamme** : à la mort, plus d'écran d'échec ni de détour lent par l'Envers. Le héros
  revient à la vie dans une colonne de flammes à la dernière cloche sonnée, en lâchant une réplique (liste au
  lot 20), et repart aussitôt. Le compteur de morts, la télémétrie et la difficulté restent ; l'Envers disparaît
  (ou devient un réglage, si on veut le garder).
- **Essai** : chaque Art se lance à ×5 sans perte de vitesse, la Gnôle fait monter au palier 7, la mort ramène à la
  cloche avec une réplique.

### Lot 19 : la vraie musique rock : FAIT (4.1.0)

- **Des morceaux enregistrés** (vraies guitares, basse, batterie), sous licence **CC0 ou CC-BY** seulement (crédits
  dans le jeu et le README) ; ni non-commercial, ni sans-modification, ni généré par IA.
- **Le joueur choisit à l'oreille** dans une présélection : je ne peux pas écouter, je mesure seulement (niveaux,
  spectre). Pistes repérées en décembre 2026, licences à relire avant de télécharger :
  - CC0 (OpenGameArt) : *Megasong*, *Metal Song – Energetic*, *Fight for Better Future [Rock/Metal]*,
    *Once More [Metal]*, *Silver Bullet*, *Devoted Guard*, *Rock Music Pack* (Ragnar Random) ;
  - CC-BY 4.0 : *Heavy Metal Riffs* (Tri-Tachyon, OpenGameArt), *Concerto, Classical Music Turned to METAL*
    (DavidKBD, itch.io : du classique joué en métal, très « cathédrale »), *Journey Through Fury* (Amadan
    Interactive, itch.io), le pack djent/doom *they're going down* (vérifier sa licence maison).
- **Répartition** : un morceau par cercle, un pour les gardiens, un pour le titre, un pour chaque fin ; les sanctuaires
  restent calmes (orgue ou guitare claire).
- **La musique suit l'élan** : filtre fermé et volume bas au pas, morceau grand ouvert à ×5 ; fondu vers le morceau
  de gardien quand l'arène se ferme.
- **Technique** : fichiers OGG/MP3 dans `assets/musique/`, chargés au cercle (pas tous au démarrage), boucles sans
  coupure, branchés sur la chaîne audio actuelle ; le rock synthétisé reste en repli si un fichier manque. Budget
  d'environ 25 Mo.

### Lot 20 : le ton, un héros qui se rit de tout : FAIT (3.7.0)

Fait : classes, Prieur, 28 motifs, cinématiques, résurrections (communes, par classe, gestes du Pénitent), cris en
jeu désactivables, `LORE.md`. Reste : les aides et les menus gardent un ton neutre, à relire au prochain playtest.

- **Le monde est tragique, le héros ne l'est pas.** Il est énervé, insolent, il se moque des gardiens et du Prieur.
  On oublie les drames personnels (« comme tu m'as fait pendre ma sœur » disparaît).
- **À réécrire** : la présentation des quatre classes, la réponse au Prieur dans l'intro, les 28 mots devant les
  gardiens, les répliques du héros dans les cinématiques. Les stèles et les témoins (les autres) restent sombres.
- **Une voix par classe** : le Chasseur, ancien bourreau renvoyé de l'Ordre, qui trouve tout ça hilarant ; la
  Saignée, chirurgienne qui adore son métier ; le Pénitent, sans langue, qui se moque par gestes (bâiller, applaudir,
  hausser les épaules) ; la Fossoyeuse, pour qui plus il y a de morts, plus il y a de travail.
- **Exemples de ton** : au Prieur, « Enfin. J'ai cru que tu allais me laisser pourrir là jusqu'à la fin du monde.
  Ah. C'est la fin du monde. » ; au Bouc, « Un sou la fiole ? Je te la rends gratuitement. Par le nez. » ; à
  l'Agonisant, « Mille ans d'agonie ? Je vais t'aider à conclure. »
- **Répliques de résurrection** (dans la flamme, à la cloche ; tirées au hasard, sans répéter les dernières) :
  « Satan n'est qu'une petite bite. », « Encore une partie de poker gagnée. », « La mort ? Je l'ai fait cocue. »,
  « Même l'Enfer m'a recraché. », « Le diable triche aux cartes. Moi aussi. », « Saint Pierre m'a refoulé à
  l'entrée. », « Deuxième round, les mollassons. », « La Faucheuse m'a payé un verre. », « Viré du Paradis ET de
  l'Enfer. Record. », « Je reviens, j'avais oublié mon élan. », « Mourir, c'est surfait. », « C'est tout ? J'ai
  connu pire au réveil. » Une vingtaine en tout, quelques-unes propres à chaque classe (le Pénitent : un geste).
- **Cris en jeu** : de courtes répliques flottantes sur les gros moments (palier 5, rebond parfait, tuerie en
  chaîne : « TROP LENT ! », « SUIVANT ! »), désactivables.
- `LORE.md` : nouvelle règle d'écriture (le héros rit, le monde saigne) et nouvelles fiches des classes.

### Lot 21 : la fin à deux voies : FAIT (3.7.0)

Fait comme décrit, avec `outils/essai-fin.js`. La salle est l'arène de l'Agonisant (544 px, fermée) : on y prend
l'élan par rebonds muraux. Reste : musique propre à chaque fin (lot 19).

- L'Agonisant vaincu, la dernière salle est longue : la cloche d'un côté, la tête du dieu de l'autre. Le choix se
  fait **en jouant**, pas dans un menu :
  - **Prendre la cloche** (Haut devant la cloche) : la fin actuelle, le héros devient le Sonneur ;
  - **Le coup de boule** : reculer jusqu'au fond, prendre l'élan jusqu'au palier 5 et foncer tête la première dans
    le front du dieu. En dessous du palier 5, le dieu encaisse (et le héros se moque de lui-même). Au palier 5 :
    impact frame géante, le dieu éclate, la cloche se fend, première aube depuis mille ans, le héros éclate de rire.
- La règle d'or devient la fin du jeu : pour tuer un dieu, il faut aller cinq fois plus vite.
- Les Chroniques notent la fin obtenue ; écran de fin et musique propres à chaque fin.

### Ordre et risques

Ordre conseillé : 17 (l'élan, le cœur du jeu) → 18 (Hurlement, Gnôle, résurrection : tout doit suivre l'élan) →
19 (musique, dès que le joueur a choisi ses morceaux) → 20 (ton et répliques) → 21 (fin). Risques : lisibilité à ×5 (caméra et annonces), traversée des murs (sous-pas), nausée (dézoom et secousses
réglables), téléphones lents (mesurer avant le lot 22), poids et licences des musiques.

### Lot 22 : performance et diffusion

- Mesure sur téléphone d'entrée de gamme ; application web installable (manifeste, service worker).


## 5 ter. Version 5 : « Le grand monde » (retours du playtest de la 3.7)

Ce que le joueur a dit, point par point, et ce qu'on en fait :

| # | Retour | Décision |
|---|--------|----------|
| 1 | les descentes en vertical pur : à supprimer | plus de puits ni de montée jouée à l'envers : on descend en **pentes** |
| 2 | agrandir les niveaux, de beaucoup | un cercle fait environ trois fois sa longueur v4 |
| 3 | moins de zigzag, plutôt de longues descentes | un cercle = une longue route dans un seul sens, qui plonge par pentes |
| 4 | les arènes doivent être des morceaux de niveau entiers ; boss verticaux, attaques rapides ; 1 ou 2 boss sans sprite | arènes hautes à plusieurs étages, boss qui montent et plongent, sprites manquants |
| 5 | les montées verticales : OK | on les garde |
| 6 | les stèles : personne ne les lit, on est en plein élan | le récit se **dit** au passage (voix, bulles qui suivent), plus rien à lire à l'arrêt |
| 7 | aucun gigantisme : boss final standard, cloche et dieu minuscules, rien pour prendre l'élan ; pas assez bordélique ; héros pas assez cynique ni assez visible | finale géante : dieu et cloche plein écran, longue piste d'élan, chaos, héros qui commente |
| 8 | + de niveaux, + de narration, + d'ennemis marquants, + de quêtes acceptées « parce qu'il a rien de mieux à faire » | quêtes de témoins, ennemis nommés, morceaux nouveaux |
| 9 | plus de chemins annexes | routes hautes, grottes, salles cachées avec récompense |
| 10 | envoyer les liens des musiques | fait : le joueur choisit (lot 19) |

### Lot 23 : le grand monde (points 1, 2, 3, 5, 9) : FAIT (4.0.0)

- Plus de puits ni de descentes verticales : un cercle est **une seule route** dans un sens, qui descend par des
  **pentes** (escaliers longs, corniches, fosses à sauter, sols qui cèdent), faites pour courir à ×5.
- Pentes générées (largeur, dénivelé, style) : chacune a une route haute facultative (plateformes, fiole ou ex-voto)
  ou une grotte sous la route : ce sont les **chemins annexes**.
- Les montées restent ; on n'en joue plus aucune à l'envers.
- Longueur environ ×3 ; sanctuaires (cloche = point de retour) tous les 10 à 12 morceaux.
- Le lointain s'assombrit avec la profondeur réelle et non plus avec la rangée.
- Recette : explorateur et vérificateur de niveaux sur 35 niveaux, fumée, performance du chargement.

### Lot 24 (v5) : arènes verticales et gardiens rapides (point 4) : repris dans la version 6

- L'arène devient un morceau de niveau : haute (deux à trois écrans), étages, murs pour rebondir ; le gardien s'y
  déplace en hauteur (plongeons, montées, sauts d'étage) avec des attaques plus rapides et lisibles.
- Sprites pour les gardiens encore dessinés à la main.

### Lot 25 (v5) : la finale géante (point 7) : repris dans la version 6

- Le dieu agonisant occupe l'écran ; la cloche est immense ; une longue piste d'élan mène à sa tête.
- Chaos : débris, cloches qui tombent, ennemis qui affluent ; le héros commente, se moque, se voit (caméra plus
  proche dans les moments forts, bulles plus nombreuses).

### Lot 26 : le récit à pleine vitesse (point 6)

- Les stèles deviennent des voix : au passage, la phrase s'affiche en haut de l'écran et le héros y répond.
- Le héros parle plus souvent (premières fois, ennemis marquants, chutes, réussites).

### Lot 27 : quêtes et ennemis marquants (point 8)

- Les témoins proposent des quêtes courtes (trouver, tuer, porter) ; le héros accepte avec une réplique
  (« De toute façon, j'ai rien de mieux à faire. ») ; récompenses : gnôle, cœur, talent, ex-voto.
- Ennemis marquants : nommés, plus gros, un comportement à eux, une réplique à leur mort.
- Morceaux nouveaux par cercle.

Ordre : 19 (dès le choix des musiques) → 23 → 24 → 25 → 26 → 27 → 22.

Retour du playtest de la 4.1 (partie finie en 13:31, zéro mort) : « le jeu se fait bien, mais il reste frustrant,
surtout les combats de boss ». Le lot 23 reste à reprendre plus tard ; les lots 24 et 25 fusionnent dans la version 6.

## 5 quater. Version 6 : « Les Seigneurs » (les boss, retours du playtest de la 4.1)

| Demande | Décision |
|---------|----------|
| des boss plus impressionnants (sprites) | **gigantisme** : chaque gardien est dessiné deux fois plus grand, Aldric reçoit un vrai sprite, l'Agonisant devient une tête qui remplit l'écran |
| de vraies mécaniques, de vrais caractères | une mécanique propre par boss, liée à son péché ; des **répliques en combat** (il se moque quand il touche, il râle quand il prend, il parle en changeant de phase, il a un dernier mot) ; le héros répond |
| de grandes arènes, parfois de la taille d'un niveau | arènes hautes et larges, à étages, pensées pour l'élan (murs pour rebondir, longues pistes) |
| de belles cinématiques | carte-titre du boss (nom, surnom), plans de transition entre les phases, mort ralentie avec dernier mot |
| des musiques uniques | un morceau à chaque boss, qui accélère dans la dernière phase |
| des phases si besoin | trois phases par boss ; à chaque passage, le boss est intouchable le temps d'une courte scène, et l'arène change |
| toujours pouvoir lui faire mal à élan 5, même invulnérable, et le boss est **choqué** | à élan 5 (ou plus), la ruée **perce la garde** ; le boss est CHOQUÉ : « ?! », il en tombe, il bafouille, il prend une fois et demie les dégâts |
| le boss géant a un lien direct avec son monde et son état | l'arène **vit avec le boss** : sa vie, sa phase, sa colère changent le décor (bûchers qui s'allument, fleuve de sang qui monte, cordes qui tombent, monde qui s'effondre) |

### Lot 24 « Les Seigneurs » : le socle des boss (4.2.0) : fait

- Échelle par boss (dessin et boîtes de coup) ; la caméra recule un peu en arène.
- Garde : intouchable pendant l'éveil, les transitions de phase et les états propres au boss (en vol haut, à la
  corde, en prière). Coup normal : « INTOUCHABLE », étincelles, le héros est repoussé. **Coup à élan 5 ou plus :
  CHOQUÉ**, même hors garde (une fois toutes les quelques secondes) : grand « ?! », le boss tombe, réplique choquée,
  réplique du héros, fenêtre de dégâts ×1,5.
- Répliques en combat (R.seigneurs) : moquerie quand il touche, plainte quand il prend un estoc, cri de phase,
  « choqué », dernier mot ; le héros répond (cynique, par classe ; le Pénitent par gestes).
- Carte-titre plein écran (nom + surnom) ; mort ralentie, dernier mot, « SA CLOCHE S'EST TUE ».
- Un morceau par boss (la liste « boss » devient sept morceaux nommés) ; dernière phase : le morceau accélère.
- Trois phases pour tous ; chaque passage : scène courte (boss intouchable, caméra sur lui, cri), débris, l'arène change.

### Lot 25 « Les Arènes » : le boss et son monde (4.3.0) : fait

**Ce qui a été fait** (retour du joueur : « trop petites, je parlais d'une arène de la taille d'un niveau ») :
96 × 36 tuiles (quatre écrans sur deux), une forme par gardien (`G.Niveaux.areneGeante`), étages de planches tous
les quatre rangs, murs pleins et herse sur toute la hauteur (4.2.1). Le gardien se bat dans une **fenêtre de combat**
de 32 tuiles qui suit le héros (`G.Seigneurs.fenetre`) : il le poursuit d'un bout à l'autre. Le monde suit son état
(`js/mondes.js`) : vagues de feu (Ansel), cloches (Aldric), échos volés rendus au double (Trésorier), crues de sang
(Destrier), nef qui s'éteint (Ysolde), pendus (Veuve), colonnes de sang et cœur qui bat (Agonisant). Écarts au plan :
les marcheurs restent au sol (ils ne sautent pas d'étage en étage), Aldric ne remonte pas à sa corde, la Veuve ne
tranche pas les cordes ; Aldric et l'Agonisant ont des sprites Ars Notoria (lot 24) plutôt que GothicVania.

**Le plan d'origine :**

- Arènes plus grandes (48 × 30 tuiles, étages de planches, murs pour rebondir) ; les marcheurs sautent d'étage en
  étage vers le héros, les volants occupent toute la hauteur.
- Le monde suit le boss :
  1. Ansel (Crédulité) : les bûchers de la place s'allument avec lui ; en dernière phase, le sol se met à brûler
     par vagues annoncées, seules les planches protègent.
  2. Aldric : chaque coup fait sonner le clocher ; cloches qui tombent ; en dernière phase il remonte à sa corde.
  3. Le Trésorier (Avarice) : il vole les échos du héros à chaque coup porté ; on les récupère au double en le tuant.
  4. Le Destrier (Colère) : le fleuve de sang monte avec sa rage ; en dernière phase on se bat sur les planches.
  5. Ysolde (Hérésie) : la lumière baisse avec sa foi ; en dernière phase seule son auréole éclaire.
  6. La Veuve (Désespoir) : les pendus du plafond se balancent ; en dernière phase elle tranche les cordes.
  7. L'Agonisant : l'arène est son corps (chair qui bat au rythme de son cœur, mains qui surgissent des murs,
     plafond qui s'effondre) ; tête géante en fond, la finale garde la piste d'élan.
- Sprites : Aldric (le sorcier du pack Church de GothicVania, recoloré en moine) ; l'Agonisant peint en grand.

Ordre : 24 → 25 → 26 → 27 → 22 ; le lot 23 sera repris (pentes et chemins annexes) quand le temps le permettra.

### Hors lot : le palmarès et le champion (4.4.0, 4.5.0) : fait

Demandés en jouant : enregistrer le plus petit temps, le plus de mises à mort, l'élan tenu le plus longtemps
(`js/palmares.js`, 4.4.0) ; puis une livrée au hasard par partie, les écarts par cercle, et le champion (le record de
temps, dans sa livrée) qui attend en ronflant au bout de la nuit, ou arrive après le héros s'il a été battu
(`js/champion.js`, 4.5.0).

---

## 6. Risques transverses

| Risque | Probabilité | Impact | Parade |
|--------|-------------|--------|--------|
| Le projet grossit sans test | moyenne | fort | définition de « fini », trois outils de test, captures |
| Sauvegarde incompatible | faible | fort | `VERSION_SAUVE` + `migrer()` + essai automatisé |
| Trop d'effets (lisibilité, nausée, épilepsie) | moyenne | fort | tout est réglable, valeurs par défaut sobres sur les flashs |
| Style graphique hétérogène avec des sprites externes | forte | moyen | lot 12 avec repli procédural et recoloration |
| Équilibrage des 4 classes | forte | moyen | chiffres en tables, playtests par classe |
| Niveau impraticable (on reste coincé) | moyenne | fort | agent explorateur (lot 10) sur 35 niveaux à chaque modification, bouton « Je suis coincé » |
