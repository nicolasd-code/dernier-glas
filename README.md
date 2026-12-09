# Le Dernier Glas

> *Il n'y aura pas d'aube. Chasse quand même.*

**Version 2.0.0 « Les Sept Cercles »** · jeu d'action-plateforme en pixel art, gothique et sanglant, jouable dans le
navigateur (ordinateur et téléphone en paysage). Aucun fichier image ni son : tout est dessiné et synthétisé par le code.

---

## Le jeu

Vœlmor, la nuit où la cloche s'est tue. Pendant mille ans, l'Ordre du Glas a bu le sang d'un dieu tombé pour guérir,
puis pour vivre, puis pour ne plus mourir. Cette nuit, le dieu se réveille et la ville descend avec lui.
Tu es l'un des derniers chasseurs. Tu descends aussi, cercle après cercle, jusqu'à la gorge du dieu.

### La boucle de jeu

1. **Descendre** un cercle : trois rangées qui serpentent vers le bas (une vers la droite, une vers la gauche, une vers
   la droite), reliées par des puits. Plus on descend, plus il fait noir.
2. **Tuer** pour récolter les *échos de sang*. Le combo multiplie les échos ; le **rang de style** (D → SSS) aussi,
   et il ne récompense pas la vitesse mais la *variété*.
3. **Se reposer** dans les **zones calmes** (le seuil et un sanctuaire par rangée) : aucun ennemi n'y entre, la partie
   y est sauvegardée, la cloche y rend vie et fioles.
4. **Communier** à l'autel : dépenser ses échos pour monter en rang (Force, Vigueur, Célérité, Foi) et éveiller des
   talents. Le héros change d'apparence avec ce qu'il devient.
5. **Survivre à l'épreuve** au bout du cercle (arène à trois vagues ou gardien), choisir une relique, descendre.

### Les sept cercles

| # | Cercle | Péché | Gardien |
|---|--------|-------|---------|
| 1 | Le Bourg Écarlate | la Crédulité | épreuve |
| 2 | La Cathédrale du Glas | la Dévotion | Frère Aldric, le Sonneur Pendu |
| 3 | Les Ossuaires | l'Avarice | épreuve |
| 4 | Le Fleuve Pourpre | la Colère | épreuve |
| 5 | La Cité de Dis | l'Hérésie | épreuve |
| 6 | Le Bois des Pendus | le Désespoir | épreuve |
| 7 | La Gorge du Dieu | l'Orgueil | L'Agonisant |

La structure s'inspire de l'*Enfer* de Dante : une descente en spirale, un péché par cercle, et un monde qui devient
plus étouffant à chaque étage.

### Les quatre classes

| Classe | Arme | Art (jauge de Ferveur pleine) | Particularité |
|--------|------|-------------------------------|---------------|
| **Le Chasseur** | scie-crochet, trois coups | Tromblon : brise l'élan d'un ennemi | équilibré |
| **La Saignée** | dards de sang (tir 8 directions) | Hémorragie : fait exploser le sang autour d'elle, soigne | se soigne en tuant |
| **Le Pénitent** | masse d'airain, lente | Sentence : colonnes de lumière devant lui | super-armure, écrasement |
| **La Fossoyeuse** *(nouveau)* | pelle, longue allonge, soulève un coup sur deux | Exhumation : des ossements jaillissent des deux côtés et clouent au sol | chaque mise à mort remplit la Ferveur |

### Ce qui rend le combat nerveux

- **Ruée** qui traverse les ennemis et se recharge quand elle touche : on enchaîne en l'air sans toucher le sol.
  Traverser deux ennemis ou plus déclenche une **impact frame** (écran noir, silhouettes blanches, entaille rouge).
- **Bain de sang** (inspiré d'*Ultrakill*) : tuer au contact soigne. Le jeu pousse à rester dans la mêlée.
- **Riposte** : frapper vite après avoir été touché rend une partie de la vie perdue.
- **L'Envers** : à la mort, on bascule une fois dans un monde-reflet ; faucher assez d'âmes ramène à la vie.
- **Pièges** que l'on peut retourner contre les ennemis (jets de flammes, broyeurs, pics rétractables) : une mise à
  mort par piège rapporte beaucoup de style.

### Le monde raconte

- **Stèles** gravées (trois par cercle), **témoins** mourants qui parlent tant qu'on reste près d'eux, puis laissent
  une fiole.
- **Énigme des clochettes** : la stèle de la salle donne l'ordre, il faut les frapper (ou les toucher d'un projectile)
  dans cet ordre pour lever la herse et ouvrir le reliquaire.
- **Cinématiques** avant les gardiens : le héros nerveux, la caméra entre les deux personnages, zoom, bandes noires,
  bulles de texte, puis le premier choc. Toujours passables.
