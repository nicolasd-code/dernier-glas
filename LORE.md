# La bible de Vœlmor

Référence pour écrire du texte, dessiner un ennemi ou concevoir un cercle. Les textes du jeu eux-mêmes sont dans
`js/recit.js` (v1) et `js/recit-v2.js` (v2) : **aucun autre fichier ne contient de narration**.

## Le mythe

Il y a mille ans, un dieu tomba sur la lande de Vœlmor et ne mourut pas. Sur sa chair on bâtit une ville, dans sa gorge
une cathédrale, et tout en haut une cloche, pour qu'il ne se réveille jamais.

Son sang suintait des fondations. **L'Ordre du Glas** le recueillait, le bénissait et le versait aux fidèles : le
*Sang Clair*. Il guérissait tout. Il guérissait trop. Ceux qui en buvaient ne toussaient plus, ne vieillissaient plus,
ne dormaient plus.

Pendant mille ans, chaque nuit, la cloche a sonné. Cette nuit, le sonneur, **Frère Aldric**, s'est pendu à sa propre
corde. La cloche s'est tue, la lune s'est mise à saigner, et ceux qui avaient bu ont cessé d'être des hommes.

Le héros n'en a jamais bu. C'est pour ça qu'on l'a sorti du cachot.

## La grille et l'ordre

Le jeu s'ouvre sur la prison de l'Ordre, au bout d'une rue du Bourg. La herse se lève, on jette le héros dehors avec
ses armes, la herse retombe. Derrière les barreaux, une lanterne : **le Prieur Corvin**, le dernier prêtre de l'Ordre
resté en haut. Il donne l'ordre :

> Debout. Tu n'as jamais bu le Sang Clair : il ne te commande pas. C'est pour ça que tu respires encore.
> La cloche s'est tue. Descends sous la ville, cercle après cercle, jusqu'à ce qui saigne au fond.
> Fais-le taire. Il faut que la cloche puisse sonner de nouveau.
> (…)
> Cette grille ne se rouvrira pas. Ne remonte que pour sonner.

**Ce que le Prieur ne dit pas** : il ne veut pas un sauveur, il veut un sonneur. Celui qui n'a jamais bu est le seul
qui puisse tenir la corde sans devenir un monstre (l'Agonisant le crie, la fin le montre). « Ne remonte que pour
sonner » se relit après la fin. La grille ne se rouvre jamais : dans le premier cercle, elle sert de mur.

La mission du joueur est donc simple et dite dès la première minute : **descendre les sept cercles et faire taire ce
qui saigne au fond**. Le reste (la communion, le prix) se découvre en route.

## Pourquoi chacun descend

Chaque chasseur répond au Prieur à sa façon, et a un dernier mot pour chaque gardien (`R.motifs`), dit juste avant le
choc. Ces mots tracent un motif par classe :

- **Le Chasseur** descend pour se venger de l'Ordre qui lui a fait pendre sa sœur (« Tu me feras pendre, comme tu
  m'as fait pendre ma sœur ? »). Devant les gardiens, il parle de corde et de pendaisons.
- **La Saignée** descend en soignante, à sa façon : achever, refermer (« Mille ans de saignée. Il est temps que je
  referme. »).
- **Le Pénitent** n'a plus de langue : il répond par des gestes (frapper sa cuirasse, jeter la bourse de son ordre,
  incliner la tête devant l'Hérésiarque). Il expie.
- **La Fossoyeuse** descend enterrer ce qui ne reste pas sous terre (« J'ai enterré tout un village. Je peux bien
  enterrer un dieu. »).

## Le fil rouge : la communion

Les **échos** que le héros arrache aux damnés sont ce qui reste de la voix de la cloche dans leur sang. À l'autel, il
les offre et devient plus fort : il **communie**, exactement comme les fidèles avant lui. Le jeu ne le dit pas en face ;
les stèles, les témoins et l'apparence du héros (qui se teinte, s'auréole, finit couronné) le montrent.

La fin referme la boucle : l'Agonisant vaincu, quelqu'un doit sonner la cloche. Le héros monte au clocher et tire la
corde. *Chaque nuit. Pour mille ans.* Il est devenu le Sonneur.

**Règle d'écriture** : la progression du joueur est la tentation du jeu. Tout texte qui parle de force, de sang ou de
récompense doit pouvoir se lire deux fois.

## Les sept cercles

Chaque cercle garde la trace d'un péché de l'Ordre. Ordre de descente, du plus humain au plus divin.

