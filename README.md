# Le Dernier Glas

> *Il n'y aura pas d'aube. Chasse quand même.*

**Version 4.5.0 « Le Champion »** · jeu d'action-plateforme en pixel art, gothique et sanglant, jouable dans le
navigateur (ordinateur, téléphone, manette). Le Chasseur, les ennemis, cinq gardiens et les décors des six premiers
cercles sont dessinés par Luis Zuno (GothicVania, domaine public), les trois autres classes par LuizMelo (CC0), Frère
Aldric et l'Agonisant par Balmer d'après Redshrike (Ars Notoria, CC-BY 3.0). La
musique est du **vrai rock et du métal** enregistrés, libres (22 morceaux d'OpenGameArt, tirés au hasard), doublés au
besoin d'un rock synthétisé ; les bruitages sont synthétisés et doublés d'enregistrements CC0. Le reste est produit
par le code.

---

## Le jeu

Vœlmor, la nuit où la cloche s'est tue. Pendant mille ans, l'Ordre du Glas a bu le sang d'un dieu tombé pour guérir,
puis pour vivre, puis pour ne plus mourir. Cette nuit, le dieu se réveille et la ville descend avec lui.
Tu es l'un des derniers chasseurs. Tu descends aussi, cercle après cercle, jusqu'à la gorge du dieu.

### La boucle de jeu

1. **Dévaler** un cercle : une seule longue route (35 à 50 morceaux, trois fois la v4) qui plonge par des **pentes**
   (escaliers, corniches, fosses, toboggans) faites pour courir à pleine vitesse, avec des montées de temps en temps.
   Pas de puits ni de chute verticale. Des **chemins annexes** (routes hautes, grottes) cachent fioles et ex-voto. Le
   plan change à chaque cercle. Plus on descend, plus il fait noir.
2. **Foncer** : la **ruée est l'attaque**. On traverse les ennemis, chaque ruée qui touche rend la ruée et les sauts,
   et les ruées s'enchaînent en combo : **Coupure → Revers → Estoc**. Le combo multiplie les *échos de sang* ; le
   **rang de style** (D → SSS) aussi, et il récompense la *variété*.
3. **Fouiller les hauteurs** : trois **ex-voto** d'argent sont cachés par cercle. Quatre ex-voto = un cœur de plus.
4. **Se reposer** dans les **zones calmes** (le seuil et des sanctuaires) : aucun ennemi n'y entre, la partie y est
   sauvegardée, la cloche y rend les cœurs et la gnôle.
5. **Communier** à l'autel : dépenser ses échos pour monter en rang (Force, Vigueur, Célérité, Foi) et éveiller des
   talents. Le héros change d'apparence avec ce qu'il devient.
6. **Affronter le gardien** du cercle, choisir une relique, descendre. Chaque gardien est un **seigneur géant** :
   carte-titre, musique à lui, **trois phases** (à 66 % et 33 %, avec éboulis et colère), des répliques, et une
   **garde** : quand il arme ou déchaîne une attaque, il est INTOUCHABLE… sauf à **élan 5**, où le coup le perce et
   le laisse **CHOQUÉ** (« ?! ») : grande fenêtre de dégâts, et le héros lui répond. Son **arène fait la taille
   d'un niveau** (quatre écrans sur deux, des étages de planches), il vous y poursuit, et **son monde suit son état** :
   vagues de feu, cloches qui tombent, échos volés, crues de sang, nef qui s'éteint, pendus, colonnes de chair.

### Les sept cercles

| # | Cercle | Péché | Sol | Gardien |
|---|--------|-------|-----|---------|
| 1 | Le Bourg Écarlate | la Crédulité | pavés moussus | Maître Ansel, le Bouc du Bûcher |
| 2 | La Cathédrale du Glas | la Dévotion | damier de marbre | Frère Aldric, le Sonneur Pendu |
| 3 | Les Ossuaires | l'Avarice | crânes et os | Le Trésorier des Ossuaires |
| 4 | Le Fleuve Pourpre | la Colère | planches mouillées | Le Destrier du Batelier |
| 5 | La Cité de Dis | l'Hérésie | fer riveté, coutures rougeoyantes | Sœur Ysolde, l'Hérésiarque |
| 6 | Le Bois des Pendus | le Désespoir | mousse et racines | La Veuve à la Lanterne |
| 7 | La Gorge du Dieu | l'Orgueil | chair, veines et dents | L'Agonisant |

La structure s'inspire de l'*Enfer* de Dante : une descente en spirale, un péché par cercle, et un monde qui devient
plus étouffant à chaque étage.

### Les quatre classes : des verbes, pas des chiffres

Toutes les classes ont **la même vitesse, les mêmes dégâts et 5 cœurs**. Ce qui change, c'est *comment on bouge*.

Base commune : **double saut** et **une ruée** en l'air. Chaque classe change une règle du mouvement :

| Classe | Règle de mouvement | Geste en plus | Hurlement (Art, jauge de Ferveur pleine) | Trace de ruée |
|--------|--------------------|---------------|-------------------------------|---------------|
| **Le Chasseur** | **Double ruée** (2 ruées en l'air), recharge plus courte | — | le tromblon tire dans le cri | entailles en X |
| **La Saignée** | **Grande ruée** : va deux fois plus loin | **Suspension** : une ruée qui touche la fige en l'air | le sang éclate et la soigne | brume de sang |
| **Le Pénitent** | **La ruée rend les sauts** | **Météore** (ruée vers le bas, onde de choc), **Ricochet** sur les murs, brise les boucliers | l'onde rebondit deux fois sur les murs | rayons dorés |
| **La Fossoyeuse** | **Triple saut**, et **le saut rend la ruée** | **Piétinement** : retomber sur un ennemi l'étourdit et rend les sauts | les morts jaillissent le long de l'onde | feux follets et mottes |

### Ce qui rend le combat nerveux

- **La ruée** a une zone de contact large (surtout en l'air) : on vise une direction, pas un pixel. Traverser deux
  ennemis ou plus déclenche une **impact frame** (écran noir, silhouettes blanches, entaille rouge).
- **Ruée vers le bas** sur des pics ou un ennemi : on **rebondit** (pogo).
- **Cœurs** : un coup coûte 1 cœur, un gros coup 2. **Riposte** : toucher vite après avoir été blessé rend un
  demi-cœur. **Bain de sang** (inspiré d'*Ultrakill*) : tuer au contact rend un quart de cœur.
- **L'élan** (3.5) : de ×1 à ×5 de vitesse en fonçant, dégâts jusqu'à ×3, rebond mural (voir Commandes).
- **Le Hurlement** (3.6) : l'Art se lance en pleine course ; une onde de choc part devant, plus large et plus
  violente avec l'élan, renverse, étourdit, brise boucliers et projectiles.
- **La gnôle** (3.6) : se boit en courant, rend un cœur et lance la **Frénésie** : l'élan monte jusqu'à **7 paliers**
  (dégâts ×4) pendant six secondes, bords de l'écran rouges. Bue seule au dernier cœur.
- **Le sang** : les plaies pulsent en geysers, le héros se couvre du sang des autres, qui goutte et laisse des
  empreintes ; tout reste collé au décor.
- **La mort** (3.6) : pas d'écran d'échec. Le héros revient dans une colonne de flammes à la dernière cloche
  sonnée, lâche une réplique (« Satan n'est qu'une petite bite. », « Encore une partie de poker gagnée. »…) et
  repart. L'Envers n'existe plus.
- **Deux fins** (3.7) : l'Agonisant tombé, sonner la cloche (Haut devant elle)… ou prendre son élan d'un mur à
  l'autre jusqu'au palier 5 et finir le dieu d'un **coup de boule**.
- **Pièges** que l'on peut retourner contre les ennemis (jets de flammes, broyeurs, pics rétractables).

### Le monde raconte

- **Stèles** gravées, **témoins** mourants qui parlent tant qu'on reste près d'eux, puis laissent une fiole.
- **Cinématiques** avant les gardiens : caméra entre les deux personnages, zoom, bandes noires, bulles, premier choc.
  Toujours passables.
- Tout ce qui a été lu ou entendu s'ajoute aux **Chroniques** (lore, bestiaire, inscriptions, témoins), avec **ta nuit
  en chiffres** : temps, morts et morts face au gardien, cercle par cercle (gardé sur l'appareil, rien n'est envoyé).
- **Tes records**, par classe, en tête des Chroniques : le **plus petit temps** pour finir, le **plus de mises à
  mort**, l'**élan 5 tenu le plus longtemps** d'affilée (un chrono s'affiche à côté de la jauge, doré quand il bat
  le record) et le plus long combo. Ils s'enregistrent en jouant (une partie abandonnée ne perd rien), « RECORD ! »
  s'annonce quand on en bat un, et l'écran de fin le marque.
  L'écran de fin montre le même détail pour la partie.
- **Ton champion** : chaque partie tire une **livrée** au hasard (les couleurs du héros). Le record de temps garde la
  sienne, et ses temps par cercle : chaque cercle bouclé dit l'**écart** avec lui (« −0:08 »). Au bout de la nuit, si
  tu es plus lent, il t'attend déjà en ronflant contre la cloche ; si tu l'as battu, il arrive après toi : « c'est
  déjà fini ? ».
- **Coincé ?** Pause → « Je suis coincé : revenir à la dernière cloche ».

---

## Commandes

| Action | Clavier (défaut) | Manette | Tactile |
|--------|------------------|---------|---------|
| Se déplacer | ZQSD (WASD en QWERTY) ou flèches | stick gauche ou croix | pouce gauche, n'importe où |
| Sauter (saut mural, sauts en l'air selon la classe) | Espace ou K | A | bouton Saut |
| **Ruée = attaque** (+ direction, 8 directions) | L ou Maj gauche | B ou RB | bouton Ruée |
| Art (jauge pleine) | J, X, I ou E | X, Y ou RT | bouton Art |
| Boire la gnôle (Frénésie) | F ou R (automatique au dernier cœur) | LB | bouton Gnôle |
| Communier à l'autel | Haut devant l'autel | haut | stick vers le haut |
| Pause / passer une cinématique | Échap ou P | Start | bouton pause / toucher |
| Menus | Tab, Entrée, Échap | croix ou stick, A valider, B retour | toucher |

**Élan** (3.5) : foncer remplit la jauge sous la Ferveur, de ×1 à ×5 de vitesse, et les coups frappent d'autant plus
fort (×3 au palier 5). Un mur heurté lancé laisse un quart de seconde pour **sauter ou ruer** et repartir dans l'autre
sens sans rien perdre. S'arrêter, faire demi-tour lancé ou rater un rebond fait retomber l'élan.

Toutes les touches se changent dans **Paramètres → Commandes** (les boutons de la souris et la molette aussi ;
préréglage « Clavier + souris » : clic gauche Ruée, clic droit Art, clic molette Gnôle). Les touches sont lues par position physique
(`KeyboardEvent.code`) : ZQSD sur AZERTY et WASD sur QWERTY sont le même réglage. Pour retrouver l'ancienne
**frappe** au corps à corps (bouton Frappe, Art en le maintenant), activer **Paramètres → Jeu → Frappe classique**.

### Paramètres

- **Jeu** : **difficulté** (Chasse facile : coups deux fois moins lourds, monstres −20 %, gardiens −25 % ;
  Ordinaire ; Nuit sans fin : coups ×1,5, monstres +30 %, gardiens +25 %), **vitesse du jeu** (normale, nerveuse
  +15 % par défaut, frénétique +30 %), aide au saut (stricte, normale, généreuse : *coyote time* et mémoire du saut), **rebond sur les murs** (fenêtre courte, normale, large), **cris du héros**, intensité du sang
  (sobre, abondant, carnage par défaut, déluge), sprites dessinés, décors dessinés, cinématiques, chiffres de dégâts, frappe classique.
- **Audio** : volume général, musique, effets sonores, **style de musique** (vrai rock enregistré par défaut, rock synthé,
  ou l'orgue d'avant), bruitages enregistrés.
- **Commandes** : remappage complet, deux touches par action, boutons de souris et molette compris.
- **Accessibilité** : secousses de l'écran, éclairs et impact frames (à couper si la lumière clignotante te gêne),
  vibrations, **taille des boutons tactiles** (normaux, grands par défaut, énormes).

---

## Lancer le jeu

Le jeu est un site statique : `index.html`, `css/`, `js/`. Pas de compilation, pas de dépendance.

```bash
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000`. (Ouvrir `index.html` directement fonctionne aussi dans la plupart des navigateurs.)

Accès direct pour tester une classe sur un cercle : `http://localhost:8000/#essai-fossoyeuse-5`.

**Mode construction** : `http://localhost:8000/#construction-3-42` ouvre le cercle 3 (graine 42) **sans ennemis**,
avec le quadrillage des cases (`V<rangée>-H<colonne>`), les endroits atteignables par l'agent explorateur en vert et
les problèmes en rouge. La touche Art téléporte au problème suivant.

La sauvegarde est dans le `localStorage` du navigateur (format versionné, migré automatiquement depuis la v1 et la v2).

---

## Le projet

### Structure

```
index.html            écrans (titre, classes, pause, autel, paramètres, chroniques…) et ordre de chargement
css/jeu.css           interface HTML (menus, bulles, autel), le jeu lui-même est un canvas
js/
  base.js             espace de noms G, constantes, version, outils sans dépendance
  config.js           G.Reglages : paramètres validés, touches, persistance, écouteurs
  pixel.js            moteur de sprites : grilles de lettres -> images, palettes, variantes recolorées, police pixel
  sprites.js          tous les sprites (héros, ennemis, objets) dessinés en code
  son.js              bruitages (synthétisés et enregistrés), disque de vrais morceaux, rock et orgue synthétisés
  entree.js           clavier (remappable), commandes tactiles, manette (jeu et menus), vibrations
  recit.js            textes v1 : prologue, classes, cercles, bestiaire, reliques, fin
  recit-v2.js         textes v2 et v3 : stèles, témoins, sanctuaires, cinématiques, Fossoyeuse, verbes des classes
  niveaux.js          morceaux de niveau (ASCII), pentes générées et plan de la route de chaque cercle
  decor.js            ambiances, fonds (dessinés ou procéduraux), tuiles et sols des sept cercles
  decors-donnees.js   calques et tuiles des fonds dessinés (produit par outils/decors.py)
  monde.js            construction d'un cercle, tuiles, collisions, pièges du décor, pose des ex-voto
  explorateur.js      agent explorateur : vérifie qu'un cercle se termine, case par case
  effets.js           particules, sang, lumières, secousses, impact frames
  rpg.js              attributs, talents, rang, évolution visuelle du héros
  style.js            rang de style D -> SSS
  joueur.js           le héros : physique, coyote time, ruée et ses verbes par classe, cœurs, fioles, dessin
  ennemis.js          bestiaire et IA
  combat.js           ruée qui frappe (chaîne, pogo, boucliers), Arts, projectiles, mises à mort, bain de sang
  boss.js             les gardiens : registre G.Boss.TYPES, le Sonneur et l'Agonisant
  gardiens.js         les cinq gardiens des cercles 1, 3 à 6 (attaques, phases, projectiles)
  seigneurs.js        couche commune des gardiens : gigantisme, garde et CHOQUÉ, phases, répliques, carte-titre,
                      fenêtre de combat qui suit le héros dans les grandes arènes
  mondes.js           le monde de chaque gardien réagit à son état (feu, cloches, échos, sang, nuit, pendus, chair)
  palmares.js         les records par classe : temps, mises à mort, élan 5 tenu, combo ; livrées, écarts par cercle
  champion.js         le champion (record de temps) qui attend, ou arrive, au bout de la nuit
  bulles.js           bulles de texte (DOM) accrochées au monde
  elements.js         zones calmes, autels, stèles, témoins, pièges, ex-voto
  cinematique.js      scènes d'entrée des gardiens
  jeu.js              boucle (pas fixe 1/120 s), caméra, rendu, cœurs, sauvegarde, arènes des gardiens, mode construction
  parametres.js       écran Paramètres (onglets générés depuis les données)
  interface.js        menus et liaisons DOM, démarrage
  atlas.js            charge l'atlas de sprites dessinés, repli sur le procédural
  atlas-donnees.js    positions des images dans l'atlas (produit par outils/atlas.py)
assets/sprites.png    planches GothicVania (Luis Zuno, domaine public) et LuizMelo (CC0) assemblées en atlas
assets/fonds/         fonds GothicVania recolorés, un par calque et par cercle
assets/tuiles.png     tuiles de sol et de roche des cercles 1 à 6
outils/               tests et outils de développement (Node + Playwright, atlas.py et decors.py en Python)
docs/ASSETS.md        sprites libres et gratuits repérés, et comment les intégrer
PLAN.md               plan de développement par lots, méthode
LORE.md               la bible du monde
CHANGELOG.md          journal des versions
```

### Principes de code

- **Un module = une responsabilité**, exposé sous `window.G` (IIFE, pas de bundler). L'ordre des `<script>` dans
  `index.html` est l'ordre des dépendances.
- **Données d'abord** : un ennemi, un talent, un paramètre, une action de style, une réplique, c'est une entrée dans
  une table. Le code qui les lit ne change pas quand on en ajoute. Chaque table dit en commentaire où ajouter quoi.
- **Pas d'allocation dans la boucle chaude** (particules en tableaux typés), **pas fixe** de 1/120 s pour une
  physique identique à 30 ou 144 images/s.
- **Accessibilité** : secousses, flashs, sang et aide au saut se règlent ; les textes narratifs sont du HTML lisible
  par les lecteurs d'écran ; toutes les cinématiques se passent.
- **Sauvegarde versionnée** (`VERSION_SAUVE` dans `jeu.js`) avec migration : on ne casse jamais la partie d'un joueur.
- Identifiants et commentaires en français, comme le jeu.

### Tests

Il faut Node 18+ et Playwright (`npm i -g playwright` ou une installation locale, avec Chromium).

```bash
node outils/verifier-niveaux.js
```

Valide tous les morceaux de niveau (largeurs, hauteurs, bords, légende) et les plans des sept cercles.

```bash
node outils/fumee.js 1,4,7
```

Test de fumée : lance chaque classe sur les cercles demandés, joue quelques secondes, échoue à la moindre erreur
JavaScript. `--captures` enregistre des images dans `outils/captures/`.

```bash
node outils/explorer.js            # tous les cercles, 5 graines
node outils/explorer.js 3 --graines=42,7
node outils/explorer.js --controle # vérifie que l'agent détecte une porte murée
```

**Agent explorateur** (lot 10) : parcourt chaque niveau sans ennemis avec un héros simplifié (marche, montée de paroi,
arcs de saut et de ruée mesurés dans le jeu) et signale chaque problème par sa case :
`problème case V3-H7 (vertical 3, horizontal 7) : saut impossible vers la case V2-H7 (6 tuiles de haut)`.
Cul-de-sac, passage bouché par la roche et ex-voto inaccessible sont aussi signalés.

```bash
node outils/essai-elements.js
node outils/essai-ruee.js
node outils/essai-manette.js
node outils/essai-gardiens.js       # les sept gardiens, --captures pour des images
node outils/essai-herse.js          # la herse ferme toute la hauteur de l’arène
node outils/essai-arenes.js         # arènes géantes : taille, poursuite, monde de chaque gardien en phase 3
node outils/essai-palmares.js       # records écrits en jouant, gardés au rechargement, annoncés, temps à la fin
node outils/essai-champion.js       # livrée, écarts par cercle, le champion qui dort ou qui arrive après
node outils/essai-difficulte.js
node outils/essai-cachot.js        # la scène du cachot (début de partie)
node outils/essai-elan.js          # l'élan : accélération, dégâts, rebond mural, murs à pleine vitesse
node outils/essai-verbes.js        # Hurlement, gnôle et Frénésie, résurrection dans la flamme
node outils/essai-fin.js           # la fin à deux voies : la cloche ou le coup de boule
node outils/essai-disque.js        # le vrai rock : morceaux, sanctuaire étouffé, gardien, Frénésie, bruitages, repli
```

Essais dans le vrai jeu : zone calme, autel et RPG, sauvegarde et migrations, stèle, témoin, ex-voto, « Je suis
coincé », impact frame, bain de sang, cinématique ; chaîne de ruées, hitbox en l'air, verbes des quatre classes, cœurs,
riposte, fiole ; manette simulée dans les menus et la pause, taille des boutons tactiles ; chaque gardien (bon
gardien, plusieurs attaques, coups qui portent, seconde phase, mort, arène rouverte) ; difficulté et télémétrie ;
scène du cachot (jouée, passée, grille infranchissable, répliques des quatre classes) ; élan (courbe d'accélération,
retombée, dégâts par palier, rebond mural réussi et manqué, murs à pleine vitesse, contact, boucliers).

```bash
node outils/carte.js 3
```

Dessine la carte d'un cercle (`outils/captures/carte-3.png`) : zones calmes en vert, chemins annexes en bleu, arène en violet…

---

## Version

**4.5.0 « Le Champion »** : voir [CHANGELOG.md](CHANGELOG.md) pour le détail, et [PLAN.md](PLAN.md) pour la
méthode et la suite.

La numérotation suit [SemVer](https://semver.org/lang/fr/) : majeur quand la sauvegarde ou la structure du jeu change,
mineur pour du contenu ou un système ajouté, correctif pour une correction. La version est aussi dans `js/base.js`
(`G.VERSION`) et affichée sur l'écran titre.

## Crédits

Conception, code, pixel art procédural, sons et textes : le projet *Le Dernier Glas*.
**Sprites du héros, des ennemis et des gardiens, fonds et tuiles** : packs *GothicVania* de **Luis Zuno (@ansimuz)**, domaine public
([OpenGameArt](https://opengameart.org/content/gothicvania-patreons-collection), détail dans
[docs/ASSETS.md](docs/ASSETS.md)). Merci à lui.
**Sprites de la Saignée, du Pénitent et de la Fossoyeuse** : packs *Huntress*, *Hero Knight* et *Fantasy Warrior* de
**LuizMelo**, CC0 ([itch.io](https://luizmelo.itch.io/)). Merci à lui aussi.
**Sprites de Frère Aldric et de l'Agonisant** (et ses tentacules) : *Bosses and monsters spritesheets (Ars Notoria)*
par **Balmer**, d'après les sprites originaux de **Stephen Challener (Redshrike)**, CC-BY 3.0
([OpenGameArt.org](https://opengameart.org/content/bosses-and-monsters-spritesheets-ars-notoria)) ; recolorés.
**Musique** (OpenGameArt) : **Ragnar Random** (*Rock Music Pack*), **Emma_MA** (*Megasong*), **The Real Monoton
Artist** (*Metal Song – Energetic*), **nene** (*Fight for Better Future*, *Once More*, *Boss Battle #8, #9, #10*),
**vitalezzz** (*Silver Bullet*, *Devoted Guard*, *Unholy Surge*), tous CC0 ; *Heavy Metal Riffs* : **Music by
Tri-Tachyon** (https://soundcloud.com/tri-tachyon/albums), CC-BY 4.0. Détail : `assets/LICENCE-musique.txt`.
**Bruitages enregistrés** : **rubberduck** (*80 CC0 RPG SFX*, *80 CC0 creature SFX*, *75 CC0 breaking / falling / hit
sfx*) et **StarNinjas** (*20 Sword Sound Effects*), CC0. Détail : `assets/LICENCE-sons.txt`.
Inspirations assumées : *Bloodborne* (riposte, ville gothique), *Hollow Knight* (exploration), *Ultrakill*
(style, soin par le sang, nervosité), *Blasphemous* (iconographie), et la *Divine Comédie* de Dante (structure).
Polices : Grenze Gotisch, Alegreya Sans, IM Fell English (Google Fonts, licence OFL).
