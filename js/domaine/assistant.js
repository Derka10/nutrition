// Prépare les demandes à partager avec une appli d'IA, et relit l'estimation d'une photo.
// L'app n'envoie rien elle-même : l'utilisateur choisit les données et les partage.
import { ALIMENTS, ALLERGENES } from '../data/aliments.js';
import { ACTIVITES, INTENSITES, OBJECTIFS, SPORTS, besoins } from './besoins.js';
import { evenements } from './agenda.js';
import { chercherAliments, disponible, sansAccent } from './courses.js';
import { REGIMES, additionner, apports } from './cuisine.js';
import { ajouterJours } from './dates.js';
import { CRENEAUX } from './planning.js';
import { comptees } from './sport.js';
import { FORME, dureeNuit, mesures, suiviDu, texteDuree } from './suivi.js';
import { pente } from './tendance.js';

export const DONNEES = { profil: 'Profil et objectif', repas: 'Repas', sport: 'Sport', agenda: 'Agenda', stock: 'Stock', suivi: 'Sommeil, eau et forme', poids: 'Poids' };
/** Données utiles par défaut selon la question. */
export const QUESTIONS = [
  ['Que puis-je manger avant mon entraînement ?', ['profil', 'repas', 'sport', 'stock']],
  ['Je n’ai pas suivi mon programme aujourd’hui, comment adapter la suite ?', ['profil', 'repas', 'sport']],
  ['Pourquoi mon poids stagne-t-il depuis plusieurs semaines ?', ['profil', 'repas', 'sport', 'suivi', 'poids']],
  ['Que dois-je préparer pour demain ?', ['profil', 'repas', 'sport', 'agenda', 'stock']],
  ['Comment adapter mon alimentation à ma prochaine séance ?', ['profil', 'repas', 'sport']],
];

const n = (x) => Math.round(x);
const macros = (t) => `${n(t.kcal)} kcal, ${n(t.prot)} g protéines, ${n(t.gluc)} g glucides, ${n(t.lip)} g lipides`;

const PARTIES = {
  profil(etat) {
    const p = etat.profil, b = besoins(p);
    return [`${p.age} ans, ${p.taille} cm, ${p.poids} kg${p.sexe === 'nc' ? '' : `, ${p.sexe}`}. Objectif : ${OBJECTIFS[p.objectif].nom}. Journées : ${ACTIVITES[p.activite].nom.toLowerCase()}.`,
      `Alimentation : ${REGIMES[p.regime].nom}. Allergies : ${p.allergies.map((a) => ALLERGENES[a]).join(', ') || 'aucune indiquée'}. N’aime pas : ${p.refuses.map((a) => ALIMENTS[a].nom).join(', ') || 'rien d’indiqué'}.`,
      `Besoin estimé un jour de repos : ${macros(b)}.${b.motif ? ` ${b.motif}` : ''}`];
  },
  repas(etat, auj) {
    const l = [];
    for (let i = -6; i <= 1; i++) {
      const cle = ajouterJours(auj, i), r = etat.jours[cle]?.repas || [];
      if (!r.length) continue;
      const manges = r.filter((x) => x.mange), b = besoins(etat.profil, comptees(etat, cle, auj));
      if (i < 0) { if (manges.length) l.push(`${cle} : ${manges.length} repas notés, ${macros(additionner(manges.map((x) => apports(x.items))))} (objectif ${b.kcal} kcal).`); continue; }
      l.push(`${i ? 'Demain' : 'Aujourd’hui'}, objectif ${macros(b)} :`, ...r.map((x) => `  - ${CRENEAUX[x.creneau].nom}, ${x.mange ? 'mangé' : 'prévu'} : ${x.nom} (${macros(apports(x.items))})`));
    }
    return l.length ? l : ['Aucun repas noté cette semaine.'];
  },
  sport(etat, auj) {
    const l = [];
    for (let i = -7; i <= 3; i++) for (const s of comptees(etat, ajouterJours(auj, i), auj)) l.push(`${ajouterJours(auj, i)} à ${s.heure} : ${s.nom || SPORTS[s.type].nom}, ${s.duree} min, intensité ${INTENSITES[s.intensite].toLowerCase()}, ${s.statut === 'faite' ? 'faite' : 'prévue'}.`);
    return l.length ? l : ['Aucune séance notée.'];
  },
  agenda(etat, auj) {
    // Les titres restent sur l'appareil : seules les heures occupées servent ici.
    const l = [0, 1].flatMap((i) => evenements(etat, ajouterJours(auj, i)).map((e) => `${i ? 'Demain' : 'Aujourd’hui'}, occupé de ${e.debut} à ${e.fin}.`));
    return l.length ? l : ['Rien de prévu aujourd’hui ni demain.'];
  },
  stock(etat, auj) {
    const d = [...disponible(etat, auj)].map(([a, g]) => `${ALIMENTS[a].nom} (${n(g)} ${ALIMENTS[a].ml ? 'ml' : 'g'})`);
    return [d.length ? `${d.join(', ')}.` : 'Stock non renseigné.'];
  },
  suivi(etat, auj) {
    const l = [];
    for (let i = -6; i <= 0; i++) {
      const cle = ajouterJours(auj, i), s = suiviDu(etat, cle), x = [];
      if (s.nuit) x.push(`nuit ${texteDuree(dureeNuit(s.nuit))}`);
      if (s.eau) x.push(`eau ${(s.eau / 1000).toFixed(1)} l`);
      if (s.forme) x.push(...Object.entries(FORME).filter(([k]) => s.forme[k]).map(([k, [t, v]]) => `${t.toLowerCase()} ${v[s.forme[k] - 1].toLowerCase()}`));
      if (x.length) l.push(`${cle} : ${x.join(', ')}.`);
    }
    return l.length ? l : ['Rien de noté cette semaine.'];
  },
  poids(etat, auj) {
    const l = mesures(etat, 'poids').slice(-10), t = pente(etat, auj);
    return l.length ? [`${l.map((p) => `${p.cle} : ${p.v} kg`).join(' ; ')}.`, ...(t ? [`Tendance calculée : ${t.parSemaine.toFixed(2)} kg par semaine.`] : [])] : ['Aucune pesée.'];
  },
};

