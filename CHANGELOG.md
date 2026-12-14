# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), numérotation [SemVer](https://semver.org/lang/fr/).

## [4.5.0] « Le Champion » : 2026-12-14

Retour du joueur après un 7:58 sans mourir : oui aux écarts par cercle, et « une colo de son perso au hasard par
partie ; quand tu as fini, si tu as été moins rapide, ton champion avec la colo de ton record t'attend déjà à la fin
en ronflant, et si tu as été plus rapide il arrive après toi et te dit “c'est déjà fini ?” ».

### Ajouté
- **La livrée** : chaque partie tire au hasard les couleurs du héros parmi neuf (d'origine, Pourpre, Azur, Émeraude,
  Or, Sang, Cendre, Spectre, Charbon), jamais celle du champion. Elle vise une teinte, pas un décalage : « Azur » est
  bleu quelle que soit la classe. Elle se garde avec la partie, se lit dans la pause et sur l'écran de fin.
- **Le champion** : le record de temps de la classe garde sa livrée et le temps de chacun de ses cercles.
- **Les écarts par cercle** : l'écran des reliques dit le temps du cercle bouclé et le total, avec l'écart au
  champion (vert en avance, rouge en retard). L'écran de fin ajoute une colonne « Écart » et l'écart total.
- **La scène du champion**, dans l'arène de l'Agonisant :
  - plus lent que lui : il est déjà là, assoupi contre la cloche, il ronfle (« Rrrrr… pfffiou… »). Il arrive dès que
    le chrono dépasse son temps. À la fin, il se réveille et donne son temps ;
  - plus rapide : la fin arrive, puis lui, en courant : « Attends… c'est déjà fini ? » ;
  - le chrono est arrêté pendant la scène, puis vient l'écran de fin.

### Changé
- La colonne « Gardien » des tableaux par cercle devient **« Morts au gardien »**.
- Un record d'avant 4.5.0 n'a pas ses cercles : les meilleurs temps par cercle de la télémétrie servent de référence,
  et sa livrée est celle d'origine.
- La sauvegarde garde la livrée et la référence du champion prise au début de la partie (champs ajoutés, format
  compatible).

## [4.4.0] « Le Palmarès » : 2026-12-14

Retour du joueur, en pleine partie sur téléphone : « les scores sont enregistrés ? Le but, c'est le plus petit temps,
le plus de kills, ou garder son élan le plus longtemps. »

### Ajouté
- **Le palmarès**, par classe et sur l'appareil : plus petit temps pour finir le jeu, plus de mises à mort dans une
  partie, **élan 5 tenu le plus longtemps** d'affilée (en secondes), plus long combo.
- Les records **s'écrivent en jouant** (toutes les demi-secondes) : une partie abandonnée ou un téléphone qui
  s'éteint ne perd rien. Le temps, lui, compte à la fin d'une partie.
- **« RECORD ! »** s'annonce (une fois par partie et par record) quand on bat un ancien record.
- **Chrono de l'élan 5** à côté de la jauge (« 5,8 SEC »), doré quand il dépasse le record.
- Les records sont **en tête des Chroniques** (tableau par classe), dans la **pause** (avec le temps de la partie en
  cours), et l'**écran de fin** marque ceux qui viennent de tomber.

### Changé
- Les « meilleures nuits » de la v3 (temps de fin seulement) sont reprises dans le palmarès à la première lecture.
- La sauvegarde garde l'élan 5 le plus long de la partie en cours (champ ajouté, format compatible).

## [4.3.0] « Les Arènes » : 2026-12-14

Lot 25 (plan v6) : « les arènes sont trop petites, je parlais d'une arène de la taille d'un niveau ». Le format de
sauvegarde ne change pas.

### Ajouté
- **Des arènes de la taille d'un niveau** : 96 × 36 tuiles (quatre écrans de large, deux de haut), une forme par
  gardien : la place du bûcher et ses échafauds, le beffroi et ses poutres en étages, l'ossuaire aux planches qui
  cèdent, la longue berge du fleuve, la nef à piliers, le bois des pendus, la gorge ouverte du dieu. Des étages de
  planches tous les quatre rangs pour atteindre ceux qui volent.
