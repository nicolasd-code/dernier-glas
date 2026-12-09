# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), numérotation [SemVer](https://semver.org/lang/fr/).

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
