# Jeux de la muerte

Deux jeux à plusieurs, chacun sur son téléphone, avec ou sans télé : le **quiz** de culture générale et le **petit bac**.

**Jouer** : https://iveusse.github.io/quiz-de-la-muerte/

### Avec une télé

1. Ouvre la page sur l'écran relié à la télé, puis « Avec une télé ».
2. Les joueurs scannent le QR code (16 maximum), avec l'appareil photo ou le bouton « Scanner le QR code » de l'accueil.
3. Le bouton Lancer est sur la télé et sur le téléphone du premier arrivé.

### Sans télé, autour de la table

1. Un joueur choisit « Sans télé », entre son nom, puis montre le QR code ou partage le lien.
2. Il lance la partie et joue comme les autres. Son téléphone fait tourner la partie : il doit garder le jeu ouvert.

### Changer de jeu

Dans le salon ou sur le podium, la télé et le premier arrivé peuvent passer d'un jeu à l'autre. Le salon, le code et les joueurs restent, personne ne rescanne. Le score de la partie repart de zéro, pas le total du salon.

### Total du salon

À chaque fin de partie, les points s'ajoutent au total du salon, quiz et petit bac confondus, avec le nombre de victoires. Il s'affiche à partir de la deuxième partie. En équipe, chacun garde ses propres points et toute l'équipe gagnante prend une victoire. Un nouveau salon repart de zéro (`js/tally.js`).

### Mode jeunes, de 8 à 20 ans

Le réglage « Niveau : 8-20 ans » se choisit dans le salon, vaut pour les deux jeux et reste retenu sur l'appareil.

- **Quiz** : ses propres questions, du primaire au lycée, et des surprises sans alcool ni sujets d'adultes (`js/jeunes.js`). Le barème et les manches surprises ne changent pas.
- **Petit bac** : des thèmes plus simples (`YOUNG_THEMES` dans `js/bac/themes.js`), et pas de K, Q, U, W, X, Y ni Z.
- **Sans chrono** : le réglage « Chrono : non » n'existe que dans ce mode. Chaque étape finit quand tout le monde a répondu. Une bonne réponse vaut 500 points, sans bonus de vitesse. La télé et le premier arrivé ont un bouton « Continuer sans attendre ».

## Règles du quiz

- Une bonne réponse vaut 500 points, plus jusqu'à 500 selon la rapidité. Une erreur vaut 0.
- Même barème pour toutes les difficultés. La partie va du facile au difficile.
- Manches surprises à partir de 3 joueurs (réglage « Surprises ») :
  - **Le lecteur** (3e, 8e, 13e...) : un joueur lit la question à voix haute, les autres n'ont que les réponses. Il gagne la moyenne de ceux qui ont bien répondu. Pour jouer à distance, le réglage « Lecture » le coupe sans toucher aux autres surprises.
  - **Qui de nous ?** (5e, 15e...) : chacun vote pour un joueur, 500 points si on vote comme la majorité.
  - **Le duel** (7e, 17e...) : chacun choisit un adversaire, puis 4 questions de 8 secondes, chacun à son rythme. Si on fait mieux que lui, on prend les points qu'il vient de gagner (300 de son total s'il a tout raté).
  - **Le bluff** (10e, 20e...) : chacun invente une fausse réponse, puis on vote. 750 points pour la vérité, 250 par joueur piégé.
- **Équipes** (2, 3 ou 4) : les points des joueurs s'additionnent, une équipe plus petite est compensée (x1,5 à 2 contre 3).
- **Coup bas** : toutes les 3 bonnes réponses d'affilée, on peut voler 300 points ou embrumer l'écran d'un joueur pendant 4 secondes.
- Après chaque réponse : une explication, puis la question suivante arrive toute seule au bout de 15 secondes, ou 30 après un vote (`REVEAL_MS` et `TALK_MS` dans `js/host.js`), ou plus tôt si tout le monde a touché « Je suis prêt ».
- Les questions déjà vues sur l'écran de la télé passent en dernier.

## Règles du petit bac