- **Le gardien vous poursuit** : il se bat dans une fenêtre de 32 tuiles qui suit le héros d'un bout à l'autre de
  l'arène, et son plafond monte avec vous quand vous grimpez. Les charges qui arrivent au bord de cette fenêtre
  freinent ou pivotent ; seuls les vrais murs l'assomment.
- **Le monde suit l'état du gardien**, et chaque danger est annoncé (marque, texte, bouillonnement) :
  - Ansel : dès la phase 2, des **vagues de feu** courent au ras du sol (deux en phase 3) ; montez aux étages.
  - Aldric : dès la phase 2, des **cloches** se décrochent du beffroi au-dessus de vous (deux en phase 3).
  - Le Trésorier : chaque coup reçu **vole des échos** (affichés au-dessus de lui) ; il les **rend au double** en
    mourant.
  - Le Destrier : dès la phase 2, le **fleuve de sang monte** par crues (plus haut et plus longtemps en phase 3) ;
    seules les planches sont sûres.
  - Ysolde : à chaque phase, des **braseros s'éteignent** et la nuit s'épaissit ; votre lumière rétrécit.
  - La Veuve : à chaque phase, **deux pendus** descendent du plafond et balaient l'arène.
  - L'Agonisant : dès la phase 2, **des colonnes de sang** jaillissent sous vos pieds ; en phase 3, l'arène **bat
    comme un cœur**.
- Tout se calme à la mort du gardien (ou à la vôtre) : braseros rallumés, pendus remontés.

### Changé
- La tête de l'Agonisant et la cloche de la finale tombent aux deux bouts de la fenêtre du combat (proches à l'écran).

### Technique
- `G.Niveaux.areneGeante(qui, graine)` et `ARENES` (forme par gardien) remplacent les trois arènes dessinées.
- `G.Seigneurs.fenetre` / `majFenetre` : `b.arene` est la fenêtre, `b.arene.vraie` l'arène.
- `js/mondes.js` (`G.Mondes`) ; essai `node outils/essai-arenes.js`.

## [4.2.1] « Les Seigneurs » : 2026-12-14

### Corrigé
- **On ne sort plus d'une arène fermée.** La herse ne bouchait que cinq cases au ras du sol : depuis les plateformes, on
  sautait par-dessus et l'on restait bloqué de l'autre côté, le gardien hors d'atteinte. Elle ferme maintenant toute
  la hauteur de l'arène (et se dessine jusqu'au plafond). Garde-fou : un héros qui se retrouverait dehors pendant le
  combat est ramené dans l'arène. Essai : `node outils/essai-herse.js`.

## [4.2.0] « Les Seigneurs » : 2026-12-14

Lot 24 (plan v6) : le socle des combats de gardiens, qui étaient la partie la plus frustrante du jeu. Le format de
sauvegarde ne change pas.

### Ajouté
- **La garde et le CHOQUÉ** : quand un gardien arme ou déchaîne une attaque (brasier, glas, oboles, cabrade, chant,
  corde, larmes, regard), il est **INTOUCHABLE** (étincelles, le héros rebondit). Mais un coup porté à **élan 5**
  perce toujours la garde : le gardien est **CHOQUÉ** (« ?! » au-dessus de la tête, ralenti, secousse, gong), à terre
  1,6 s et prend une fois et demie les dégâts. Il lui faut 5 s pour s'en remettre (« PERCÉ ! » entre-temps).
- **Trois phases** pour chacun, à 66 % et 33 % de vie (repères sur la barre) : la caméra se tourne vers lui, il
  parle, l'arène tremble et des **éboulis** marqués tombent ; en phase 3 il entre en **rage** (plus vif, autre morceau
  pour l'Agonisant, le rock accélère).
- **Des répliques** dans des bulles : il se moque quand il vous blesse, crie quand il est choqué, change de ton à
  chaque phase, a ses derniers mots. Le héros répond, avec un ton propre à chaque classe.
- **Carte-titre** à l'entrée de l'arène : cercle, péché, nom et surnom du gardien.
- **Une musique par gardien** (plus tirée au hasard) : *Unholy Surge* pour Ansel, *Boss Battle #9* pour Aldric,
  *Silver Bullet* pour le Trésorier, *Hammer of the Berserker* pour le Destrier, *Boss Battle #8* pour Ysolde,
  *Monolith* pour la Veuve, *Boss Battle #10* puis *Plutonian Thrash* pour l'Agonisant.
