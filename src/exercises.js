// Bibliothèque d'exercices : pour chaque muscle, les meilleurs exercices avec les 3 points clés de la technique
// m = matériel, n = niveau (1 débutant, 2 intermédiaire, 3 avancé), s = séries × répétitions conseillées
export const MUSCLES = [
  { id: 'pecs', name: 'Pecs', e: '💪', keys: /pec|poitrine|chest|push/ },
  { id: 'dos', name: 'Dos', e: '🦅', keys: /\bdos|back|tirage|pull/ },
  { id: 'epaules', name: 'Épaules', e: '🏔️', keys: /épaule|epaule|shoulder|push/ },
  { id: 'biceps', name: 'Biceps', e: '💪', keys: /bras|biceps|arm|pull/ },
  { id: 'triceps', name: 'Triceps', e: '🔱', keys: /bras|triceps|arm|push/ },
  { id: 'jambes', name: 'Jambes', e: '🦵', keys: /jambe|leg|cuisse|quadri|bas du corps/ },
  { id: 'fessiers', name: 'Fessiers', e: '🍑', keys: /fessier|glute|ischio|jambe|leg|bas du corps/ },
  { id: 'abdos', name: 'Abdos', e: '🧱', keys: /abdo|core|gainage|sangle/ },
  { id: 'cardio', name: 'Cardio', e: '❤️', keys: /cardio|course|run|vélo|velo|hiit/ },
]

