// Questions écrites à la main : niveau[j]|question|bonne réponse|3 fausses|explication. j = aussi en mode jeunes.
const TEXT = {
'Sciences': `
1j|Quel est le muscle qui te permet de respirer ?|Le diaphragme|Le biceps|Le trapèze|Le mollet|Quand il se contracte tout seul par à-coups, ça donne le hoquet.
2j|Quelle est la planète la plus chaude du système solaire ?|Vénus|Mercure|Mars|Jupiter|Environ 465 °C jour et nuit. Son épaisse couche de CO2 garde la chaleur.
2j|Quelle force nous retient au sol ?|La gravité|Le magnétisme|La friction|La pression|Sur la Lune elle est six fois plus faible, d'où les grands bonds des astronautes.
2|Quel animal a été envoyé dans l'espace à bord de Spoutnik 2 ?|Une chienne|Un singe|Un chat|Une souris|Laïka, en novembre 1957. Aucun retour n'était prévu.
2|Quel est le plus gros organe à l'intérieur du corps humain ?|Le foie|Le cœur|L'estomac|Le cerveau|Il pèse environ 1,5 kg et il peut se régénérer après une ablation partielle.
2|Combien de temps met la Lune pour faire le tour de la Terre ?|Environ 27 jours|Environ 7 jours|Environ 60 jours|24 heures|Elle tourne aussi sur elle-même dans le même temps, donc on voit toujours la même face.
2|Que mesure l'échelle de pH ?|L'acidité|La densité|La température|La viscosité|7, c'est neutre. Le jus de citron est autour de 2, l'eau de Javel autour de 12.
2|Quel est le matériau naturel le plus dur ?|Le diamant|Le quartz|Le granit|Le titane|Il est fait seulement de carbone, comme la mine de crayon.
2|Quel sens est lié au nerf olfactif ?|L'odorat|Le goût|L'ouïe|Le toucher|Une bonne part de ce qu'on appelle le goût vient en fait du nez.
3|Quelle particule n'a pas de charge électrique ?|Le neutron|Le proton|L'électron|Le positon|James Chadwick l'a découvert en 1932.
3|Quelle partie du cerveau est très liée à la mémoire et porte un nom d'animal ?|L'hippocampe|L'amygdale|Le thalamus|L'hypophyse|Sa forme courbée rappelle le petit poisson. Il est touché tôt dans la maladie d'Alzheimer.
3|Quel savant a donné son nom à l'unité de force ?|Newton|Joule|Pascal|Watt|Un newton, c'est à peu près le poids d'une petite pomme. Ça tombe bien.
3|Quelle sonde a trouvé de la glace dans les plaines du nord de Mars en 2008 ?|Phoenix|Curiosity|Pathfinder|Viking 1|Elle a gratté le sol avec son bras et vu la glace s'évaporer en quelques jours.
3|Quel est le nom du plus grand volcan du système solaire ?|Olympus Mons|Mauna Kea|Maat Mons|Pavonis Mons|Il est sur Mars et culmine à environ 22 km.
3|Quelle vitamine manque quand on a le scorbut ?|La vitamine C|La vitamine A|La vitamine D|La vitamine K|Les marins perdaient leurs dents. Les agrumes ont réglé le problème.
3|Quel est l'os le plus long du bras ?|L'humérus|Le radius|Le cubitus|La clavicule|Quand on se cogne le petit juif, c'est un nerf qui passe tout près.
3|Quelle maladie a été déclarée éradiquée en 1980 ?|La variole|La polio|La rougeole|La peste|C'est la seule maladie humaine éradiquée à ce jour, grâce au vaccin.`,
'Histoire': `
1j|Quel empereur est mort à Sainte-Hélène ?|Napoléon Ier|Napoléon III|Charlemagne|Jules César|Les Anglais l'avaient envoyé au milieu de l'Atlantique après Waterloo.
1j|Sur quoi se déplaçait un chevalier au Moyen Âge ?|Un cheval|Un vélo|Une trottinette|Une montgolfière|Le vélo arrive au XIXe siècle, la montgolfière en 1783.
1j|Comment s'appelaient les maisons rondes en glace des Inuits ?|Les igloos|Les tipis|Les yourtes|Les huttes|Elles servaient surtout d'abri pendant la chasse, pas de maison pour l'année.
2j|Quel peuple a construit le Machu Picchu ?|Les Incas|Les Mayas|Les Aztèques|Les Olmèques|Au XVe siècle, à environ 2 400 m d'altitude, au Pérou.
2j|Dans quelle ville a lieu la prise de la Bastille ?|Paris|Versailles|Lyon|Marseille|Il n'y avait que sept prisonniers à l'intérieur.
2j|Quel roi a fait construire le château de Chambord ?|François Ier|Louis XIV|Henri IV|Louis XVI|Il n'y a dormi que quelques dizaines de nuits. L'escalier à double révolution est célèbre.
2j|Quel mur séparait l'Angleterre romaine des peuples du nord ?|Le mur d'Hadrien|La Grande Muraille|Le mur de Berlin|La ligne Maginot|Construit à partir de l'an 122, il fait environ 117 km.
2|Quel navigateur a donné son nom à l'Amérique ?|Amerigo Vespucci|Christophe Colomb|Vasco de Gama|Jacques Cartier|Un cartographe a utilisé son prénom sur une carte de 1507.
2|Quel dictateur a dirigé l'Union soviétique pendant la Seconde Guerre mondiale ?|Staline|Lénine|Khrouchtchev|Trotski|Son nom de guerre veut dire « homme d'acier ».
2|Quelle reine a régné 63 ans sur le Royaume-Uni au XIXe siècle ?|Victoria|Élisabeth Ire|Anne|Marie Stuart|De 1837 à 1901. Élisabeth II a fait mieux, avec 70 ans.
2|Quelle ville a été détruite par la première bombe atomique ?|Hiroshima|Nagasaki|Tokyo|Kyoto|Le 6 août 1945. Nagasaki a été touchée trois jours plus tard.
2|Quel empire a construit la plupart des aqueducs comme le pont du Gard ?|L'Empire romain|L'Empire ottoman|L'Empire byzantin|L'Empire perse|L'eau y descendait avec une pente de quelques dizaines de centimètres par kilomètre.
2|Quelle île a servi de prison à Nelson Mandela pendant 18 ans ?|Robben Island|Alcatraz|L'île du Diable|Sainte-Hélène|Au large du Cap. Sa cellule faisait à peine plus de 4 m².
3|Quel pharaon a imposé le culte du dieu Aton ?|Akhenaton|Ramsès II|Khéops|Séthi Ier|C'était le mari de Néfertiti. Son successeur Toutânkhamon a tout annulé.
3|Quel ministre a réorganisé les finances de Louis XIV ?|Colbert|Mazarin|Richelieu|Necker|Son emblème était une couleuvre, comme son nom.
3|Quel général carthaginois a traversé les Alpes avec des éléphants ?|Hannibal|Hamilcar|Scipion|Pyrrhus|En 218 avant J.-C. Presque tous les éléphants sont morts ensuite.
3|Comment s'appelait le plan américain d'aide à l'Europe après 1945 ?|Le plan Marshall|Le plan Truman|Le plan Monroe|Le plan Schuman|George Marshall a reçu le prix Nobel de la paix en 1953.
3|Quelle dynastie règne sur l'Espagne avec Felipe VI ?|Les Bourbons|Les Habsbourg|Les Savoie|Les Windsor|Elle descend de Philippe V, petit-fils de Louis XIV.
3|Quel port d'esclaves français a été le plus actif au XVIIIe siècle ?|Nantes|Brest|Marseille|Dunkerque|La ville a ouvert un mémorial de l'abolition de l'esclavage en 2012.
3|Quel traité partage l'empire de Charlemagne en 843 ?|Le traité de Verdun|Le traité de Troyes|Le traité d'Utrecht|Le traité de Westphalie|Entre ses trois petits-fils : Charles, Louis et Lothaire.
3|Qui a succédé à Staline à la tête de l'Union soviétique ?|Nikita Khrouchtchev|Leonid Brejnev|Mikhaïl Gorbatchev|Iouri Andropov|Après une courte lutte de pouvoir. Il a dénoncé les crimes de Staline en 1956.`,
'Géographie': `
1j|Quel pays a la forme d'un hexagone, au point d'en porter le surnom ?|La France|L'Espagne|L'Allemagne|La Belgique|Trois côtés donnent sur la mer, trois sur la terre.
1j|Sur quel continent se trouve l'Égypte ?|L'Afrique|L'Asie|L'Europe|L'Océanie|Avec un petit bout en Asie quand même, le Sinaï.
2j|Quel est le désert le plus froid et le plus grand du monde ?|L'Antarctique|Le Sahara|Le Gobi|L'Arctique|Un désert se définit par le manque de pluie, pas par la chaleur.
2j|Quel pays a le plus de volcans actifs parmi ceux-là ?|L'Indonésie|La France|Le Brésil|L'Australie|Il y en a environ 130, dont le Krakatoa.
2j|Quelle mer est si salée qu'on y flotte tout seul ?|La mer Morte|La mer Noire|La mer Rouge|La mer du Nord|Elle est près de dix fois plus salée que l'océan. C'est en fait un lac.
2|Quel pays compte le plus d'habitants depuis 2023 ?|L'Inde|La Chine|Les États-Unis|L'Indonésie|Elle est passée devant la Chine avec plus de 1,4 milliard d'habitants.
2|Quel pays n'a pas de drapeau rectangulaire ou carré ?|Le Népal|Le Bhoutan|Le Qatar|La Suisse|Il est fait de deux triangles superposés.
2|Quel pays est le plus petit d'Afrique continentale ?|La Gambie|Le Togo|Le Rwanda|Le Burundi|Une bande de terre le long d'un fleuve, presque entourée par le Sénégal.
2|Quel État américain est le plus grand ?|L'Alaska|Le Texas|La Californie|Le Montana|Il est plus de deux fois plus grand que le Texas.
2|Combien de fuseaux horaires utilise officiellement la Chine ?|1|3|5|8|Tout le pays vit à l'heure de Pékin. À l'ouest, le soleil peut se lever vers 10 h.
2|Quelle est la plus haute chute d'eau du monde ?|Salto Ángel|Les chutes du Niagara|Les chutes Victoria|Les chutes d'Iguazú|979 mètres, au Venezuela. Elle porte le nom d'un aviateur, Jimmie Angel.
3|Quel pays a deux capitales, La Paz et Sucre ?|La Bolivie|L'Équateur|Le Paraguay|Le Pérou|Sucre est la capitale constitutionnelle, La Paz le siège du gouvernement.
3|Quel lac est le plus grand d'Europe ?|Le lac Ladoga|Le lac Léman|Le lac Balaton|Le lac Vänern|Il est en Russie, près de Saint-Pétersbourg, trente fois plus grand que le Léman.
3|Quel est le point le plus profond des océans ?|La fosse des Mariannes|La fosse de Porto Rico|La fosse du Japon|La fosse de Java|Presque 11 000 mètres. L'Everest y tiendrait en entier.
3|Quel pays est entièrement entouré par l'Italie, avec le Vatican ?|Saint-Marin|Monaco|Malte|Andorre|Il se dit la plus vieille république du monde, fondée en 301.
2|Dans quelle ville peut-on monter sur un éléphant mécanique de 12 mètres ?|Nantes|Angers|Bordeaux|Lyon|C'est la star des Machines de l'île, sur le site des anciens chantiers navals.
3|Quel détroit sépare l'Europe de l'Asie à Istanbul ?|Le Bosphore|Les Dardanelles|Ormuz|Messine|Il relie la mer Noire à la mer de Marmara.
3|Quel est le seul pays d'Amérique centrale sans côte sur la mer des Caraïbes ?|Le Salvador|Le Costa Rica|Le Honduras|Le Panama|C'est aussi le plus petit pays d'Amérique centrale.`,
'Cinéma et séries': `
1j|Quelle couleur est la peau de Hulk ?|Verte|Bleue|Rouge|Grise|Dans les tout premiers comics de 1962, il était gris. L'imprimeur n'arrivait pas à garder un gris constant.
1j|Quel objet Cendrillon perd-elle au bal ?|Une chaussure|Une bague|Un collier|Une couronne|Dans la version de Perrault, la pantoufle est en verre.
2j|Quel est le vrai nom de Batman ?|Bruce Wayne|Clark Kent|Tony Stark|Peter Parker|Il n'a aucun pouvoir, juste beaucoup d'argent et un majordome patient.
2j|Quel animal est le maître Splinter dans les Tortues Ninja ?|Un rat|Un panda|Un renard|Un singe|Les quatre tortues portent des noms de peintres italiens. Enfin, trois peintres et un sculpteur.
2j|Quel jeu mortel se joue dans une jungle avec un plateau et des dés ?|Jumanji|Labyrinthe|Saw|Battle Royale|Le film avec Robin Williams date de 1995.
2|Dans quelle ville se passe la série Friends ?|New York|Los Angeles|Chicago|Boston|Elle a pourtant été tournée en studio en Californie.
2|Quelle entreprise vend du papier dans The Office version américaine ?|Dunder Mifflin|Initech|Los Pollos Hermanos|Wayne Enterprises|La série se passe à Scranton, en Pennsylvanie.
2|Quel prénom crie Rocky à la fin du combat ?|Adrian|Marie|Apollo|Mickey|Stallone a écrit le scénario en à peine quelques jours.
2|Quel film se passe pendant le même jour qui recommence sans cesse, avec Bill Murray ?|Un jour sans fin|SOS Fantômes|Lost in Translation|Broken Flowers|Il raconte la fête de la marmotte à Punxsutawney.
2|Combien d'Oscars a gagné Titanic ?|11|7|9|14|Record partagé avec Ben-Hur et Le Seigneur des anneaux 3.
2|Quel film français met en scène un taxi blanc à Marseille ?|Taxi|Ronin|Le Transporteur|Banlieue 13|C'est une Peugeot 406, et Samy Naceri est au volant.
2|Quels noms de code portent les voleurs dans La Casa de Papel ?|Des villes|Des fleurs|Des planètes|Des couleurs|Les noms de couleurs, c'est dans Reservoir Dogs.
2|Quel mot de passe magique ouvre la caverne d'Ali Baba ?|Sésame, ouvre-toi|Abracadabra|Hocus Pocus|Alohomora|Alohomora, c'est le sort d'ouverture dans Harry Potter.
3|Quel acteur a joué James Bond une seule fois, en 1969 ?|George Lazenby|Timothy Dalton|Roger Moore|David Niven|Au service secret de Sa Majesté. C'était un mannequin australien sans expérience.
3|Quel film a reçu la toute première Palme d'or sous ce nom, en 1955 ?|Marty|La Dolce Vita|Le Troisième Homme|Orfeu Negro|Un petit film américain sur un boucher célibataire.
3|Quel est le prénom de Columbo, vu sur sa carte de police ?|Frank|Philip|Joe|Peter|La série n'a jamais voulu le dire à voix haute.
3|Comment s'appelle l'ordinateur de 2001, l'Odyssée de l'espace ?|HAL 9000|Skynet|Deep Thought|WOPR|En version française, il s'appelle CARL.
3|Quelle série se passe dans l'entreprise Lumon, où l'on sépare la vie privée du travail ?|Severance|Succession|Westworld|Silo|Dans la série, les employés au bureau ne savent rien de leur vie dehors.
3|Dans Kaamelott, qui répond « c'est pas faux » quand il ne comprend pas un mot ?|Perceval|Léodagan|Bohort|Lancelot|C'est devenu l'une des répliques les plus connues de la série.
3|Quel acteur prête sa voix française à Bruce Willis ?|Patrick Poivey|Richard Darbois|Alain Dorval|Jacques Frantz|Richard Darbois fait Harrison Ford, Alain Dorval faisait Stallone.`,
'Musique': `
1j|Combien de musiciens jouent dans un duo ?|2|3|4|1|À trois c'est un trio, à quatre un quatuor.
1j|Quel instrument a des touches et des soufflets ?|L'accordéon|Le violon|La batterie|La flûte|On l'appelle parfois le piano à bretelles.
2j|Quelle note vient juste après sol ?|La|Si|Fa|Mi|Le la du diapason vibre 440 fois par seconde.
2j|Quel instrument n'est pas à vent ?|Le violoncelle|La clarinette|Le hautbois|Le tuba|Il se joue assis, avec un archet ou en pinçant les cordes.
2j|Quel rappeur marseillais est le plus prolifique, avec D'or et de platine ?|Jul|SCH|Soprano|Alonzo|Le nom du label annonce la couleur. Son geste des mains fait le signe Jul.
2|Quel groupe a marqué le concert Live Aid à Wembley en 1985 ?|Queen|Genesis|Pink Floyd|The Clash|Vingt et une minutes, rejouées presque à l'identique dans le film Bohemian Rhapsody.
2|Dans quel pays est né le flamenco ?|L'Espagne|Le Portugal|L'Argentine|Le Mexique|Plus précisément en Andalousie, avec une forte influence gitane.
2|Quelle danse est née à Buenos Aires et Montevideo ?|Le tango|La salsa|La samba|Le mambo|Carlos Gardel en est la grande voix.
2|Quel chanteur était surnommé l'idole des jeunes ?|Johnny Hallyday|Claude François|Dick Rivers|Eddy Mitchell|C'est aussi le titre d'une de ses chansons de 1962.
2|Quelle chanteuse a gagné l'Eurovision 1977 pour la France ?|Marie Myriam|France Gall|Patricia Kaas|Amina|Avec L'Oiseau et l'Enfant. C'était la cinquième victoire française.
2|Quel festival a lieu chaque été à Carhaix ?|Les Vieilles Charrues|Rock en Seine|Hellfest|Les Eurockéennes|C'est l'un des plus grands festivals de France.
2|Dans quelle ville a lieu le Hellfest ?|Clisson|Belfort|Carhaix|Arras|Près de Nantes, dans le vignoble. Le festival de metal existe depuis 2006.
2|Combien de cordes a une guitare basse classique ?|4|5|6|3|Ce sont les quatre mêmes notes que les cordes graves de la guitare, une octave plus bas.
3|Quel instrument fabriquait Antonio Stradivari ?|Des violons|Des pianos|Des flûtes|Des clavecins|Il en reste environ 500. Certains se vendent plus de 10 millions.
3|Quel mot italien indique de jouer de plus en plus fort ?|Crescendo|Diminuendo|Allegro|Staccato|Allegro, c'est le tempo. Staccato, ce sont des notes détachées.
3|Quel artiste a sorti l'album La Fossette et vient de Nantes ?|Dominique A|Philippe Katerine|Jeanne Cherhal|Christophe Miossec|Sorti en 1992, il a lancé une nouvelle vague de chanson française.
3|Quel était le métier de Sting avant la musique ?|Enseignant|Facteur|Boulanger|Policier|Son surnom vient d'un pull rayé jaune et noir, comme une abeille.
3|Quelle salle parisienne a été sauvée par Édith Piaf en 1961 ?|L'Olympia|Le Zénith|La Cigale|Bobino|Elle y crée Non, je ne regrette rien, alors que la salle est au bord de la faillite.`,
'Sport': `
1j|Combien de temps dure une mi-temps de football ?|45 minutes|30 minutes|40 minutes|60 minutes|Au rugby, c'est 40 minutes.
1j|Quel sport se joue avec une raquette sur une table ?|Le ping-pong|Le badminton|Le squash|Le tennis|Une balle ne pèse que 2,7 grammes.
2j|Au tennis, que dit-on quand le score est de 40 partout ?|Égalité|Avantage|Jeu|Balle neuve|Il faut alors deux points d'écart pour gagner le jeu.
2j|Dans quel sport marque-t-on un essai ?|Le rugby|Le handball|Le hockey|Le water-polo|Au début, il ne rapportait rien : il donnait juste le droit d'essayer de tirer au but.
2j|Quel animal est la mascotte du PSG ?|Un lynx|Un lion|Un coq|Un aigle|Il s'appelle Germain, comme dans Paris Saint-Germain.
2|Quelle est la distance d'un penalty au football ?|11 mètres|9 mètres|13 mètres|16 mètres|Douze yards exactement, soit 10,97 mètres.
2|Quelle course cycliste est surnommée l'enfer du Nord ?|Paris-Roubaix|Liège-Bastogne-Liège|Le Tour des Flandres|Milan-San Remo|Le vainqueur reçoit un vrai pavé.
2|Quel maillot porte le meilleur grimpeur du Tour de France ?|À pois rouges|Vert|Blanc|Arc-en-ciel|Ses pois viennent d'un sponsor, les chocolats Poulain.
2|En quelle année la France a-t-elle gagné sa deuxième Coupe du monde de foot ?|2018|2014|2010|2006|4-2 contre la Croatie, à Moscou.
3|Quelle est la durée d'un combat de boxe professionnelle pour un titre mondial ?|12 rounds|15 rounds|10 rounds|8 rounds|C'était 15 jusqu'aux années 80, réduit après la mort d'un boxeur.
3|Combien pèse à peu près un ballon de football ?|430 grammes|250 grammes|600 grammes|800 grammes|La règle dit entre 410 et 450 grammes au début du match.
3|Dans quel sport trouve-t-on une position appelée hooker ou talonneur ?|Le rugby|Le hockey|Le lacrosse|La lutte|C'est le numéro 2, au milieu de la première ligne de mêlée.
3|Quelle course à la voile part tous les quatre ans des Sables-d'Olonne ?|Le Vendée Globe|La Route du Rhum|La Transat Jacques Vabre|La Solitaire du Figaro|Un tour du monde en solitaire, sans escale et sans assistance.
3|Qui a traversé la Manche à la nage en premier, en 1875 ?|Matthew Webb|Johnny Weissmuller|Mark Spitz|Duncan Goodhew|Presque 22 heures dans l'eau. Weissmuller, lui, est devenu Tarzan.`,
'Nature et animaux': `
1j|De quelle couleur est un flamant quand il naît ?|Gris|Rose|Blanc|Rouge|Le rose vient de son alimentation, surtout des petites crevettes et des algues.
1j|Combien de bosses a un chameau de Bactriane ?|2|1|3|0|Le dromadaire n'en a qu'une. Dedans c'est du gras, pas de l'eau.
2j|Quel animal dort debout et peut aussi dormir couché ?|Le cheval|Le chat|Le koala|La loutre|Ses pattes se bloquent toutes seules. Pour le sommeil profond, il se couche.
2j|Que mangent les pandas roux et les grands pandas en priorité ?|Du bambou|De l'eucalyptus|Du poisson|Des noix|Malgré leur nom, ils ne sont pas de proches cousins.
2|Quel est le plus grand félin du monde ?|Le tigre|Le lion|Le jaguar|Le puma|Un tigre de Sibérie peut dépasser 250 kg.
2|Quel animal tient la main de son voisin pour ne pas dériver en dormant ?|La loutre de mer|Le phoque|Le castor|Le manchot|Elles s'enroulent aussi dans des algues.
2|Comment s'appelle un groupe de poissons ?|Un banc|Une meute|Une harde|Un essaim|La harde, c'est pour les cerfs et les sangliers.
2|Quel mammifère est couvert d'écailles et très braconné ?|Le pangolin|Le tatou|Le hérisson|Le fourmilier|Ses écailles sont en kératine, comme nos ongles.
3|Quel animal est capable de redevenir jeune et de recommencer sa vie ?|Une méduse|Une étoile de mer|Un homard|Une éponge|Turritopsis dohrnii retourne à l'état de polype quand ça va mal.
3|Quel animal produit des crottes en forme de cube ?|Le wombat|Le hérisson|Le lama|Le castor|Ça évite qu'elles roulent, et ça marque bien le territoire.
3|Quel oiseau pond l'œuf le plus gros par rapport à sa taille ?|Le kiwi|L'autruche|Le manchot|Le paon|L'œuf fait environ 15 à 20 % du poids de la femelle.
3|Quel est le mammifère le plus lent du monde ?|Le paresseux|Le koala|Le tatou|Le panda|Il descend de son arbre environ une fois par semaine, pour faire ses besoins.
3|Quel poisson peut donner des décharges de plusieurs centaines de volts ?|L'anguille électrique|La murène|Le silure|Le brochet|Ce n'est pas une vraie anguille, elle est plus proche du poisson-chat.`,
'Cuisine et boissons': `
1j|Avec quel fruit fait-on le plus souvent de la compote ?|La pomme|La tomate|L'orange|La noix|On y ajoute souvent de la poire, de la banane ou de la vanille.
1j|Quel ingrédient fait lever le pain ?|La levure|Le sel|Le sucre|L'huile|Ce sont des champignons microscopiques qui produisent du gaz.
2j|Quel fruit sec est à l'intérieur d'un Ferrero Rocher ?|Une noisette|Une amande|Une noix|Une cacahuète|La même marque fabrique aussi Nutella et Kinder.
2j|Avec quelle céréale fait-on le risotto ?|Le riz|Le blé|L'orge|L'avoine|Souvent du riz arborio ou carnaroli, qui libère son amidon.
2|Quel légume est à la base de la soupe froide andalouse, le gaspacho ?|La tomate|La carotte|La courgette|La betterave|Il existe aussi une version blanche, avec des amandes et de l'ail.
2|Qui a donné son nom au sandwich ?|Un comte anglais|Un boulanger parisien|Un cheval de course|Un marin hollandais|Le comte de Sandwich voulait manger sans quitter la table de jeu, dit la légende.
2|Que veut dire « al dente » ?|À la dent|Bien cuit|Al forno|Très salé|Il doit rester un peu de résistance sous la dent.
2|Quelle bière est noire et très célèbre à Dublin ?|La Guinness|La Heineken|La Leffe|La Corona|En la regardant bien, elle est plutôt rubis foncé.
2|Quel vin sort chaque troisième jeudi de novembre ?|Le beaujolais nouveau|Le muscadet|Le chablis|Le gewurztraminer|C'est une tradition commerciale lancée dans les années 50.
2|Quel agrume est une variété de petite mandarine sans pépins, née en Algérie ?|La clémentine|Le kumquat|Le yuzu|Le pomelo|Elle porte le nom du frère Clément.
2|Quelle pâte utilise-t-on pour les baklavas ?|La pâte filo|La pâte sablée|La pâte brisée|La pâte à choux|Les feuilles sont si fines qu'on peut lire à travers.
3|Quel champignon noir du Périgord se vend à prix d'or ?|La truffe|La morille|Le cèpe|La girolle|On la cherche avec des chiens, parce que les cochons la mangeaient.
3|Quel est l'ingrédient principal du tahini ?|Le sésame|Le pois chiche|Le pavot|L'aubergine|On en met dans le houmous, et il sert de base au halva.
3|Dans quelle région produit-on le muscadet ?|Autour de Nantes|En Alsace|En Provence|Dans le Jura|Il se marie très bien avec les huîtres.
3|Que désigne le terme « chiffonnade » ?|Des feuilles coupées en fines lanières|Une purée très fine|Une cuisson sous vide|Un gâteau roulé|On fait ça avec le basilic, la laitue ou le chou.
3|Quelle viande utilise-t-on dans un vrai osso buco ?|Du jarret de veau|De l'agneau|Du bœuf|Du porc|Le nom veut dire « os troué ». La moelle est le meilleur morceau.
3|Quel cuisinier a créé la soupe aux truffes VGE en 1975 ?|Paul Bocuse|Joël Robuchon|Michel Guérard|Alain Ducasse|Pour une Légion d'honneur remise par Valéry Giscard d'Estaing.`,
'Arts et littérature': `
1j|Dans le conte, de quoi est faite la maison du troisième petit cochon ?|De briques|De paille|De bois|De bonbons|La maison en bonbons, c'est dans Hansel et Gretel.
1j|Quelles couleurs mélange-t-on pour obtenir du vert ?|Bleu et jaune|Rouge et bleu|Jaune et rouge|Noir et blanc|Rouge et bleu donnent du violet.
1j|Que fait le lièvre dans la fable de La Fontaine ?|Il perd la course|Il gagne la course|Il mange la tortue|Il vole un fromage|Il part trop tard. Le fromage, c'est une histoire de corbeau.
2j|Combien de lignes y a-t-il dans un haïku ?|3|4|5|14|Avec 5, 7 et 5 syllabes dans la forme classique.
2j|Quel monstre Ulysse aveugle-t-il dans l'Odyssée ?|Le cyclope|Le Minotaure|La Méduse|Le Sphinx|Il lui avait dit s'appeler Personne. Bonne blague.
2j|Quel outil utilise un sculpteur sur pierre ?|Un burin|Un rouleau|Une spatule|Un fusain|On tape dessus avec un maillet ou une massette.
2|Quel musée new-yorkais a une forme de spirale blanche ?|Le Guggenheim|Le MoMA|Le Met|Le Whitney|Frank Lloyd Wright l'a dessiné, et il est mort six mois avant l'ouverture.
2|Quel prix littéraire est remis chez Drouant en novembre ?|Le Goncourt|L'Interallié|Le Femina|Le Médicis|Le chèque est de 10 euros. Les ventes, elles, explosent.
2|Dans quel pays se passe Hamlet ?|Le Danemark|L'Angleterre|L'Écosse|La Norvège|Au château d'Elseneur, qui se visite encore.
2|Quel artiste emballait des monuments comme le Pont-Neuf ?|Christo|Buren|Arman|César|L'Arc de triomphe a été emballé en 2021, après sa mort.
2|Qui est l'ennemi juré de Sherlock Holmes ?|Le professeur Moriarty|L'inspecteur Lestrade|Le docteur Watson|Le comte Dracula|Il n'apparaît vraiment que dans très peu d'histoires.
2|Quel auteur a inventé le commissaire Maigret ?|Georges Simenon|Gaston Leroux|Frédéric Dard|Fred Vargas|Un Belge qui a publié près de 200 romans sous son nom.
2|Quel écrivain a créé le personnage de San-Antonio ?|Frédéric Dard|Georges Simenon|Michel Audiard|Léo Malet|Il a inventé des milliers de mots au fil des livres.
3|Quel sculpteur est connu pour ses mobiles suspendus ?|Alexander Calder|Constantin Brâncuși|Henry Moore|Jean Tinguely|C'est Marcel Duchamp qui a trouvé le nom de mobile.
3|Quel objet Marcel Duchamp a-t-il exposé sous le titre Fontaine ?|Un urinoir|Un robinet|Une baignoire|Un arrosoir|Signé R. Mutt, en 1917. L'original a disparu.
3|Comment s'appelle le cheval de Don Quichotte ?|Rossinante|Bucéphale|Jolly Jumper|Tornado|Bucéphale était le cheval d'Alexandre le Grand, Tornado celui de Zorro.
3|Quel poète a écrit Alcools et est mort de la grippe espagnole ?|Guillaume Apollinaire|Paul Verlaine|Paul Éluard|Louis Aragon|Il est mort le 9 novembre 1918, deux jours avant l'armistice.
3|Quel mouvement a été fondé par Georges Braque et Picasso ?|Le cubisme|Le fauvisme|Le dadaïsme|Le pointillisme|Le nom vient d'une moquerie d'un critique sur des petits cubes.`,
'Jeux et techno': `
1j|Quelle pièce bouge en L aux échecs ?|Le cavalier|Le fou|La tour|La dame|C'est la seule qui peut sauter par-dessus les autres.
1j|Combien de points y a-t-il en tout sur un dé classique ?|21|18|24|20|Et les faces opposées font toujours 7.
1j|Quel jeu consiste à empiler puis retirer des blocs de bois sans faire tomber la tour ?|Jenga|Mikado|Dobble|Kapla|Le nom vient d'un mot swahili qui veut dire construire.
2j|Que veut dire LOL ?|Laughing out loud|Lots of love only|Look out loud|Love our life|En français, ça donne mort de rire, ou mdr.
2j|Combien d'octets dans un kilo-octet, selon la norme actuelle ?|1 000|100|1 024 000|10|L'autre valeur, 1 024, s'appelle officiellement un kibioctet.
2j|Quel fantôme de Pac-Man est rose ?|Pinky|Blinky|Inky|Clyde|Blinky est rouge, Inky bleu et Clyde orange.
2|Combien de lettres place-t-on sur son chevalet au Scrabble français ?|7|6|8|9|Si on les pose toutes, on gagne 50 points de bonus.
2|Quel réseau social chinois s'appelle Douyin dans son pays ?|TikTok|WeChat|Weibo|Shein|Les deux applis viennent de ByteDance mais restent séparées.
2|Quelle PlayStation s'est le plus vendue ?|La PlayStation 2|La PlayStation 1|La PlayStation 3|La PlayStation 4|Environ 160 millions d'exemplaires. Elle lisait aussi les DVD, à un moment où les lecteurs coûtaient cher.
2|Au poker, comment s'appelle une main de cinq cartes du même signe ?|Une couleur|Une suite|Un full|Un brelan|Elle bat la suite mais perd contre le full.
3|Laquelle de ces ressources existe dans le jeu Catane ?|L'argile|L'or|Le poisson|Le charbon|Dans le jeu de base, il y a le bois, l'argile, la laine, le blé et le minerai.
3|Combien de cases compte le plateau du Monopoly ?|40|36|44|48|Dix par côté. La case prison est la plus fréquentée.
3|Quel jeu africain se joue avec des graines dans des trous ?|L'awalé|Le go|Le carrom|Le mah-jong|Il fait partie d'une famille de jeux appelée mancala.
3|En quelle année est sortie la première PlayStation en Europe ?|1995|1992|1998|2000|Un an après le Japon. Au départ, Sony travaillait avec Nintendo.
3|Quel nom portait Google à ses débuts, en 1996 ?|BackRub|Googol|PageSearch|WebCrawler|Le nom Google vient ensuite de googol, un 1 suivi de cent zéros.
3|Quel animal est la mascotte de Linux ?|Un manchot|Un renard|Un chameau|Un caméléon|Il s'appelle Tux. On dit souvent pingouin, mais le vrai pingouin sait voler.`,
'Vie quotidienne et insolite': `
1j|Combien de voyelles compte l'alphabet français ?|6|5|7|8|A, E, I, O, U et Y.
1j|Que fait-on sauter dans une poêle le 2 février ?|Des crêpes|Des pop-corn|Des œufs|Des gaufres|Avec une pièce dans l'autre main, ça porterait bonheur.
1j|Combien de minutes y a-t-il dans deux heures et demie ?|150|130|120|180|Deux fois 60, plus 30.
2j|Quel jour fait-on des blagues avec des poissons en papier ?|Le 1er avril|Le 1er mai|Le 31 octobre|Le 6 janvier|En anglais, on dit April Fools, le poisson est surtout français et italien.
2j|Quel est le numéro d'urgence du SAMU ?|15|17|18|12|17 c'est la police, 18 les pompiers et 112 marche dans toute l'Europe.
2j|Combien de zéros dans un milliard ?|9|6|12|8|En anglais américain, milliard se dit billion. Piège classique.
2|Quel panneau est octogonal ?|Le stop|Le cédez-le-passage|Le sens interdit|La priorité|Sa forme permet de le reconnaître même de dos ou couvert de neige.
2|Que désignait le mot cotillon au départ ?|Un jupon|Un chapeau|Un masque|Un sifflet|Puis une danse de fin de bal, et enfin les accessoires de fête.
2|Quelle est la couleur la plus fréquente des yeux dans le monde ?|Le marron|Le bleu|Le vert|Le gris|Environ 7 personnes sur 10 ou plus. Le vert est la plus rare des couleurs courantes.
2|Que compte-t-on en grains de raisin à minuit en Espagne le 31 décembre ?|12|7|10|24|Un par coup de cloche. C'est plus dur que ça en a l'air.
2|Sous quelle plante s'embrasse-t-on au Nouvel An ?|Le gui|Le houx|Le sapin|Le lierre|C'est un parasite qui pousse sur d'autres arbres.
2|Quel pays fête la nouvelle année parmi les premiers, avant tout le reste du monde ?|Les Kiribati|Le Japon|L'Australie|La Nouvelle-Zélande|Une partie de l'archipel vit à UTC+14.
2|Quel signe du zodiaque couvre le 1er janvier ?|Le Capricorne|Le Verseau|Le Sagittaire|Le Bélier|Il va environ du 22 décembre au 20 janvier.
3|Quel saint fête-t-on le 31 décembre ?|Saint Sylvestre|Saint Étienne|Saint Nicolas|Saint Basile|Un pape mort un 31 décembre, en 335.
3|Dans quel pays jette-t-on de la vaisselle contre la porte des amis au Nouvel An ?|Le Danemark|L'Italie|La Grèce|L'Écosse|Plus le tas est gros le matin, plus on a d'amis.
3|De quelle couleur porte-t-on des sous-vêtements au réveillon en Italie, pour la chance ?|Rouge|Blanc|Noir|Vert|Au Brésil, on s'habille plutôt tout en blanc.
3|Comment s'appelle la capsule que gardent les collectionneurs de bouteilles de champagne ?|La plaque de muselet|Le goulot|L'opercule|Le bouchon|Les collectionneurs s'appellent des placomusophiles.
3|Comment appelle-t-on un mot formé des mêmes lettres qu'un autre, comme chien et niche ?|Une anagramme|Un palindrome|Un acronyme|Un oxymore|Aimer et Marie, ou soigneur et guérison.
3|Combien de fois par jour les aiguilles d'une montre se superposent-elles ?|22|24|12|48|Onze fois par tour de cadran, donc 22 en 24 heures.
3|Quel mot français compte 25 lettres ?|Anticonstitutionnellement|Électroencéphalogramme|Antiparlementarisme|Incompréhensiblement|Il est longtemps resté le plus long des dictionnaires courants.`,
};
export const PLUS = Object.entries(TEXT).flatMap(([theme, t]) => t.trim().split('\n').map((l) => {
  const [head, text, good, a, b, c, note] = l.split('|');
  return { young: head[1] === 'j', q: [theme, Number(head[0]), text, [good, a, b, c], note] };
}));
