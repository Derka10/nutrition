// Exercices proposés. Un seul groupe par exercice : le muscle principal.
export const GROUPES = {
  pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  quadris: 'Quadriceps', ischios: 'Ischio-jambiers', fessiers: 'Fessiers', mollets: 'Mollets', abdos: 'Abdos', cardio: 'Cardio', autre: 'Autre',
};
/** Groupes volumineux, dont le travail demande le plus d'énergie. */
export const GROS_GROUPES = ['dos', 'quadris', 'ischios', 'fessiers'];

export const CHAMPS = {
  reps: { nom: 'répétitions', court: 'rép.', min: 1, max: 1000, entier: true },
  kg: { nom: 'kilos', court: 'kg', min: 0, max: 1000 },
  sec: { nom: 'secondes', court: 's', min: 1, max: 36000, entier: true },
  km: { nom: 'kilomètres', court: 'km', min: 0.01, max: 500 },
  min: { nom: 'minutes', court: 'min', min: 0.1, max: 1440 },
};
/** Ce qui se note à chaque série, selon l'exercice. */
export const MODES = {
  charge: { nom: 'Charge et répétitions', champs: ['reps', 'kg'], defaut: { reps: 10, kg: null } },
  corps: { nom: 'Poids du corps (lest possible)', champs: ['reps', 'kg'], defaut: { reps: 10, kg: null } },
  temps: { nom: 'Durée tenue', champs: ['sec'], defaut: { sec: 30 } },
  distance: { nom: 'Distance et durée', champs: ['km', 'min'], defaut: { km: null, min: 10 } },
};

const L = (groupe, mode, noms) => Object.entries(noms).map(([id, nom]) => [id, { id, nom, groupe, mode }]);
export const EXERCICES = Object.fromEntries([
  ...L('pecs', 'charge', { devCouche: 'Développé couché', devCoucheHalteres: 'Développé couché aux haltères', devIncline: 'Développé incliné', ecarte: 'Écarté aux haltères', poulieVisAVis: 'Écarté à la poulie', pressePecs: 'Presse pectoraux' }),
  ...L('pecs', 'corps', { pompes: 'Pompes', dips: 'Dips' }),
  ...L('dos', 'charge', { rowingBarre: 'Rowing à la barre', rowingHaltere: 'Rowing à l’haltère', tirageVertical: 'Tirage vertical', tirageHorizontal: 'Tirage horizontal', souleve: 'Soulevé de terre', pullOver: 'Pull-over à la poulie' }),
  ...L('dos', 'corps', { tractions: 'Tractions', extensionsDos: 'Extensions lombaires' }),
  ...L('epaules', 'charge', { devMilitaire: 'Développé militaire', devEpaules: 'Développé épaules aux haltères', elevLaterales: 'Élévations latérales', oiseau: 'Oiseau', facePull: 'Tirage visage' }),
  ...L('biceps', 'charge', { curlBarre: 'Curl à la barre', curlHalteres: 'Curl aux haltères', curlMarteau: 'Curl marteau', curlPupitre: 'Curl au pupitre' }),
  ...L('triceps', 'charge', { extPoulie: 'Extension à la poulie', barreFront: 'Barre au front', extNuque: 'Extension derrière la tête', devSerre: 'Développé couché prise serrée' }),
  ...L('quadris', 'charge', { squat: 'Squat', squatAvant: 'Squat avant', presse: 'Presse à cuisses', legExt: 'Leg extension', fentes: 'Fentes', gobelet: 'Squat gobelet' }),
  ...L('ischios', 'charge', { sdtRoumain: 'Soulevé de terre roumain', legCurl: 'Leg curl' }),
  ...L('fessiers', 'charge', { hipThrust: 'Hip thrust', abducteurs: 'Abducteurs à la machine' }),
  ...L('mollets', 'charge', { mollets: 'Extensions mollets' }),
  ...L('abdos', 'corps', { crunch: 'Crunch', releveJambes: 'Relevé de jambes' }),
  ...L('abdos', 'temps', { gainage: 'Gainage', gainageLateral: 'Gainage latéral' }),
  ...L('quadris', 'temps', { chaise: 'Chaise contre un mur' }),
  ...L('cardio', 'distance', { tapis: 'Tapis de course', rameur: 'Rameur', veloSalle: 'Vélo de salle', elliptique: 'Vélo elliptique' }),
  ...L('cardio', 'temps', { corde: 'Corde à sauter' }),
]);
