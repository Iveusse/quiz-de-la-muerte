# Jeux de la muerte

Trois jeux à plusieurs, chacun sur son téléphone, avec ou sans télé : le **quiz** de culture générale, le **petit bac** et **l'imposteur**.

**Jouer** : https://iveusse.github.io/quiz-de-la-muerte/

### Le salon

Tout part du salon et on y revient entre les parties (`js/salon/`). On y choisit le jeu, les réglages et les équipes.

- **Sans télé** : un joueur touche « Ouvrir un salon » et fait scanner le QR code (16 joueurs maximum). Son téléphone tient la partie : il doit garder le jeu ouvert.
- **Avec une télé** : sur la télé, « Cet écran est la télé » puis « Ouvrir un salon ». Le premier arrivé commande depuis son téléphone.
- **Ajouter une télé en route** : sur la télé, « Cet écran est la télé », « Rejoindre un salon » et le code. Elle prend le relais du téléphone au salon (`js/salon/tv.js`). En pleine partie, elle attend le retour au salon.
- **Celui qui commande** choisit le jeu, passe à la suite, met en pause, et peut donner la main à un autre. S'il part, la main passe au suivant.
- Le nom et la tête ne sont demandés qu'une fois. On en change dans le menu.
- Arrêter une partie en route : ses points ne comptent pas.

### Équipes

Réglées dans le salon, valables pour tous les jeux (`js/salon/teams.js`). De 2 à 4 équipes, au hasard ou au choix des joueurs, jamais plus d'un joueur d'écart. Une équipe pleine se ferme, on peut alors proposer un échange. Celui qui commande peut tout modifier entre deux parties. Au lancement, ceux qui n'ont pas choisi sont placés. Les points s'additionnent, une équipe plus petite est compensée (x1,5 à 2 contre 3).

### Classement de la soirée

À chaque fin de partie, les points s'ajoutent, tous jeux confondus, avec le nombre de victoires. En équipe, chacun garde ses propres points et toute l'équipe gagnante prend une victoire. Un nouveau salon repart de zéro (`js/tally.js`).

### Mode jeunes, de 8 à 20 ans

Le réglage « Niveau : 8-20 ans » se choisit dans le salon, vaut pour tous les jeux et reste retenu sur l'appareil.

- **Quiz** : ses propres questions, du primaire au lycée, et des surprises sans alcool ni sujets d'adultes (`js/jeunes.js`). Le barème et les manches surprises ne changent pas.
- **Petit bac** : des thèmes plus simples (`YOUNG_THEMES` dans `js/bac/themes.js`), et pas de K, Q, U, W, X, Y ni Z.
- **L'imposteur** : sa propre liste de mots, simples dès 8 ans (`YOUNG_WORDS` dans `js/imposteur/mots.js`).
- **Sans chrono** : le réglage « Chrono : non » n'existe que dans ce mode. Chaque étape finit quand tout le monde a répondu. Une bonne réponse vaut 500 points, sans bonus de vitesse. La télé et celui qui commande ont un bouton « Continuer sans attendre ».

## Règles du quiz

- Une bonne réponse vaut 500 points, plus jusqu'à 500 selon la rapidité. Une erreur vaut 0.
- Même barème pour toutes les difficultés. La partie va du facile au difficile.
- Manches surprises à partir de 3 joueurs (réglage « Surprises ») :
  - **Le lecteur** (3e, 8e, 13e...) : un joueur lit la question à voix haute, les autres n'ont que les réponses. Il gagne la moyenne de ceux qui ont bien répondu. Pour jouer à distance, le réglage « Lecture » le coupe sans toucher aux autres surprises.
  - **Qui de nous ?** (5e, 15e...) : chacun vote pour un joueur, 500 points si on vote comme la majorité.
  - **Le duel** (7e, 17e...) : chacun choisit un adversaire, puis 4 questions de 8 secondes, chacun à son rythme. Si on fait mieux que lui, on prend les points qu'il vient de gagner (300 de son total s'il a tout raté).
  - **Le bluff** (10e, 20e...) : chacun invente une fausse réponse, puis on vote. 750 points pour la vérité, 250 par joueur piégé.
- **Coup bas** : toutes les 3 bonnes réponses d'affilée, on peut voler 300 points ou embrumer l'écran d'un joueur au début de la question suivante : le temps de la lire, puis 5 secondes de blocage (`fogMs`).
- Après chaque réponse : une explication, puis la question suivante arrive toute seule au bout de 15 secondes, ou 30 après un vote (`REVEAL_MS` et `TALK_MS` dans `js/host.js`), ou plus tôt si celui qui commande passe à la suite ou si tout le monde est prêt.
- Les questions déjà vues sur l'écran de la télé passent en dernier.

## Règles du petit bac

