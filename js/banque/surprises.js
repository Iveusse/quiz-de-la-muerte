// Suite de extras.js. Bluffs : question|vérité|2 faux de secours|explication (j = aussi en mode jeunes)
const B = `
j|Que lance-t-on le plus loin possible au Punkin Chunkin, aux États-Unis ?|Des citrouilles|Des choux|Des bottes de foin|Avec des catapultes, et même des canons à air. Certaines ont dépassé le kilomètre.
j|Quel animal est l'emblème national de l'Écosse ?|La licorne|Le mouton|Le saumon|Elle figure sur les armoiries depuis des siècles, enchaînée car réputée indomptable.
j|En Suisse, que doit prévoir la loi pour presque chaque habitant, même en ville ?|Une place dans un abri antiatomique|Un parapluie gratuit|Une vache en copropriété|Le pays a plus de places dans les abris que d'habitants.
j|Quel est le vrai prénom complet de Barbie ?|Barbara Millicent Roberts|Barbarella Jane Ford|Barbie Anne Mattel|Elle porte le prénom de la fille de sa créatrice, Ruth Handler.
j|Quelle friandise très connue en Europe est interdite aux États-Unis ?|Le Kinder Surprise|Le Carambar|La fraise Tagada|La loi interdit de cacher un objet non comestible dans une confiserie.
j|Avec quoi alterne-t-on les rounds de boxe dans un sport qui existe vraiment ?|Des échecs|Du tricot|Des mots croisés|Le chessboxing. On gagne par KO ou par échec et mat.
j|Dans quoi nage-t-on lors d'un championnat du monde au pays de Galles ?|Un marécage|Une fontaine à lait|Une cuve de jus de pomme|Le bog snorkelling se pratique à Llanwrtyd Wells, avec palmes et tuba.
j|Que porte-t-on sur son dos pendant une célèbre course finlandaise ?|Son épouse|Un sauna|Un renne en peluche|Le gagnant reçoit le poids de sa femme en bière.
j|Quel objet les Finlandais lancent-ils lors d'un championnat du monde depuis 2000 ?|Un téléphone portable|Une botte de neige|Une saucisse gelée|Le record dépasse largement les 100 mètres.
j|Quel animal soldat de l'armée britannique a perdu son grade pour mauvaise conduite en 2006 ?|Un bouc|Un corgi|Un âne|William Windsor n'a pas marché droit pendant un défilé pour la reine. Il a retrouvé son grade trois mois après.
j|Quel est le premier objet vendu sur le site devenu eBay ?|Un pointeur laser cassé|Une poupée borgne|Un grille-pain|L'acheteur collectionnait les pointeurs laser cassés.
j|Que sent l'espace, d'après plusieurs astronautes ?|Le steak grillé et le métal chaud|La lavande|Les vieux livres|Ils sentent cette odeur sur les combinaisons en rentrant dans le sas.
j|Aux îles Féroé, sur quoi a-t-on mis des caméras pour filmer les paysages en 2016 ?|Des moutons|Des macareux|Des phoques|C'était pour attirer l'attention de Google, qui n'était pas encore venu avec ses voitures.
j|Que fait-on à Lopburi, en Thaïlande, une fois par an pour les singes ?|Un banquet|Un concours de coiffure|Un mariage|Des tonnes de fruits et de légumes leur étaient servies devant le temple.
j|Quel est le nom du sorcier officiel nommé en Nouvelle-Zélande en 1990 ?|Le Wizard de Christchurch|Le Merlin d'Auckland|Le Gandalf de Hobbitebourg|Il a été payé par la ville pendant plus de vingt ans.
j|Que possède le Manneken-Pis, à Bruxelles, en plus de mille exemplaires ?|Des costumes|Des frères jumeaux|Des clés de la ville|Un musée entier garde sa garde-robe.
j|Pourquoi la rue Baldwin Street, en Nouvelle-Zélande, est-elle célèbre ?|C'est l'une des plus raides du monde|Elle n'a aucune porte|Elle change de nom chaque année|Une pente d'environ 35 %. Les voitures n'aiment pas trop.
j|Quel fruit est interdit dans le métro de Singapour ?|Le durian|La banane|L'ananas|À cause de son odeur, entre l'oignon et les égouts selon certains.
j|Que mange un concurrent au championnat des orties, dans le Dorset ?|Des feuilles d'ortie crues|Du savon|Des chaussettes|On compte la longueur de tiges dégarnies en une heure.
j|Dans quoi le cofondateur de Nike a-t-il moulé une semelle en 1971 ?|Un gaufrier|Une poêle à crêpes|Un moule à tarte|Bill Bowerman a ruiné le gaufrier de sa femme. Le modèle s'est vendu partout.
j|Que savait soi-disant faire Hans, un cheval célèbre à Berlin vers 1900 ?|Compter|Chanter|Peindre|En fait, il lisait les réactions de son public. On parle encore de l'effet Clever Hans.
j|Quel animal est censé prédire le printemps à Punxsutawney ?|Une marmotte|Un hibou|Un castor|Elle s'appelle Phil et se trompe plus d'une fois sur deux.
j|Combien de temps a duré la guerre la plus courte de l'histoire, entre le Royaume-Uni et Zanzibar ?|Environ 40 minutes|Une journée|Quatre jours|C'était le 27 août 1896.
j|Quel animal a prédit les résultats de la Coupe du monde de foot 2010 ?|Un poulpe|Un perroquet|Une tortue|Paul avait choisi correctement les sept matchs de l'Allemagne et la finale.
j|Qu'est-ce qui recouvre la maison la plus étrange de Rockport, dans le Massachusetts ?|Du papier journal|Des coquillages|Des capsules de bouteille|Même les meubles sont en journaux roulés et vernis.
|À quoi est consacré un musée très visité de Reykjavik ?|Aux pénis d'animaux|Aux chaussettes seules|Aux nains de jardin|Il y en a des centaines, du hamster à la baleine.
|Quelle excuse Winston Churchill avait-il fait écrire par un médecin américain pendant la Prohibition ?|Une ordonnance pour boire de l'alcool|Une dispense de sport|Un arrêt de travail à vie|Le médecin recommandait des spiritueux, surtout aux repas.
|Avec quoi les dentiers étaient-ils souvent fabriqués après la bataille de Waterloo ?|Les dents des soldats morts|Du bois de chêne|De la porcelaine anglaise|On a parlé de « dents de Waterloo » pendant des années.
|Selon la légende, qu'est-ce que Pythagore refusait de traverser, même pour sauver sa vie ?|Un champ de fèves|Un pont en bois|Une rivière la nuit|Il en serait mort, rattrapé par ses ennemis.
|En 1518, à Strasbourg, quelle étrange épidémie a touché des centaines de gens ?|Une épidémie de danse|Une épidémie de rire|Une épidémie de sommeil|Certains ont dansé pendant des jours. On ne sait toujours pas pourquoi.
|En 1962, quelle épidémie a fermé des écoles au Tanganyika ?|Un fou rire|Des hoquets|Des bâillements|Ça a commencé avec trois élèves et duré des mois.
|Qu'a-t-on volé dans la tombe du compositeur Haydn ?|Sa tête|Son violon|Sa perruque|Des amateurs de phrénologie voulaient l'étudier. Elle n'a rejoint le corps qu'en 1954.
|Quel animal Calvin Coolidge gardait-il à la Maison-Blanche au lieu de le manger à Thanksgiving ?|Un raton laveur|Un dindon|Un ours|Elle s'appelait Rebecca et se promenait en laisse.
|En 1925, quel monument Victor Lustig a-t-il réussi à vendre à un ferrailleur ?|La tour Eiffel|L'Arc de triomphe|Le pont Alexandre-III|La victime avait trop honte pour porter plainte.
|Que vendait un magasin américain en 1975, avec un énorme succès, comme animal de compagnie ?|Un caillou|Une ombre en boîte|Une fourmi|Le Pet Rock avait son mode d'emploi et sa boîte à trous.
|Quel était le travail du valet de la chaise percée d'Henri VIII ?|L'accompagner aux toilettes|Goûter ses plats|Chauffer son lit|Le poste était très recherché, car on parlait au roi en privé.
|Quel accessoire à la mode les élégantes portaient-elles au visage pour cacher des boutons au XVIIe siècle ?|Des mouches en tissu noir|Des pétales|Des plumes|Chaque emplacement avait un nom, comme l'assassine près de l'œil.
|Quel objet a tué le compositeur Jean-Baptiste Lully ?|Son bâton de chef d'orchestre|Un lustre|Une corde de violon|Il s'est frappé le pied, et la gangrène a fait le reste.
|Selon une anecdote célèbre, à quel concours Charlie Chaplin a-t-il perdu ?|Un concours de sosies de Chaplin|Un concours de moustaches|Une course de canards|Il aurait fini loin de la première place. L'histoire est peut-être arrangée.
|Quel produit très courant devait à l'origine traiter la dépendance à la morphine ?|Le Coca-Cola|Le chewing-gum|Le thé glacé|Son inventeur, John Pemberton, était un vétéran blessé.
|À quoi servait la pâte à modeler Play-Doh au départ ?|À nettoyer le papier peint|À boucher des trous|À coller des vitres|Elle enlevait la suie. Quand le chauffage au charbon a reculé, il a fallu trouver autre chose.
|Que désigne le mot allemand Backpfeifengesicht ?|Un visage qui mérite une claque|Une valise trop pleine|Un pain raté|Difficile à prononcer, facile à comprendre.
|Que désigne le mot suédois lagom ?|Ni trop, ni trop peu|Un sauna public|Un ami envahissant|C'est presque une philosophie nationale.
|Traduit mot à mot, que paie un Brésilien quand il se tape la honte ?|Un singe|Un perroquet|Une girafe|L'expression est pagar mico. Le mico est un petit singe.
|Quel appareil anglais fait fuir les adolescents devant les magasins ?|Un haut-parleur au son très aigu|Un diffuseur d'odeur de chou|Une lampe qui montre les boutons|Le Mosquito. Ce son s'entend surtout avant 25 ans.
|Que regardent des millions de Suédois chaque 24 décembre à 15 h ?|Donald Duck|Un hockeyeur qui tricote|Un feu de cheminée|La tradition dure depuis 1960, et une bonne partie du pays s'arrête pour ça.
|Quel animal servait de détecteur de gaz dans les mines ?|Un canari|Une souris blanche|Un chat|Le Royaume-Uni ne les a remplacés par des appareils qu'en 1986.
|Comment les Anglais appelaient-ils la syphilis ?|Le mal français|Le mal de Rome|La toux de Paris|Les Français, eux, parlaient du mal de Naples.
|Que mettaient des boulangers anglais du XIXe siècle dans le pain pour le blanchir ?|De l'alun|De la farine de poisson|Des coquilles d'œuf|Un sel d'aluminium pas très digeste. Les premières lois sur les aliments sont venues de là.
|Avec quoi les Gambiens ont-ils longtemps voté, à la place des bulletins ?|Des billes|Des coquillages|Des haricots|On glisse la bille dans un tambour à la couleur du candidat, et une cloche sonne.
|Que fait-on à la fête de la Tomatina, à Buñol ?|On se jette des tomates|On épluche des tomates|On court derrière une tomate géante|Environ une centaine de tonnes en une heure, le dernier mercredi d'août.
`;
// Qui de nous... ? (j = aussi en mode jeunes)
const W = `
j ferait le meilleur arbitre ?
j passerait une nuit seul dans un musée ?
j tiendrait le plus longtemps sans rigoler ?
j gagnerait un concours de grimaces ?
j aurait le plus de mal à garder un cadeau secret ?
j ouvrirait ses cadeaux avant Noël ?
j raterait des pâtes ?
j a déjà mis un vêtement à l'envers toute une journée ?
j parle tout seul ?
j est le plus lève-tôt ?
j est le plus grognon au réveil ?
j battrait tout le monde au ping-pong ?
j perdrait ses clés en premier ?
j aurait peur dans un train fantôme ?
j gagnerait un concours de mangeurs de crêpes ?
j ferait un très bon pirate ?
j serait choisi pour aller sur Mars ?
j supporterait le mieux une semaine sous la pluie en camping ?
j est le plus maladroit ?
j a la meilleure mémoire ?
j oublie les prénoms dix secondes après ?
j pourrait vivre avec dix chats ?
j ferait le meilleur détective ?
j se ferait repérer en premier à cache-cache ?
j trouverait la meilleure cachette ?
j regarde le plus son téléphone ?
j a la pire écriture ?
j chante faux sans le savoir ?
j invente des mots ?
j rigole à ses propres blagues ?
j raconte toujours la même histoire ?
j a le plus de chance aux dés ?
j ferait le meilleur roi ou la meilleure reine ?
j donnerait son dernier carré de chocolat ?
j cacherait le dernier carré de chocolat ?
j poserait mille questions pendant un film ?
j se ferait un ami dans une file d'attente ?
j serait le plus calme pendant une panne d'ascenseur ?
j paniquerait en premier pendant une panne d'ascenseur ?
j lit les modes d'emploi ?
j est capable de s'endormir n'importe où ?
j ferait le meilleur prof de sport ?
j prendrait trois valises pour un week-end ?
j arrive toujours en avance ?
j est le plus superstitieux ?
j ferait un discours aux Oscars en pleurant ?
j aurait la statue la plus ratée de lui-même ?
j se déguise le mieux ?
j gagnerait un marathon de films ?
j adore donner des surnoms ?
j a le plus de courage pour goûter un plat bizarre ?
j préfère les animaux aux humains ?
j dirait oui à un saut en parachute maintenant ?
j ferait demi-tour devant le saut en parachute ?
j mettrait le bazar dans une bibliothèque ?
j serait le meilleur capitaine d'équipe ?
j retiendrait toutes les paroles d'une chanson ?
j invente les paroles des chansons anglaises ?
j a le plus de vêtements qu'il ne met jamais ?
j ferait un bon présentateur météo ?
j aurait le plus de fans sur Internet ?
j se plaint du froid en premier ?
j se plaint de la chaleur en premier ?
j a toujours faim ?
j laisse un fond de lait vide dans le frigo ?
j est champion pour repousser à demain ?
j a une excuse pour tout ?
j ferait fuir un fantôme avec une blague ?
j serait le meilleur ninja ?
j parlerait aux extraterrestres en premier ?
j se ferait enlever par les extraterrestres, et rendre le lendemain ?
 a déjà fini les restes à trois heures du matin ?
 enverrait un message à la mauvaise personne ?
 a déjà fait semblant d'aimer un cadeau ce mois-ci ?
 ferait le plus de tours de rond-point avant de sortir ?
 refuse de demander son chemin ?
 crie sur les autres conducteurs, vitres fermées ?
 tient les comptes au centime près ?
 dit c'est ma tournée, puis disparaît ?
 dit je ne bois pas ce soir, puis ressert tout le monde ?
 dormira en premier au réveillon ?
 lancera la chenille ?
 tiendra ses bonnes résolutions jusqu'en février ?
 abandonne ses bonnes résolutions le 2 janvier ?
 prend un abonnement à la salle de sport pour deux séances ?
 est toujours au courant de tout avant les autres ?
 raconterait un secret après avoir dit je ne devrais pas le dire ?
 ferait le meilleur maire de village ?
 se ferait arnaquer par un vendeur de tapis ?
 serait le meilleur vendeur de tapis ?
 négocierait le prix d'une baguette ?
 garde tous les cartons, au cas où ?
 a un tiroir rempli de câbles inutiles ?
 a le plus d'e-mails non lus ?
 a le mot de passe le plus facile à deviner ?
 aurait été le plus terrible à seize ans ?
 a été le plus sage à seize ans ?
 finirait dans une émission de téléréalité ?
 regarde des téléréalités en disant que c'est pour les autres ?
 ferait un excellent faux médecin ?
 lit ses symptômes sur Internet et se croit condamné ?
 pleurerait à la mairie avant les mariés ?
 attraperait le bouquet ?
 partirait en voyage sans réserver d'hôtel ?
 a déjà raté un avion ou un train par sa faute ?
 se perd dans un parking souterrain ?
 brûlerait la dinde ?
 critique la recette tout en se resservant ?
 cuisine sans jamais goûter ?
 ajoute du fromage sur tout ?
 ouvre les chips des apéros des autres ?
 parle de son travail à table ?
 pourrait vivre dans une yourte ?
 tiendrait un bar mythique ?
 ferait faillite avec un bar mythique, à force d'offrir des verres ?
 collectionnerait les amendes de stationnement ?
 a le plus d'anecdotes inavouables ?
 danserait sur la table si on insiste un peu ?
 danserait sur la table même sans qu'on insiste ?
 lancerait un groupe de musique à cinquante ans ?
 finira par écrire ses mémoires ?
 a un avis sur tout, même sur ce qu'il ne connaît pas ?
 change d'avis dès qu'on n'est pas d'accord ?
 ferait la meilleure voix de GPS ?
 vivrait cent ans rien que pour embêter les autres ?
`;
const yes = (l) => l[0] === 'j';
const bluffs = B.trim().split('\n').map((l) => { const [y, q, a, b, c, note] = l.split('|'); return { young: y === 'j', b: [q, [a, b, c], note] }; });
const who = W.replace(/^\n|\n$/g, '').split('\n').map((l) => ({ young: yes(l), w: 'Qui de nous ' + l.slice(1).trim() }));
export const MORE_BLUFFS = bluffs.map((x) => x.b), MORE_YOUNG_BLUFFS = bluffs.filter((x) => x.young).map((x) => x.b);
export const MORE_WHO = who.map((x) => x.w), MORE_YOUNG_WHO = who.filter((x) => x.young).map((x) => x.w);
