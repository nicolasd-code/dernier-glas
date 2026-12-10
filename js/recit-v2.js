/*
 * Le Dernier Glas : textes ajoutés en version 2 (stèles, témoins, sanctuaires, cinématiques, nouvelle classe ; en v3, verbes des classes).
 * Complète G.Recit (recit.js). Aucun autre fichier ne contient de texte narratif : réécrire le jeu se fait ici.
 *
 * Fil rouge du lore (voir LORE.md) : l'Ordre du Glas a bâti sa puissance sur le sang d'un dieu tombé. Chaque cercle
 * garde la trace d'un de ses péchés. Les ÉCHOS que le héros récolte sont ce qui reste de la voix de la cloche dans le
 * sang des damnés : en les offrant à l'autel, il « communie » et devient plus fort, exactement comme les fidèles
 * avant lui. La progression du joueur EST la tentation du jeu. La fin le dit.
 */
(function (G) {
  'use strict';
  const R = G.Recit;

  // Stèles : trois par cercle (une près du départ, une dans le sanctuaire, une ailleurs), lues dans l'ordre.
  R.steles = {
    1: ['Ici, le premier fidèle but le Sang Clair. Il toussait depuis l’hiver. Il ne toussa plus jamais. Il ne dormit plus jamais non plus.',
      'Communier, disait l’Ordre : offrir l’écho de la cloche que l’on porte en soi, et recevoir la force du dieu. Les autels ont soif.',
      'Bourg de Vœlmor, an 1000 du Glas. Que nul ne sorte après la tombée de la cloche.'],
    2: ['Quarante ans, Aldric a tiré la corde. Il disait que la cloche ne chantait pas : elle répondait.',
      'Les orgues jouent seules depuis cette nuit. Écoute : elles cherchent la note qui manque.',
      'Ne prie pas ici. Ils écoutent encore.'],
    3: ['Chaque crâne a été payé. Le prix est gravé sous la mâchoire. L’Ordre tenait ses comptes.',
      'Les os se souviennent de leur prix. Ils veulent être remboursés.',
      'Ci-gisent les sonneurs. Aucun n’est mort de vieillesse.'],
    4: ['Le sang invendu fut versé ici, des siècles durant. Il a creusé son lit. Il a creusé ses morts.',
      'Les passeurs ne demandent pas d’obole. Ils demandent de la colère. Ils en ont toujours assez.',
      'Ne te penche pas sur l’eau. Ils te reconnaîtraient.'],
    5: ['Un prêtre demanda d’où venait le sang. On le scella dans le fer. Puis on scella ceux qui l’avaient écouté.',
      'La Cité de Dis n’a pas de porte. On n’y entre que par le doute.',
      'Le fer garde la chaleur mille ans. Le dieu aussi.'],
    6: ['Chaque arbre est un sonneur qui a lâché la corde. Les branches poussent dans le sens de la chute.',
      'Aldric n’est pas le premier. Il est seulement le dernier.',
      'Les harpies se nourrissent de remords. Ici, elles ne manquent de rien.'],
    7: ['Tu entends ce battement ? C’est lui. Il rêve qu’il se réveille.',
      'L’Ordre a appelé cela un miracle. Le dieu appelle cela une blessure.',
      'Plus bas, il n’y a plus de cercle. Il n’y a que la bouche.']
  };

  // Témoins : un mourant par cercle, qui parle tant qu'on reste près de lui, puis s'éteint et laisse une fiole.
  R.temoins = {
    1: { nom: 'Une lavandière', lignes: ['Tu n’as pas bu, toi. Ça se voit à tes yeux.', 'Ma fille a bu. Elle est quelque part dans la rue. Ne la regarde pas.', 'Descends. La cloche ne se sonnera pas toute seule.', 'Prends ma fiole. Moi, je n’en ai plus besoin.'] },
    2: { nom: 'Un enfant de chœur', lignes: ['Le Frère Aldric ? Il est toujours en haut. Il sonne. On l’entend pas, mais il sonne.', 'Il disait que si on écoute bien, la cloche donne des ordres.', 'Moi j’écoute plus. J’ai trop peur de comprendre.', 'Tiens. On me l’avait donnée pour la messe.'] },
    3: { nom: 'Un fossoyeur', lignes: ['Trente ans que j’enterre. Ils remontent plus vite que je creuse.', 'L’Ordre vendait les places près de l’autel. Les riches dorment mieux. Enfin, dormaient.', 'Si tu vois ma femme, elle a une bague en étain. Rends-la-lui.', 'Garde ça. Je creuserai mon trou moi-même.'] },
    4: { nom: 'Un passeur', lignes: ['Je ne fais plus traverser personne. Ils marchent sur le fleuve, maintenant.', 'La colère flotte. C’est pour ça qu’ils ne coulent jamais tout à fait.', 'Si tu te mets en rage, l’eau te prendra. Frappe froid.', 'Mon dernier paiement. Il est à toi.'] },
    5: { nom: 'Un hérétique libéré', lignes: ['Mon couvercle s’est ouvert quand la cloche s’est tue. J’ai cru que c’était le pardon.', 'Ce n’était pas le pardon. C’était l’appétit.', 'La réponse à ma question ? Le sang vient du dieu. Et le dieu, de nous.', 'Bois ça. J’aime mieux brûler sobre.'] },
    6: { nom: 'Une pendue qui respire encore', lignes: ['La corde a cassé. Le Bois ne m’a pas voulue.', 'Aldric est passé ici, avant. Il pleurait. Il disait que la cloche lui parlait de toi.', 'De toi, oui. Celui qui n’a jamais bu. Elle t’attend.', 'Prends. Je n’ai plus de gorge pour boire.'] },
    7: { nom: 'Le dernier prêtre', lignes: ['Tu as communié, n’est-ce pas ? Aux autels. Tu as offert les échos.', 'C’est ainsi que tout a commencé. Un peu de force, pour une bonne cause.', 'Il ne te reste qu’une chose à décider : le tuer, ou le remplacer.', 'Ma dernière fiole. Elle ne m’a jamais sauvé.'] }
  };

  R.sanctuaire = {
    titre: 'SANCTUAIRE',
    sous: 'Zone calme : rien ne t’atteint ici. La cloche garde ta progression, l’autel accepte tes échos.',
    invite: 'HAUT : COMMUNIER',
    autel: 'Offre les échos du glas que tu as arrachés aux damnés. Le dieu rend toujours ce qu’on lui donne. Il le rend avec intérêt.'
  };

  // Cinématiques : courtes, passables, chorégraphiées dans cinematique.js. Les répliques sont ici.
  R.cinematiques = {
    sonneur: [
      { qui: 'boss', texte: '… quarante ans… quarante ans que je tire…' },
      { qui: 'heros', texte: 'Lâche la corde, Aldric.' },
      { qui: 'boss', texte: 'Elle ne veut pas que je la lâche. Elle veut que TU la prennes.' }
    ],
    agonisant: [
      { qui: 'boss', texte: 'TU N’AS JAMAIS BU.' },
      { qui: 'heros', texte: 'Non.' },
      { qui: 'boss', texte: 'ALORS TU ES LE SEUL QUI PUISSE SONNER.' }
    ],
    // Gardiens des cercles 1, 3 à 6 (lot 13)
    bouc: [
      { qui: 'boss', texte: 'Une fiole, voyageur ? Un sou. Elle guérit de tout.' },
      { qui: 'heros', texte: 'Elle t’a guéri de quoi ?' },
      { qui: 'boss', texte: 'DE MON NOM.' }
    ],
    avare: [
      { qui: 'boss', texte: '… neuf cent douze… neuf cent treize…' },
      { qui: 'heros', texte: 'Je ne suis pas à vendre.' },
      { qui: 'boss', texte: 'TOUT LE MONDE A UN PRIX. LE TIEN EST DÉJÀ ÉCRIT.' }
    ],
    destrier: [
      { qui: 'heros', texte: 'Où est ton maître ?' },
      { qui: 'boss', texte: '(le cheval frappe le sang du sabot ; sous la surface, quelque chose remue)' },
      { qui: 'boss', texte: 'HHHRRRAAAH !' }
    ],
    heresiarque: [
      { qui: 'boss', texte: 'Tu viens le sauver ?' },
      { qui: 'heros', texte: 'Je viens le faire taire.' },
      { qui: 'boss', texte: 'ALORS J’AVAIS RAISON. ET JE NE PEUX PLUS TE LAISSER PASSER.' }
    ],
    veuve: [
      { qui: 'boss', texte: 'Tu l’as vu ? Il portait la corde de la cloche…' },
      { qui: 'heros', texte: 'Ils sont tous partis.' },
      { qui: 'boss', texte: 'ALORS RESTE AVEC MOI.' }
    ],
    gardien: [
      { qui: 'heros', texte: 'Encore une porte.' },
      { qui: 'boss', texte: '(la cloche de l’épreuve se met à sonner toute seule)' }
    ]
  };

  // Quatrième classe (v2)
  R.classes.fossoyeuse = {
    nom: 'La Fossoyeuse', titre: 'Gardienne des Ossuaires',
    recit: 'Elle a enterré tout son village en une nuit, seule, à la lueur des bûchers. Quand les tombes se sont rouvertes, elle a gardé la pelle. Elle sait où frapper : elle les a vus de près.',
    verbe: 'Le saut rend la ruée',
    armes: ['Triple saut, et chaque saut en l’air lui rend sa ruée', 'Piétinement : retomber sur un ennemi l’étourdit et rend tous les sauts. Elle saute de tête en tête', 'Exhumation (Art) : les morts jaillissent du sol tout autour d’elle et frappent. Chaque mise à mort rend de la Ferveur'],
    stats: { sauts: 3, ruees: 1 }
  };

  // Bestiaire des gardiens du lot 13
  Object.assign(R.bestiaire, {
    bouc: { nom: 'Maître Ansel, le Bouc du Bûcher', texte: 'Il vendait le Sang Clair sur la place, un sou la fiole. Il a bu la dernière. Les cornes ont percé son chapeau, le bûcher a pris dans sa barbe : il brûle depuis, et il vend toujours.' },
    avare: { nom: 'Le Trésorier des Ossuaires', texte: 'Il tenait le livre où l’Ordre inscrivait le prix de chaque mort. Il a gardé les âmes que personne n’a réclamées. Il les porte à ses chaînes, comme des lanternes. Il les compte.' },
    destrier: { nom: 'Le Destrier du Batelier', texte: 'Le Batelier s’est noyé de rage en frappant le fleuve. Son cheval l’attend sur la rive depuis. Il ne sait plus que charger.' },
    heresiarque: { nom: 'Sœur Ysolde, l’Hérésiarque', texte: 'Elle a écrit que le dieu mourait, et qu’il fallait le laisser mourir. L’Ordre l’a scellée dans le fer avec ses livres. Le dieu l’a chauffée mille ans, puis lui a donné des ailes, pour qu’elle chante qu’elle avait tort.' },
    veuve: { nom: 'La Veuve à la Lanterne', texte: 'Elle cherchait son mari parmi les pendus du bois, une lanterne à la main. Elle l’a trouvé. Elle a pris la corde d’à côté. Elle respire encore, et elle cherche toujours.' }
  });
})(window.G);