- 5 thèmes sont tirés au sort à chaque manche. Avant la manche, on peut en changer : au hasard sur la télé, ou au choix dans la liste sur le téléphone du premier arrivé.
- La lettre tombe au dernier moment, sans redite dans la partie. Les 26 lettres peuvent sortir, 19 en mode jeunes.
- Une réponse valide vaut 500 points, plus jusqu'à 500 selon la rapidité. L'heure retenue est celle de la dernière modification du mot.
- **Doublon** : si deux joueurs ont la même réponse, elle vaut 0 pour tous, même entre coéquipiers. Accents, majuscules, articles et pluriels ne comptent pas.
- **Mauvaise lettre** : 0, vérifié automatiquement. L'article peut être ignoré (Le Havre va pour L ou H), et pour une personne on accepte le prénom ou le nom.
- **Validité** : après la manche, on passe les thèmes un par un. Une réponse est refusée si plus de la moitié des autres joueurs sont contre. Le nombre de refus qu'il faut est affiché à l'écran (1 à deux joueurs, 2 à trois ou quatre, 3 à cinq ou six). Un mot reconnu demande un refus de plus à partir de quatre joueurs, sans dépasser l'unanimité.
- **Avis du jeu** : « Mot reconnu » (bonne lettre, pas de doublon, trouvé sur Wikipédia ou le Wiktionnaire), « Mot inconnu » (trouvé nulle part) ou « À vous de juger » (thème trop libre, ou pas de réseau). Le jeu ne sait pas si le mot colle au thème : cet avis ne donne pas de points, il rend juste la réponse plus dure à refuser.

- **Voler** : une fois par partie, au lieu de répondre à un thème, on choisit un joueur sans voir son mot. Si son mot est valide, on prend ses points et il a 0. Sinon le vol est perdu. Plusieurs voleurs sur le même mot se partagent les points, et on ne peut rien voler à un voleur.
- **Rien à dire ?** On laisse vide. Un thème où personne n'a répondu est sauté à la vérification.

## Règles de l'imposteur

Tout le monde reçoit le même mot secret, sauf un joueur, qui ne connaît que la catégorie. De 3 à 16 joueurs, en 3, 5 ou 8 manches.

- **Le mot** : il ne s'affiche que doigt appuyé, et le bouton a la même allure pour tous. On peut le revoir à tout moment.
- **Les indices** : un seul mot chacun, dans un ordre tiré au hasard, 30 secondes par indice. Deux tours, un seul à partir de 9 joueurs. L'imposteur peut commencer : sinon le premier à parler serait innocenté.
- **Réglage « Indices »** : à voix haute, ou au clavier pour jouer à distance. Au clavier, le jeu refuse plusieurs mots, un indice déjà donné et le mot secret. Il ne refuse jamais le mot secret à l'imposteur, ce serait le lui donner.
- **Le vote** : une minute de discussion, puis 30 secondes pour voter. L'imposteur est démasqué s'il a plus de voix que chacun des autres. Égalité : il s'en sort.
- **Dernière chance** : démasqué, il a 20 secondes pour taper le mot. Une lettre fausse passe dans un mot de 5 lettres ou plus.
- **Points, sans bonus de vitesse** : bon vote 1 000, même si l'imposteur s'en sort. Démasqué sans trouver le mot : 1 000 de plus pour tous les autres. L'imposteur gagne 3 000 s'il s'en sort, 2 000 s'il trouve le mot.
- **Équipes** : chacun joue pour soi, les points vont à l'équipe.
- **Tirage** : au hasard, avec deux fois moins de chances pour ceux qui ont déjà été imposteur dans la partie.
- **Manche annulée**, sans points et rejouée : l'imposteur part avant le vote (25 secondes d'absence), il reste moins de 3 joueurs, ou celui qui commande l'annule dans le menu.

## Technique

