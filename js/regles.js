// Règles courtes, lues avant de jouer. Les détails sont dans le README.
export const RULES = {
  salon: { short: '', list: [
    ['Le salon', "On s'y retrouve entre les parties. Celui qui commande choisit le jeu, les réglages et les équipes, puis lance."],
    ['La soirée', 'Les points de chaque partie s\'ajoutent, tous jeux confondus.'],
    ['Les équipes', "Elles valent pour tous les jeux. Jamais plus d'un joueur d'écart. Une équipe plus petite est compensée."],
    ['Passer la main', 'Dans le menu, celui qui commande peut donner la main à un autre.']] },
  quiz: { short: 'Réponds juste, et vite. Des surprises arrivent en route : bluff, duel, « Qui de nous ? ».', list: [
    ['Les points', 'Bonne réponse : 500, plus jusqu\'à 500 si tu es rapide. Erreur : 0. Sans chrono, toujours 500.'],
    ['Avec une télé', 'La question est sur la télé et sur les téléphones, ou seulement sur la télé. Celui qui commande choisit, même en cours de partie, dans le menu.'],
    ['Le lecteur', 'Un joueur lit la question à voix haute, les autres écoutent. Il gagne la moyenne de ceux qui trouvent.'],
    ['Qui de nous ?', 'Vote pour quelqu\'un. 500 points si tu es dans la majorité.'],
    ['Le duel', 'Choisis un adversaire, puis 4 questions rapides. Fais mieux que lui et tu prends ses points.'],
    ['Le bluff', 'Invente une fausse réponse. 750 points si tu trouves la vraie, 250 par joueur piégé.'],
    ['Le coup bas', '3 bonnes réponses de suite : vole 300 points à quelqu\'un ou embrume son écran. La partie t\'attend quelques secondes, et tu peux le garder pour plus tard.']] },
  bac: { short: 'Une lettre, 5 thèmes, un mot par thème. Si deux joueurs écrivent le même mot, il vaut zéro pour les deux.', list: [
    ['Les points', 'Mot valide : 500, plus jusqu\'à 500 si tu es rapide. Sans chrono, toujours 500.'],
    ['Les doublons', 'Même mot, même entre coéquipiers : zéro pour tous.'],
    ['Le vote', 'Touche un mot pour le refuser. Il faut plus de la moitié des autres, et un refus de plus si le mot est reconnu.'],
    ['Chambrer', 'Touche 😂 à côté d\'une réponse, puis bombarde. Tout le monde le voit en direct.'],
    ['Le vol', 'Une fois par partie, au lieu de répondre, vole le mot d\'un autre. S\'il est valide, tu prends ses points.'],
    ['Pas d\'idée ?', 'Laisse vide, le thème est sauté.']] },
};
