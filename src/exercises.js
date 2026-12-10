// Bibliothèque d'exercices : pour chaque muscle, les meilleurs exercices avec les 3 points clés de la technique
// m = matériel, n = niveau (1 débutant, 2 intermédiaire, 3 avancé), s = séries × répétitions conseillées
export const MUSCLES = [
  { id: 'pecs', name: 'Pecs', e: '💪', keys: /pec|poitrine|chest|push/ },
  { id: 'dos', name: 'Dos', e: '🦅', keys: /dos|back|tirage|pull/ },
  { id: 'epaules', name: 'Épaules', e: '🏔️', keys: /épaule|epaule|shoulder|push/ },
  { id: 'biceps', name: 'Biceps', e: '💪', keys: /bras|biceps|arm|pull/ },
  { id: 'triceps', name: 'Triceps', e: '🔱', keys: /bras|triceps|arm|push/ },
  { id: 'jambes', name: 'Jambes', e: '🦵', keys: /jambe|leg|cuisse|quadri|bas du corps/ },
  { id: 'fessiers', name: 'Fessiers', e: '🍑', keys: /fessier|glute|ischio|jambe|leg|bas du corps/ },
  { id: 'abdos', name: 'Abdos', e: '🧱', keys: /abdo|core|gainage|sangle/ },
  { id: 'cardio', name: 'Cardio', e: '❤️', keys: /cardio|course|run|vélo|velo|hiit/ },
]