- **Frère Aldric et l'Agonisant ont de vrais sprites dessinés** (Ars Notoria, Balmer d'après Redshrike, CC-BY 3.0) :
  Aldric change de forme à chaque phase (robe, incantation, ronces noires) ; l'Agonisant est un dieu de chair à
  tentacules, qui se tourne de face pour pleurer et regarder ; ses mains sont des tentacules de sang.

### Changé
- **Les gardiens sont des géants** : 2 à 2,4 fois plus grands, attaques et cordes à l'échelle.
- La caméra cadre le héros et le gardien ensemble pendant le combat.
- Le bandeau « ♪ » remonte au-dessus de la barre de vie du gardien.

### Technique
- `js/seigneurs.js` : la couche commune (fiches, garde, CHOQUÉ, phases, répliques, carte-titre, éboulis).
- `outils/essai-gardiens.js` frappe à élan 5 pour percer la garde.

## [4.1.0] « Le Vrai Rock » : 2026-12-14

Lot 19 : la vraie musique, enfin, et des bruitages enregistrés. Choix du joueur : « toutes, varie, surprends-moi ».

### Ajouté
- **22 morceaux de rock et de métal enregistrés**, libres (OpenGameArt : 20 en CC0, 2 en CC-BY 4.0 crédités),
  réencodés en MP3 léger au volume égalisé (27 Mo en tout, chargés un par un, à la demande).
- **Tirés au hasard selon le moment**, jamais un des trois derniers : 14 pour la route, 6 pour les gardiens (qui
  bouclent), 2 pour l'écran titre, et un morceau propre à chaque fin (coup de boule ou cloche).
- Le morceau **suit le jeu** : l'élan ouvre le son, au palier 5 il accélère, en Frénésie davantage. Dans un
  sanctuaire, il continue, étouffé comme à travers les murs. Fondu enchaîné entre deux morceaux.
- **« ♪ Titre · Auteur »** s'affiche en bas de l'écran quand un morceau commence.
- **77 bruitages enregistrés** (CC0 : rubberduck, StarNinjas) qui doublent les sons du jeu : lames, entrechocs de
  bouclier, coups, râles des monstres qui meurent, grognements du héros blessé, rugissement du Hurlement, **rot
  après la gnôle**, feu, chaînes de porte, roche qui s'effondre. Plusieurs variantes, hauteur légèrement variée.
- Réglages : « Style de musique » (Vrai rock, Rock synthé, Orgue) et « Bruitages enregistrés ».
- Si un fichier manque ou ne se lit pas, le rock synthétisé reprend tout seul.
- Licences : `assets/LICENCE-musique.txt`, `assets/LICENCE-sons.txt`, docs/ASSETS.md.

## [4.0.0] « Le Grand Monde » : 2026-12-14

Lot 23 (plan v5, retours du playtest de la 3.7) : des niveaux beaucoup plus grands, qu'on dévale au lieu d'y tomber.

### Changé
- **Un cercle est une seule longue route**, dans un seul sens : plus de rangées en zigzag ni de puits. Elle fait 35 à
  50 morceaux, de 1 400 à 2 100 tuiles de long, soit environ **trois fois** la v4.
- **Plus aucune descente verticale** : on descend par des **pentes** générées, faites pour courir à pleine vitesse.
  Quatre styles : escalier, corniches (ressauts de 2 à 4 tuiles), fosses à pics qu'on saute, toboggan (une marche
  toutes les deux colonnes, pour prendre l'élan). Les montées restent, et aucune n'est plus jouée à l'envers.
- Des **sanctuaires** (cloche, autel) tous les 8 à 11 morceaux, pour ne jamais perdre trop de chemin.
- Le ciel n'est ouvert qu'au-dessus des premiers morceaux ; le lointain s'assombrit avec la profondeur réelle.
- Les morceaux se peignent à l'approche (26 au plus en mémoire) : le grand monde reste à 60 images/s.
- Sauvegarde v4 : une partie v3 reprend au seuil de son cercle (le plan a changé), le reste est gardé.

