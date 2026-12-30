// Rappels à venir. Textes volontairement neutres : ils passent par un serveur, tes données non.
import { evenements, minutes, tempsLibres } from './agenda.js';
import { listeCourses } from './courses.js';
import { ajouterJours, cleDate, jourSemaine } from './dates.js';
import { CRENEAUX, RECETTE, creneauxDuJour } from './planning.js';
import { comptees } from './sport.js';
import { prevus, prisesDe, suiviDu } from './suivi.js';

// Du plus important au moins important : au-delà du maximum, ce sont les derniers qui sautent.
export const RAPPELS = {
  sport: ['Entraînements', 'Une heure avant la séance'],
  complements: ['Compléments', 'À l’heure notée pour chacun'],
  preparation: ['Préparation', 'Avant un plat prévu, ou la veille s’il est à emporter'],
  repas: ['Repas', 'À l’heure de chaque repas, s’il n’est pas noté'],
  sommeil: ['Sommeil', '45 minutes avant ton heure de coucher'],
  courses: ['Courses', 'S’il reste des articles à acheter'],
  objectifs: ['Objectifs', 'Le lundi, quand le bilan est prêt'],
  eau: ['Hydratation', 'Trois fois par jour'],
};
export const MAX_PAR_JOUR = 8;
export const HEURES_RAPPELS = { pdj: 'Petit-déjeuner', dej: 'Déjeuner', collation: 'Collation', diner: 'Dîner', courses: 'Courses', coucher: 'Coucher' };
export const rappelsVides = () => ({ types: [], heures: { pdj: '08:00', dej: '12:30', collation: '16:30', diner: '20:00', courses: '17:30', coucher: '22:45' } });

/** Rappels des prochains jours : [{ at: instant en ms, type, t: titre, c: texte }]. */
export function planRappels(etat, maintenant = new Date(), nbJours = 7) {
  const { types, heures } = etat.rappels, auj = cleDate(maintenant), oui = (t) => types.includes(t), res = [];
  if (!etat.profil || !types.length) return res;
  for (let i = 0; i < nbJours; i++) {
    const cle = ajouterJours(auj, i), l = [], occ = evenements(etat, cle).map((e) => [minutes(e.debut), minutes(e.fin)]);
    // Ce qui peut attendre passe après le cours ou la réunion en cours.
    const apres = (m) => { for (const [de, a] of occ) if (m >= de && m < a) m = a + 5; return m; };
    const mettre = (type, m, t, c) => { if (m >= 0 && m < 1440) l.push({ type, m, t, c }); };
    const sport = comptees(etat, cle, auj), repas = etat.jours[cle]?.repas || [], suivi = suiviDu(etat, cle);
    if (oui('sport')) for (const s of sport) if (s.statut === 'prevue') mettre('sport', minutes(s.heure) - 60, 'Séance dans une heure', 'Pense à ton sac, à ton eau et à une collation.');
    if (oui('complements')) {
      const parHeure = new Set(prevus(etat, cle).filter((c) => c.heure && !prisesDe(etat, cle, c.id).length).map((c) => c.heure));
      for (const h of parHeure) mettre('complements', minutes(h), 'Tes compléments', 'C’est l’heure prévue.');
    }
    if (oui('preparation')) {
      for (const r of repas) {
        const temps = r.recette && RECETTE[r.recette].temps;
        if (!r.mange && temps >= 15 && !tempsLibres(etat, cle, auj)[r.creneau]?.emporter) mettre('preparation', minutes(heures[r.creneau]) - temps - 5, `${CRENEAUX[r.creneau].nom} à préparer`, `Compte ${temps} minutes.`);
      }
      if (tempsLibres(etat, ajouterJours(cle, 1), auj).dej?.emporter) mettre('preparation', apres(20 * 60 + 30), 'Le déjeuner de demain', 'Demain midi tu ne pourras pas cuisiner : prépare-le ce soir.');
    }
    if (oui('repas')) {
      for (const c of creneauxDuJour(etat.profil, { sport })) if (!repas.some((r) => r.creneau === c && r.mange)) mettre('repas', minutes(heures[c]), CRENEAUX[c].nom, 'C’est l’heure. Note-le une fois mangé.');
    }
    if (oui('sommeil')) mettre('sommeil', (minutes(heures.coucher) - 45 + 1440) % 1440, 'Bientôt l’heure de dormir', 'Lève le pied, la nuit fait partie de la récupération.');
    if (oui('courses') && i === 0 && listeCourses(etat, auj).lignes.some((x) => !x.placard && !x.coche)) mettre('courses', apres(minutes(heures.courses)), 'Tes courses', 'Il reste des articles à acheter pour tes repas.');
    if (oui('objectifs') && jourSemaine(cle) === 1) mettre('objectifs', apres(9 * 60), 'Ton bilan de la semaine', 'Regarde où tu en es et ce que tu peux ajuster.');
    if (oui('eau') && !(suivi.eau >= (suivi.but || 2000))) for (const m of [660, 900, 1080]) mettre('eau', apres(m), 'Pense à boire', 'Un verre d’eau maintenant ?');
    const rang = Object.keys(RAPPELS), gardes = [];
    for (const r of l.sort((x, y) => rang.indexOf(x.type) - rang.indexOf(y.type) || x.m - y.m)) {
      const colle = gardes.some((g) => (r.type === 'eau' ? Math.abs(g.m - r.m) < 20 : g.m === r.m && g.t === r.t));
      if (gardes.length < MAX_PAR_JOUR && !colle) gardes.push(r);
    }
    const [a, mo, j] = cle.split('-').map(Number);
    for (const { m, ...r } of gardes) { const at = new Date(a, mo - 1, j, Math.floor(m / 60), m % 60).getTime(); if (at > maintenant.getTime()) res.push({ at, ...r }); }
  }
  return res.sort((x, y) => x.at - y.at);
}
