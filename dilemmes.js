/* Bibliothèque originale du Tribunal des dilemmes OMNI.
   20 thèmes × 10 formulations × 5 duels = 1 000 dilemmes uniques. */
(function () {
  "use strict";

  const themes = [
    {
      id: "absurde", name: "Humour & absurdité", icon: "😂",
      questions: [
        "Pour une journée complètement absurde, tu choisis…",
        "Quel petit chaos drôle ajouterais-tu à ton quotidien ?",
        "Dans un univers comique, quel bonus prends-tu ?",
        "Quelle expérience improbable te tente le plus ?",
        "Si tu pouvais rendre une chose ridicule, ce serait…",
        "Quel pouvoir farfelu débloques-tu ?",
        "Pour surprendre tes amis, tu préfères…",
        "Quel détail transformerait une journée normale en sketch ?",
        "Quelle règle farfelue accepterais-tu pour 24 heures ?",
        "Quel défi loufoque relèverais-tu sans hésiter ?"
      ],
      options: [
        ["Avoir un générique musical à chacune de tes entrées", "Entendre des applaudissements quand tu ranges ta chambre"],
        ["Parler aux pigeons comme à des collègues", "Comprendre exactement ce que racontent les chats"],
        ["Avoir des chaussettes qui changent de motif selon ton humeur", "Porter une cape qui flotte même sans vent"],
        ["Faire apparaître une mini fanfare quand tu réussis quelque chose", "Déclencher un bruitage de jeu vidéo à chaque marche"],
        ["Avoir un clone qui raconte tes journées comme un commentateur sportif", "Posséder un parapluie qui annonce la météo avec une voix dramatique"]
      ]
    },
    {
      id: "gourmandises", name: "Cuisine & gourmandises", icon: "🍕",
      questions: [
        "Pour composer ton festin idéal, tu préfères…",
        "Quel buffet magique voudrais-tu découvrir ?",
        "Pour ton prochain goûter exceptionnel, tu choisis…",
        "Quel restaurant imaginaire te fait le plus envie ?",
        "Si un plat pouvait t'attendre chaque jour, ce serait…",
        "Quelle aventure culinaire tenterais-tu ?",
        "Pour une fête avec un menu illimité, tu prends…",
        "Quel dessert géant voudrais-tu partager ?",
        "Quel concept de cuisine testerais-tu en premier ?",
        "Quelle gourmandise mériterait une journée entière ?"
      ],
      options: [
        ["Une fontaine de chocolat avec des fruits à tremper", "Une montagne de pancakes avec tous les toppings"],
        ["Un camion qui sert des pizzas personnalisées", "Un marché nocturne rempli de spécialités du monde"],
        ["Un atelier où tu inventes ton parfum de glace", "Une pâtisserie où chaque gâteau change de saveur"],
        ["Un brunch géant qui dure tout l'après-midi", "Un dîner surprise dont chaque plat vient d'un pays différent"],
        ["Un robot qui prépare le petit-déjeuner parfait", "Un livre de recettes où chaque page devient un vrai plat"]
      ]
    },
    {
      id: "animaux", name: "Animaux & compagnons", icon: "🐾",
      questions: [
        "Quel compagnon extraordinaire choisirais-tu ?",
        "Avec quel animal aimerais-tu passer une journée ?",
        "Quel talent animalier voudrais-tu emprunter ?",
        "Quelle expédition avec des animaux te tente ?",
        "Quel refuge merveilleux aimerais-tu visiter ?",
        "Pour une aventure, quel duo animalier formerais-tu ?",
        "Quelle capacité d'un animal serait la plus pratique ?",
        "Quel ami à quatre pattes imaginaire inventerais-tu ?",
        "Quelle activité ferais-tu dans un parc animalier idéal ?",
        "Quel secret du monde animal aimerais-tu découvrir ?"
      ],
      options: [
        ["Un renard malin qui connaît tous les chemins", "Un chien explorateur qui retrouve toujours les objets perdus"],
        ["Observer des dauphins dans une baie protégée", "Suivre des éléphants lors d'une promenade guidée"],
        ["Voir comme un aigle pendant quelques minutes", "Retenir les chemins comme un pigeon voyageur"],
        ["Photographier des pandas dans une réserve", "Découvrir les loutres dans un centre de protection"],
        ["Avoir un mini-dragon végétarien qui ronronne", "Adopter un robot-animal qui apprend de nouveaux tours"]
      ]
    },
    {
      id: "voyages", name: "Voyages & aventures", icon: "🧭",
      questions: [
        "Pour tes prochaines grandes vacances, tu pars…",
        "Quel décor voudrais-tu voir depuis ta fenêtre ?",
        "Pour explorer un endroit inconnu, tu préfères…",
        "Quelle escapade choisirais-tu pour un long week-end ?",
        "Quel voyage serait le plus mémorable ?",
        "Quel moyen de transport rendrait l'aventure magique ?",
        "Où aimerais-tu passer une journée entière ?",
        "Quel itinéraire choisirais-tu pour une aventure surprise ?",
        "Quel paysage voudrais-tu découvrir au lever du soleil ?",
        "Quelle destination ajouterais-tu à ta liste de rêves ?"
      ],
      options: [
        ["Une cabane au bord d'un lac entouré de montagnes", "Un hôtel coloré au cœur d'une grande ville"],
        ["Un train panoramique qui traverse des vallées", "Un bateau tranquille qui longe des îles"],
        ["Explorer des ruelles anciennes pleines de petites boutiques", "Marcher sur un sentier qui mène à une cascade"],
        ["Découvrir les aurores boréales dans le Grand Nord", "Voir un désert étoilé loin des lumières"],
        ["Faire un road-trip avec des étapes surprises", "Partir en randonnée avec un guide passionné"]
      ]
    },
    {
      id: "pouvoirs", name: "Super-pouvoirs", icon: "🦸",
      questions: [
        "Quel super-pouvoir choisirais-tu pour une journée ?",
        "Quel talent extraordinaire serait le plus utile ?",
        "Dans une aventure fantastique, tu voudrais pouvoir…",
        "Quel pouvoir discret garderais-tu comme secret ?",
        "Quel don changerait le plus tes explorations ?",
        "Si tu ne pouvais débloquer qu'une capacité, laquelle ?",
        "Quelle aptitude incroyable voudrais-tu maîtriser ?",
        "Quel pouvoir ferait de toi un héros du quotidien ?",
        "Quelle capacité rendrait chaque voyage plus étonnant ?",
        "Quel bonus surnaturel choisirais-tu pour ton personnage ?"
      ],
      options: [
        ["Te téléporter à un endroit déjà visité", "Voler tranquillement au-dessus des nuages"],
        ["Comprendre toutes les langues", "Apprendre n'importe quelle danse en quelques minutes"],
        ["Respirer sous l'eau", "Marcher sans effort sur la neige"],
        ["Arrêter le temps pendant dix secondes", "Rejouer les dix dernières secondes pour corriger un petit oubli"],
        ["Faire apparaître l'objet utile dont tu as besoin", "Créer des hologrammes pour illustrer tes idées"]
      ]
    },
    {
      id: "technologie", name: "Technologie & futur", icon: "💡",
      questions: [
        "Quel gadget futuriste voudrais-tu tester en premier ?",
        "Quel appareil simplifierait le plus tes journées ?",
        "Pour explorer le futur, tu embarques…",
        "Quelle invention te semble la plus amusante ?",
        "Quel objet connecté imaginaire choisirais-tu ?",
        "Quel outil high-tech rendrait tes projets plus faciles ?",
        "Quel assistant numérique voudrais-tu avoir ?",
        "Quelle expérience de réalité virtuelle tenterais-tu ?",
        "Quel objet intelligent mériterait une place chez toi ?",
        "Quel prototype du futur aimerais-tu essayer ?"
      ],
      options: [
        ["Des lunettes qui traduisent instantanément les panneaux", "Un carnet qui transforme tes croquis en animations"],
        ["Un mini-drone caméra qui suit tes randonnées", "Un projecteur holographique pour tes exposés"],
        ["Une imprimante 3D qui fabrique des pièces utiles", "Un assistant vocal qui sait raconter des histoires"],
        ["Un casque de réalité virtuelle pour visiter des musées", "Une table interactive pour créer des cartes et des plans"],
        ["Un sac à dos qui recharge tes appareils au soleil", "Une montre qui affiche des cartes en trois dimensions"]
      ]
    },
    {
      id: "ecole", name: "École & apprentissages", icon: "📚",
      questions: [
        "Quel cours spécial ajouterais-tu à l'emploi du temps ?",
        "Quelle façon d'apprendre te plairait le plus ?",
        "Pour une journée pédagogique différente, tu choisis…",
        "Quelle matière aimerais-tu explorer autrement ?",
        "Quel atelier rendrait l'école plus amusante ?",
        "Quel projet collectif voudrais-tu réaliser en classe ?",
        "Quelle compétence pratique voudrais-tu apprendre ?",
        "Quelle sortie scolaire serait la plus intéressante ?",
        "Quel défi d'apprentissage tenterais-tu ?",
        "Quel nouvel espace aimerais-tu avoir à l'école ?"
      ],
      options: [
        ["Un cours pour apprendre à créer un jeu vidéo", "Un atelier pour réaliser un court-métrage"],
        ["Apprendre les sciences avec des expériences", "Découvrir l'histoire avec des reconstitutions interactives"],
        ["Un club d'astronomie avec observation du ciel", "Un laboratoire de robotique et de mini-inventions"],
        ["Un cours de cuisine créative", "Un atelier de photographie et de montage"],
        ["Une salle calme avec des coins lecture", "Un espace projet avec du matériel pour construire des maquettes"]
      ]
    },
    {
      id: "amitie", name: "Amitié & moments partagés", icon: "🤝",
      questions: [
        "Pour une sortie entre amis, tu organises…",
        "Quel souvenir de groupe aimerais-tu créer ?",
        "Pour une soirée parfaite avec tes proches, tu choisis…",
        "Quelle activité ferait rire tout le groupe ?",
        "Quel défi collectif vous tenterait le plus ?",
        "Comment célébrer une bonne nouvelle ensemble ?",
        "Quel rendez-vous régulier proposerais-tu à tes amis ?",
        "Quelle aventure d'équipe te ferait plaisir ?",
        "Quel projet commun aimerais-tu lancer ?",
        "Quel moment simple préfères-tu partager ?"
      ],
      options: [
        ["Une soirée jeux de société avec des équipes", "Une chasse au trésor dans un parc"],
        ["Un pique-nique avec une playlist commune", "Un atelier pour fabriquer des objets personnalisés"],
        ["Un tournoi amical de mini-défis", "Une séance cinéma avec un thème choisi ensemble"],
        ["Créer une capsule photo de vos meilleurs moments", "Enregistrer un podcast drôle à plusieurs"],
        ["Préparer un repas où chacun invente une recette", "Organiser une balade avec une destination surprise"]
      ]
    },
    {
      id: "creation", name: "Art & créativité", icon: "🎨",
      questions: [
        "Quel projet créatif voudrais-tu commencer ?",
        "Quel art aimerais-tu essayer pendant une semaine ?",
        "Pour exprimer une idée, tu préfères…",
        "Quel atelier te donnerait le plus d'inspiration ?",
        "Quelle création serais-tu fier de terminer ?",
        "Quel univers aimerais-tu inventer ?",
        "Quel outil créatif voudrais-tu maîtriser ?",
        "Quel défi artistique accepterais-tu ?",
        "Quelle œuvre aimerais-tu réaliser à plusieurs ?",
        "Quel format choisirais-tu pour raconter une histoire ?"
      ],
      options: [
        ["Dessiner une bande dessinée pleine de personnages", "Composer une petite musique originale"],
        ["Créer un décor miniature très détaillé", "Tourner un film muet avec des amis"],
        ["Peindre une fresque aux couleurs éclatantes", "Fabriquer une sculpture avec des matériaux recyclés"],
        ["Écrire une histoire à choix multiples", "Inventer un jeu de cartes avec tes propres règles"],
        ["Créer une animation en stop-motion", "Photographier une série d'images racontant une aventure"]
      ]
    },
    {
      id: "jeux", name: "Jeux & défis", icon: "🎮",
      questions: [
        "Quel bonus choisirais-tu dans ton jeu idéal ?",
        "Quel mode de jeu voudrais-tu essayer ?",
        "Pour une mission virtuelle, tu préfères…",
        "Quel personnage jouerais-tu dans une nouvelle aventure ?",
        "Quel défi de gamer te tente le plus ?",
        "Quel décor de jeu explorerais-tu ?",
        "Quelle mécanique rendrait un jeu inoubliable ?",
        "Quel objet rare voudrais-tu trouver ?",
        "Quel tournoi amical organiserais-tu ?",
        "Quel type de victoire serait le plus satisfaisant ?"
      ],
      options: [
        ["Un grappin pour atteindre les endroits cachés", "Un bouclier qui protège toute ton équipe"],
        ["Une aventure d'exploration sans chronomètre", "Un puzzle géant à résoudre en équipe"],
        ["Construire une base dans une forêt fantastique", "Piloter un vaisseau dans une galaxie colorée"],
        ["Jouer un inventeur qui fabrique des gadgets", "Incarner un explorateur qui déchiffre des cartes"],
        ["Trouver une salle secrète pleine d'énigmes", "Réussir un parcours d'obstacles créatif"]
      ]
    },
    {
      id: "nature", name: "Nature & plein air", icon: "🌿",
      questions: [
        "Quel paysage naturel voudrais-tu explorer ?",
        "Pour passer une journée dehors, tu choisis…",
        "Quel spectacle de la nature aimerais-tu observer ?",
        "Quelle activité au grand air te ressource le plus ?",
        "Quel endroit paisible aimerais-tu découvrir ?",
        "Quelle mission écologique te motiverait ?",
        "Quel coin de nature voudrais-tu photographier ?",
        "Quelle aventure en plein air te tente ?",
        "Quel jardin extraordinaire aimerais-tu visiter ?",
        "Quel phénomène naturel voudrais-tu mieux comprendre ?"
      ],
      options: [
        ["Marcher dans une forêt de grands séquoias", "Suivre un sentier au bord de falaises maritimes"],
        ["Observer les étoiles loin de la ville", "Écouter le bruit d'une rivière au milieu des arbres"],
        ["Découvrir un jardin botanique tropical", "Explorer une réserve de papillons"],
        ["Faire une balade à vélo sur une voie verte", "Pique-niquer au bord d'un lac"],
        ["Planter des fleurs pour attirer les pollinisateurs", "Participer à une opération de nettoyage d'un sentier"]
      ]
    },
    {
      id: "sport", name: "Sports & mouvement", icon: "🏅",
      questions: [
        "Quel sport aimerais-tu découvrir ?",
        "Pour bouger avec plaisir, tu choisis…",
        "Quel défi sportif amical te tente ?",
        "Quelle activité te ferait essayer quelque chose de nouveau ?",
        "Quel terrain de jeu voudrais-tu tester ?",
        "Quelle sortie active organiserais-tu ?",
        "Quel sport regarderais-tu depuis les premières places ?",
        "Quelle discipline voudrais-tu apprendre avec un coach ?",
        "Quel jeu d'équipe choisirais-tu pour un après-midi ?",
        "Quel parcours sportif imaginaire te plairait ?"
      ],
      options: [
        ["Découvrir l'escalade sur un mur adapté aux débutants", "Essayer le tir à l'arc dans un club encadré"],
        ["Faire une partie de badminton en double", "Apprendre quelques figures de skateboard dans un espace adapté"],
        ["Participer à un tournoi de volley amical", "Tester un parcours d'orientation en équipe"],
        ["Découvrir le kayak sur une zone calme avec un moniteur", "Essayer le vélo sur une piste panoramique"],
        ["Assister à un match de basket spectaculaire", "Voir une compétition de gymnastique artistique"]
      ]
    },
    {
      id: "musique", name: "Musique & spectacles", icon: "🎵",
      questions: [
        "Quel concert aimerais-tu vivre ?",
        "Pour une soirée musicale, tu choisis…",
        "Quel instrument voudrais-tu apprendre ?",
        "Quelle ambiance sonore accompagnerait ton aventure ?",
        "Quel spectacle te donnerait le plus d'énergie ?",
        "Quel projet musical tenterais-tu ?",
        "Quel lieu choisirais-tu pour écouter de la musique ?",
        "Quel style explorerais-tu pendant une semaine ?",
        "Quelle expérience musicale te rendrait curieux ?",
        "Quel rôle prendrais-tu dans un groupe ?"
      ],
      options: [
        ["Un concert électro avec jeux de lumière", "Un concert acoustique dans une petite salle"],
        ["Apprendre le piano avec des morceaux de films", "Découvrir la batterie avec des rythmes simples"],
        ["Assister à un orchestre qui joue des musiques de jeux", "Voir un groupe de jazz improviser en direct"],
        ["Créer une playlist collaborative pour un voyage", "Composer une bande-son pour une vidéo"],
        ["Visiter un studio d'enregistrement", "Participer à un atelier de musique assistée par ordinateur"]
      ]
    },
    {
      id: "temps", name: "Temps & imagination", icon: "⏳",
      questions: [
        "Quel pouvoir lié au temps choisirais-tu ?",
        "Pour explorer une autre époque, tu préfères…",
        "Quelle journée aimerais-tu revivre ?",
        "Quel aperçu du futur te rendrait le plus curieux ?",
        "Quel petit moment voudrais-tu prolonger ?",
        "Quel voyage temporel imaginaire tenterais-tu ?",
        "Quelle époque voudrais-tu découvrir comme visiteur ?",
        "Quel souvenir aimerais-tu revoir comme un film ?",
        "Quel aperçu de demain aimerais-tu recevoir ?",
        "Quel usage amusant ferais-tu d'une machine temporelle ?"
      ],
      options: [
        ["Visiter une ville du futur dans cent ans", "Découvrir une cité antique à son apogée"],
        ["Revoir une journée de vacances particulièrement joyeuse", "Assister une seconde fois à un spectacle marquant"],
        ["Gagner une heure de temps libre chaque jour", "Pouvoir mettre une tâche en pause pendant dix minutes"],
        ["Voir une invention qui n'existe pas encore", "Découvrir comment auront évolué les paysages"],
        ["Revivre un moment drôle au ralenti", "Observer une journée ordinaire dans cent ans"]
      ]
    },
    {
      id: "detente", name: "Détente & confort", icon: "🛋️",
      questions: [
        "Quel coin détente installerais-tu chez toi ?",
        "Pour une journée tranquille, tu choisis…",
        "Quel confort supplémentaire serait le plus agréable ?",
        "Quelle ambiance créerais-tu pour te reposer ?",
        "Quel petit luxe du quotidien aimerais-tu avoir ?",
        "Quel endroit serait ton refuge idéal ?",
        "Quelle pause te ferait le plus plaisir ?",
        "Quel équipement rendrait ton espace plus accueillant ?",
        "Quel programme choisirais-tu pour un dimanche calme ?",
        "Quel détail rendrait ta chambre plus magique ?"
      ],
      options: [
        ["Un fauteuil suspendu entouré de plantes", "Un coin lecture avec une grande bibliothèque"],
        ["Une terrasse avec des lumières douces", "Un espace musique avec des coussins confortables"],
        ["Un plaid toujours à la bonne température", "Une lampe qui reproduit les couleurs d'un coucher de soleil"],
        ["Un mini jardin intérieur", "Un aquarium virtuel relaxant sur un grand écran"],
        ["Un coin puzzle et jeux de logique", "Un atelier de dessin avec tout le matériel rangé"]
      ]
    },
    {
      id: "mysteres", name: "Mystères & enquêtes", icon: "🕵️",
      questions: [
        "Quel rôle choisirais-tu dans une enquête mystérieuse ?",
        "Quel indice aimerais-tu savoir repérer ?",
        "Quelle énigme voudrais-tu résoudre ?",
        "Pour explorer un lieu mystérieux, tu préfères…",
        "Quel outil d'enquête imaginaire choisirais-tu ?",
        "Quel dossier secret te rendrait curieux ?",
        "Quel talent ferait de toi un excellent détective ?",
        "Quelle aventure à énigmes tenterais-tu ?",
        "Quel lieu rempli de mystères visiterais-tu ?",
        "Quel objet mystérieux voudrais-tu examiner ?"
      ],
      options: [
        ["Décrypter un message codé", "Reconstituer une carte à partir de fragments"],
        ["Repérer les détails cachés dans une pièce", "Relier des indices pour comprendre une histoire"],
        ["Résoudre une énigme dans un vieux musée", "Suivre une chasse au trésor dans une bibliothèque"],
        ["Utiliser une loupe qui révèle les traces invisibles", "Consulter un carnet qui organise tous les indices"],
        ["Explorer un château rempli de passages secrets", "Découvrir un observatoire abandonné dans une fiction"]
      ]
    },
    {
      id: "espace", name: "Espace & galaxies", icon: "🚀",
      questions: [
        "Quelle destination spatiale choisirais-tu ?",
        "Pour une mission dans l'espace, tu préfères…",
        "Quel phénomène cosmique voudrais-tu observer ?",
        "Quel équipement emporterais-tu dans un vaisseau ?",
        "Quelle découverte spatiale te fascinerait ?",
        "Quel paysage extraterrestre voudrais-tu contempler ?",
        "Quel rôle prendrais-tu dans un équipage spatial ?",
        "Quel voyage interplanétaire te ferait rêver ?",
        "Quel objet céleste voudrais-tu étudier ?",
        "Quel message aimerais-tu envoyer dans l'espace ?"
      ],
      options: [
        ["Observer les anneaux de Saturne depuis une station", "Survoler les volcans géants de Io dans une simulation"],
        ["Découvrir une planète couverte d'océans", "Explorer une lune glacée sous un ciel lumineux"],
        ["Photographier une nébuleuse aux couleurs incroyables", "Assister à une pluie d'étoiles filantes depuis l'orbite"],
        ["Piloter un petit rover sur une planète", "Analyser des roches venues d'un astéroïde"],
        ["Visiter une station spatiale futuriste", "Participer à une mission de cartographie des galaxies"]
      ]
    },
    {
      id: "inventions", name: "Inventions & robots", icon: "🔧",
      questions: [
        "Quel robot aimerais-tu inventer ?",
        "Quelle machine rendrait un projet plus simple ?",
        "Quel prototype voudrais-tu construire ?",
        "Pour un concours d'inventions, tu présentes…",
        "Quel objet du quotidien améliorerais-tu ?",
        "Quel compagnon mécanique te serait utile ?",
        "Quel atelier de fabrication voudrais-tu rejoindre ?",
        "Quelle invention ferait gagner du temps à tout le monde ?",
        "Quel véhicule imaginaire voudrais-tu concevoir ?",
        "Quel projet de bricolage tenterais-tu ?"
      ],
      options: [
        ["Un robot qui trie les idées et les transforme en plans", "Un petit assistant qui range les pièces d'un atelier"],
        ["Une serre automatique qui prend soin des plantes", "Une station météo miniature qui explique ses mesures"],
        ["Un vélo qui se plie dans un sac à dos", "Une lampe qui suit la lumière naturelle"],
        ["Un bras robotisé qui dessine des motifs", "Une imprimante qui crée des maquettes détaillées"],
        ["Un robot-guide pour visiter les musées", "Un drone de recherche qui photographie les paysages"]
      ]
    },
    {
      id: "quotidien", name: "Vie quotidienne", icon: "☀️",
      questions: [
        "Quel petit changement améliorerait tes journées ?",
        "Quelle routine voudrais-tu rendre plus amusante ?",
        "Pour commencer une journée parfaite, tu choisis…",
        "Quel service imaginaire te simplifierait la vie ?",
        "Quel objet voudrais-tu ne plus jamais oublier ?",
        "Quel talent pratique apprendrais-tu en premier ?",
        "Quelle tâche quotidienne transformerais-tu en jeu ?",
        "Quel bonus rendrait tes déplacements plus agréables ?",
        "Quel rendez-vous hebdomadaire ajouterais-tu à ton agenda ?",
        "Quelle habitude amusante adopterais-tu pendant un mois ?"
      ],
      options: [
        ["Un réveil qui lance une musique choisie selon la météo", "Un calendrier qui transforme les tâches en petites missions"],
        ["Un sac qui retrouve les affaires que tu y as rangées", "Une gourde qui te rappelle gentiment de faire une pause"],
        ["Préparer un petit-déjeuner différent chaque matin", "Faire une promenade avant de commencer tes activités"],
        ["Apprendre à réparer de petits objets", "Savoir cuisiner cinq plats simples par cœur"],
        ["Transformer le rangement en chasse aux trésors", "Faire de la préparation du sac un mini-défi chronométré"]
      ]
    },
    {
      id: "curiosite", name: "Curiosité & grandes idées", icon: "🧠",
      questions: [
        "Quel grand mystère aimerais-tu comprendre ?",
        "Quelle capacité intellectuelle choisirais-tu ?",
        "Quelle question poserais-tu à une bibliothèque magique ?",
        "Quel sujet explorerais-tu pendant un mois ?",
        "Quelle découverte te rendrait le plus enthousiaste ?",
        "Quel savoir aimerais-tu transmettre aux autres ?",
        "Quel débat amusant lancerais-tu entre amis ?",
        "Quel nouveau point de vue voudrais-tu essayer ?",
        "Quelle expérience te ferait changer d'idée sur le monde ?",
        "Quelle porte de la connaissance ouvrirais-tu en premier ?"
      ],
      options: [
        ["Comprendre comment les langues se sont développées", "Découvrir comment les scientifiques cartographient l'univers"],
        ["Mémoriser facilement les cartes et les itinéraires", "Trouver des liens entre des idées très différentes"],
        ["Apprendre chaque jour un fait étonnant", "Savoir expliquer simplement les sujets compliqués"],
        ["Explorer les grandes inventions de l'histoire", "Comprendre comment fonctionnent les écosystèmes"],
        ["Découvrir les coulisses de la création d'un film", "Comprendre comment un jeu vidéo est programmé"]
      ]
    }
  ];

  const dilemmes = [];
  themes.forEach(function (theme) {
    theme.questions.forEach(function (question, questionIndex) {
      theme.options.forEach(function (pair, pairIndex) {
        dilemmes.push({
          id: theme.id + "-" + (questionIndex + 1) + "-" + (pairIndex + 1),
          theme: theme.id,
          themeName: theme.name,
          icon: theme.icon,
          q: question,
          o1: pair[0],
          o2: pair[1]
        });
      });
    });
  });

  window.OMNI_DILEMMES_THEMES = themes.map(function (theme) {
    return { id: theme.id, name: theme.name, icon: theme.icon, count: theme.questions.length * theme.options.length };
  });
  window.OMNI_DILEMMES = dilemmes;
  window.OMNI_DILEMMES_COUNT = dilemmes.length;
})();