### Ajouté
- **Chemins annexes** : 7 pentes sur 10 en portent un. Une **route haute** de planches reste en l'air pendant que le
  sol plonge, avec une fiole au bout. Une **grotte** se cache sous un palier : on y tombe par un trou et on en
  ressort en sautant à travers des planches.
- Le vérificateur de niveaux contrôle la route (une seule, porte au bout, au moins 30 morceaux et 1 200 tuiles,
  aucune descente verticale) et 300 pentes générées (bords libres, sol qui ne remonte pas, fosses de 5 tuiles au plus).

## [3.7.0] « Le Coup de boule » : 2026-12-11

Lots 20 et 21 : un héros qui se rit de tout, et une fin à deux voies.

### Ajouté
- **La fin à deux voies**, choisie en jouant : l'Agonisant tombé, l'arène reste fermée, sa tête roule à un bout et
  la cloche attend à l'autre. **Haut devant la cloche** : la fin d'avant (on devient le Sonneur). Ou on prend son
  élan d'un mur à l'autre jusqu'au **palier 5** et on fonce dans le front du dieu : **COUP DE BOULE**, impact frame,
  le dieu éclate, la cloche se fend, première aube depuis mille ans. En dessous du palier 5, le dieu encaisse et
  renvoie le héros comme un mur (un peu d'élan en plus), et le héros se moque de lui-même. Mourir pendant la finale
  ramène près de la cloche, sans refaire le combat. L'écran de fin et les Chroniques notent la fin obtenue.
- **Cris du héros** sur les gros moments (palier 5, rebond, trois mises à mort coup sur coup, gnôle) :
  « TROP LENTS ! », « SUIVANT ! », « CUL SEC ! »… Désactivables (Paramètres → Jeu, « Cris du héros »). Le Pénitent,
  sans langue, ne crie pas.
- Répliques de résurrection propres à chaque classe ; le Pénitent ne revient qu'avec des gestes (« il fait un doigt
  d'honneur vers le bas »).
- `outils/essai-fin.js` : la finale (arène fermée, tête et cloche aux deux bouts), coup de boule trop lent puis au
  palier 5, la cloche, la mort pendant la finale, le compte des fins.

### Modifié
- **Le ton** : le monde reste tragique, le héros ne l'est plus. Nouvelles présentations des quatre classes (le
  Chasseur, bourreau viré pour excès de zèle ; la Saignée, chirurgienne ravie ; le Pénitent, qui se moque par
  gestes ; la Fossoyeuse, payée à la tombe), nouvelles réponses au Prieur (« Enfin. J'ai cru que tu allais me laisser
  pourrir là jusqu'à la fin du monde. Ah. C'est la fin du monde. »), les 28 mots devant les gardiens réécrits, les
  répliques du héros dans les cinématiques aussi. « Comme tu m'as fait pendre ma sœur » disparaît. Les stèles et les
  témoins restent sombres. `LORE.md` suit.

## [3.6.0] « La Gnôle » : 2026-12-11

Lot 18 : les verbes à pleine vitesse. Défaut constaté par le joueur : les Arts se lançaient à l'arrêt et cassaient
l'élan. Tout se fait maintenant en courant.

### Ajouté
- **Le Hurlement** remplace les quatre Arts : le héros hurle sans ralentir, ce qui le colle est renversé et une onde
  de choc part devant lui, toujours plus vite que lui, d'autant plus large et violente que l'élan est haut (presque
  deux fois plus haute au palier 5). Elle étourdit, brise les boucliers et les projectiles ennemis. Chaque classe
  garde sa touche : le tromblon du Chasseur tire dans le cri (gerbe de plombs, brise qui prend son élan), l'onde de
  la Saignée fait éclater le sang et la soigne, celle du Pénitent rebondit deux fois sur les murs, celle de la
  Fossoyeuse fait jaillir les morts tout du long. La Ferveur se remplit 25 % plus vite par palier d'élan.
- **La gnôle** (le bouton Fiole) : rien de magique, de l'alcool. Une gorgée au vol, sans s'arrêter ni lâcher la
  ruée ou le saut ; elle rend un cœur et lance la **Frénésie** : six secondes (douze avec le talent « Double
  ration ») où l'élan monte jusqu'à **7 paliers** (IVRE, DÉLIRE ; dégâts ×4, vitesse ×6), bords de l'écran rouges qui
  battent, musique qui s'emballe. On peut boire même en pleine santé, pour la Frénésie.