| # | Cercle | Péché | Ce qui s'y est passé | Témoin |
|---|--------|-------|----------------------|--------|
| 1 | Le Bourg Écarlate | Crédulité | les fidèles du Sang Clair allument des bûchers et cherchent qui brûler | une lavandière |
| 2 | La Cathédrale du Glas | Dévotion | les fidèles prient encore, sans visage ; Aldric se balance dans le clocher | un enfant de chœur |
| 3 | Les Ossuaires | Avarice | mille ans de morts vendus au prix de leur sang ; les os se souviennent comment marcher | un fossoyeur |
| 4 | Le Fleuve Pourpre | Colère | le sang invendu jeté dans un fleuve ; les noyés de rage s'y battent encore | un passeur |
| 5 | La Cité de Dis | Hérésie | les prêtres qui ont douté, scellés vivants dans des tombeaux de fer chauffés par le dieu | un hérétique libéré |
| 6 | Le Bois des Pendus | Désespoir | chaque sonneur qui a lâché la corde est devenu un arbre ; Aldric n'est pas le premier | une pendue qui respire encore |
| 7 | La Gorge du Dieu | Orgueil | les murs respirent, le sol a un pouls ; le dieu agonise depuis mille ans et il a faim | le dernier prêtre |

## Les gardiens

Un gardien par cercle, au bout du cercle, dans une arène qui se ferme. Chacun incarne le péché de son cercle.

| # | Gardien | Ce qu'il était | Ce qu'il dit |
|---|---------|----------------|--------------|
| 1 | **Maître Ansel, le Bouc du Bûcher** | il vendait le Sang Clair sur la place, un sou la fiole ; il a bu la dernière, les cornes ont percé son chapeau, le bûcher a pris dans sa barbe | « Elle guérit de tout. » Elle l'a guéri de son nom |
| 2 | **Frère Aldric, le Sonneur** | le sonneur pendu à sa propre corde, qui tire encore | « Elle veut que TU la prennes. » |
| 3 | **Le Trésorier des Ossuaires** | il tenait le livre du prix de chaque mort ; il porte à ses chaînes les âmes que personne n'a réclamées | il compte, et le prix du héros « est déjà écrit » |
| 4 | **Le Destrier du Batelier** | le cheval du passeur noyé de rage ; il l'attend sur la rive et ne sait plus que charger | il ne parle pas ; sous le sang, quelque chose remue |
| 5 | **Sœur Ysolde, l'Hérésiarque** | elle a écrit qu'il fallait laisser mourir le dieu ; scellée dans le fer, chauffée mille ans, puis ailée pour chanter qu'elle avait tort | « J'avais raison. Et je ne peux plus te laisser passer. » |
| 6 | **La Veuve à la Lanterne** | elle cherchait son mari parmi les pendus ; elle l'a trouvé, a pris la corde d'à côté, et respire encore | « Reste avec moi. » |
| 7 | **L'Agonisant** | le dieu tombé lui-même, dans sa propre gorge | « TU N'AS JAMAIS BU. ALORS TU ES LE SEUL QUI PUISSE SONNER. » |

Tous disent la même chose de trois façons : l'Ordre a vendu, prié, compté, douté, désespéré, et c'est au héros de
reprendre la corde. Les cinématiques sont dans `R.cinematiques`, le bestiaire dans `R.bestiaire` (`js/recit-v2.js`).

## Les chasseurs

- **Le Chasseur**, ancien bourreau de l'Ordre. Il a pendu sa propre sœur quand elle a commencé à changer.
- **La Saignée**, chirurgienne défroquée. Elle a goûté le sang des fiévreux qu'elle soignait ; elle n'a plus besoin de
  scalpel.
- **Le Pénitent**, chevalier de la Lanterne. Il a juré de porter l'épée de son ordre jusqu'au fond du dieu. Il n'a plus de langue.
- **La Fossoyeuse**, gardienne des Ossuaires. Elle a enterré tout son village en une nuit, seule, à la lueur des
  bûchers. Quand les tombes se sont rouvertes, elle a pris l'épée du seigneur qu'elle venait d'enterrer.

## L'Envers

L'autre côté de la mort, un reflet froid et bleu du monde. On n'y reste pas : fauche assez d'âmes ou trouve une cloche,
et tu remontes. Meurs encore, et c'est fini. Les ombres qui y rôdent sont ce qui reste de ceux qui n'ont pas remonté.

## Ton et style

- Phrases courtes. Présent. Tutoiement du joueur.
- Le macabre est concret (une corde tiède, des os qui comptent), jamais gratuit ni explicatif.
- Les gardiens parlent peu ; un cri en capitales vaut une page.
- Pas de nom propre moderne, pas d'humour qui casse l'ambiance.