- 5 thèmes sont tirés au sort à chaque manche. Avant la manche, on peut en changer : au hasard sur la télé, ou au choix dans la liste sur le téléphone du premier arrivé.
- La lettre tombe au dernier moment, sans redite dans la partie. Les 26 lettres peuvent sortir, 19 en mode jeunes.
- Une réponse valide vaut 500 points, plus jusqu'à 500 selon la rapidité. L'heure retenue est celle de la dernière modification du mot.
- **Doublon** : si deux joueurs ont la même réponse, elle vaut 0 pour tous. Accents, majuscules, articles et pluriels ne comptent pas.
- **Mauvaise lettre** : 0, vérifié automatiquement. L'article peut être ignoré (Le Havre va pour L ou H), et pour une personne on accepte le prénom ou le nom.
- **Validité** : après la manche, on passe les thèmes un par un. Une réponse est refusée si plus de la moitié des autres joueurs sont contre. Le nombre de refus qu'il faut est affiché à l'écran (1 à deux joueurs, 2 à trois ou quatre, 3 à cinq ou six). Un mot reconnu demande un refus de plus à partir de quatre joueurs, sans dépasser l'unanimité.
- **Avis du jeu** : « Mot reconnu » (bonne lettre, pas de doublon, trouvé sur Wikipédia ou le Wiktionnaire), « Mot inconnu » (trouvé nulle part) ou « À vous de juger » (thème trop libre, ou pas de réseau). Le jeu ne sait pas si le mot colle au thème : cet avis ne donne pas de points, il rend juste la réponse plus dure à refuser.

- **Voler** : une fois par partie, au lieu de répondre à un thème, on choisit un joueur sans voir son mot. Si son mot est valide, on prend ses points et il a 0. Sinon le vol est perdu. Plusieurs voleurs sur le même mot se partagent les points, et on ne peut rien voler à un voleur.
- **Rien à dire ?** On laisse vide. Un thème où personne n'a répondu est sauté à la vérification.

## Technique

- Retours des joueurs (`js/report.js`) : commentaire, contexte, écran affiché et email facultatif (dans `infos`, effacé avec lui après 90 jours), rangés dans `muerte.reports` (`supabase/retours.sql`). L'écran est du HTML : pour le revoir, le remettre dans une page avec `themes.css` et la feuille du jeu, JavaScript coupé.
- Scanner (`js/scan.js`) : lecteur du navigateur s'il existe, sinon jsQR. L'image reste sur le téléphone.
- Huit thèmes de couleurs au choix sur chaque appareil : Fiesta, Fiesta claire, Cenote, Cempasúchil, Désert, Néon, Papier (blanc et violet) et Confettis (fond blanc, coloré). Pour en ajouter un : un bloc dans `themes.css` et une ligne dans `LOOKS` (`js/common.js`).
- Le quiz est dans `js/` et `style.css`, le petit bac dans `js/bac/` et `bac.css`. `js/main.js` choisit le jeu, `js/life.js` arrête proprement un jeu avant d'ouvrir l'autre.
- Site statique sans étape de build. L'écran de la télé (ou le téléphone de celui qui lance) tient la partie, sauvegardée dans son navigateur.
- Les échanges passent par Supabase Realtime (messages éphémères), réglé dans `js/config.js`.
- Compteurs (`js/stats.js`) : visiteurs différents (un numéro au hasard par navigateur) et parties, sans nom ni réponse. Résultats sur https://iveusse.github.io/quiz-de-la-muerte/?stats. Données dans le schéma `muerte` du projet Supabase.
- Bluffs et « Qui de nous ? » dans `js/extras.js`.
- Questions dans `js/questions.js` : `[thème, difficulté 1 à 3, question, [bonne, fausse, fausse, fausse], explication]`.
- Petit bac : thèmes dans `js/bac/themes.js`, règles dans `js/bac/rules.js`. Les réponses à vérifier sont envoyées à Wikipédia et au Wiktionnaire, sans nom de joueur (`js/bac/lookup.js`).
- `npm test` vérifie les règles des deux jeux, le format des questions et les contrastes des thèmes.
- `vendor/` : @supabase/realtime-js (MIT), qrcode-generator (MIT), jsQR (Apache 2.0), polices Nunito et Ribeye (OFL).