- **Résurrection dans la flamme** : plus d'écran d'échec. À la mort, le héros revient dans une colonne de flammes à
  la dernière cloche sonnée et lâche une réplique (20, dont « Satan n'est qu'une petite bite. » et « Encore une
  partie de poker gagnée. »), jamais deux fois de suite. Les morts restent comptées (télémétrie, Chroniques).
- `outils/essai-verbes.js` : Hurlement en course (vitesse gardée, onde devant, portée, taille selon l'élan,
  projectiles brisés, touche de chaque classe), gnôle en courant, Frénésie à 7 puis retour à 5, résurrection.

### Modifié
- **L'Envers est retiré** (le code reste, éteint) ; le talent « Double Envers » devient « Double ration ».
- Les fioles deviennent des flasques de gnôle (butin, reliques, talents, aides).

## [3.5.0] « L'Élan » : 2026-12-11

Premier lot de la version 4, sous la règle d'or du joueur : « Si ça ne marche pas, as-tu essayé en allant cinq fois
plus vite ? »

### Ajouté
- **Jauge d'élan** (cinq paliers, sous la Ferveur) : elle monte en continu tant qu'on fonce dans la direction tenue,
  au sol comme en l'air (palier 5 en neuf secondes de course pure), et plus vite avec les mises à mort, les ruées,
  les rebonds sur les têtes et les rebonds muraux. La vitesse suit : **×5 au palier 5**. Chaque palier s'annonce
  (ÉLAN, FURIE, BOLIDE, CINQ FOIS PLUS VITE), la traînée apparaît au palier 3 et change de couleur, les lignes de
  vitesse au palier 4.
- **Plus vite = plus fort** : dégâts × (1 + 0,5 par palier au-dessus du premier), soit ×3 au palier 5. Dès le
  palier 3, la vitesse brise les boucliers et les monstres ordinaires **éclatent au contact** ; au palier 5, les
  élites aussi.
- **Rebond mural** : un mur heurté lancé (ou en ruée) fige le héros contre lui une fraction de seconde ; Saut ou Ruée
  pendant ce temps le renvoie dans l'autre sens avec tout son élan, plus un bonus (éclair, étincelles, micro-arrêt,
  « clang »). Fenêtre manquée : rebond mou et un palier de perdu. Réglable dans Paramètres → Jeu, « Rebond sur les
  murs » (0,18 / 0,26 / 0,4 s) ; plus longue pour le Pénitent, dont le ricochet nourrit aussi l'élan.
- `outils/essai-elan.js` : courbe d'accélération, retombée à l'arrêt, dégâts par palier, rebond réussi (saut et
  ruée) et manqué, pas de traversée de mur à pleine vitesse, contact qui fait éclater, bouclier brisé.
- **Commandes à la souris** : les boutons de la souris (gauche, droit, milieu, latéraux) et la molette se remappent
  comme des touches ; préréglage « Clavier + souris » dans Paramètres → Commandes (clic gauche Ruée, clic droit Art,
  clic molette Fiole).

### Modifié
- On **perd l'élan** en restant planté au sol, en faisant demi-tour lancé, en ratant un rebond mural ; un coup reçu
  coûte un palier, pas tout. La ruée ne casse plus la vitesse (on garde au moins la vitesse de course) et va plus vite
  avec l'élan.
- La caméra regarde plus loin devant à haute vitesse ; la musique s'emballe avec l'élan.
- La Frénésie du lot 15 (+30 % de vitesse en tuant vite) est remplacée par l'élan ; elle reviendra avec la Gnôle
  (lot 18).

## [3.4.0] « La Grille » : 2026-12-11

Réponse au playtest de la 3.3 : « pourquoi des ennemis humains marchent à l'envers ? », « la deuxième et la troisième
classe ont des sprites qui collent pas », « une petite animation d'intro où on te pousse hors de la grille ».