- Tout ce qui a été lu ou entendu s'ajoute aux **Chroniques** (lore, bestiaire, inscriptions, témoins).

---

## Commandes

| Action | Clavier (défaut) | Tactile |
|--------|------------------|---------|
| Se déplacer | ZQSD (WASD en QWERTY) ou flèches | pouce gauche, n'importe où |
| Sauter (double saut, saut mural) | Espace ou K | bouton Saut |
| Frapper (+ direction : haut, bas) | J ou X | bouton Frappe |
| Art | maintenir Frappe jauge pleine, ou I / E | maintenir Frappe |
| Ruée | L ou Maj gauche | bouton Ruée |
| Boire une fiole | F ou R (aussi automatique sous 30 % de vie) | automatique |
| Communier à l'autel | Haut devant l'autel | stick vers le haut |
| Pause / passer une cinématique | Échap ou P | bouton pause / toucher |

Toutes les touches se changent dans **Paramètres → Commandes**. Les touches sont lues par position physique
(`KeyboardEvent.code`) : ZQSD sur AZERTY et WASD sur QWERTY sont le même réglage.

### Paramètres

- **Jeu** : aide au saut (stricte, normale, généreuse : *coyote time* et mémoire du saut), intensité du sang
  (sobre, normal, carnage), cinématiques, chiffres de dégâts.
- **Audio** : volume général, musique, effets sonores.
- **Commandes** : remappage complet, deux touches par action.
- **Accessibilité** : secousses de l'écran, éclairs et impact frames (à couper si la lumière clignotante te gêne),
  vibrations.

---

## Lancer le jeu

Le jeu est un site statique : `index.html`, `css/`, `js/`. Pas de compilation, pas de dépendance.

```bash
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000`. (Ouvrir `index.html` directement fonctionne aussi dans la plupart des navigateurs.)

Accès direct pour tester une classe sur un cercle : `http://localhost:8000/#essai-fossoyeuse-5`.

La sauvegarde est dans le `localStorage` du navigateur (format versionné, migré automatiquement depuis la v1).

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
  son.js              bruitages et musique synthétisés (Web Audio)
  entree.js           clavier (remappable), manette tactile, vibrations
  recit.js            textes v1 : prologue, classes, cercles, bestiaire, reliques, fin
  recit-v2.js         textes v2 : stèles, témoins, sanctuaires, énigme, cinématiques, Fossoyeuse
  niveaux.js          morceaux de niveau (ASCII) et plan des cercles en zigzag
  decor.js            ambiances et décors procéduraux des sept cercles
  monde.js            construction d'un cercle, tuiles, collisions, pièges du décor
  effets.js           particules, sang, lumières, secousses, impact frames
  rpg.js              attributs, talents, rang, évolution visuelle du héros
  style.js            rang de style D -> SSS
  joueur.js           le héros : physique, coyote time, ruée, fioles, dessin
  ennemis.js          bestiaire et IA
  combat.js           coups, ruée, Arts, projectiles, mises à mort, bain de sang
  boss.js             les gardiens
  bulles.js           bulles de texte (DOM) accrochées au monde
  elements.js         zones calmes, autels, stèles, témoins, pièges, énigme
  cinematique.js      scènes d'entrée des gardiens
  jeu.js              boucle (pas fixe 1/120 s), caméra, rendu, sauvegarde, arènes
  parametres.js       écran Paramètres (onglets générés depuis les données)
  interface.js        menus et liaisons DOM, démarrage
outils/               tests et outils de développement (Node + Playwright)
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
node outils/essai-elements.js
```

Essai des systèmes v2 dans le vrai jeu : zone calme, autel et RPG, sauvegarde et migration, stèle, témoin, énigme,
impact frame, bain de sang, style, cinématique.

```bash
node outils/carte.js 3
```

Dessine la carte d'un cercle (`outils/captures/carte-3.png`) : zones calmes en vert, puits en bleu, arène en violet…

---

## Version

**2.0.0 « Les Sept Cercles »** : voir [CHANGELOG.md](CHANGELOG.md) pour le détail, et [PLAN.md](PLAN.md) pour la
méthode et la suite.

La numérotation suit [SemVer](https://semver.org/lang/fr/) : majeur quand la sauvegarde ou la structure du jeu change,
mineur pour du contenu ou un système ajouté, correctif pour une correction. La version est aussi dans `js/base.js`
(`G.VERSION`) et affichée sur l'écran titre.

## Crédits

Conception, code, pixel art procédural, sons et textes : le projet *Le Dernier Glas*.
Inspirations assumées : *Bloodborne* (riposte, ville gothique), *Hollow Knight* (exploration), *Ultrakill*
(style, soin par le sang, nervosité), *Blasphemous* (iconographie), et la *Divine Comédie* de Dante (structure).
Polices : Grenze Gotisch, Alegreya Sans, IM Fell English (Google Fonts, licence OFL).