export const EXOS = {
  pecs: [
    { t: 'Développé couché', m: 'Barre + banc', n: 2, s: '4 × 6-10', p: ['Omoplates serrées et collées au banc, pieds bien à plat', 'Descends la barre au bas des pecs, coudes à environ 45°', 'Ne fais pas rebondir la barre sur la poitrine'] },
    { t: 'Développé incliné haltères', m: 'Haltères + banc incliné', n: 1, s: '3 × 8-12', p: ['Banc incliné à 30°, pas plus', 'Descends les haltères jusqu’à sentir l’étirement des pecs', 'Remonte en rapprochant les haltères sans les cogner'] },
    { t: 'Pompes', m: 'Poids du corps', n: 1, s: '3 × max', p: ['Corps gainé, droit de la tête aux pieds', 'Mains un peu plus larges que les épaules', 'Poitrine presque au sol, sans creuser le dos'] },
    { t: 'Dips (buste penché)', m: 'Barres parallèles', n: 2, s: '3 × 8-12', p: ['Penche le buste vers l’avant pour viser les pecs', 'Descends jusqu’à ce que les épaules soient au niveau des coudes', 'Arrête si tu sens une gêne à l’épaule'] },
    { t: 'Écarté à la poulie', m: 'Poulies', n: 1, s: '3 × 12-15', p: ['Coudes légèrement fléchis et fixes pendant tout le mouvement', 'Ramène les mains devant toi comme pour faire un câlin', 'Contrôle bien le retour, c’est là que ça travaille'] },
  ],
  dos: [
    { t: 'Tractions', m: 'Barre fixe', n: 2, s: '4 × max', p: ['Prise un peu plus large que les épaules', 'Tire les coudes vers les hanches, poitrine vers la barre', 'Descends bras presque tendus, sans te balancer'] },
    { t: 'Tirage vertical', m: 'Machine / poulie', n: 1, s: '3 × 10-12', p: ['Buste légèrement penché en arrière', 'Tire la barre vers le haut de la poitrine', 'Serre les omoplates en bas du mouvement'] },
    { t: 'Rowing barre', m: 'Barre', n: 2, s: '4 × 8-10', p: ['Dos droit, buste penché à environ 45°', 'Tire la barre vers le nombril', 'Ne te redresse pas pour tricher avec l’élan'] },
    { t: 'Rowing haltère un bras', m: 'Haltère + banc', n: 1, s: '3 × 10 par bras', p: ['Genou et main posés sur le banc, dos plat', 'Tire l’haltère vers la hanche, coude près du corps', 'Descends en étirant bien le dos'] },
    { t: 'Tirage horizontal', m: 'Poulie basse', n: 1, s: '3 × 10-12', p: ['Assis, dos droit, genoux légèrement fléchis', 'Tire la poignée vers le ventre', 'Ne recule pas le buste, ce sont les bras et le dos qui bossent'] },
  ],
  epaules: [
    { t: 'Développé militaire', m: 'Barre ou haltères', n: 2, s: '4 × 6-10', p: ['Debout ou assis, abdos et fessiers serrés', 'Pousse au-dessus de la tête jusqu’à bras presque tendus', 'Ne cambre pas le bas du dos'] },
    { t: 'Élévations latérales', m: 'Haltères', n: 1, s: '4 × 12-15', p: ['Coudes légèrement fléchis', 'Monte les bras sur le côté jusqu’à hauteur d’épaules', 'Prends léger : c’est la technique qui compte, pas le poids'] },
    { t: 'Oiseau (arrière d’épaule)', m: 'Haltères ou machine', n: 1, s: '3 × 12-15', p: ['Buste penché vers l’avant, dos plat', 'Écarte les bras sur les côtés comme des ailes', 'Contrôle la descente'] },
    { t: 'Face pull', m: 'Poulie + corde', n: 1, s: '3 × 12-15', p: ['Corde à hauteur du visage', 'Tire vers le front en écartant les mains', 'Excellent pour la posture et des épaules solides'] },
  ],
  biceps: [
    { t: 'Curl barre', m: 'Barre', n: 1, s: '3 × 8-12', p: ['Coudes collés au corps, qui ne bougent pas', 'Monte la barre sans balancer le buste', 'Descends lentement jusqu’aux bras tendus'] },
    { t: 'Curl haltères alterné', m: 'Haltères', n: 1, s: '3 × 10 par bras', p: ['Tourne le poignet en montant (paume vers le haut)', 'Un bras après l’autre, sans élan', 'Serre le biceps en haut une seconde'] },
    { t: 'Curl marteau', m: 'Haltères', n: 1, s: '3 × 10-12', p: ['Pouces vers le haut, comme si tu tenais un marteau', 'Coudes fixes le long du corps', 'Travaille aussi l’avant-bras'] },
    { t: 'Curl à la poulie', m: 'Poulie basse', n: 1, s: '3 × 12-15', p: ['Tension constante pendant tout le mouvement', 'Coudes immobiles', 'Idéal en fin de séance pour finir le muscle'] },
  ],
  triceps: [
    { t: 'Extension à la poulie', m: 'Poulie haute', n: 1, s: '3 × 10-15', p: ['Coudes collés au corps', 'Pousse vers le bas jusqu’aux bras tendus', 'Remonte lentement sans laisser les coudes partir'] },
    { t: 'Barre au front', m: 'Barre EZ + banc', n: 2, s: '3 × 8-12', p: ['Allongé, bras verticaux', 'Descends la barre vers le front en pliant seulement les coudes', 'Coudes serrés, ne les écarte pas'] },
    { t: 'Dips (buste droit)', m: 'Barres parallèles', n: 2, s: '3 × 8-12', p: ['Buste bien droit pour viser les triceps', 'Coudes près du corps', 'Descends à 90° aux coudes'] },
    { t: 'Extension haltère au-dessus de la tête', m: 'Haltère', n: 1, s: '3 × 10-12', p: ['Haltère tenu à deux mains derrière la tête', 'Coudes pointés vers le plafond', 'Tends les bras sans cambrer le dos'] },
  ],
  jambes: [
    { t: 'Squat', m: 'Barre', n: 2, s: '4 × 6-10', p: ['Pieds largeur d’épaules, pointes un peu ouvertes', 'Descends en poussant les fesses en arrière, dos droit', 'Genoux dans l’axe des pieds, ne les laisse pas rentrer'] },
    { t: 'Presse à cuisses', m: 'Machine', n: 1, s: '3 × 10-12', p: ['Bas du dos bien collé au dossier', 'Descends jusqu’à 90° aux genoux', 'Ne verrouille pas les genoux en haut'] },
    { t: 'Fentes', m: 'Haltères ou poids du corps', n: 1, s: '3 × 10 par jambe', p: ['Grand pas en avant, buste droit', 'Le genou arrière descend presque au sol', 'Pousse sur le talon de devant pour remonter'] },
    { t: 'Leg extension', m: 'Machine', n: 1, s: '3 × 12-15', p: ['Dos collé au dossier', 'Tends les jambes et serre les cuisses une seconde en haut', 'Redescends lentement'] },
    { t: 'Mollets debout', m: 'Machine ou marche', n: 1, s: '4 × 12-15', p: ['Monte le plus haut possible sur la pointe des pieds', 'Pause d’une seconde en haut', 'Descends bien les talons pour étirer'] },
  ],
  fessiers: [
    { t: 'Hip thrust', m: 'Barre + banc', n: 2, s: '4 × 8-12', p: ['Haut du dos sur le banc, barre sur les hanches', 'Pousse les hanches vers le haut en serrant les fessiers', 'En haut, le corps forme une ligne des épaules aux genoux'] },
    { t: 'Soulevé de terre jambes tendues', m: 'Barre ou haltères', n: 2, s: '3 × 8-10', p: ['Jambes presque tendues, dos bien droit', 'Descends la barre le long des jambes en poussant les fesses en arrière', 'Remonte en serrant les fessiers, pas avec le dos'] },
    { t: 'Leg curl', m: 'Machine', n: 1, s: '3 × 10-12', p: ['Hanches bien collées', 'Ramène les talons vers les fesses', 'Contrôle la descente'] },
    { t: 'Fentes bulgares', m: 'Haltères + banc', n: 2, s: '3 × 8 par jambe', p: ['Pied arrière posé sur un banc', 'Descends droit, le genou avant ne dépasse pas trop les orteils', 'Penche un peu le buste pour plus de fessiers'] },
  ],
  abdos: [
    { t: 'Gainage (planche)', m: 'Poids du corps', n: 1, s: '3 × 30-60 s', p: ['Sur les avant-bras, corps bien droit', 'Serre les abdos et les fessiers', 'Ne laisse pas tomber les hanches'] },
    { t: 'Relevés de jambes suspendu', m: 'Barre fixe', n: 2, s: '3 × 10-12', p: ['Suspendu, sans te balancer', 'Monte les jambes en enroulant le bassin', 'Redescends lentement'] },
    { t: 'Crunch', m: 'Poids du corps', n: 1, s: '3 × 15-20', p: ['Bas du dos au sol', 'Enroule le haut du dos en soufflant', 'Ne tire pas sur la nuque avec les mains'] },
    { t: 'Ab wheel (roue)', m: 'Roue abdominale', n: 3, s: '3 × 8-10', p: ['À genoux, roule vers l’avant en gardant le dos plat', 'Va seulement aussi loin que tu peux sans creuser le dos', 'Reviens en contractant les abdos'] },
  ],
  cardio: [
    { t: 'Tapis incliné (marche)', m: 'Tapis', n: 1, s: '20-30 min', p: ['Pente 8 à 12 %, vitesse 4-5 km/h', 'Ne te tiens pas aux barres', 'Parfait après la muscu, doux pour les genoux'] },
    { t: 'Fractionné vélo', m: 'Vélo', n: 2, s: '10 × 30 s fort / 60 s calme', p: ['Échauffe-toi 5 minutes avant', 'Sprints vraiment à fond, récupération vraiment calme', 'Court mais très efficace'] },
    { t: 'Rameur', m: 'Rameur', n: 1, s: '10-20 min', p: ['Pousse d’abord avec les jambes, puis tire avec les bras', 'Dos droit tout le long', 'Travaille presque tout le corps'] },
    { t: 'Corde à sauter', m: 'Corde', n: 1, s: '5 × 1 min', p: ['Petits sauts sur la pointe des pieds', 'Ce sont les poignets qui font tourner la corde', 'Idéal pour l’échauffement'] },
  ],
}

// Muscles qui correspondent au nom d'une séance (ex. « Pecs épaules triceps »)
export function musclesFor(label = '') {
  const l = label.toLowerCase()
  const found = MUSCLES.filter((m) => m.keys.test(l)).map((m) => m.id)
  if (/full|haut du corps/.test(l)) return ['pecs', 'dos', 'epaules']
  return found.length ? found : []
}
export const videoUrl = (name) => `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' technique musculation')}`
