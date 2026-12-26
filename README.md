# Quiz de la muerte

Quiz de culture générale à plusieurs. La télé pose les questions, chacun répond sur son téléphone.

**Jouer** : https://iveusse.github.io/quiz-de-la-muerte/

### Avec une télé

1. Ouvre la page sur l'écran relié à la télé, puis « Avec une télé ».
2. Les joueurs scannent le QR code (16 maximum).
3. Le bouton Lancer est sur la télé et sur le téléphone du premier arrivé.

### Sans télé, autour de la table

1. Un joueur choisit « Sans télé », entre son nom, puis montre le QR code ou partage le lien.
2. Il lance la partie et joue comme les autres. Son téléphone fait tourner la partie : il doit garder le jeu ouvert.

## Règles

- Une bonne réponse vaut 500 points, plus jusqu'à 500 selon la rapidité. Une erreur vaut 0.
- Même barème pour toutes les difficultés. La partie va du facile au difficile.
- Manches surprises à partir de 3 joueurs (réglage « Surprises ») :
  - **Le lecteur** (3e, 8e, 13e...) : un joueur lit la question à voix haute, les autres n'ont que les réponses. Il gagne la moyenne de ceux qui ont bien répondu.
  - **Qui de nous ?** (5e, 15e...) : chacun vote pour un joueur, 500 points si on vote comme la majorité.
  - **Le duel** (7e, 17e...) : chacun choisit un adversaire, puis 4 questions de 8 secondes, chacun à son rythme. Si on fait mieux que lui, on prend les points qu'il vient de gagner (300 de son total s'il a tout raté).
  - **Le bluff** (10e, 20e...) : chacun invente une fausse réponse, puis on vote. 750 points pour la vérité, 250 par joueur piégé.
- **Équipes** (2, 3 ou 4) : les points des joueurs s'additionnent, une équipe plus petite est compensée (x1,5 à 2 contre 3).
- **Coup bas** : toutes les 3 bonnes réponses d'affilée, on peut voler 300 points ou embrumer l'écran d'un joueur pendant 4 secondes.
- Après chaque réponse : une explication, puis la question suivante arrive toute seule au bout de 15 secondes, ou 30 après un vote (`REVEAL_MS` et `TALK_MS` dans `js/host.js`), ou plus tôt si tout le monde a touché « Je suis prêt ».
- Les questions déjà vues sur l'écran de la télé passent en dernier.

## Technique

- Thème clair ou sombre au choix sur chaque appareil.

- Site statique sans étape de build. L'écran de la télé (ou le téléphone de celui qui lance) tient la partie, sauvegardée dans son navigateur.
- Les échanges passent par Supabase Realtime (messages éphémères, aucune table), réglé dans `js/config.js`.
- Bluffs et « Qui de nous ? » dans `js/extras.js`.
- Questions dans `js/questions.js` : `[thème, difficulté 1 à 3, question, [bonne, fausse, fausse, fausse], explication]`.
- `npm test` vérifie les points, le tirage et le format des questions.
- `vendor/` : @supabase/realtime-js (MIT), qrcode-generator (MIT), polices Nunito et Ribeye (OFL).