// z = zone du muscle, v = id de la vidéo YouTube (technique, chaîne FR reconnue)
export const EXOS = {
  pecs: [
    { z: 'Haut des pecs', t: 'Développé incliné haltères', v: 'utaOtBFPQqM', m: 'Haltères + banc incliné', n: 1, s: '3 × 8-12', p: ['Banc incliné à 30°, pas plus', 'Descends les haltères jusqu’à sentir l’étirement des pecs', 'Remonte en rapprochant les haltères sans les cogner'] },
    { z: 'Haut des pecs', t: 'Développé incliné barre', v: '4u_cmy1ijDA', m: 'Barre + banc incliné', n: 2, s: '4 × 6-10', p: ['Banc à 30-45°, omoplates serrées', 'Descends la barre sous les clavicules', 'Coudes à 45°, pas complètement écartés'] },
    { z: 'Haut des pecs', t: 'Pompes pieds surélevés', v: 'oDZIAsF0q4k', m: 'Poids du corps + banc', n: 1, s: '3 × max', p: ['Pieds posés sur un banc ou une chaise', 'Corps gainé, droit de la tête aux pieds', 'Descends la poitrine entre les mains'] },
    { z: 'Haut des pecs', t: 'Écarté poulie basse (vers le haut)', v: 'DbXAj6WBs7w', m: 'Poulies', n: 1, s: '3 × 12-15', p: ['Poulies en bas, tu ramènes les mains vers le haut', 'Coudes légèrement fléchis et fixes', 'Finis les mains à hauteur du menton'] },
    { z: 'Milieu des pecs', t: 'Développé couché', v: 'feWp7jZopI8', m: 'Barre + banc', n: 2, s: '4 × 6-10', p: ['Omoplates serrées et collées au banc, pieds bien à plat', 'Descends la barre au bas des pecs, coudes à environ 45°', 'Ne fais pas rebondir la barre sur la poitrine'] },
    { z: 'Milieu des pecs', t: 'Développé couché haltères', v: 'HBXn_SAlPw0', m: 'Haltères + banc', n: 1, s: '3 × 8-12', p: ['Plus d’amplitude qu’à la barre', 'Descends jusqu’à ce que les haltères soient au niveau de la poitrine', 'Remonte en arc de cercle'] },
    { z: 'Milieu des pecs', t: 'Pompes', v: 'DrJwXsAIy78', m: 'Poids du corps', n: 1, s: '3 × max', p: ['Corps gainé, droit de la tête aux pieds', 'Mains un peu plus larges que les épaules', 'Poitrine presque au sol, sans creuser le dos'] },
    { z: 'Milieu des pecs', t: 'Pec fly (pec deck / butterfly)', v: 'UqccCfEGFTI', m: 'Machine', n: 1, s: '3 × 12-15', p: ['Siège réglé pour avoir les poignées à hauteur de poitrine', 'Ramène les bras devant toi en serrant les pecs', 'Reviens lentement, sans laisser les épaules partir en avant'] },
    { z: 'Milieu des pecs', t: 'Écarté couché haltères', v: 'lynnbMeaMcE', m: 'Haltères + banc', n: 1, s: '3 × 10-12', p: ['Bras presque tendus, coudes fixes', 'Ouvre jusqu’à sentir l’étirement, pas plus', 'Prends léger, c’est un exo d’étirement'] },
    { z: 'Milieu des pecs', t: 'Écarté poulie vis-à-vis', v: '_hv_3gZklJU', m: 'Poulies', n: 1, s: '3 × 12-15', p: ['Coudes légèrement fléchis et fixes pendant tout le mouvement', 'Ramène les mains devant toi comme pour faire un câlin', 'Contrôle bien le retour, c’est là que ça travaille'] },
    { z: 'Milieu des pecs', t: 'Chest press (machine)', v: 'r8CG2MjEwmc', m: 'Machine', n: 1, s: '3 × 10-12', p: ['Poignées à hauteur du milieu de la poitrine', 'Dos bien collé au dossier', 'Ne verrouille pas les coudes en fin de poussée'] },
    { z: 'Bas des pecs', t: 'Dips (buste penché)', v: 'ZzDqRHgcvcI', m: 'Barres parallèles', n: 2, s: '3 × 8-12', p: ['Penche le buste vers l’avant pour viser les pecs', 'Descends jusqu’à ce que les épaules soient au niveau des coudes', 'Arrête si tu sens une gêne à l’épaule'] },
    { z: 'Bas des pecs', t: 'Développé décliné', v: '2MSLRr38APw', m: 'Barre + banc décliné', n: 2, s: '3 × 8-10', p: ['Jambes bien calées sous les boudins', 'Descends la barre vers le bas des pecs', 'Prends quelqu’un pour t’assurer'] },
    { z: 'Bas des pecs', t: 'Écarté poulie haute (vers le bas)', v: 'jJ4J3Wko5sU', m: 'Poulies', n: 1, s: '3 × 12-15', p: ['Poulies en haut, buste un peu penché', 'Ramène les mains vers le bas devant les hanches', 'Serre les pecs une seconde en bas'] },
    { z: 'Bas des pecs', t: 'Pull-over haltère', v: 'xPaeCUKbzXs', m: 'Haltère + banc', n: 2, s: '3 × 10-12', p: ['Haltère tenu à deux mains au-dessus de la poitrine', 'Descends derrière la tête bras légèrement fléchis', 'Remonte jusqu’au-dessus des yeux, pas plus'] },
  ],
  dos: [
    { z: 'Largeur', t: 'Tractions', v: 'z7CCVwDfn0I', m: 'Barre fixe', n: 2, s: '4 × max', p: ['Prise un peu plus large que les épaules', 'Tire les coudes vers les hanches, poitrine vers la barre', 'Descends bras presque tendus, sans te balancer'] },
    { z: 'Largeur', t: 'Tirage vertical', v: 'qgkKyENeK7o', m: 'Machine / poulie', n: 1, s: '3 × 10-12', p: ['Buste légèrement penché en arrière', 'Tire la barre vers le haut de la poitrine', 'Serre les omoplates en bas du mouvement'] },
    { z: 'Largeur', t: 'Tirage vertical prise serrée', v: 'Qo4-nLlKYoY', m: 'Poulie + poignée triangle', n: 1, s: '3 × 10-12', p: ['Poignée serrée, paumes face à face', 'Tire vers le sternum en gonflant la poitrine', 'Remonte bras tendus pour bien étirer le dos'] },
    { z: 'Largeur', t: 'Pull-over poulie haute', v: 'YaRHtoXQsu8', m: 'Poulie + barre ou corde', n: 1, s: '3 × 12-15', p: ['Bras presque tendus, buste un peu penché', 'Ramène la barre vers les cuisses en arc de cercle', 'Ce sont les dorsaux qui tirent, pas les bras'] },
    { z: 'Épaisseur', t: 'Rowing barre', v: 'BNATPu9BQFs', m: 'Barre', n: 2, s: '4 × 8-10', p: ['Dos droit, buste penché à environ 45°', 'Tire la barre vers le nombril', 'Ne te redresse pas pour tricher avec l’élan'] },
    { z: 'Épaisseur', t: 'Rowing haltère un bras', v: 'VLzDhlGdpS0', m: 'Haltère + banc', n: 1, s: '3 × 10 par bras', p: ['Genou et main posés sur le banc, dos plat', 'Tire l’haltère vers la hanche, coude près du corps', 'Descends en étirant bien le dos'] },
    { z: 'Épaisseur', t: 'Tirage horizontal', v: 'sJOufHpvIpQ', m: 'Poulie basse', n: 1, s: '3 × 10-12', p: ['Assis, dos droit, genoux légèrement fléchis', 'Tire la poignée vers le ventre', 'Ne recule pas le buste, ce sont les bras et le dos qui bossent'] },
    { z: 'Épaisseur', t: 'Rowing T-bar', v: 'pH1WIIzEfVA', m: 'Barre T / landmine', n: 2, s: '3 × 8-10', p: ['Pieds de chaque côté de la barre, dos plat', 'Tire vers le bas de la poitrine', 'Serre les omoplates en haut'] },
    { z: 'Bas du dos & trapèzes', t: 'Soulevé de terre', v: 'RWCAM5ez5dA', m: 'Barre', n: 3, s: '4 × 5', p: ['Barre collée aux tibias, dos bien droit', 'Pousse avec les jambes, ne tire pas avec le dos', 'Garde la barre contre le corps tout le long'] },
    { z: 'Bas du dos & trapèzes', t: 'Extensions lombaires', v: 'UBeEZ-ibJts', m: 'Banc à lombaires', n: 1, s: '3 × 12-15', p: ['Bassin calé sur le boudin', 'Descends le buste lentement, dos droit', 'Remonte jusqu’à l’alignement, pas plus haut'] },
    { z: 'Bas du dos & trapèzes', t: 'Shrug (haussement d’épaules)', v: 'iPpy-1Tws5k', m: 'Haltères ou barre', n: 1, s: '3 × 12-15', p: ['Bras tendus, dos droit', 'Monte les épaules vers les oreilles, pas en arrière', 'Tiens une seconde en haut'] },
  ],
  epaules: [
    { z: 'Avant d’épaule', t: 'Développé militaire', v: 'G5lGF7znQYQ', m: 'Barre', n: 2, s: '4 × 6-10', p: ['Debout ou assis, abdos et fessiers serrés', 'Pousse au-dessus de la tête jusqu’à bras presque tendus', 'Ne cambre pas le bas du dos'] },
    { z: 'Avant d’épaule', t: 'Développé haltères assis', v: '_axdCY5FFAs', m: 'Haltères + banc', n: 1, s: '3 × 8-12', p: ['Dossier presque droit, dos collé', 'Haltères à hauteur d’oreilles au départ', 'Pousse vers le haut en rapprochant légèrement les haltères'] },
    { z: 'Avant d’épaule', t: 'Élévations frontales', v: 'qQTfXkMU8sI', m: 'Haltères ou disque', n: 1, s: '3 × 12', p: ['Bras presque tendus devant toi', 'Monte jusqu’à hauteur des yeux', 'Pas d’élan avec le buste'] },
    { z: 'Côté d’épaule', t: 'Élévations latérales', v: 'MTGDI1lvPMs', m: 'Haltères', n: 1, s: '4 × 12-15', p: ['Coudes légèrement fléchis', 'Monte les bras sur le côté jusqu’à hauteur d’épaules', 'Prends léger : c’est la technique qui compte, pas le poids'] },
    { z: 'Côté d’épaule', t: 'Élévations latérales poulie', v: 'UImP8Od9yOE', m: 'Poulie basse', n: 1, s: '3 × 12-15 par bras', p: ['Câble qui passe devant ou derrière toi', 'Tension constante, même en bas', 'Monte jusqu’à l’horizontale, redescends lentement'] },
    { z: 'Côté d’épaule', t: 'Rowing menton', v: '19WrdxIJqSY', m: 'Barre ou haltères', n: 2, s: '3 × 10-12', p: ['Prise largeur d’épaules ou plus large', 'Monte les coudes en premier, jusqu’à hauteur d’épaules', 'Arrête si ça pince dans l’épaule'] },
    { z: 'Arrière d’épaule', t: 'Oiseau (haltères)', v: 'lpq_HirzSMA', m: 'Haltères', n: 1, s: '3 × 12-15', p: ['Buste penché vers l’avant, dos plat', 'Écarte les bras sur les côtés comme des ailes', 'Contrôle la descente'] },
    { z: 'Arrière d’épaule', t: 'Reverse pec deck', v: 'Xih_W0nLr3M', m: 'Machine pec deck', n: 1, s: '3 × 12-15', p: ['Face à la machine, poitrine contre le dossier', 'Ouvre les bras vers l’arrière, coudes fixes', 'Ne serre pas trop les omoplates, vise l’arrière d’épaule'] },
    { z: 'Arrière d’épaule', t: 'Face pull', v: '38wP7lWuQ2o', m: 'Poulie + corde', n: 1, s: '3 × 12-15', p: ['Corde à hauteur du visage', 'Tire vers le front en écartant les mains', 'Excellent pour la posture et des épaules solides'] },
  ],
  biceps: [
    { z: 'Biceps', t: 'Curl barre', v: 'Fm3FO9ss7Es', m: 'Barre', n: 1, s: '3 × 8-12', p: ['Coudes collés au corps, qui ne bougent pas', 'Monte la barre sans balancer le buste', 'Descends lentement jusqu’aux bras tendus'] },
    { z: 'Biceps', t: 'Curl haltères alterné', v: '8wvflicHXXw', m: 'Haltères', n: 1, s: '3 × 10 par bras', p: ['Tourne le poignet en montant (paume vers le haut)', 'Un bras après l’autre, sans élan', 'Serre le biceps en haut une seconde'] },
    { z: 'Biceps', t: 'Curl incliné', v: 'wBvTNeXcbxQ', m: 'Haltères + banc incliné', n: 2, s: '3 × 10-12', p: ['Banc à 45-60°, bras qui pendent derrière le corps', 'Gros étirement en bas, ne triche pas', 'Prends plus léger qu’en curl debout'] },
    { z: 'Biceps', t: 'Curl pupitre (Larry Scott)', v: 'AVPMO4jktpY', m: 'Pupitre + barre EZ', n: 1, s: '3 × 10-12', p: ['Aisselles calées en haut du pupitre', 'Descends presque bras tendus, sans verrouiller', 'Pas de rebond en bas'] },
    { z: 'Biceps', t: 'Curl concentré', v: 'y_nPyvVV0vg', m: 'Haltère', n: 1, s: '3 × 10-12 par bras', p: ['Assis, coude calé à l’intérieur de la cuisse', 'Monte en serrant fort en haut', 'Redescends lentement'] },
    { z: 'Biceps', t: 'Curl à la poulie', v: 'e0InO0lVHlM', m: 'Poulie basse', n: 1, s: '3 × 12-15', p: ['Tension constante pendant tout le mouvement', 'Coudes immobiles', 'Idéal en fin de séance pour finir le muscle'] },
    { z: 'Avant-bras & brachial', t: 'Curl marteau', v: 'NqprcBoRkSc', m: 'Haltères', n: 1, s: '3 × 10-12', p: ['Pouces vers le haut, comme si tu tenais un marteau', 'Coudes fixes le long du corps', 'Travaille aussi l’avant-bras'] },
    { z: 'Avant-bras & brachial', t: 'Curl marteau à la corde', v: 'Pc5J9-Y518w', m: 'Poulie basse + corde', n: 1, s: '3 × 12', p: ['Prise neutre sur la corde', 'Coudes collés au corps', 'Écarte légèrement la corde en haut'] },
  ],
  triceps: [
    { z: 'Triceps', t: 'Extension à la poulie', v: 'OBzWjeJLLbE', m: 'Poulie haute + barre', n: 1, s: '3 × 10-15', p: ['Coudes collés au corps', 'Pousse vers le bas jusqu’aux bras tendus', 'Remonte lentement sans laisser les coudes partir'] },
    { z: 'Triceps', t: 'Extension poulie à la corde', v: 'ytnAI1co_Vc', m: 'Poulie haute + corde', n: 1, s: '3 × 12-15', p: ['Coudes fixes près du corps', 'Écarte la corde en bas du mouvement', 'Contrôle la remontée'] },
    { z: 'Triceps', t: 'Barre au front', v: 'VjjKKYjJvnE', m: 'Barre EZ + banc', n: 2, s: '3 × 8-12', p: ['Allongé, bras verticaux', 'Descends la barre vers le front en pliant seulement les coudes', 'Coudes serrés, ne les écarte pas'] },
    { z: 'Triceps', t: 'Extension haltère au-dessus de la tête', v: 'y66DXjU2xjM', m: 'Haltère', n: 1, s: '3 × 10-12', p: ['Haltère tenu à deux mains derrière la tête', 'Coudes pointés vers le plafond', 'Tends les bras sans cambrer le dos'] },
    { z: 'Triceps', t: 'Développé couché prise serrée', v: 'V0_tbC7Aazw', m: 'Barre + banc', n: 2, s: '3 × 8-10', p: ['Mains écartées largeur d’épaules, pas plus serré', 'Coudes près du corps en descendant', 'Descends au bas des pecs'] },
    { z: 'Triceps', t: 'Dips (buste droit)', v: 'a6ng5xYOrc8', m: 'Barres parallèles', n: 2, s: '3 × 8-12', p: ['Buste bien droit pour viser les triceps', 'Coudes près du corps', 'Descends à 90° aux coudes'] },
    { z: 'Triceps', t: 'Kickback haltère', v: 'VXZQlPXW_TA', m: 'Haltère', n: 1, s: '3 × 12 par bras', p: ['Buste penché, coude collé contre le corps', 'Tends le bras vers l’arrière', 'Seul l’avant-bras bouge'] },
  ],
  jambes: [
    { z: 'Quadriceps', t: 'Squat', v: 'Dr41gZwfTfM', m: 'Barre', n: 2, s: '4 × 6-10', p: ['Pieds largeur d’épaules, pointes un peu ouvertes', 'Descends en poussant les fesses en arrière, dos droit', 'Genoux dans l’axe des pieds, ne les laisse pas rentrer'] },
    { z: 'Quadriceps', t: 'Goblet squat', v: 'qdfyNNXX8l0', m: 'Haltère ou kettlebell', n: 1, s: '3 × 10-12', p: ['Haltère tenu contre la poitrine', 'Descends entre les jambes, buste droit', 'Parfait pour apprendre le squat'] },
    { z: 'Quadriceps', t: 'Presse à cuisses', v: 'h5NxegwgEkU', m: 'Machine', n: 1, s: '3 × 10-12', p: ['Bas du dos bien collé au dossier', 'Descends jusqu’à 90° aux genoux', 'Ne verrouille pas les genoux en haut'] },
    { z: 'Quadriceps', t: 'Hack squat', v: 'VY8ko6ecfso', m: 'Machine', n: 2, s: '3 × 8-12', p: ['Dos et épaules bien calés', 'Pieds bas sur le plateau pour plus de quadriceps', 'Descends profond sans décoller le bassin'] },
    { z: 'Quadriceps', t: 'Fentes', v: 'HH9FQpjXw7A', m: 'Haltères ou poids du corps', n: 1, s: '3 × 10 par jambe', p: ['Grand pas en avant, buste droit', 'Le genou arrière descend presque au sol', 'Pousse sur le talon de devant pour remonter'] },
    { z: 'Quadriceps', t: 'Leg extension', v: 'xNPZM0vkTS8', m: 'Machine', n: 1, s: '3 × 12-15', p: ['Dos collé au dossier', 'Tends les jambes et serre les cuisses une seconde en haut', 'Redescends lentement'] },
    { z: 'Ischios', t: 'Leg curl', v: '__NIVh2K7QU', m: 'Machine', n: 1, s: '3 × 10-12', p: ['Hanches bien collées', 'Ramène les talons vers les fesses', 'Contrôle la descente'] },
    { z: 'Ischios', t: 'Soulevé de terre roumain', v: 'QrgidWFKaYs', m: 'Barre ou haltères', n: 2, s: '3 × 8-10', p: ['Jambes presque tendues, dos bien droit', 'Descends la barre le long des jambes en poussant les fesses en arrière', 'Remonte en serrant les fessiers, pas avec le dos'] },
    { z: 'Mollets', t: 'Mollets debout', v: 'yQv9y1oHitc', m: 'Machine ou marche', n: 1, s: '4 × 12-15', p: ['Monte le plus haut possible sur la pointe des pieds', 'Pause d’une seconde en haut', 'Descends bien les talons pour étirer'] },
    { z: 'Mollets', t: 'Mollets assis', v: 'x0yX5MGWiZs', m: 'Machine', n: 1, s: '3 × 15-20', p: ['Genoux calés sous le boudin', 'Grande amplitude, talons bien en bas', 'Vise le soléaire, le muscle profond du mollet'] },
  ],
  fessiers: [
    { z: 'Grand fessier', t: 'Hip thrust', v: 'eYXN9SW2j4I', m: 'Barre + banc', n: 2, s: '4 × 8-12', p: ['Haut du dos sur le banc, barre sur les hanches', 'Pousse les hanches vers le haut en serrant les fessiers', 'En haut, le corps forme une ligne des épaules aux genoux'] },
    { z: 'Grand fessier', t: 'Fentes bulgares', v: '9bU3eHisrxA', m: 'Haltères + banc', n: 2, s: '3 × 8 par jambe', p: ['Pied arrière posé sur un banc', 'Descends droit, le genou avant ne dépasse pas trop les orteils', 'Penche un peu le buste pour plus de fessiers'] },
    { z: 'Grand fessier', t: 'Kickback à la poulie', v: 'He3lMNV7BoQ', m: 'Poulie basse + sangle', n: 1, s: '3 × 12-15 par jambe', p: ['Sangle à la cheville, mains sur la machine', 'Tends la jambe vers l’arrière en serrant le fessier', 'Ne cambre pas le bas du dos'] },
    { z: 'Grand fessier', t: 'Extensions au banc (version fessiers)', v: '9uJr3JixLi4', m: 'Banc à lombaires', n: 1, s: '3 × 12-15', p: ['Dos légèrement arrondi, regard vers le bas', 'Remonte en serrant fort les fessiers', 'Bascule le bassin en fin de mouvement'] },
    { z: 'Moyen fessier', t: 'Abducteurs machine', v: 'H8y4t2Qdb_E', m: 'Machine', n: 1, s: '3 × 15-20', p: ['Dos collé ou buste un peu penché en avant', 'Ouvre les jambes en contrôlant', 'Tiens une seconde jambes ouvertes'] },
  ],
  abdos: [
    { z: 'Haut des abdos', t: 'Crunch', v: 'gSfoBCkd5xU', m: 'Poids du corps', n: 1, s: '3 × 15-20', p: ['Bas du dos au sol', 'Enroule le haut du dos en soufflant', 'Ne tire pas sur la nuque avec les mains'] },
    { z: 'Haut des abdos', t: 'Crunch à la poulie', v: 'VFINAHIeDUQ', m: 'Poulie haute + corde', n: 2, s: '3 × 12-15', p: ['À genoux, corde de chaque côté de la tête', 'Enroule le buste, coudes vers les genoux', 'Ce sont les abdos qui tirent, pas les bras'] },
    { z: 'Bas des abdos', t: 'Relevés de jambes suspendu', v: '56Y4fS-aNpk', m: 'Barre fixe', n: 2, s: '3 × 10-12', p: ['Suspendu, sans te balancer', 'Monte les jambes en enroulant le bassin', 'Redescends lentement'] },
    { z: 'Bas des abdos', t: 'Relevés de bassin', v: 'q9SXURMYYxs', m: 'Sol ou barre fixe', n: 1, s: '3 × 12-15', p: ['Jambes fixes, c’est le bassin qui s’enroule', 'Décolle les fesses du sol', 'Redescends sans poser les pieds'] },
    { z: 'Obliques', t: 'Russian twist', v: 'RdUUAlWz1Qk', m: 'Poids du corps ou haltère', n: 1, s: '3 × 20', p: ['Assis, buste incliné à 45°, pieds décollés', 'Tourne les épaules d’un côté puis de l’autre', 'Dos droit, pas arrondi'] },
    { z: 'Obliques', t: 'Gainage latéral', v: '53qubSJDB1U', m: 'Poids du corps', n: 1, s: '3 × 30 s par côté', p: ['Sur un avant-bras, corps bien aligné', 'Hanches hautes, ne les laisse pas tomber', 'Respire normalement'] },
    { z: 'Gainage', t: 'Gainage (planche)', v: '_YHkhPaXyZc', m: 'Poids du corps', n: 1, s: '3 × 30-60 s', p: ['Sur les avant-bras, corps bien droit', 'Serre les abdos et les fessiers', 'Ne laisse pas tomber les hanches'] },
    { z: 'Gainage', t: 'Ab wheel (roue)', v: 'kFv2rLtgc8w', m: 'Roue abdominale', n: 3, s: '3 × 8-10', p: ['À genoux, roule vers l’avant en gardant le dos plat', 'Va seulement aussi loin que tu peux sans creuser le dos', 'Reviens en contractant les abdos'] },
  ],
  cardio: [
    { z: 'Doux', t: 'Tapis incliné (marche)', m: 'Tapis', n: 1, s: '20-30 min', p: ['Pente 8 à 12 %, vitesse 4-5 km/h', 'Ne te tiens pas aux barres', 'Parfait après la muscu, doux pour les genoux'] },
    { z: 'Doux', t: 'Rameur', v: 'zHg_30dCJaM', m: 'Rameur', n: 1, s: '10-20 min', p: ['Pousse d’abord avec les jambes, puis tire avec les bras', 'Dos droit tout le long', 'Travaille presque tout le corps'] },
    { z: 'Intense', t: 'Fractionné vélo', m: 'Vélo', n: 2, s: '10 × 30 s fort / 60 s calme', p: ['Échauffe-toi 5 minutes avant', 'Sprints vraiment à fond, récupération vraiment calme', 'Court mais très efficace'] },
    { z: 'Intense', t: 'Corde à sauter', v: '8hS-HD19qjA', m: 'Corde', n: 1, s: '5 × 1 min', p: ['Petits sauts sur la pointe des pieds', 'Ce sont les poignets qui font tourner la corde', 'Idéal pour l’échauffement'] },
    { z: 'Intense', t: 'Burpees', v: 'k95qIUVYNuE', m: 'Poids du corps', n: 2, s: '5 × 10', p: ['Accroupi, mains au sol, jambes lancées en arrière', 'Corps gainé en planche, pas de dos creux', 'Reviens et saute bras en l’air'] },
  ],
}

// Muscles qui correspondent au nom d'une séance (ex. « Pecs épaules triceps »)
export function musclesFor(label = '') {
  const l = label.toLowerCase()
  const found = MUSCLES.filter((m) => m.keys.test(l)).map((m) => m.id)
  if (/full|haut du corps/.test(l)) return ['pecs', 'dos', 'epaules']
  return found.length ? found : []
}
export const videoUrl = (x) => x.v ? `https://www.youtube.com/watch?v=${x.v}` : searchUrl(x.t)
const searchUrl = (name) => `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' technique musculation')}`
