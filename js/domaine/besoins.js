// Besoins quotidiens estimés. Aucune valeur ici n'est une mesure ni un avis médical.

export const OBJECTIFS = {
  masse: { nom: 'Prise de masse', energie: 0.10, prot: 1.8 },
  perte: { nom: 'Perte de poids', energie: -0.15, prot: 1.8 },
  seche: { nom: 'Sèche', energie: -0.20, prot: 2.2 },
  recompo: { nom: 'Recomposition corporelle', energie: -0.05, prot: 2.0 },
  maintien: { nom: 'Maintien', energie: 0, prot: 1.6 },
  performance: { nom: 'Performance sportive', energie: 0.05, prot: 1.7 },
  habitudes: { nom: 'Mieux manger', energie: 0, prot: 1.4 },
};

// Activité hors sport : le sport est ajouté séparément, jour par jour.
export const ACTIVITES = {
  assis: { nom: 'Surtout assis', facteur: 1.3 },
  modere: { nom: 'Assis, avec de la marche', facteur: 1.45 },
  debout: { nom: 'Souvent debout', facteur: 1.6 },
  physique: { nom: 'Travail physique', facteur: 1.8 },
};

// Coefficients MET approchés [légère, modérée, intense].
// famille : l'endurance vide surtout les réserves de glucides, la force demande plus de protéines.
export const SPORTS = {
  football: { nom: 'Football', emoji: '⚽', famille: 'endurance', met: [5, 7, 9.5] },
  musculation: { nom: 'Musculation', emoji: '🏋️', famille: 'force', met: [3.5, 5, 6] },
  course: { nom: 'Course', emoji: '🏃', famille: 'endurance', met: [7, 9.5, 11.5] },
  velo: { nom: 'Vélo', emoji: '🚴', famille: 'endurance', met: [4.5, 7, 10] },
  natation: { nom: 'Natation', emoji: '🏊', famille: 'endurance', met: [5, 7, 9.5] },
  tennisTable: { nom: 'Tennis de table', emoji: '🏓', famille: 'douce', met: [3, 4, 5] },
  marche: { nom: 'Marche', emoji: '🚶', famille: 'douce', met: [2.8, 3.8, 5] },
  autre: { nom: 'Autre sport', emoji: '🤸', famille: 'douce', met: [4, 6, 8] },
};
export const INTENSITES = ['Légère', 'Modérée', 'Intense'];

/** Métabolisme de base, formule de Mifflin-St Jeor. Sexe non précisé : moyenne des deux. */
export function metabolismeBase({ sexe, poids, taille, age }) {
  const c = sexe === 'homme' ? 5 : sexe === 'femme' ? -161 : -78;
  return 10 * poids + 6.25 * taille - 5 * age + c;
}

export const imc = ({ poids, taille }) => poids / (taille / 100) ** 2;

/** Dépense de la séance au-delà du repos (le repos est déjà dans le métabolisme). */
export function kcalSport(seance, poids) {
  const s = SPORTS[seance.type];
  if (!s) return 0;
  return (s.met[seance.intensite] - 1) * poids * (seance.duree / 60);
}

/** Ajustement d'énergie réellement appliqué : pas de déficit chez un mineur ou en cas de maigreur. */
export function ajustement(profil) {
  const e = OBJECTIFS[profil.objectif].energie;
  if (e < 0 && profil.age < 18) return { valeur: 0, motif: 'Pas de déficit calorique avant 18 ans sans suivi par un professionnel de santé.' };
  if (e < 0 && imc(profil) < 18.5) return { valeur: 0, motif: 'Ton poids est déjà bas pour ta taille : aucun déficit n’est appliqué.' };
  return { valeur: e, motif: null };
}

export function besoins(profil, seances = []) {
  const mb = metabolismeBase(profil);
  const repos = mb * ACTIVITES[profil.activite].facteur;
  const sport = seances.reduce((t, s) => t + kcalSport(s, profil.poids), 0);
  const aj = ajustement(profil);
  // Correction acceptée d'après la tendance du poids. Jamais à la baisse quand un déficit est exclu.
  const corr = aj.motif || profil.age < 18 || imc(profil) < 18.5 ? Math.max(0, profil.ajust || 0) : profil.ajust || 0;
  // L'objectif s'applique à la base ; l'énergie du sport est rendue en entier.
  const plancher = Math.max(mb, profil.sexe === 'homme' ? 1500 : 1200);
  const base = Math.max(repos * (1 + aj.valeur) + corr, plancher);
  const kcal = Math.round((base + sport) / 10) * 10;

  // Poids de référence plafonné, pour ne pas gonfler les protéines en cas de surpoids.
  const ref = Math.min(profil.poids, 27 * (profil.taille / 100) ** 2);
  const parKg = Math.max(OBJECTIFS[profil.objectif].prot, ...seances.map((s) => (SPORTS[s.type].famille === 'force' ? 1.6 : SPORTS[s.type].famille === 'endurance' && s.duree >= 60 ? 1.5 : 0)));
  const prot = Math.round(ref * parKg);
  const lip = Math.round(Math.max(0.8 * ref, (base * 0.28 + sport * 0.15) / 9));
  const gluc = Math.max(0, Math.round((kcal - prot * 4 - lip * 9) / 4));
  const sueur = seances.reduce((t, s) => t + s.duree / 60 * [0.4, 0.6, 0.8][s.intensite], 0);
  const eau = Math.round((profil.poids * 0.03 + sueur) * 10) / 10;
  return { kcal, prot, gluc, lip, eau, sport: Math.round(sport), base: Math.round(base), motif: aj.motif };
}
