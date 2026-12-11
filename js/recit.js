/*
 * Le Dernier Glas : le récit. Prologue, classes, cercles (zones), bestiaire, reliques, fins et phrases de mort.
 * Tout le texte du jeu est ici (et dans recit-v2.js) : traduire ou réécrire le jeu ne touche aucun autre fichier.
 */
(function (G) {
  'use strict';
  G.Recit = {
    prologue: [
      'Il y a mille ans, un dieu tomba du ciel sur la lande de Vœlmor. Il ne mourut pas.',
      'Sur sa chair, on bâtit une ville. Dans sa gorge, une cathédrale. Et tout en haut, une cloche, pour qu’il ne se réveille jamais.',
      'Son sang suintait des fondations. L’Ordre du Glas le recueillait, le bénissait, le versait aux fidèles. Il guérissait tout. Il guérissait trop.',
      'Pendant mille ans, chaque nuit, la cloche a sonné.',
      'Cette nuit, le sonneur s’est pendu à sa propre corde. La cloche s’est tue. La lune s’est mise à saigner.',
      'Ceux qui avaient bu le sang ont cessé d’être des hommes.',
      'Toi, tu n’en as jamais bu. C’est pour ça qu’on t’a sorti du cachot, qu’on t’a rendu tes armes, et qu’on a refermé la grille derrière toi.',
      'Il n’y aura pas d’aube. Chasse quand même.'
    ],
    classes: {
      chasseur: {
        nom: 'Le Chasseur', titre: 'Bourreau renvoyé de l’Ordre',
        recit: 'L’Ordre l’a viré pour excès de zèle. Il a pendu des évêques, des barons, un âne. Il trouve que la fin du monde, c’est ce qui lui est arrivé de plus drôle. Sa scie-crochet n’a jamais été nettoyée : ça porte malheur.',
        verbe: 'Double ruée',
        armes: ['Double saut, et surtout deux ruées en l’air au lieu d’une, qui se rechargent plus vite',  'Hurlement (Art) : il hurle en pleine course, l’onde de choc part devant lui et le tromblon tire dans le cri. Qui prenait son élan est brisé : le coup suivant est Viscéral'],
        stats: { sauts: 2, ruees: 2 }
      },
      saignee: {
        nom: 'La Saignée', titre: 'Chirurgienne défroquée',
        recit: 'Elle opérait à l’hospice de Sainte-Vaële, et elle adorait ça. Puis l’Ordre a interdit d’ouvrir les gens. Maintenant, toute la ville est malade, et plus personne ne lui interdit rien. Elle n’a jamais été aussi heureuse.',
        verbe: 'Grande ruée',
        armes: ['Double saut', 'Grande ruée : sa ruée va deux fois plus loin', 'Suspension : chaque ruée qui touche la fige un instant en l’air. Elle ne redescend pas tant qu’elle touche', 'Hurlement (Art) : l’onde fait éclater le sang de tout ce qu’elle traverse, et la soigne'],
        stats: { sauts: 2, ruees: 1, longue: true }
      },
      penitent: {
        nom: 'Le Pénitent', titre: 'Chevalier de la Lanterne',
        recit: 'Il a juré de porter l’épée de son ordre jusqu’au fond du dieu. On lui a coupé la langue pour qu’il ne jure plus d’autre chose. Ça n’a rien changé : il se moque de tout le monde avec les mains, et c’est pire.',
        verbe: 'La ruée rend les sauts',
        armes: ['Double saut, et chaque ruée en l’air lui rend tous ses sauts', 'Météore : une ruée vers le bas, en l’air, l’abat jusqu’au sol avec une onde de choc', 'Ricochet : une ruée dans un mur repart dans l’autre sens (deux fois avant de toucher le sol). Ses ruées brisent les boucliers', 'Hurlement (Art) : son onde de choc rebondit deux fois sur les murs'],
        stats: { sauts: 2, ruees: 1 }
      }
    },
    // Les sept cercles : chacun garde un péché de l'Ordre du Glas (voir LORE.md). Le texte s'affiche à l'entrée.
    zones: {
      1: { nom: 'Le Bourg Écarlate', num: 'Premier cercle', peche: 'la Crédulité', texte: 'La pluie tombe rouge depuis que la cloche s’est tue. Dans les rues, ceux qui ont cru au Sang Clair allument des bûchers. Ils cherchent quelqu’un à brûler. Ils te cherchent.' },
      2: { nom: 'La Cathédrale du Glas', num: 'Deuxième cercle', peche: 'la Dévotion', texte: 'Les fidèles prient encore, à genoux dans la nef. Ils n’ont plus de visage. Tout en haut, dans le clocher, quelque chose se balance au bout d’une corde.' },
      3: { nom: 'Les Ossuaires', num: 'Troisième cercle', peche: 'l’Avarice', texte: 'Mille ans de morts entassés sous la ville, chacun vendu au prix de son sang. Le sang du dieu a coulé jusqu’ici, et les os se souviennent comment marcher.' },
      4: { nom: 'Le Fleuve Pourpre', num: 'Quatrième cercle', peche: 'la Colère', texte: 'Le sang que l’Ordre n’a pas vendu, il l’a jeté ici. Il a fait un fleuve. Ceux qui s’y sont noyés de rage s’y battent encore, sous la surface.' },
      5: { nom: 'La Cité de Dis', num: 'Cinquième cercle', peche: 'l’Hérésie', texte: 'Les prêtres qui ont douté ont été scellés vivants dans des tombeaux de fer. Le dieu les chauffe. Les couvercles sont ouverts, maintenant. Ils ont fini de douter.' },
      6: { nom: 'Le Bois des Pendus', num: 'Sixième cercle', peche: 'le Désespoir', texte: 'Chaque sonneur qui a lâché la corde est devenu un arbre. Frère Aldric n’est pas le premier. Les branches grincent quand tu passes. Elles comptent.' },
      7: { nom: 'La Gorge du Dieu', num: 'Septième cercle', peche: 'l’Orgueil', texte: 'Ici, les murs respirent. Ici, le sol a un pouls. Tu marches dans un dieu qui agonise depuis mille ans. Il t’a senti. Il a faim.' }
    },
    bestiaire: {
      fievreux: { nom: 'Le Fiévreux', texte: 'Bouchers, lavandières, enfants. Ils ont bu le Sang Clair pour guérir d’une toux. Maintenant ils toussent du sang, et ils veulent le tien.' },
      torche: { nom: 'Le Porte-Bûcher', texte: 'Il a brûlé sa femme pour la sauver. Elle hurlait encore quand il a compris. Il cherche une autre âme à purifier.' },
      bete: { nom: 'La Bête', texte: 'Ce qui reste d’un fiévreux après trois nuits. Les os ont poussé, la peau a craqué. Il se souvient de son nom. C’est pire.' },
      corbeau: { nom: 'Le Corbeau charognard', texte: 'Ils ont mangé les yeux des pendus de la place. Ils ont pris goût au divin.' },
      pleureuse: { nom: 'La Pleureuse', texte: 'Les sœurs de Sainte-Vaële pleurent des larmes qui brûlent. Elles ne se rappellent plus pourquoi. Elles pleurent quand même.' },
      porteCloche: { nom: 'Le Porte-Cloche', texte: 'Les acolytes du clocher portent les cloches fondues de leurs frères morts. Rien ne traverse le bronze. Rien, sauf le dos.' },
      pelerin: { nom: 'Le Pèlerin Ardent', texte: 'Ils ont voulu purifier le sang par le feu. Le feu a accepté. Il les consume depuis, et cherche à se répandre.' },
      gargouille: { nom: 'La Gargouille', texte: 'Sculptées pour effrayer les démons. Le sang a coulé dans la pierre. Elles crachent maintenant ce qu’elles ont bu.' },
      ombre: { nom: 'L’Ombre', texte: 'Dans l’Envers, les morts ont encore faim. Ils n’ont plus de corps pour la porter.' },
      sonneur: { nom: 'Frère Aldric, le Sonneur Pendu', texte: 'Il a sonné la cloche chaque nuit pendant quarante ans. Une nuit, il a entendu le dieu lui répondre. Il s’est pendu à la corde. Il sonne encore.' },
      noye: { nom: 'Le Noyé', texte: 'Il s’est jeté dans le fleuve pour éteindre sa colère. Le fleuve était fait de sang. Elle a grandi.' },
      damne: { nom: 'Le Damné de Dis', texte: 'Un prêtre qui a osé demander d’où venait le sang. On l’a scellé dans le fer. Il brûle encore, et il a trouvé la réponse.' },
      harpie: { nom: 'La Harpie', texte: 'Elles nichent dans le Bois des Pendus et se nourrissent des feuilles. Chaque feuille est un remords. Elles en ont pris goût.' },
      agonisant: { nom: 'L’Agonisant', texte: 'Il n’a pas de nom. Les prêtres l’appelaient Seigneur. Il a mille ans de faim et un seul rêve : ouvrir les yeux.' }
    },
    envers: 'L’Envers est l’autre côté de la mort. On n’y reste pas. Fauche assez d’âmes, ou trouve une cloche, et tu remontes. Meurs encore, et c’est fini.',
    morts: [
      'La cloche ne sonnera pas pour toi.',
      'Ton sang rejoint le sien.',
      'La nuit est longue. Relève-toi.',
      'Les fiévreux se disputent ta dépouille.',
      'Même la mort ne veut pas de toi.',
      'Tu n’es pas le premier. Tu ne seras pas le dernier.',
      'Le dieu a goûté ton sang. Il en redemande.',
      'Quelque part, une cloche se tait un peu plus.',
      'Ils t’ont oublié avant que tu touches le sol.'
    ],
    fin: [
      'L’Agonisant s’est tu. Pour la première fois depuis mille ans, le dieu ne rêve plus.',
      'Mais un dieu ne meurt pas. Il attend. Et quelqu’un doit sonner la cloche.',
      'Tu remontes le clocher, marche après marche, jusqu’à la corde encore tiède du pendu.',
      'Tu tires. Le glas roule sur la ville morte.',
      'Chaque nuit. Pour mille ans.',
      'À Vœlmor, on dit que la cloche sonne à nouveau. Personne ne sait qui la tire.'
    ],
    // Lot 21 : l'autre fin. Pour tuer un dieu, il suffisait d'aller cinq fois plus vite.
    finBoule: [
      'Tu recules jusqu’au mur. Tu cours. Tu rebondis. Tu cours encore, cinq fois plus vite.',
      'Ton front rencontre celui du dieu. Le sien cède.',
      'Tout en haut, la cloche se fend en deux. Plus personne ne la sonnera, et plus personne n’en aura besoin.',
      'Au-dessus de Vœlmor, pour la première fois depuis mille ans, le ciel pâlit.',
      'Tu as une bosse énorme. Tu éclates de rire.',
      'Si ça ne marche pas, as-tu essayé en allant cinq fois plus vite ?'
    ],
    finale: {
      rate: {
        commun: ['AÏE.', 'Il a la tête dure, le vieux.', 'Pas assez vite. Encore.', 'Cinq fois plus vite, j’ai dit. Pas deux.', 'Ça, c’était pour m’échauffer.'],
        penitent: ['(il se frotte le front, recule jusqu’au mur, et recommence)', '(il secoue la tête, étourdi, puis fait signe au dieu d’attendre)']
      }
    },
    reliques: [
      { id: 'croc', nom: 'Croc de la Bête', texte: '+25 % de dégâts.', mod: j => { j.mods.degats *= 1.25; } },
      { id: 'coeur', nom: 'Cœur du Pendu', texte: '+1 cœur, soigné.', mod: j => { j.vieMax += 1; j.vie += 1; } },
      { id: 'plume', nom: 'Plume charognarde', texte: 'Un saut de plus dans les airs.', mod: j => { j.mods.sauts += 1; } },
      { id: 'fiole', nom: 'Flasque cabossée', texte: '+1 flasque de gnôle, et la réserve est pleine.', mod: j => { j.fiolesMax += 1; j.fioles = j.fiolesMax; } },
      { id: 'sangvif', nom: 'Sang vif', texte: 'La riposte rend un cœur entier au lieu d’un demi.', mod: j => { j.mods.riposte *= 2; } },
      { id: 'eperon', nom: 'Éperon d’os', texte: 'Les traversées en ruée font deux fois plus mal.', mod: j => { j.mods.rueeBlesse += 18; } },
      { id: 'lanterne', nom: 'Lanterne de Sainte-Vaële', texte: 'Lumière plus vaste. La Ferveur monte 40 % plus vite.', mod: j => { j.mods.lumiere += 30; j.mods.ferveur *= 1.4; } },
      { id: 'chapelet', nom: 'Chapelet brisé', texte: 'La gnôle soigne 50 % de plus, et descend plus vite.', mod: j => { j.mods.soin *= 1.5; } },
      { id: 'dent', nom: 'Dent du dieu', texte: 'Chaque mise à mort rend un quart de cœur.', mod: j => { j.mods.vol += 0.25; } },
      { id: 'glas', nom: 'Cloche de poche', texte: 'Dans l’Envers, il ne faut plus que 5 âmes pour remonter.', mod: j => { j.mods.ames = 5; } },
      { id: 'furie', nom: 'Furie du bourreau', texte: 'Les combos rapportent le double d’échos, et la Ferveur ne retombe pas.', mod: j => { j.mods.combo *= 2; } },
      { id: 'aile', nom: 'Aile du corbeau', texte: 'Deux ruées en l’air au lieu d’une.', mod: j => { j.mods.ruees += 1; } }
    ]
  };
})(window.G);