- Retours des joueurs (`js/report.js`) : commentaire, contexte, écran affiché et email facultatif (dans `infos`, effacé avec lui après 90 jours), rangés dans `muerte.reports` (`supabase/retours.sql`). L'effacement est fait chaque nuit par la base elle-même (`supabase/menage.sql`). L'écran est du HTML : pour le revoir, le remettre dans une page avec `themes.css` et la feuille du jeu, JavaScript coupé.
- Scanner (`js/scan.js`) : lecteur du navigateur s'il existe, sinon jsQR. L'image reste sur le téléphone.
- Trois styles au choix sur chaque appareil : **Sucre** (par défaut), **Lotería** et **Néon**. Couleurs, polices et matières dans `skins.css`, têtes de mort dans `js/calavera.js`, liste dans `LOOKS` (`js/common.js`). `themes.css` contient ce qui est commun à tous.
- Ajouter un jeu : une ligne dans `GAMES` (`js/life.js`), ses règles (`js/regles.js`), ses réglages (`js/salon/settings.js`) et son module dans `js/main.js`.
- Barre du haut, menu et bas d'écran communs : `js/ui.js`, `js/menu.js` et `salon.css`.
- Le quiz est dans `js/` et `style.css`, le petit bac dans `js/bac/` et `bac.css`. `js/main.js` choisit le jeu, `js/life.js` arrête proprement un jeu avant d'ouvrir l'autre.
- L'imposteur est dans `js/imposteur/`, avec la feuille du quiz. Le mot et le rôle ne sont jamais dans l'état envoyé à tous : chaque téléphone réclame le sien (`need`) et le reçoit sur sa ligne directe (`tell` dans `js/net.js`). Si elle ne marche pas après 3 essais, il passe par le canal commun, et seul le téléphone visé l'affiche.
- Site statique sans étape de build. L'écran de la télé (ou le téléphone de celui qui lance) tient la partie, sauvegardée dans son navigateur.
- Les échanges passent par Supabase Realtime (messages éphémères), réglé dans `js/config.js`.
- Réseau (`js/net.js`, `js/pace.js`) : Supabase Realtime, offre gratuite (100 messages par seconde, 200 appareils, 2 millions de messages par mois, un message compté par appareil qui reçoit). Chaque joueur parle à l'hôte sur une ligne directe, avec repli sur le canal commun. L'hôte regroupe ses envois. Mesuré en simulation : environ 6 messages par seconde à 8 joueurs, 14 à 16 joueurs avec télé.
- Vieux navigateurs (Samsung The Frame 2020 = Chrome 69, télés d'avant 2024, vieux téléphones) : `index.html` les renvoie vers `compat.html`, une copie traduite dans `compat/`. Elle est fabriquée par `npm run compat` (`npm install` la première fois). **À relancer après chaque changement**, sinon `npm test` échoue.
- Page « Mes autres jeux » : `jeux/index.html`, ouverte par toutes les applis (`?de=<id>` masque celle d'où on vient). Un nouveau jeu s'ajoute là, et nulle part ailleurs.
- Lien « Offrez-moi un café » : mettre l'adresse dans `COFFEE` (`js/config.js`), puis `npm run compat`. Vide, il n'apparaît pas.
- Questions : écrites à la main (`js/questions.js`, `js/jeunes.js`, `js/banque/plus.js`), séries (`js/banque/series*.js`), drapeaux (`js/banque/drapeaux.js`, images flag-icons sous licence MIT), bluffs et « Qui de nous » (`js/extras.js`, `js/banque/surprises.js`). Tout est assemblé dans `js/banque/index.js`.
- Mémoire des questions vues (`js/vu.js`) : chaque téléphone retient les siennes et les envoie au salon. Le tirage évite ce que les joueurs présents connaissent.
- Avec une télé, réglage « La question s'affiche » : partout, télé et téléphones (par défaut), ou télé seulement. Le maître du jeu peut aussi changer depuis le menu, en pleine partie.
- Compteurs (`js/stats.js`) : visiteurs différents (un numéro au hasard par navigateur) et parties, sans nom ni réponse. Résultats sur https://iveusse.github.io/quiz-de-la-muerte/?stats. Données dans le schéma `muerte` du projet Supabase (`supabase/compteurs.sql`, à lancer avant `retours.sql` sur une base neuve).
- Bluffs et « Qui de nous ? » dans `js/extras.js`.
- Questions dans `js/questions.js` : `[thème, difficulté 1 à 3, question, [bonne, fausse, fausse, fausse], explication]`.
- Réactions du petit bac : émojis et limites dans `js/bac/react.js`. Pendant la vérification seulement, envoyées par paquets.
- Petit bac : thèmes dans `js/bac/themes.js`, règles dans `js/bac/rules.js`. Les réponses à vérifier sont envoyées à Wikipédia et au Wiktionnaire, sans nom de joueur (`js/bac/lookup.js`).
- `npm test` vérifie les règles des trois jeux, le format des questions et les contrastes des thèmes.
- `vendor/` : @supabase/realtime-js (MIT), qrcode-generator (MIT), jsQR (Apache 2.0), polices Bagel Fat One, Figtree, Caprasimo, Bricolage Grotesque, Tilt Neon et Outfit (OFL).

## Veille et secours
- `etat.html` : test de bout en bout (site, serveur temps réel, compteurs). Le même test tourne sur un Mac avec `tools/veille.mjs`.
- `secours/` : copie figée du jeu (commit c75dc52, 31 décembre 2026), à ouvrir si la version en ligne a un bug. Même serveur. Ne pas modifier à la main.

### Jouer sans internet, sur le wifi de la maison

Un ordinateur avec Node 18 ou plus sert le jeu et le temps réel aux téléphones et à la télé du même wifi. Rien ne passe par GitHub ni Supabase.

    mkdir -p ~/muerte && curl -L https://github.com/Iveusse/quiz-de-la-muerte/archive/refs/heads/main.tar.gz | tar xz -C ~/muerte --strip-components 1
    caffeinate -i node ~/muerte/tools/maison.mjs

La première ligne se lance une fois, tant qu'il y a internet. La seconde affiche l'adresse et un QR code. Sans internet, le petit bac ne vérifie plus les mots, le vote décide.
