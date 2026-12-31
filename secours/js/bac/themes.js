// Thèmes tirés au sort. Pour en ajouter un, il suffit d'une ligne (30 caractères maximum).
export const THEMES = [
  'Animal', 'Pays', 'Ville', 'Ville de France', 'Prénom de fille', 'Prénom de garçon', 'Métier', 'Fruit ou légume',
  'Plat cuisiné', 'Dessert ou gâteau', 'Boisson', 'Marque', 'Marque de voiture', 'Film', 'Série télé', 'Dessin animé',
  'Chanson', 'Sport', 'Couleur', 'Partie du corps', 'Vêtement ou accessoire', 'Instrument de musique',
  'Objet de la cuisine', 'Objet de la salle de bain', 'Objet du garage', 'Dans un sac à main', 'Dans une trousse',
  'Dans une valise', 'À la plage', 'À la ferme', "Dans l'espace", 'Au supermarché', "À l'école", 'Au bureau',
  "À l'hôpital", 'Au camping', 'Dans la forêt', 'Animal marin', 'Oiseau', 'Insecte ou petite bête', 'Fleur, arbre ou plante',
  'Fleuve, rivière ou mer', 'Monument ou lieu célèbre', 'Île ou montagne', 'Capitale', 'Département ou région',
  'Fromage ou charcuterie', 'Bonbon ou biscuit', 'Épice ou condiment', 'Ingrédient de pizza', 'Jeu vidéo',
  'Jeu de société', 'Jouet', 'Livre ou BD', 'Moyen de transport', 'Appareil électrique', 'Outil', 'Meuble ou déco',
  'Matière ou matériau', 'Maladie ou bobo', 'Phobie ou peur', 'Insulte gentille', "Mot d'amour ou petit surnom",
  'Excuse pour un retard', 'Cadeau pourri', 'Cadeau de rêve', 'Raison de se disputer', 'Défaut', 'Qualité',
  'Mauvaise habitude', 'Ce qui sent mauvais', 'Ce qui fait du bruit', 'Ce qui coûte cher', 'Ce qui est gluant',
  'Ce qui est rond', 'Ce qui est froid', 'Ce qui vole', 'Ce qui se casse', 'Ce qui gratte', 'Ce qui se collectionne',
  'Déguisement', 'Nom pour un chat ou un chien', 'Verbe', 'Adjectif', 'Mot anglais', 'Mot de 4 lettres',
  'Mot de plus de 9 lettres', 'Dans une fête', 'À Noël', 'Résolution du Nouvel An',
  'Chanteur ou chanteuse', 'Acteur ou actrice', 'Sportif ou sportive', 'Célébrité', 'Personnage historique',
  'Personnage de fiction', 'Super-héros ou méchant', 'Groupe de musique',
];
// Mode jeunes, de 8 à 20 ans : des thèmes concrets, où l'on trouve vite un mot
export const YOUNG_THEMES = [
  'Animal', 'Pays', 'Ville', 'Prénom de fille', 'Prénom de garçon', 'Métier', 'Fruit ou légume', 'Dessert ou gâteau', 'Boisson',
  'Marque', 'Film', 'Dessin animé', 'Série télé', 'Chanson', 'Sport', 'Couleur', 'Partie du corps', 'Vêtement ou accessoire',
  'Instrument de musique', 'Objet de la cuisine', 'Objet de la salle de bain', 'Dans une trousse', 'Dans une valise', 'À la plage',
  'À la ferme', "Dans l'espace", 'Au supermarché', "À l'école", 'Au camping', 'Dans la forêt', 'Animal marin', 'Insecte ou petite bête',
  'Bonbon ou biscuit', 'Ingrédient de pizza', 'Jeu vidéo', 'Jeu de société', 'Jouet', 'Livre ou BD', 'Moyen de transport',
  'Cadeau de rêve', 'Excuse pour un retard', 'Insulte gentille', 'Ce qui sent mauvais', 'Ce qui fait du bruit', 'Ce qui est rond', 'Ce qui est froid',
  'Ce qui vole', 'Déguisement', 'Nom pour un chat ou un chien', 'Verbe', 'Mot anglais', 'Dans une fête', 'À Noël',
  'Chanteur ou chanteuse', 'Sportif ou sportive', 'Célébrité', 'Personnage de fiction', 'Super-héros ou méchant',
  'Dans ta chambre', 'Dans la rue', 'Dans un parc', 'Au petit déjeuner', 'Au zoo', 'Dans un château', 'Se mange avec les doigts', 'Ce qui fait peur',
  'Personnage de dessin animé', 'YouTubeur ou influenceur', 'Appli ou site internet', 'Pokémon ou créature',
];
export const themesOf = (young) => (young ? YOUNG_THEMES : THEMES);
// Pour ces thèmes, le prénom ou le nom peut commencer par la lettre
export const PEOPLE = new Set(['Chanteur ou chanteuse', 'Acteur ou actrice', 'Sportif ou sportive', 'Célébrité', 'Personnage historique', 'Personnage de fiction', 'Super-héros ou méchant', 'Personnage de dessin animé', 'YouTubeur ou influenceur']);
// Réponses trop libres pour que l'indice « introuvable sur Wikipédia » ait un sens
export const FREE = /^(Phobie|Insulte|Mot d'amour|Excuse|Cadeau|Raison|Mauvaise|Ce qui|Nom pour|Résolution)/;