/** Demande complète : règles, données choisies, question. */
export function demande(etat, question, choix, auj) {
  const blocs = Object.keys(DONNEES).filter((k) => choix.includes(k)).map((k) => `## ${DONNEES[k]}\n${PARTIES[k](etat, auj).join('\n')}`);
  // Une allergie compte même si le profil n'est pas partagé : sans elle, la réponse pourrait être dangereuse.
  const al = etat.profil.allergies.map((a) => ALLERGENES[a].toLowerCase());
  return `Tu m’aides sur la nutrition et le sport. Réponds en français, simplement et brièvement.

Règles :
- Appuie-toi sur les données ci-dessous et explique ton raisonnement. S’il te manque une information, dis-le.
- Distingue ce qui est noté de ce que tu estimes. N’invente pas de valeurs nutritionnelles.
- Pas de diagnostic médical. Pour un problème de santé, oriente-moi vers un professionnel.
- Propose, sans imposer de gros changement.${al.length ? `\n- Allergies à respecter absolument : ${al.join(', ')}.` : ''}

Date : ${auj}. Les calories et macros viennent d’une application qui utilise la table Ciqual ; les besoins sont estimés.
${blocs.length ? `\n${blocs.join('\n\n')}\n` : ''}
## Ma question
${question.trim()}`;
}

/** Demande d'analyse d'une photo d'assiette. Les valeurs nutritionnelles seront recalculées par l'app. */
export function demandePhoto() {
  const noms = Object.values(ALIMENTS).filter((a) => !a.produit).map((a) => a.nom).sort((a, b) => a.localeCompare(b, 'fr'));
  return `Regarde la photo de mon assiette et estime les aliments et leurs quantités.

Réponds uniquement avec ce JSON, sans autre texte :
{"nom": "nom court du plat", "aliments": [{"nom": "...", "grammes": 0}], "doutes": "ce que tu ne vois pas bien, en une phrase"}

Règles :
- Utilise de préférence ces noms, à l’identique : ${noms.join(' ; ')}.
- Si un aliment n’est pas dans cette liste, écris son nom courant.
- Grammes : poids CRU pour le riz, les pâtes, les autres féculents, les viandes et les poissons. Convertis depuis le poids cuit que tu vois. Poids tel que servi pour le reste.
- Compte l’huile ou la sauce si elle se voit. N’indique pas de calories.
- Si la photo ne montre pas de nourriture, renvoie une liste vide.`;
}

/** Lit la réponse collée. { nom, items: [{ a, g }], inconnus: [{ nom, g }], doutes }, ou null si elle est illisible. */
export function lireEstimation(texte) {
  const de = texte.indexOf('{'), a = texte.lastIndexOf('}');
  if (de < 0 || a < de) return null;
  let o;
  // Certains claviers et applis changent les guillemets en les copiant.
  try { o = JSON.parse(texte.slice(de, a + 1)); } catch { try { o = JSON.parse(texte.slice(de, a + 1).replace(/[“”«»]/g, '"').replace(/\u00a0/g, ' ')); } catch { return null; } }
  if (!o || !Array.isArray(o.aliments)) return null;
  const exact = new Map(Object.values(ALIMENTS).filter((x) => !x.produit).map((x) => [sansAccent(x.nom), x.id]));
  const items = [], inconnus = [];
  for (const x of o.aliments.slice(0, 30)) {
    const nom = typeof x?.nom === 'string' ? x.nom.trim().slice(0, 60) : '', g = Math.round(Number(x?.grammes));
    if (!nom || !(g >= 1 && g <= 3000)) continue;
    const trouve = exact.get(sansAccent(nom)) || chercherAliments(nom, 1).find((y) => !y.produit)?.id;
    const deja = trouve && items.find((i) => i.a === trouve);
    if (deja) deja.g += g; else if (trouve) items.push({ a: trouve, g }); else inconnus.push({ nom, g });
  }
  return { nom: typeof o.nom === 'string' ? o.nom.trim().slice(0, 60) : '', items, inconnus, doutes: typeof o.doutes === 'string' ? o.doutes.trim().slice(0, 300) : '' };
}
