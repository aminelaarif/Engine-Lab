/* French. To add a language: copy this file, translate the text, change the two-letter code below
   and load the new file in index.html before lang.js. Its button appears by itself.
   Anything left out falls back to English. */
(window.LANGS = window.LANGS || {}).fr = {
  short: 'FR', name: 'Français', locale: 'fr-FR',
  ui: {
    /* fixed text in index.html */
    canvas: 'Modèle 3D d’un moteur quatre cylindres. Utilisez la liste des pièces pour en choisir une.',
    loading: 'Chargement du moteur 3D…',
    lead: 'Touchez une pièce sur le moteur ou dans cette liste. Faites glisser pour tourner le moteur, molette ou pincement pour zoomer.',
    explore: 'Explorer', tune: 'Modifier', results: 'Résultats', modes: 'Modes', names: 'Noms des pièces', sheet: 'Redimensionner le panneau', scrub: 'Tourner le moteur à la main sur les quatre temps du cylindre 1',
    find: 'Chercher une pièce', noMatch: 'Aucune pièce ne porte ce nom.',
    ifFitted: 'si vous le montez', allStd: 'Tout est d’origine', changed1: '1 pièce changée', changedN: '{n} pièces changées', more1: 'et 1 autre alerte', moreN: 'et {n} autres alertes', seeWhy: 'Voir pourquoi', fixIt: 'Corriger', fixed: 'Monté :', warn: 'Alertes', healthy: 'Rien n’est surchargé, et les pièces vont bien ensemble.', versus: 'Par rapport à la voiture d’origine', mine: 'Pièces que vous avez changées', noMine: 'Rien pour l’instant. Prenez une configuration prête ou changez une pièce dans Modifier.', revert: 'Remettre d’origine',
    allCats: 'Toutes les catégories', prevC: 'Catégorie précédente', nextC: 'Catégorie suivante',
    flow: 'Air et gaz', unhide: 'Afficher les pièces masquées', home: 'Recentrer', view: 'Vue', cut: 'Coupe', full: 'Fermé', ex: 'Éclaté',
    speed: 'Vitesse de l’animation', language: 'Langue',
    car: 'Votre voiture', undo: 'Annuler', reset: 'Tout remettre', presets: 'Configurations prêtes',
    chartShows: 'Le graphique montre', chartAlt: 'Votre configuration comparée au moteur d’origine selon le régime',
    fine: 'Les chiffres viennent d’un modèle physique simplifié d’une compacte à traction avant de 1 230 kg, moteur 1,8 litre. Ils montrent le sens et l’ordre de grandeur de chaque changement. La consommation est en litres aux 100 km. Une vraie voiture donnera d’autres valeurs. La stabilité et la longévité sont des notes sur 100, pas des mesures.',
    /* text built by app.js */
    play: 'Lecture', pause: 'Pause', cyl: 'cylindre',
    'st.Intake': 'Admission', 'st.Compression': 'Compression', 'st.Power': 'Combustion', 'st.Exhaust': 'Échappement',
    'm.hp': 'Puissance', 'm.nm': 'Couple', 'm.t100': '0 à 100 km/h', 'm.top': 'Vitesse max', 'm.fuel': 'Conso courante', 'm.hard': 'Conso à fond', 'm.stab': 'Stabilité', 'm.life': 'Longévité', 'm.fuelS': 'Conso',
    'u.hp': 'ch', 'u.rpm': 'tr/min',
    'fx.hp': 'ch', 'fx.t100': 's au 0 à 100', 'fx.top': 'km/h', 'fx.fuel': 'L de conso', 'fx.stab': 'stabilité', 'fx.life': 'longévité',
    fitted: 'Actuellement :', fittedNow: 'Choix actuel', noChange: 'Pas de vrai changement sur cette configuration',
    'g.Engine': 'Pièces du moteur', 'g.Car': 'Reste de la voiture',
    'c.hp': 'Puissance selon le régime', 'c.nm': 'Couple selon le régime', at: 'à', dashed: 'pointillés : moteur d’origine', std: 'd’origine',
    all: 'Toutes les pièces', prevL: 'Pièce précédente', nextL: 'Pièce suivante', watch: 'À observer', fail: 'Quand ça casse', change: 'Changer cette pièce', hide: 'Masquer',
    noLib: 'La bibliothèque 3D n’a pas pu être chargée. Vérifiez votre connexion et rechargez la page. Le panneau de droite fonctionne quand même.',
    noGL: 'Ce navigateur n’a pas pu lancer la 3D (WebGL). Activez l’accélération matérielle ou essayez un autre navigateur. Le panneau des pièces fonctionne quand même.',
    decal: '16 soupapes  double arbre'
  },
  groups: { 'Moving parts': 'Pièces mobiles', 'Valves and timing': 'Soupapes et distribution', Housing: 'Structure', 'Fuel and spark': 'Carburant et allumage', 'Air and exhaust': 'Air et échappement', 'Fluids and helpers': 'Fluides et accessoires' },
  presets: { stock: 'D’origine', eco: 'Économie', daily: 'Rapide au quotidien', rev: 'Circuit haut régime', top: 'Vitesse max', bad: 'Comment tout casser' },

  /* category: [name, why it matters, { option: [name, description] }] */
  shop: {
    air: ['Alimentation en air', 'Un moteur est une pompe à air. Plus d’air à chaque cycle, c’est plus de carburant brûlé.', {
      na: ['Atmosphérique', 'Les pistons aspirent l’air à pression normale. Simple, souple et économique.'],
      smallT: ['Petit turbo', 'Les gaz d’échappement font tourner un petit compresseur. Il ajoute 0,6 bar dès les bas régimes.'],
      bigT: ['Gros turbo', 'Il souffle 1,1 bar, mais sa roue lourde se réveille tard, puis frappe fort.'],
      sc: ['Compresseur mécanique', 'Une courroie reliée au vilebrequin l’entraîne. Poussée immédiate, mais il prend de la puissance pour tourner.'] }],
    ic: ['Échangeur (intercooler)', 'Comprimer l’air le chauffe. Un air plus frais est plus dense et résiste mieux au cliquetis.', {
      none: ['Sans échangeur', 'L’air comprimé arrive chaud au moteur. Aucun problème sur un moteur atmosphérique.'],
      front: ['Échangeur frontal', 'Un radiateur pour l’air d’admission. Utile seulement avec un turbo ou un compresseur.'] }],
    cam: ['Arbres à cames', 'La forme des cames décide de l’ouverture des soupapes et de sa durée.', {
      eco: ['Arbres éco', 'Cames basses et courtes. Du couple à bas régime, mais vite à bout de souffle.'],
      stock: ['Arbres d’origine', 'Un compromis qui marche partout.'],
      sport: ['Arbres sport', 'Des cames plus hautes et plus larges déplacent la puissance vers les hauts régimes.'],
      race: ['Arbres compétition', 'Cames énormes. Excellents à haut régime, instables et faibles au ralenti.'] }],
    piston: ['Pistons', 'La forme de la tête fixe le taux de compression : la force avec laquelle le mélange est comprimé.', {
      stock: ['Pistons coulés, 10,5:1', 'Pistons d’origine en aluminium coulé.'],
      high: ['Forgés haute compression, 12,5:1', 'Tête bombée. Plus de travail par goutte, mais il faut un meilleur carburant pour éviter le cliquetis.'],
      low: ['Forgés basse compression, 8,5:1', 'Tête creusée. Permet beaucoup de pression de turbo, paresseux sans elle.'] }],
    rod: ['Bielles', 'Les bielles portent toute la force de la combustion et sont tirées à chaque tour.', {
      stock: ['Bielles d’origine', 'Tiennent jusqu’à environ 240 Nm et 6 800 tr/min.'],
      forged: ['Bielles en acier forgé', 'Tiennent jusqu’à environ 470 Nm et 7 800 tr/min.'],
      ti: ['Bielles en titane', 'Aussi solides que l’acier et bien plus légères : le moteur prend ses tours librement et monte plus haut sans risque.'] }],
    crank: ['Vilebrequin', 'Le décalage du vilebrequin fixe la course de chaque piston.', {
      stock: ['Vilebrequin d’origine, 1,8 litre', 'Course de 87,3 mm.'],
      stroker: ['Vilebrequin longue course, 2,0 litres', 'Course de 97 mm. Plus de cylindrée et de couple, mais les pistons vont plus vite, donc le régime maxi baisse.'],
      light: ['Vilebrequin allégé', 'Contrepoids plus fins. Monte plus vite en régime, tourne un peu moins rond.'] }],
    fly: ['Volant moteur', 'Un volant lourd lisse les à-coups entre les temps de combustion.', {
      stock: ['Volant acier, 9 kg', 'Ralenti régulier et démarrages faciles.'],
      light: ['Volant allégé, 4 kg', 'Le moteur monte et descend plus vite en régime. Il cale plus facilement et vibre davantage.'] }],
    exh: ['Collecteur d’échappement', 'Les gaz brûlés qui ne sortent pas laissent moins de place à l’air frais.', {
      stock: ['Collecteur en fonte', 'Silencieux et durable, mais étroit à fort débit.'],
      sport: ['Collecteur tubulaire 4-2-1', 'Des tubes lisses qui aident à extraire les gaz à mi-régime.'],
      race: ['Collecteur course 4-1 long', 'Le meilleur débit à haut régime, un peu moins bon en bas, très bruyant.'] }],
    fuel: ['Carburant', 'L’indice d’octane mesure la résistance au cliquetis, pas une énergie en plus.', {
      95: ['Essence, octane 95', 'Le carburant prévu pour ce moteur.'],
      98: ['Essence, octane 98', 'Permet la haute compression ou le turbo sans cliquetis. Aucun gain sur un moteur d’origine.'],
      e85: ['Éthanol E85', 'Refroidit l’air d’admission et résiste très bien au cliquetis, mais contient moins d’énergie par litre.'] }],
    ecu: ['Cartographie moteur', 'Le calculateur choisit l’allumage, le dosage du carburant et la pression du turbo.', {
      eco: ['Cartographie éco', 'Mélange pauvre en croisière, turbo doux, rapports passés tôt.'],
      stock: ['Cartographie d’origine', 'Sûre tous les jours et sur toutes les routes.'],
      sport: ['Cartographie sport', 'Plus de pression et un allumage plus proche de la limite de cliquetis.'] }],
    cool: ['Refroidissement', 'Environ un tiers seulement de l’énergie du carburant arrive aux roues. Presque tout le reste devient de la chaleur.', {
      stock: ['Radiateur d’origine', 'Suffit pour environ 190 ch en continu.'],
      big: ['Grand radiateur et radiateur d’huile', 'Supporte environ 400 ch. Ajoute un peu de poids et de traînée.'] }],
    gear: ['Rapport de pont', 'La démultiplication échange de la force contre de la vitesse. Elle n’ajoute aucune puissance.', {
      long: ['Pont long', 'Régime plus bas en croisière. Économise du carburant, réagit plus mollement.'],
      stock: ['Pont d’origine', 'Équilibré.'],
      short: ['Pont court', 'Tire plus fort sur chaque rapport, mais oblige à changer plus tôt et tourne plus vite sur autoroute.'] }],
    tyre: ['Pneus', 'Quatre surfaces grandes comme une main transmettent toute la force à la route.', {
      eco: ['Pneus éco', 'Roulent facilement, adhèrent moins.'],
      stock: ['Pneus route', 'Des pneus polyvalents.'],
      sport: ['Pneus sport', 'Gomme plus tendre, flancs plus rigides.'],
      semi: ['Pneus semi-slicks', 'Gomme de circuit. Excellents à chaud sur le sec, mauvais sous la pluie.'] }],
    wing: ['Aérodynamique', 'L’air peut plaquer la voiture au sol, mais il se paie toujours en traînée.', {
      none: ['Carrosserie d’origine', 'Peu de traînée, un peu légère à haute vitesse.'],
      wing: ['Aileron et lame avant', 'Plaquent les pneus au sol à haute vitesse. Coûtent de la vitesse de pointe et du carburant.'] }]
  },

  /* warning: [title, text, { fix }] */
  notes: {
    knock3: ['Cliquetis sévère', 'Une partie du mélange explose toute seule au lieu de brûler régulièrement, et martèle les pistons. Ce moteur ne survivrait pas à une conduite rapide.', { a: 'Il faut un air plus frais, moins de compression ou plus d’octane.' }],
    knock2: ['Cliquetis en charge', 'Le calculateur détecte le cliquetis et retarde l’allumage, ce qui gaspille de la puissance et ajoute de la chaleur.', { fuel: 'Essayez l’octane 98 ou l’E85.', ic: 'Montez l’échangeur.', cr: 'Baissez la compression ou prenez une cartographie plus douce.' }],
    load: ['Bielles surchargées', 'Elles encaissent {nm} Nm mais ne tiennent que jusqu’à environ {lim} Nm. Une bielle tordue peut traverser le bloc.', { a: 'Montez des bielles forgées.' }],
    revs: ['Régime trop élevé pour les bielles', 'Le limiteur est à {red} tr/min, les bielles sont sûres jusqu’à environ {rod} tr/min.', { ti: 'Des bielles en titane tiendraient.', a: 'Montez des bielles forgées ou en titane.' }],
    heat: ['Surchauffe', '{hp} ch dégagent plus de chaleur que ce radiateur ne peut en évacuer longtemps.', { a: 'Montez le grand radiateur avec radiateur d’huile.' }],
    boost: ['Trop de pression pour ces pistons', 'Les pistons coulés se fissurent entre les gorges des segments sous forte pression.', { a: 'Montez des pistons forgés.' }],
    grip: ['Plus de force que d’adhérence', 'En deuxième, les roues avant patinent avant le couple maxi, et la direction tire.', { semi: 'Un pont plus long la calmerait.', a: 'Montez des pneus plus adhérents ou un pont plus long.' }],
    icNone: ['L’échangeur n’a rien à refroidir', 'Sans turbo, l’air d’admission est déjà frais : il ajoute seulement du poids et de la traînée.', { a: 'Retirez-le, ou montez un turbo.' }],
    lowCr: ['Basse compression sans turbo', 'Vous perdez du rendement sans rien gagner en retour.', { a: 'Ajoutez un turbo, ou revenez à 10,5:1.' }],
    exhCam: ['L’échappement bride les arbres à cames', 'Les soupapes laissent passer plus de gaz que le collecteur en fonte ne peut en évacuer.', { a: 'Montez un collecteur tubulaire.' }],
    camBoost: ['Les arbres compétition perdent de la pression', 'Les soupapes d’admission et d’échappement restent ouvertes ensemble plus longtemps : une partie de l’air comprimé file directement à l’échappement.', { a: 'Des arbres sport vont mieux avec un turbo.' }],
    camTurbo: ['Arbres à cames et turbo mal assortis', 'Le turbo se réveille juste quand les arbres éco s’essoufflent.', { a: 'Prenez des arbres sport ou le petit turbo.' }],
    octane: ['Vous payez de l’octane pour rien', 'Ce moteur ne cliquette pas avec du 95, donc le 98 ne change presque rien.', { a: 'Gardez votre argent.' }],
    idle: ['Ralenti instable', 'Il tremble aux feux rouges et veut caler sous environ 1 200 tr/min.', { a: 'Normal pour un moteur de circuit, fatigant en ville.' }],
    ok: ['Un ensemble cohérent', 'Rien n’est surchargé, et les pièces vont bien ensemble.', { a: '' }]
  },

  /* part: [name, what it does, what to watch, when it fails, facts] */
  parts: {
    piston: ['Pistons', 'Quatre bouchons coulissants qui reçoivent la force du carburant qui brûle. Chacun descend, remonte, et transmet sa poussée au vilebrequin par une bielle.', 'La flèche rouge est la pression des gaz. Elle n’apparaît que pendant la combustion, un temps sur quatre. Pendant les trois autres, ce sont les autres cylindres qui travaillent.', 'Le cliquetis ou la surchauffe fait fondre ou fissure la tête : fumée bleue, perte de compression, un cylindre mort.', [['Force maximale', 'environ 3,5 tonnes'], ['Arrêts par tour', '2']]],
    ring: ['Segments', 'Des anneaux élastiques en métal logés dans les gorges de chaque piston. Les deux du haut retiennent les gaz, celui du bas racle l’huile sur la paroi du cylindre.', 'Ils suivent le piston et poussent vers l’extérieur en permanence, pour fermer un jeu plus fin qu’un cheveu.', 'Usés, ils laissent descendre les gaz et monter l’huile : fumée bleue, compression faible, niveau d’huile qui baisse sans arrêt.', [['Segments par piston', '3'], ['Chaleur évacuée', 'plus de la moitié de celle du piston']]],
    rod: ['Bielles', 'Le lien entre le piston et le vilebrequin. Le petit bout ne fait que monter et descendre, le gros bout tourne en cercle.', 'Regardez la bielle s’incliner quand le vilebrequin tourne. C’est cette inclinaison qui change un mouvement droit en rotation.', 'Trop de couple les tord, trop de tours les arrache. Une bielle cassée sort en général par le côté du bloc.', [['Pire effort', 'en haut du temps d’échappement'], ['Ennemi caché', 'le régime, au carré']]],
    crank: ['Vilebrequin', 'L’arbre principal. Ses parties décalées transforment la poussée des quatre pistons en rotation, celle qui fait avancer la voiture.', 'Les pistons 1 et 4 bougent ensemble, les 2 et 3 font l’inverse. Les masses épaisses sont des contrepoids qui équilibrent l’ensemble.', 'Un manque d’huile raye les portées. On entend un cognement sourd dans le bas du moteur.', [['Tours par cycle complet', '2'], ['Ordre d’allumage', '1, 3, 4, 2']]],
    bearing: ['Coussinets de vilebrequin', 'De fines coquilles en métal tendre entre le vilebrequin et le bloc. En marche, l’arbre ne les touche jamais : il flotte sur un film d’huile sous pression.', 'Suivez les gouttes ambrées. L’huile est d’abord envoyée à chaque coussinet, puis retombe dans le carter.', 'Quelques secondes sans pression d’huile suffisent à les détruire. C’est pour cela que le voyant d’huile veut dire : arrêt immédiat.', [['Film d’huile', 'quelques centièmes de millimètre'], ['Paliers principaux', '5']]],
    flywheel: ['Volant moteur', 'Un disque lourd fixé au bout du vilebrequin. Il stocke l’énergie de chaque combustion et la rend entre deux. L’embrayage s’appuie contre sa face.', 'Il tourne régulièrement alors que les pistons travaillent par à-coups. Le démarreur s’engrène sur son bord denté.', 'Un volant bi-masse usé claque au ralenti. Une face brûlée fait brouter l’embrayage.', [['Volant lourd', 'plus souple'], ['Volant léger', 'monte plus vite en régime']]],
    camIn: ['Arbre à cames d’admission', 'Un arbre muni de cames en forme d’œuf qui ouvrent les soupapes d’admission. La hauteur de la came fixe l’ouverture, sa largeur fixe la durée.', 'Il fait un tour quand le vilebrequin en fait deux. Montez les arbres compétition et voyez comme les cames grossissent.', 'Une huile sale use les cames. La soupape s’ouvre moins, le cylindre faiblit et le haut du moteur claque.', [['Vitesse', 'la moitié du vilebrequin'], ['Cames', '8, une par soupape']]],
    camEx: ['Arbre à cames d’échappement', 'Le même principe que l’arbre d’admission, pour les soupapes d’échappement. Il les ouvre juste avant la fin de la combustion pour que la pression s’évacue seule.', 'Pendant un instant, les deux jeux de soupapes sont entrouverts. Ce croisement permet aux gaz sortants d’aspirer l’air frais derrière eux.', 'Comme pour l’arbre d’admission : claquement, ratés, manque de puissance.', [['Vitesse', 'la moitié du vilebrequin'], ['Croisement', 'aide à haut régime, gêne au ralenti']]],
    valveIn: ['Soupapes d’admission', 'Deux portes par cylindre qui laissent entrer l’air frais et le carburant. Elles sont plus grandes que celles d’échappement, car l’air est seulement aspiré, pas poussé.', 'Les particules bleues passent autour de la soupape ouverte quand le piston descend, et s’arrêtent dès qu’elle se ferme.', 'La calamine s’y dépose, surtout sur les moteurs à injection directe, et étouffe le passage de l’air.', [['Ouvertes pendant', 'environ 240° de vilebrequin'], ['Levée', 'environ 1 cm']]],
    valveEx: ['Soupapes d’échappement', 'Deux portes par cylindre qui laissent sortir les gaz brûlés. Ce sont les pièces mobiles les plus chaudes : elles rougissent à pleine puissance.', 'Elles s’ouvrent vers la fin de la descente du piston, qui remonte ensuite et chasse les gaz.', 'Une soupape qui ferme mal brûle sur le bord. Le cylindre perd sa compression et a des ratés permanents.', [['Température', 'environ 700 à 800 °C'], ['Refroidissement', 'par le siège, soupape fermée']]],
    spring: ['Ressorts de soupapes', 'La came ne fait qu’ouvrir la soupape. C’est le ressort qui la referme, assez vite pour suivre à haut régime.', 'Chaque ressort s’écrase au passage de sa came, puis referme la soupape d’un coup.', 'À un régime trop élevé, la soupape s’affole : elle reste ouverte quand elle devrait être fermée, et le piston peut la toucher.', [['Cycles par minute', '3 300 à 6 600 tr/min'], ['Fixe', 'le régime maxi sans risque']]],
    chain: ['Chaîne de distribution', 'Elle relie le vilebrequin aux deux arbres à cames pour que les soupapes s’ouvrent exactement au bon moment.', 'Les pignons des arbres à cames ont deux fois plus de dents que celui du vilebrequin : ils tournent donc deux fois moins vite.', 'Une chaîne détendue fait du bruit au démarrage à froid. Si elle saute ou casse, les pistons frappent les soupapes ouvertes.', [['Rapport', '2 pour 1'], ['Autre solution', 'une courroie crantée']]],
    frontCover: ['Carter de distribution', 'Il ferme l’avant du moteur, garde l’huile sur la chaîne et la saleté dehors.', 'Il s’écarte pour montrer la chaîne, puis revient en place.', 'Un vieux joint laisse fuir l’huile à l’avant du moteur, souvent sur la courroie.', [['Étanchéité', 'un joint et le joint spi du vilebrequin'], ['Matière', 'aluminium']]],
    block: ['Bloc-moteur', 'La grande pièce de fonderie. Il contient les quatre cylindres, porte le vilebrequin et possède des canaux internes pour l’eau et l’huile.', 'Les particules turquoise montrent le liquide de refroidissement autour des cylindres. Les faces orange sont les endroits où ce modèle a été découpé.', 'De l’eau qui gèle ou une forte surchauffe peut le fissurer. En général, il faut alors un autre moteur.', [['Cylindrée', '1,8 litre'], ['Alésage', '81 mm']]],
    head: ['Culasse', 'Le couvercle des cylindres. Elle porte les soupapes, les arbres à cames et les bougies, et ses conduits font entrer l’air et sortir les gaz.', 'Elle se soulève pour montrer où les pistons finissent leur course. L’espace restant en haut est la chambre de combustion.', 'La surchauffe la déforme, et le joint de culasse en dessous n’est plus étanche.', [['Soupapes', '16, quatre par cylindre'], ['Architecture', 'double arbre à cames en tête']]],
    gasket: ['Joint de culasse', 'Un joint mince à plusieurs couches entre le bloc et la culasse. Il sépare les gaz, l’huile et l’eau là où les trois passent tout près.', 'Il sort pour montrer ses quatre ouvertures, une par cylindre.', 'Fumée blanche, eau qui disparaît, huile laiteuse ou moteur qui chauffe sans raison claire.', [['Épaisseur', 'environ 1 mm'], ['Retient', 'jusqu’à environ 100 bar']]],
    cover: ['Cache-culbuteurs', 'Le couvercle du dessus. Il retient l’huile projetée par les arbres à cames, et c’est là qu’on ajoute de l’huile neuve.', 'Il se soulève pour montrer les deux arbres à cames.', 'Un joint durci laisse couler l’huile sur le côté chaud du moteur. On la sent brûler.', [['Étanchéité', 'joint en caoutchouc'], ['Porte', 'le bouchon de remplissage d’huile']]],
    pan: ['Carter d’huile', 'Le réservoir du bas, où l’huile se rassemble et refroidit avant d’être pompée à nouveau.', 'L’huile est aspirée au point le plus profond, passe par le filtre, va aux coussinets et aux arbres à cames, puis retombe ici.', 'Une pierre ou un trottoir peut le fendre. Sans huile, le moteur meurt en une minute ou deux.', [['Contient', 'environ 4 litres'], ['Contrôle du niveau', 'à plat, moteur arrêté']]],
    plug: ['Bougies d’allumage', 'Chacune crée un minuscule éclair qui enflamme le mélange comprimé, juste avant que le piston arrive en haut.', 'Cherchez l’éclair à la fin de la compression, puis la flamme qui s’étend pendant que le piston est repoussé.', 'Usées, elles ont des ratés : ralenti instable, manque de force, consommation en hausse.', [['Tension', '20 000 volts ou plus'], ['Étincelle', 'une fois tous les 2 tours']]],
    coil: ['Bobines d’allumage', 'Il y en a une sur chaque bougie. Elle transforme les 12 volts de la voiture en milliers de volts, nécessaires à l’étincelle.', 'Le calculateur les déclenche dans l’ordre d’allumage : 1, 3, 4, 2.', 'Une bobine morte, c’est un cylindre mort : vibrations et voyant moteur qui clignote.', [['Entrée', '12 volts'], ['Sortie', '20 000 volts ou plus']]],
    injector: ['Injecteurs', 'Des vannes électriques qui pulvérisent un fin brouillard de carburant vers les soupapes d’admission. Le calculateur règle la quantité en les gardant ouvertes plus ou moins longtemps.', 'Chacun pulvérise quand sa soupape d’admission s’ouvre. Le tube commun au-dessus est la rampe d’injection.', 'Encrassés, ils envoient des gouttes au lieu d’un brouillard : hésitations, ralenti instable, consommation en hausse.', [['Ouverts pendant', '2 à 20 millièmes de seconde'], ['Dosage idéal', '14,7 parts d’air pour 1 de carburant']]],
    intake: ['Collecteur d’admission', 'Il prend l’air d’une seule entrée et le partage également entre les quatre cylindres.', 'L’air avance par impulsions. Chaque conduit ne coule que lorsque ses propres soupapes sont ouvertes.', 'Une fuite laisse entrer de l’air que le calculateur n’a pas compté : sifflement, ralenti trop haut ou instable.', [['Conduits longs', 'aident à bas régime'], ['Conduits courts', 'aident à haut régime']]],
    throttle: ['Boîtier papillon', 'Le robinet du moteur. Votre pied droit n’ajoute pas de carburant : il ouvre ce volet pour laisser entrer plus d’air, et le calculateur ajoute le carburant qui correspond.', 'Le disque rond s’ouvre et se ferme, et le débit d’air le suit.', 'L’encrassement autour du volet fait monter et descendre le ralenti. Un nettoyage règle souvent le problème.', [['Au ralenti', 'presque fermé'], ['À fond', 'grand ouvert']]],
    exhaust: ['Collecteur d’échappement', 'Il rassemble les gaz brûlés des quatre cylindres et les envoie vers la ligne d’échappement ou le turbo.', 'Les gaz chauds sortent par impulsions. Un bon collecteur les synchronise pour que chacune aide à extraire la suivante.', 'Une fissure claque à froid et laisse passer des gaz dans le compartiment moteur.', [['Température des gaz', 'jusqu’à environ 900 °C'], ['Chaleur perdue ici', 'environ un tiers du carburant']]],
    turbo: ['Turbocompresseur', 'Deux roues sur un même axe. Les gaz d’échappement font tourner la première, la seconde comprime de l’air frais vers le moteur. Il récupère une énergie qui partirait dans le pot.', 'Les gaz orange font tourner la turbine en cuivre. L’air bleu entre par le filtre dans le compresseur argenté et en ressort chaud.', 'Une huile sale tue ses paliers : sifflement de sirène, fumée bleue, plus de pression.', [['Vitesse de l’axe', 'plus de 150 000 tr/min'], ['Point faible', 'le délai avant qu’il souffle']]],
    supercharger: ['Compresseur mécanique', 'Un compresseur entraîné par une courroie depuis le vilebrequin. Deux rotors torsadés piègent l’air et le poussent dans le collecteur.', 'Les rotors tournent l’un contre l’autre sans se toucher. Ils accélèrent exactement avec le moteur, donc sans délai.', 'Roulements usés ou courroie qui patine : sifflement croissant et pression qui baisse.', [['Délai', 'aucun'], ['Prix à payer', 'prend de la puissance au moteur']]],
    intercooler: ['Échangeur (intercooler)', 'Un radiateur pour l’air. Comprimer l’air le rend chaud, et l’échangeur le refroidit avant qu’il entre dans le moteur.', 'Suivez l’air : orange quand il arrive chaud, bleu une fois passé entre les ailettes.', 'Une durite fendue ou des ailettes pliées : perte de pression, souffle audible en charge.', [['Peut retirer', 'environ 75 % de la chaleur ajoutée'], ['A besoin', 'd’air qui traverse les ailettes']]],
    oilPump: ['Pompe à huile', 'Le cœur du moteur. Entraînée directement par le vilebrequin, elle aspire l’huile du carter et la pousse vers chaque coussinet.', 'La roue intérieure a une dent de moins que la couronne. Les espaces entre elles grandissent et rétrécissent, et c’est ce qui déplace l’huile.', 'Pression faible, voyant d’huile rouge, et très vite un moteur mort.', [['Pression', 'environ 2 à 5 bar'], ['Entraînée par', 'le vilebrequin']]],
    oilFilter: ['Filtre à huile', 'Toute l’huile traverse le papier plissé à l’intérieur, qui retient la poussière de métal et la suie.', 'L’huile entre par le bord et ressort propre par le centre.', 'Bouché, il ouvre une dérivation, et l’huile sale va directement aux coussinets.', [['À changer', 'à chaque vidange'], ['Serrage', 'à la main']]],
    waterPump: ['Pompe à eau', 'Elle pousse le liquide de refroidissement autour des cylindres et vers le radiateur. Sans elle, le moteur surchaufferait en quelques minutes.', 'Les particules turquoise traversent le bloc, montent dans la culasse et reviennent.', 'Une fuite ou un grincement à l’avant du moteur, et l’aiguille de température qui monte.', [['Température normale', 'environ 90 °C'], ['Entraînée par', 'la courroie extérieure']]],
    belt: ['Alternateur et courroie', 'L’alternateur transforme un peu de la puissance du moteur en électricité pour alimenter la voiture et charger la batterie. La courroie striée l’entraîne avec la pompe à eau.', 'La petite poulie tourne bien plus vite que la grande, celle du vilebrequin.', 'Un grincement au démarrage, c’est la courroie qui patine. Le voyant de batterie veut dire qu’il n’y a plus de charge.', [['Tension fournie', 'environ 14 volts'], ['Tourne', 'presque 3 fois plus vite que le vilebrequin']]],
    starter: ['Démarreur', 'Un moteur électrique qui lance le moteur jusqu’à ce qu’il tourne seul. Un moteur arrêté ne peut pas démarrer sans aide, car il lui faut d’abord de la compression.', 'Son petit pignon avance, mord les dents du volant, le fait tourner, puis recule.', 'Un seul clic et rien d’autre : c’est la batterie ou le démarreur.', [['Entraîne à', 'environ 200 tr/min'], ['Consomme', 'plus de 100 ampères']]]
  }
};
