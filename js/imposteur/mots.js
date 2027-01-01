// Mots secrets de l'imposteur : { catégorie : mots }. Connus de tous, et avec beaucoup d'indices possibles.
// La catégorie est la seule aide de l'imposteur : elle doit rester large. Un mot n'est que dans une catégorie par liste.
const split = (o) => Object.entries(o).flatMap(([cat, l]) => l.split(', ').map((w) => ({ w, cat })));

// Adultes : tout public, avec quelques mots plus piquants
export const WORDS = split({
  'Un lieu': "plage, aéroport, casino, cimetière, hôpital, prison, camping, supermarché, restaurant, musée, église, gare, phare, désert, île, volcan, métro, péage, sauna, ascenseur, grenier, cave, tribunal, château, station de ski, salle de sport, piscine, boîte de nuit, commissariat, maison hantée, aire d'autoroute, bibliothèque, ferme, jungle, zoo",
  'À manger ou à boire': 'raclette, huître, tequila, kebab, fromage, champagne, escargot, sushi, pizza, barbe à papa, café, moutarde, couscous, crêpe, foie gras, pastis, choucroute, ail, piment, baguette, chewing-gum, glace, omelette, bière, galette des rois, pop-corn, sardine, citron, miel, bûche de Noël, soupe, spaghetti, croissant, mojito, banane',
  'Un objet': "valise, perceuse, parapluie, miroir, télécommande, tondeuse, réveil, bougie, lunettes, brosse à dents, marteau, clé, aspirateur, poubelle, oreiller, ceinture, menottes, passeport, tire-bouchon, micro-ondes, guitare, balance, trampoline, échelle, rasoir, portefeuille, extincteur, canapé, jumelles, thermomètre, boule à facettes, cravate, plancha, ancre, drapeau, parachute",
  'Un animal': 'moustique, paon, requin, chameau, pigeon, araignée, perroquet, méduse, serpent, vache, mouton, chauve-souris, hérisson, kangourou, crocodile, abeille, rat, cochon, autruche, panda, tortue, loup, taureau, coq, pieuvre, girafe, paresseux, puce, baleine, hamster',
  'Un métier': 'dentiste, huissier, pilote, magicien, facteur, coiffeur, pompier, boucher, plombier, professeur, avocat, chirurgien, astronaute, policier, gynécologue, serveur, mannequin, espion, fossoyeur, arbitre, psychologue, éboueur, boulanger, croque-mort, agent immobilier, président, clown, notaire, détective, pharmacien, jardinier',
  'Un moment': "mariage, divorce, réveillon, entretien d'embauche, anniversaire, déménagement, premier baiser, accouchement, soldes, grève, permis de conduire, gueule de bois, barbecue, panne de courant, embouteillage, retraite, rentrée, orage, sieste, tatouage, examen, rupture, enterrement de vie de garçon, karaoké, pique-nique, Saint-Valentin, contrôle fiscal, éclipse, canicule",
  'Un personnage': 'Père Noël, vampire, fantôme, sirène, pirate, Dracula, James Bond, Napoléon, Cléopâtre, zombie, belle-mère, voisin, roi, sorcière, momie, Zorro, Cupidon, diable, ange, super-héros, loup-garou, Robin des Bois, Jeanne d\'Arc, cow-boy, extraterrestre',
});

// 8-20 ans : simples dès 8 ans, sans alcool ni sujets d'adultes
export const YOUNG_WORDS = split({
  'Un lieu': "école, piscine, zoo, cinéma, plage, ferme, château, cantine, parc d'attractions, montagne, forêt, bibliothèque, aéroport, cabane, hôpital, boulangerie, gymnase, aquarium, île, toilettes",
  'À manger ou à boire': 'crêpe, pizza, glace, chocolat, frites, banane, fromage, hamburger, spaghetti, céréales, bonbon, pop-corn, citron, gâteau, sandwich, carotte, pastèque, soupe, miel, barbe à papa',
  'Un objet': 'cartable, ballon, trottinette, lampe, parapluie, lunettes, téléphone, brosse à dents, vélo, réveil, oreiller, guitare, ciseaux, télévision, clé, trampoline, sac à dos, échelle, miroir, manette de jeu',
  'Un animal': 'girafe, pingouin, dauphin, hamster, requin, éléphant, lapin, serpent, papillon, lion, tortue, singe, cheval, abeille, araignée, crocodile, panda, escargot, poule, kangourou',
  'Un métier': 'pompier, boulanger, vétérinaire, clown, professeur, policier, dentiste, astronaute, coiffeur, facteur, footballeur, pilote, magicien, jardinier, cuisinier, docteur, chanteur, photographe',
  'Un moment': "anniversaire, récréation, vacances, Halloween, Noël, rentrée, pique-nique, orage, sieste, contrôle de maths, carnaval, mariage, soirée pyjama, chasse aux œufs, devoirs, feu d'artifice, tempête de neige, dernier jour d'école",
  'Un personnage': "Père Noël, pirate, sorcière, fantôme, chevalier, sirène, princesse, robot, super-héros, ninja, vampire, dragon, ogre, petite souris, extraterrestre, momie, roi, fée",
});
export const wordsOf = (young) => (young ? YOUNG_WORDS : WORDS);
// Marque gardée dans la mémoire de chaque téléphone (js/vu.js), à part des questions du quiz
export const keyOf = (x) => 'imposteur ' + x.w;