### Ajouté
- **Scène du cachot** au début de chaque nouvelle partie : la herse de la prison de l'Ordre se lève, on jette le
  héros dans la rue d'un coup de hampe, la herse retombe, et le **Prieur Corvin**, lanterne à la main derrière les
  barreaux, donne l'ordre : descendre jusqu'à ce qui saigne au fond, le faire taire, que la cloche puisse sonner. Le
  héros répond selon sa classe (le Pénitent, sans langue, frappe sa cuirasse). Passable, désactivable comme les
  autres cinématiques ; le titre du cercle vient ensuite. La grille reste au bout de la rue, fermée.
- **Un mot par classe devant chaque gardien** : chaque héros a sa dernière réplique avant le choc (28 répliques,
  `R.motifs`).
- **Vrais sprites pour la Saignée, le Pénitent et la Fossoyeuse** (packs CC0 de LuizMelo) : la Saignée est une
  chasseresse encapuchonnée à la lance, recolorée pourpre ; le Pénitent un chevalier en armure ; la Fossoyeuse une
  guerrière blême à la cape. Les traînées de coup des planches sont retirées (le jeu dessine les siennes), chaque
  héros a une pose à genoux pour les atterrissages et la scène du cachot. Le Chasseur ne change pas.
- `outils/essai-cachot.js` : la scène jouée jusqu'au bout, passée pour chaque classe, la grille infranchissable,
  les répliques de chaque classe. Accès direct : `index.html#cachot-<classe>`.

### Modifié
- **Crânes volants** plus sombres et plus rouges : ils ne sortent plus de l'ombre comme sous un projecteur
  (corbeau rouge sang, harpie lie-de-vin).
- Lore : le Pénitent porte l'épée de son ordre, la Fossoyeuse l'épée du seigneur qu'elle venait d'enterrer (comme
  sur leurs nouveaux sprites).

### Corrigé
- **Échap ne passait pas les cinématiques** : la boucle de jeu prenait la touche Pause avant la scène. Échap (et
  Start) passent de nouveau toute cinématique, comme Saut, Frappe et le toucher.
- Les villageois du Bourg (Fiévreux, Porte-Bûcher, Pèlerin) marchaient à reculons : leurs planches regardent déjà
  à droite, l'atlas les retournait à tort.
- La Fossoyeuse n'est plus le Chasseur recoloré, et la Saignée et le Pénitent n'empruntent plus le moine torse nu et
  l'épéiste blond des planches GothicVania (retirés de l'atlas).

## [3.3.0] « Le Sang et le Rock » : 2026-12-10

Réponse au playtest de la 3.2 : « il faut DU ROCK, ça manque de SANG, il faut rendre tout ça ENCORE PLUS NERVEUX ».

### Ajouté
- **Musique rock**, synthétisée comme le reste : deux guitares saturées doublées à gauche et à droite (étouffées ou
  en quintes ouvertes), une basse, une batterie (rock, galop, lourd, marche, blast selon le cercle) et une guitare
  solo avec écho quand le combat s'emballe. Un riff par cercle et un pour les gardiens ; le glas et l'orgue
  restent en fond. La musique monte avec le nombre d'ennemis et la Frénésie. Les sanctuaires restent calmes.
  Réglage **Style de musique** (Audio) pour revenir à l'orgue.
- **Vitesse du jeu** (Jeu) : normale, **nerveuse** (+15 %, par défaut), frénétique (+30 %). Tout le monde accélère,
  les sauts gardent leur forme.
- **Frénésie** : chaque mise à mort rapproche le héros de +30 % de vitesse, avec une traînée rouge ; elle retombe si
  on arrête de tuer.
- **Sang** : geysers qui pulsent sur les plaies des morts (et des gardiens), le héros se couvre du sang des
  monstres tués près de lui (qui goutte et laisse des empreintes), gardiens qui saignent plus fort et explosent en
  fin de combat. Nouveau niveau **Déluge** ; **Carnage** par défaut ; tous les niveaux sont plus généreux.

### Corrigé
- Le Trésorier des Ossuaires (gardien du cercle 3) pouvait disparaître après un plongeon (position NaN) et bloquer
  l'arène. Il garde sa hauteur de vol, et un garde-fou ramène tout gardien dans son arène. L'essai des gardiens le
  vérifie.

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
