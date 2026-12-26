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
- Après chaque réponse : une explication, puis la question suivante arrive toute seule au bout de 15 secondes (`REVEAL_MS` dans `js/host.js`), ou plus tôt si tout le monde a touché « Je suis prêt ».
- Les questions déjà vues sur l'écran de la télé passent en dernier.

## Technique

- Site statique sans étape de build. L'écran de la télé (ou le téléphone de celui qui lance) tient la partie, sauvegardée dans son navigateur.
- Les échanges passent par Supabase Realtime (messages éphémères, aucune table), réglé dans `js/config.js`.
- Questions dans `js/questions.js` : `[thème, difficulté 1 à 3, question, [bonne, fausse, fausse, fausse], explication]`.
- `npm test` vérifie les points, le tirage et le format des questions.
- `vendor/` : @supabase/realtime-js (MIT), qrcode-generator (MIT), police Jersey 20 (OFL).
