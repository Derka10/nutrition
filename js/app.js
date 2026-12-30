import { ALIMENTS, ALLERGENES } from './data/aliments.js';
import { ACTIVITES, OBJECTIFS, besoins } from './domaine/besoins.js';
import { REGIMES, additionner, allergenes, apports, arrondir, compatible, cout, coutComplet, famille, mesurePratique, mesurePrecise } from './domaine/cuisine.js';
import { CATALOGUE, CRENEAUX, ORDRE, RECETTE, aEmporter, candidats, cibles, composer, creneauxDuJour, nouvelId, raisons, repasDepuis, tempsPour, trier } from './domaine/planning.js';
import { codeValide, normaliser } from './domaine/codebarres.js';
import { chercherProduit, idProduit, incoherent, lireProduit, produitVide, valeursManquantes } from './domaine/produits.js';
import { budgetPour, chercherAliments, deviner, manquants, sansAccent } from './domaine/courses.js';
import { RAYONS } from './data/formats.js';
import { apportsPrises, noterCorps } from './domaine/suivi.js';
import { remplacements } from './domaine/remplacements.js';
import { NOMS_MOIS, deSaison, moisDe, produitsDuMois, saison } from './domaine/saisons.js';
import { comptees, conseils, seancesDuJour } from './domaine/sport.js';
import { demarrerScan, scannerPhoto } from './scanner.js';
import { creerCourses } from './courses.js';
import { creerSport } from './sport.js';
import { creerSuivi } from './suivi.js';
import { tempsLibres } from './domaine/agenda.js';
import { proposition } from './domaine/tendance.js';
import { creerAgenda } from './agenda.js';
import { creerAssistant } from './assistant.js';
import { creerRappels } from './rappels.js';
import { garderServeur } from './serveur.js';
import { ajouterJours, charger, cleDate, ecartJours, effacer, enregistrer, erreursProfil, brancher, etatVide, lireEtat } from './stockage.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (x) => Math.round(x).toLocaleString('fr-FR');
const euros = (x) => x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const nombre = (x) => { const v = String(x).trim().replace(',', '.'); return v === '' ? NaN : Number(v); };

let etat = charger();
const ui = {
  onglet: 'accueil', plats: 'idees', decalage: 0, jourJournal: 0, journal: 'repas', biblio: 'recettes', edition: !etat.profil, refuses: [],
  idee: { creneau: null, cat: '', page: 0 },
  filtres: { q: '', temps: '', type: '', cat: '', cuisine: '', objectif: '', budget: '', diff: '', saison: '', favoris: false },
};
let feuille = null; // fonction qui rend la feuille ouverte

const CATEGORIES = { express: 'Express', rapide: 'Rapide', classique: 'Classique', elaboree: 'Élaborée', 'meal-prep': 'À l’avance', transportable: 'À emporter', 'sans-cuisson': 'Sans cuisson' };
const BUDGETS = { eco: 'Économique', moyen: 'Intermédiaire', eleve: 'Élevé' };
const DIFFICULTES = { 1: 'Facile', 2: 'Intermédiaire', 3: 'Avancée' };
const TYPES = { pdj: 'Petit-déjeuner', dej: 'Déjeuner', diner: 'Dîner', collation: 'Collation' };
const TEMPS = [5, 10, 15, 30, 45, 60];

// ---------- Données du jour ----------
// Le journal remonte dans le passé ; les autres onglets vont d'aujourd'hui à demain.
const cleActive = () => ajouterJours(cleDate(), ui.onglet === 'journal' ? ui.jourJournal : ['sport', 'courses', 'agenda', 'assistant', 'profil'].includes(ui.onglet) ? 0 : ui.decalage);
const jourVide = () => ({ sport: [], temps: {}, repas: [] });
/** Jour à lire : `sport` contient les séances qui comptent, récurrentes comprises. Pour écrire, passer par jourEcrit. */
const jour = (cle = cleActive()) => ({ ...(etat.jours[cle] || jourVide()), sport: comptees(etat, cle, cleDate()), extra: apportsPrises(etat, cle), libre: tempsLibres(etat, cle, cleDate()) });
const jourEcrit = (cle = cleActive()) => (etat.jours[cle] ||= jourVide());

function recents(cle) {
  const m = new Map();
  for (const [k, j] of Object.entries(etat.jours)) {
    const e = Math.abs(ecartJours(k, cle));
    if (e === 0 || e > 7) continue;
    for (const r of j.repas) if (r.recette) m.set(r.recette, Math.min(e, m.get(r.recette) ?? 99));
  }
  return m;
}

const bilan = (repas) => additionner(repas.map((r) => apports(r.items)));
/** Objectif d'un jour. Un jour passé garde celui qu'il avait, même si le profil a changé. */
function objectifDu(cle) {
  const j = jour(cle);
  return cle < cleDate() && j.cible ? j.cible : besoins(etat.profil, j.sport);
}

/** `sportChange` : une séance de ce jour a changé, son objectif est à refaire même s'il est passé. */
function sauver(cle = cleActive(), sportChange = false) {
  const j = etat.jours[cle];
  if (etat.profil && j && cle <= cleDate() && j.repas.some((r) => r.mange) && (cle === cleDate() || !j.cible || sportChange)) {
    const { kcal, prot, gluc, lip } = besoins(etat.profil, jour(cle).sport);
    j.cible = { kcal, prot, gluc, lip };
  }
  rappels.synchro();
  try { enregistrer(etat); } catch { dire('Enregistrement impossible : le stockage du téléphone est plein ou bloqué.'); }
}
let minuterie;
function dire(texte) {
  const m = $('#message'), d = $('#feuille');
  // Une feuille ouverte passe devant la page : le message doit être dedans pour se voir.
  (d.open ? d : document.body).append(m);
  m.textContent = texte;
  m.classList.add('visible');
  clearTimeout(minuterie);
  minuterie = setTimeout(() => m.classList.remove('visible'), 3200);
}

// ---------- Rendu ----------
const options = (table, choisi, vide) => (vide === undefined ? '' : `<option value="">${vide}</option>`)
  + Object.entries(table).map(([k, v]) => `<option value="${k}" ${String(k) === String(choisi) ? 'selected' : ''}>${esc(v.nom || v)}</option>`).join('');
const pression = (x) => `aria-pressed="${!!x}"`;

const ICONES = {
  accueil: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  journal: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1zM9 8h6M9 12h6"/>',
  sport: '<path d="M3 9v6M6 6.5v11M18 6.5v11M21 9v6M6 12h12"/>',
  courses: '<path d="M3 4h2.5l2.2 11h9.8l2-8H6.5"/><circle cx="9" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>',
  recettes: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
};

function rendre() {
  const vues = { accueil: vueAccueil, idees: vueIdees, journal: vueJournal, sport: sport.vue, courses: courses.vue, recettes: vueRecettes, profil: vueProfil, agenda: agenda.ecran, assistant: assistant.ecran };
  $('#vue').innerHTML = ui.edition ? vueFormulaire() : vues[ui.onglet]();
  $('#onglets').innerHTML = ui.edition ? '' : [['accueil', 'Accueil'], ['recettes', 'Plats'], ['journal', 'Suivi'], ['sport', 'Sport'], ['courses', 'Courses'], ['profil', 'Profil']]
    .map(([k, nom]) => `<button data-act="${k === 'recettes' ? 'plats' : 'onglet'}" data-v="${k === 'recettes' ? '' : k}" ${ui.onglet === k || (k === 'recettes' && ui.onglet === 'idees') || (k === 'accueil' && ['agenda', 'assistant'].includes(ui.onglet)) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[k]}</svg>${nom}</button>`).join('');
  if (feuille) rendreFeuille();
}
function rendreFeuille() {
  const d = $('#feuille'), haut = d.scrollTop;
  $('#contenu').innerHTML = `<div class="feuille">${feuille()}</div>`;
  const comme = $('[data-chg=produit-comme]');
  if (comme) comme.value = feuille.comme();
  if (!d.open) d.showModal();
  d.scrollTop = haut;
}
let arretScan = null;
function stopScan() { arretScan?.(); arretScan = null; }
function ouvrir(f) { stopScan(); feuille = f; $('#feuille').scrollTop = 0; rendreFeuille(); $('#feuille').scrollTop = 0; }
function fermer() { stopScan(); feuille = null; $('#feuille').close(); }
$('#feuille').addEventListener('close', (e) => { if (!e.target.open) { stopScan(); feuille = null; } });
$('#feuille').addEventListener('click', (e) => { if (e.target === e.currentTarget) fermer(); });

const titreFeuille = (t, sous = '') => `<div class="ligne entre"><div><h2>${esc(t)}</h2>${sous ? `<p class="petit">${sous}</p>` : ''}</div><button class="rond" data-act="fermer" aria-label="Fermer">✕</button></div>`;
const dateLongue = (cle) => { const [a, m, j] = cle.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
const choixJour = () => `<div class="segments">${['Aujourd’hui', 'Demain'].map((t, i) => `<button data-act="decalage" data-v="${i}" ${pression(ui.decalage === i)}>${t}</button>`).join('')}</div>`;

function lignePlat({ act, id, emoji, nom, sous, plus = '' }) {
  return `<button class="plat" data-act="${act}" data-id="${id}" ${plus}><span class="vignette" aria-hidden="true">${emoji}</span><span><strong>${esc(nom)}</strong><span class="petit nb">${sous}</span></span></button>`;
}
const resume = (n) => `${n0(n.kcal)} kcal · ${n0(n.prot)} g de protéines`;
const quatre = (n) => `<div class="quatre nb">${[['kcal', 'kcal', ''], ['prot', 'protéines', ' g'], ['gluc', 'glucides', ' g'], ['lip', 'lipides', ' g']].map(([k, t, u]) => `<div><b>${n0(n[k])}${u}</b><span class="petit">${t}</span></div>`).join('')}</div>`;

function ligneRepas(r, cochable) {
  const rec = r.recette && RECETTE[r.recette];
  const sous = `${resume(apports(r.items))}${r.mange ? ' · mangé' : `${rec ? ` · ${rec.temps} min` : ''}${r.garde && rec ? ' · gardé' : ''}`}`;
  return `<div class="ligne">${lignePlat({ act: 'repas', id: r.id, emoji: rec ? rec.emoji : '🍽️', nom: r.nom, sous })}${cochable ? `<button class="coche" data-act="cocher" data-id="${r.id}" ${pression(r.mange)} aria-label="${esc(r.nom)} : mangé">✓</button>` : ''}</div>`;
}

/** Anneau et macros. Dès qu'un repas est mangé, le plein montre le mangé et le pâle ce qui reste prévu. */
function carteApports(repas, b, bas = '', extra = null) {
  const plus = extra?.kcal ? [extra] : [], total = (l) => additionner([bilan(l), ...plus]);
  const manges = repas.filter((r) => r.mange), prevu = total(repas);
  const mange = manges.length > 0 || ui.onglet === 'journal', t = mange ? total(manges) : prevu;
  const tour = 2 * Math.PI * 52, pc = (x, k) => Math.min(x[k] / (b[k] || 1), 1);
  const arc = (classe, part) => (part > 0 ? `<circle class="${classe}" cx="62" cy="62" r="52" stroke-dasharray="${tour}" stroke-dashoffset="${tour * (1 - part)}"/>` : '');
  const macro = (nom, k) => `<div class="macro nb"><div class="ligne entre"><span>${nom}</span><span><b>${n0(t[k])}</b> / ${n0(b[k])} g</span></div><div class="jauge" style="--c:var(--${k})"><i class="prevu" style="width:${pc(prevu, k) * 100}%"></i><i style="width:${pc(t, k) * 100}%"></i></div></div>`;
  const reste = repas.length - manges.length;
  return `<section class="carte" aria-label="${mange ? 'Apports mangés' : 'Apports prévus'}">
    <div class="energie">
      <div class="anneau nb"><svg viewBox="0 0 124 124" aria-hidden="true"><circle cx="62" cy="62" r="52"/>${mange ? arc('prevu', pc(prevu, 'kcal')) : ''}${arc('plein', pc(t, 'kcal'))}</svg><div><b>${n0(t.kcal)}</b><span>kcal ${mange ? 'mangées' : 'prévues'}</span><span>sur ${n0(b.kcal)}</span></div></div>
      <div class="macros">${macro('Protéines', 'prot')}${macro('Glucides', 'gluc')}${macro('Lipides', 'lip')}</div>
    </div>
    ${mange && reste ? `<p class="petit nb">Avec ${reste > 1 ? `les ${reste} repas encore prévus` : 'le repas encore prévu'} : ${resume(prevu)}.</p>` : ''}
    ${plus.length ? `<p class="petit nb">Dont ${resume(extra)} par tes compléments.</p>` : ''}
    ${bas ? `<p class="petit">${bas}</p>` : ''}
  </section>`;
}

// ---------- Accueil ----------
function vueAccueil() {
  const cle = cleActive(), j = jour(cle), b = besoins(etat.profil, j.sport);
  const t = additionner([bilan(j.repas), j.extra]), seances = seancesDuJour(etat, cle), conseil = conseils(etat.profil, j.sport, jour(ajouterJours(cle, -1)).sport);
  const creneaux = ORDRE.filter((c) => creneauxDuJour(etat.profil, j).includes(c) || j.repas.some((r) => r.creneau === c));
  const complet = creneauxDuJour(etat.profil, j).every((c) => j.repas.some((r) => r.creneau === c));
  const ecart = (t.kcal - b.kcal) / b.kcal;
  const conflit = j.repas.some((r) => !compatible(r.items, etat.profil));
  let note = '';
  if (conflit) note = 'Un repas prévu contient un aliment que ton profil exclut.';
  else if (complet && Math.abs(ecart) > 0.08) note = `Tes repas sont ${n0(Math.abs(t.kcal - b.kcal))} kcal ${ecart > 0 ? 'au-dessus' : 'en dessous'} de ton objectif du jour.`;
  else if (complet && t.prot < b.prot * 0.85) note = `Il manque environ ${n0(b.prot - t.prot)} g de protéines pour atteindre ton repère du jour.`;
  return `
  <header class="entete"><p class="petit">${dateLongue(cle)}</p><h1>Au menu</h1></header>
  <div class="deux"><button class="btn second court" data-act="aller" data-v="agenda">📅 Agenda</button><button class="btn second court" data-act="aller" data-v="assistant">💬 Assistant</button></div>
  ${choixJour()}
  ${carteApports(j.repas, b, `${b.sport ? `Dont ${n0(b.sport)} kcal pour ton sport. ` : ''}Repère d’eau : ${b.eau.toLocaleString('fr-FR')} l. Ce sont des estimations.`, j.extra)}
  <section class="carte">
    <div class="ligne entre"><h2>Sport et temps</h2><button class="lien" data-act="journee">Modifier</button></div>
    ${seances.length ? `<div class="liste">${seances.map((s) => sport.ligneSeance(cle, s)).join('')}</div>` : '<p>Repos, aucune séance prévue.</p>'}
    ${conseil.length ? `<details><summary class="petit">Manger autour du sport</summary><ul class="conseils petit">${conseil.map((c) => `<li>${c}</li>`).join('')}<li>Repères généraux, pas un avis médical.</li></ul></details>` : ''}
    ${ui.decalage === 0 && sport.prochaine() ? `<p class="petit">${sport.prochaine()}</p>` : ''}
    ${ui.decalage === 0 && sport.aConfirmer() ? `<button class="lien" style="text-align:left" data-act="onglet" data-v="sport">${sport.aConfirmer()} séance${sport.aConfirmer() > 1 ? 's' : ''} à confirmer</button>` : ''}
  </section>
  ${agenda.accueil(cle)}
  ${ui.decalage === 0 ? courses.note() + courses.noteRestes() + suivi.accueil() : ''}
  ${ui.decalage === 0 && proposition(etat, cleDate()).etat === 'proposer' ? '<div class="note">Ton poids n’évolue pas comme prévu. L’app te propose un ajustement.<button class="lien" data-act="onglet" data-v="profil">Voir la proposition</button></div>' : ''}
  ${note ? `<div class="note" role="status">${note}<button class="lien" data-act="composer" data-v="1">Réadapter les plats</button></div>` : ''}
  <section class="carte">
    <h2>Repas</h2>
    <div class="liste">${creneaux.map((c) => {
    const repas = j.repas.filter((r) => r.creneau === c);
    return `<div class="liste"><p class="petit">${CRENEAUX[c].nom}</p>${repas.map((r) => ligneRepas(r, ui.decalage === 0)).join('') || `<button class="lien" style="text-align:left" data-act="idee-creneau" data-v="${c}">Choisir un plat</button>`}</div>`;
  }).join('')}</div>
    <button class="btn" data-act="composer" data-v="1">${j.repas.length ? 'Proposer d’autres plats' : 'Composer cette journée'}</button>
    ${ui.decalage === 0 ? '<button class="btn second" data-act="composer" data-v="2">Composer aujourd’hui et demain</button>' : ''}
    <button class="lien" data-act="ajout">Ajouter un autre repas</button>
    ${j.repas.some((r) => !r.mange) ? '<button class="lien" data-act="courses-voir" data-v="liste">Voir la liste de courses</button>' : ''}
  </section>`;
}

function composerJours(nb) {
  const cles = Array.from({ length: nb }, (_, i) => ajouterJours(cleActive(), i));
  const jours = cles.map((c) => ({ ...jour(c), mois: moisDe(c) }));
  // Les plats affichés comptent comme récents : redemander donne autre chose.
  const r = recents(cles[0]);
  for (const c of cles) r.delete(c);
  for (const j of jours) for (const x of j.repas) if (x.recette && !x.garde && !x.mange) r.set(x.recette, 1);
  const { repas, manques } = composer(etat.profil, jours, { recents: r, favoris: etat.favoris, stock: courses.stock(), gaspi: courses.gaspi((c, x) => cles.includes(c) && x.recette && !x.garde && !x.mange), budgetJour: budgetPour(etat.budget, 'jour') });
  cles.forEach((c, i) => { jourEcrit(c).repas = repas[i]; });
  sauver();
  rendre();
  dire(manques.length ? `Aucun plat ne convient pour : ${[...new Set(manques.map((m) => CRENEAUX[m.creneau].nom.toLowerCase()))].join(', ')}. Donne-toi plus de temps ou allège tes restrictions.` : nb === 2 ? 'Deux journées composées' : 'Journée composée');
}

// ---------- Sport et temps du jour ----------
function feuilleJournee() {
  const cle = cleActive(), j = jour(cle), l = seancesDuJour(etat, cle);
  return `${titreFeuille('Sport et temps', dateLongue(cle))}
  <section class="carte"><h3>Séances</h3>
    ${l.length ? `<div class="liste">${l.map((s) => sport.ligneSeance(cle, s)).join('')}</div>` : '<p class="petit">Aucune séance ce jour-là.</p>'}
    <button class="btn second" data-act="seance-neuve" data-v="${cle}">Ajouter une séance</button></section>
  <section class="carte"><h3>Temps pour cuisiner</h3>
    ${creneauxDuJour(etat.profil, j).map((c) => `<label class="ligne entre"><span>${CRENEAUX[c].nom}</span><select class="saisie" style="width:150px" data-chg="temps-jour" data-v="${c}">${choixTemps(j.temps[c] ?? etat.profil.temps[c])}</select></label>`).join('')}
    ${creneauxDuJour(etat.profil, j).map((c) => { const t = tempsPour(etat.profil, j, c), nom = CRENEAUX[c].nom; return aEmporter(j, c) ? `<p class="petit">${nom} : ton agenda ne laisse pas le temps de cuisiner, l’app cherche un plat à emporter.</p>` : t < (j.temps[c] ?? etat.profil.temps[c]) ? `<p class="petit">${nom} : ${t} minutes au plus, à cause de ${j.libre[c] && j.temps[c] === undefined && j.libre[c].temps <= t ? 'ton agenda' : 'ta séance qui finit tard'}.</p>` : ''; }).join('')}
  </section>
  <button class="btn" data-act="composer" data-v="1">Composer avec ces réglages</button>`;
}
const choixTemps = (v) => TEMPS.map((t) => `<option value="${t === 60 ? 240 : t}" ${(t === 60 ? 240 : t) === v ? 'selected' : ''}>${t === 60 ? '60 min et plus' : `${t} min`}</option>`).join('');

// ---------- Idées ----------
function listeIdees() {
  const j = jour(), c = ui.idee.creneau;
  const fixes = j.repas.filter((r) => r.creneau !== c);
  const cible = cibles(etat.profil, j, fixes)[c];
  if (!cible) return { liste: [], cible: null, fixes };
  const actuels = new Set(j.repas.map((r) => r.recette));
  const cat = ui.idee.cat;
  // Une catégorie choisie exprès passe avant le temps habituel.
  const liste = candidats(etat.profil, c, { cible, jour: j, recents: recents(cleActive()), favoris: etat.favoris, stock: courses.stock(), gaspi: courses.gaspi((k, x) => k === cleActive() && x.creneau === c && x.recette && !x.mange), mois: moisDe(cleActive()), evites: actuels, filtre: cat === 'saison' ? (r) => deSaison(r.items, moisDe(cleActive())) : cat && !['stock', 'restes'].includes(cat) ? (r) => r.cats.includes(cat) : null });
  if (cat === 'restes') return { liste: liste.filter((x) => x.restes).sort((a, b) => b.restes.length - a.restes.length || b.note - a.note), cible, fixes };
  if (cat === 'stock') {
    const dispo = courses.stock()?.dispo || new Map();
    // Les plats qui finissent un produit urgent d'abord, puis ceux où il manque le moins de choses.
    const l = liste.map((c) => ({ ...c, manque: manquants(c.items, dispo) })).filter((c) => c.items.some((i) => dispo.has(i.a)) && (c.manque.length <= 2 || c.urgents.length));
    return { liste: l.sort((a, b) => b.urgents.length - a.urgents.length || a.manque.length - b.manque.length || b.note - a.note), cible, fixes };
  }
  return { liste, cible, fixes };
}
/** Ouvre les idées sur le repas où le plus de plats finissent un produit à utiliser. */
function ouvrirIdees(cat, decalage) {
  ui.decalage = decalage; ui.plats = ui.onglet = 'idees';
  let mieux = null;
  for (const creneau of creneauxDuJour(etat.profil, jour())) {
    ui.idee = { creneau, cat, page: 0 };
    const l = listeIdees().liste, note = l.filter((c) => c.urgents.length || c.restes).length * 100 + l.length;
    if (!mieux || note > mieux.note) mieux = { note, creneau };
  }
  ui.idee.creneau = mieux.creneau;
  rendre(); scrollTo(0, 0);
}
function vueIdees() {
  const j = jour(), dispo = creneauxDuJour(etat.profil, j);
  if (!dispo.includes(ui.idee.creneau)) {
    const h = new Date().getHours();
    const voulu = ui.decalage ? 'pdj' : h < 10 ? 'pdj' : h < 14 ? 'dej' : 'diner';
    ui.idee.creneau = voulu;
  }
  const { liste, cible, fixes } = listeIdees();
  const nb = Math.max(1, Math.ceil(liste.length / 4)), p = ui.idee.page % nb;
  const page = liste.slice(p * 4, p * 4 + 4);
  return `
  <header class="entete"><p class="petit">Selon ton objectif, ton temps et ton sport</p><h1>Des idées de plats</h1></header>
  ${choixBiblio()}
  ${choixJour()}
  <div class="puces defile" role="group" aria-label="Repas">${dispo.map((c) => `<button class="puce" data-act="idee-creneau" data-v="${c}" ${pression(ui.idee.creneau === c)}>${CRENEAUX[c].nom}</button>`).join('')}</div>
  <div class="puces defile" role="group" aria-label="Catégorie"><button class="puce" data-act="idee-cat" data-v="" ${pression(!ui.idee.cat)}>Toutes</button>${etat.stock.length ? `<button class="puce" data-act="idee-cat" data-v="stock" ${pression(ui.idee.cat === 'stock')}>Avec mon stock</button>` : ''}${ui.idee.cat === 'restes' || courses.gaspi().restes.size ? `<button class="puce" data-act="idee-cat" data-v="restes" ${pression(ui.idee.cat === 'restes')}>Finir mes restes</button>` : ''}<button class="puce" data-act="idee-cat" data-v="saison" ${pression(ui.idee.cat === 'saison')}>De saison</button>${Object.entries(CATEGORIES).map(([k, v]) => `<button class="puce" data-act="idee-cat" data-v="${k}" ${pression(ui.idee.cat === k)}>${v}</button>`).join('')}</div>
  <section class="carte">
    ${cible ? `<p class="petit nb">Environ ${n0(cible.kcal)} kcal, en ${cible.temps >= 240 ? '60 min et plus' : `${cible.temps} min maximum`}${cible.emporter ? '. À préparer d’avance : ton agenda ne laisse pas le temps de cuisiner' : ''}</p>` : ''}
    ${ui.idee.cat === 'saison' ? `<p class="petit">En ${NOMS_MOIS[moisDe(cleActive()) - 1]} : ${produitsDuMois(moisDe(cleActive())).map((x) => x.toLowerCase()).join(', ')}.</p>` : ''}
    <div class="liste">${page.map((c) => lignePlat({ act: 'idee', id: c.recette.id, emoji: c.recette.emoji, nom: c.recette.nom, sous: `${resume(c.n)}<br>${raisons(c, cible, fixes).join(' · ')}${c.manque ? `<br>${c.manque.length ? `Il manque : ${c.manque.map((i) => ALIMENTS[i.a].nom.toLowerCase()).join(', ')}` : 'Tu as tout'}` : ''}` })).join('') || (ui.idee.cat === 'stock' && '<p>Rien à faire avec ton stock seul pour ce repas. Essaie un autre moment de la journée, ou complète avec quelques courses.</p>') || (ui.idee.cat === 'restes' && '<p>Aucun plat ne finit tes restes à ce repas. Essaie un autre moment de la journée.</p>') || '<p>Aucun plat ne correspond. Choisis une autre catégorie, ou donne-toi plus de temps dans « Sport et temps ».</p>'}</div>
    ${liste.length > 4 ? '<button class="btn second" data-act="idee-suite">Voir d’autres idées</button>' : ''}
    ${liste.length ? '<button class="btn" data-act="surprise">Surprends-moi</button>' : ''}
  </section>`;
}
function mettreAuMenu(id, creneau, items) {
  const j = jourEcrit();
  j.repas = trier([...j.repas.filter((r) => r.creneau !== creneau || !r.recette || r.mange), { ...repasDepuis(creneau, { recette: RECETTE[id], items }), garde: true }]);
  sauver();
  fermer();
  rendre();
  dire(`Ajouté : ${CRENEAUX[creneau].nom.toLowerCase()}, ${ui.decalage ? 'demain' : 'aujourd’hui'}`);
}

// ---------- Fiche recette ----------
const listeIngredients = (items, fois = 1) => `<ul class="ingredients">${items.map(({ a, g }) => `<li><span>${esc(ALIMENTS[a].nom)}</span><span class="nb"><b>${mesurePrecise(a, g * fois)}</b><br><span class="petit">${mesurePratique(a, g * fois)}</span></span></li>`).join('')}</ul>`;
const etapes = (r) => `<section class="carte"><h3>Préparation</h3><p class="petit">${r.prep} min de préparation${r.cuisson ? `, ${r.cuisson} min de cuisson` : ', sans cuisson'} · ${DIFFICULTES[r.diff].toLowerCase()}</p><ol class="etapes">${r.etapes.map((e) => `<li>${esc(e)}</li>`).join('')}</ol></section>`;
const infos = (items) => {
  const al = allergenes(items), inconnus = items.map((i) => ALIMENTS[i.a]).filter((a) => a.produit && !a.produit.allConnus);
  return `<p class="petit">Allergènes d’après les ingrédients : ${al.length ? al.map((a) => ALLERGENES[a].toLowerCase()).join(', ') : 'aucun repéré'}.${inconnus.length ? ` Non renseignés pour ${inconnus.map((a) => esc(a.nom)).join(', ')}.` : ''} Vérifie toujours les étiquettes.<br>Coût estimé : ${euros(cout(items))} par portion${coutComplet(items) ? '' : ', sans les produits scannés'}.</p>`;
};

function texteSaison(items) {
  const m = moisDe(cleDate()), { de, hors } = saison(items, m), l = (x) => x.map((a) => ALIMENTS[a].nom.toLowerCase()).join(', ');
  return de.length || hors.length ? `<p class="petit">En ${NOMS_MOIS[m - 1]}${de.length ? `, de saison : ${l(de)}` : ''}${hors.length ? `${de.length ? ' ;' : ','} hors saison : ${l(hors)}` : ''}.</p>` : '';
}
function ficheRecette(id, items, creneau) {
  const r = RECETTE[id];
  let personnes = 1;
  const f = () => {
    const ok = compatible(items, etat.profil);
    return `${titreFeuille(r.nom, `${r.cuisine} · ${r.temps} min`)}
    <div class="ligne"><span class="vignette" aria-hidden="true">${r.emoji}</span><button class="btn second" data-act="favori" data-id="${id}" ${pression(etat.favoris.includes(id))}>${etat.favoris.includes(id) ? '♥ Dans tes favoris' : '♡ Ajouter aux favoris'}</button></div>
    ${ok ? '' : '<div class="note">Cette recette contient un aliment que ton profil exclut.</div>'}
    ${texteSaison(items)}
    <section class="carte">${quatre(apports(items))}<p class="petit">Pour une personne.</p></section>
    <section class="carte"><div class="ligne entre"><h3>Ingrédients</h3><div class="ligne"><button class="rond" data-act="personnes" data-v="-1" aria-label="Une personne de moins">−</button><span class="nb">${personnes} pers.</span><button class="rond" data-act="personnes" data-v="1" aria-label="Une personne de plus">+</button></div></div>${listeIngredients(items, personnes)}${infos(items)}</section>
    ${etapes(r)}
    ${ok ? (creneau ? [creneau] : r.types).map((c) => `<button class="btn" data-act="au-menu" data-id="${id}" data-v="${c}">Mettre au ${CRENEAUX[c].nom.toLowerCase().replace(/^collation$/, 'goûter')}, ${ui.decalage ? 'demain' : 'aujourd’hui'}</button>`).join('') : ''}`;
  };
  f.personnes = (d) => { personnes = Math.min(8, Math.max(1, personnes + d)); };
  f.items = () => items;
  ouvrir(f);
}

// ---------- Repas prévu ----------
const trouverRepas = (id) => jour().repas.find((r) => r.id === id);
const remplacables = (r, i) => remplacements(r.items, i, etat.profil, courses.stock()?.dispo);
function feuilleEchange(id, i) {
  const r = trouverRepas(id), { a, g } = r.items[i], liste = remplacables(r, i), ecart = (x, u) => `${Math.round(x) > 0 ? '+' : Math.round(x) < 0 ? '−' : '±'}${n0(Math.abs(x))} ${u}`;
  const f = () => `${titreFeuille(`Remplacer : ${ALIMENTS[a].nom}`, `${mesurePrecise(a, g)} dans ${esc(r.nom)}`)}
  <section class="carte"><div class="liste">${liste.map((x, k) => `<div class="ligne article"><button class="texte" data-act="echange" data-v="${k}"><strong>${esc(ALIMENTS[x.a].nom)}, ${mesurePrecise(x.a, x.g)}</strong><span class="petit nb">${x.enStock ? 'En stock · ' : ''}${ecart(x.kcal, 'kcal')} · ${ecart(x.prot, 'g de protéines')}${Math.abs(x.prix) >= 0.1 ? ` · ${euros(Math.abs(x.prix))} de ${x.prix > 0 ? 'plus' : 'moins'} environ` : ''}</span></button></div>`).join('')}</div>
    <p class="petit">Quantités calculées pour garder des apports proches. Allergies et préférences respectées.</p></section>
  <button class="btn second" data-act="echange-retour">Garder ${esc(ALIMENTS[a].nom.toLowerCase())}</button>`;
  f.id = id;
  f.choisir = (k) => { r.items[i] = { a: liste[k].a, g: liste[k].g }; r.garde = true; courses.accorder(r); sauver(); rendre(); ficheRepas(id); dire('Ingrédient remplacé, apports recalculés'); };
  ouvrir(f);
}
function ficheRepas(id, modifier = false) {
  let remplacer = false;
  const f = () => {
    const r = trouverRepas(id);
    if (!r) return titreFeuille('Repas supprimé');
    const rec = r.recette && RECETTE[r.recette];
    let autres = '';
    if (remplacer && !r.mange) {
      const j = jour(), fixes = j.repas.filter((x) => x.id !== id);
      const cible = cibles(etat.profil, { ...j }, fixes.filter((x) => x.creneau !== r.creneau))[r.creneau];
      const liste = cible ? candidats(etat.profil, r.creneau, { cible, jour: j, recents: recents(cleActive()), favoris: etat.favoris, stock: courses.stock(), gaspi: courses.gaspi((k, x) => x.id === id), mois: moisDe(cleActive()), evites: new Set(j.repas.map((x) => x.recette)) }).slice(0, 5) : [];
      f.choix = liste;
      autres = `<section class="carte"><h3>Remplacer par</h3><div class="liste">${liste.map((c) => lignePlat({ act: 'remplacer-par', id: c.recette.id, emoji: c.recette.emoji, nom: c.recette.nom, sous: `${resume(c.n)}<br>${raisons(c, cible, fixes).join(' · ')}` })).join('') || '<p>Aucun autre plat ne convient avec ce temps et tes restrictions.</p>'}</div></section>`;
    }
    return `${titreFeuille(r.nom, `${CRENEAUX[r.creneau].nom}${rec ? ` · ${rec.temps} min` : ' · repas libre'}`)}
    <section class="carte">${quatre(apports(r.items))}</section>
    ${cleActive() <= cleDate() ? `<button class="btn ${r.mange ? 'second' : ''}" data-act="cocher" data-id="${r.id}">${r.mange ? 'Finalement, pas mangé' : 'J’ai mangé ce repas'}</button>${r.mange ? '' : '<p class="petit">Tu as mangé autre chose ou une autre quantité ? Corrige les ingrédients avant de valider.</p>'}` : ''}
    <div class="puces">${r.mange ? '' : `<button class="puce" data-act="remplacer" ${pression(remplacer)}>Remplacer</button>${rec ? `<button class="puce" data-act="garder" ${pression(r.garde)}>${r.garde ? 'Gardé' : 'Garder ce plat'}</button>` : ''}`}<button class="puce" data-act="vers-modele">Enregistrer dans mes repas</button><button class="puce" data-act="supprimer-repas">Supprimer</button></div>
    ${autres}
    <section class="carte"><div class="ligne entre"><h3>Ingrédients</h3><button class="lien" data-act="modifier">${modifier ? 'Terminer' : 'Modifier'}</button></div>
      ${modifier ? `<ul class="ingredients">${r.items.map(({ a, g }, i) => `<li><span>${esc(ALIMENTS[a].nom)}${remplacables(r, i).length ? `<br><button class="lien fin" data-act="echanger" data-v="${i}" aria-label="Remplacer ${esc(ALIMENTS[a].nom)}">Remplacer</button>` : ''}</span><span class="ligne"><input type="text" inputmode="numeric" value="${g}" data-chg="quantite" data-v="${i}" aria-label="Quantité de ${esc(ALIMENTS[a].nom)} en ${ALIMENTS[a].ml ? 'ml' : 'g'}">${ALIMENTS[a].ml ? 'ml' : 'g'}<button class="rond" data-act="oter-ingredient" data-v="${i}" aria-label="Retirer ${esc(ALIMENTS[a].nom)}">✕</button></span></li>`).join('')}</ul>
      <label class="champ">Ajouter un ingrédient<select data-chg="ajouter-ingredient">${optionsAliments(true)}</select></label>` : `${listeIngredients(r.items)}${infos(r.items)}`}</section>
    ${rec && RECETTE[r.recette].items.some((x) => !r.items.some((y) => famille(y.a) === x.a)) ? '<p class="petit">Tu as changé des ingrédients : la préparation reste celle de la recette d’origine. Adapte les temps de cuisson.</p>' : ''}
    ${rec ? etapes(rec) : ''}`;
  };
  f.id = id;
  f.basculer = (quoi) => { if (quoi === 'modifier') modifier = !modifier; else remplacer = !remplacer; };
  ouvrir(f);
}
const optionsAliments = (produits) => '<option value="">Choisir un aliment</option>' + Object.values(ALIMENTS).filter((a) => produits || !a.produit).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((a) => `<option value="${a.id}">${esc(a.nom)}</option>`).join('');

// ---------- Ajouter un repas ----------
const momentActuel = () => { const h = new Date().getHours(); return h < 10 ? 'pdj' : h < 15 ? 'dej' : h < 18 ? 'collation' : 'diner'; };
const favorisDabord = (l) => [...l].sort((a, b) => b.favori - a.favori || a.nom.localeCompare(b.nom, 'fr'));
const ligneModele = (m, act) => lignePlat({ act, id: m.id, emoji: m.favori ? '⭐' : '🍱', nom: m.nom, sous: resume(apports(m.items)) });

/** Derniers repas mangés, sans doublon, du plus récent au plus ancien. */
function repasRecents(max = 8) {
  const vus = new Map();
  for (const cle of Object.keys(etat.jours).sort().reverse()) {
    for (const r of etat.jours[cle].repas) if (r.mange && r.items.length && !vus.has(r.nom)) vus.set(r.nom, { ...r, cle });
    if (vus.size >= max) break;
  }
  return [...vus.values()].slice(0, max);
}
function feuilleAjout() {
  const recents = repasRecents();
  return `${titreFeuille('Ajouter un repas', dateLongue(cleActive()))}
  <button class="btn" data-act="scanner">Scanner un produit</button>
  <button class="btn second" data-act="libre">Composer un repas libre</button>
  ${cleActive() <= cleDate() ? '<button class="btn second" data-act="photo">Analyser une photo</button>' : ''}
  ${etat.modeles.length ? `<section class="carte"><h3>Mes repas</h3><div class="liste">${favorisDabord(etat.modeles).map((m) => ligneModele(m, 'reprendre-modele')).join('')}</div></section>` : ''}
  ${recents.length ? `<section class="carte"><h3>Mangés récemment</h3><div class="liste">${recents.map((r) => lignePlat({ act: 'reprendre-repas', id: r.id, plus: `data-v="${r.cle}"`, emoji: r.recette ? RECETTE[r.recette].emoji : '🍽️', nom: r.nom, sous: resume(apports(r.items)) })).join('')}</div></section>` : ''}`;
}

const copier = (items) => items.map(({ a, g }) => ({ a, g }));
const brouillonRepas = (o = {}) => ({ type: 'repas', nom: '', creneau: momentActuel(), items: [], mange: ui.onglet === 'journal', garder: false, recette: null, ...o });

/** Éditeur commun aux repas libres et aux modèles « Mes repas ». */
function editeur(b) {
  const modele = b.type === 'modele', futur = cleActive() > cleDate();
  const f = () => `${titreFeuille(modele ? (b.id ? 'Mon repas' : 'Nouveau repas') : 'Repas libre', modele ? 'Un modèle à réutiliser quand tu veux.' : dateLongue(cleActive()))}
  ${b.message ? `<div class="note">${b.message}</div>` : ''}
  <section class="carte"><label class="champ">Nom<input data-chg="libre-nom" value="${esc(b.nom)}" maxlength="80" placeholder="Par exemple : bol du matin"></label>
  ${modele ? '' : `<label class="champ">Moment<select data-chg="libre-creneau">${options(CRENEAUX, b.creneau)}</select></label>`}</section>
  <section class="carte"><h3>Aliments</h3>
  ${b.items.length ? `<ul class="ingredients">${b.items.map(({ a, g }, i) => `<li><span>${esc(ALIMENTS[a].nom)}<br><span class="petit">${mesurePratique(a, g)}</span></span><span class="ligne"><input type="text" inputmode="numeric" value="${g}" data-chg="libre-g" data-v="${i}" aria-label="Quantité de ${esc(ALIMENTS[a].nom)}">${ALIMENTS[a].ml ? 'ml' : 'g'}<button class="rond" data-act="libre-oter" data-v="${i}" aria-label="Retirer ${esc(ALIMENTS[a].nom)}">✕</button></span></li>`).join('')}</ul>${quatre(apports(b.items))}` : ''}
  <label class="champ">Ajouter un aliment<input type="search" data-inp="aliment" placeholder="Riz, poulet, banane…" autocomplete="off"></label>
  <div id="aliments">${resultatsAliments('')}</div>
  <button class="btn second" data-act="scanner">Scanner un produit</button>
  <p class="petit">Les poids des féculents, viandes et poissons sont donnés crus.</p></section>
  ${modele ? `<div class="puces"><button class="puce" data-act="modele-favori" ${pression(b.favori)}>⭐ Favori</button>${b.id ? '<button class="puce" data-act="modele-supprimer">Supprimer</button>' : ''}</div>
  <button class="btn" data-act="modele-valider">Enregistrer</button>${b.id ? '<button class="btn second" data-act="modele-utiliser">Mettre au menu</button>' : ''}`
    : `<div class="puces">${futur ? '' : `<button class="puce" data-act="libre-mange" ${pression(b.mange)}>Déjà mangé</button>`}<button class="puce" data-act="libre-garder" ${pression(b.garder)}>Enregistrer aussi dans mes repas</button></div>
  <button class="btn" data-act="libre-valider">${b.mange && !futur ? 'Ajouter au journal' : 'Ajouter au menu'}</button>`}`;
  f.brouillon = b;
  ouvrir(f);
}
function resultatsAliments(q) {
  const mots = q.trim();
  const l = mots ? chercherAliments(q) : Object.values(ALIMENTS).filter((a) => a.produit?.favori).slice(0, 8);
  if (!l.length) return mots.length ? '<p class="petit">Aucun aliment trouvé. Essaie un autre mot, ou scanne le produit.</p>' : '';
  return `<div class="puces">${l.map((a) => `<button class="puce longue" data-act="aliment-ajout" data-id="${a.id}">${a.produit?.favori ? '⭐ ' : '+ '}${esc(a.nom)}</button>`).join('')}</div>`;
}

// ---------- Scanner ----------
function feuilleScan(brouillon) {
  const f = () => `${titreFeuille('Scanner un produit')}
  <div class="camera"><video playsinline muted></video><div class="cadre" aria-hidden="true"></div></div>
  <p id="etat-scan" role="status">Ouverture de la caméra…</p>
  <label class="btn second" style="display:grid;place-items:center;cursor:pointer">Lire depuis une photo<input type="file" accept="image/*" data-chg="scan-photo" class="invisible"></label>
  <form data-form="code" class="carte"><label class="champ">Ou tape les chiffres du code-barres<input name="code" inputmode="numeric" autocomplete="off" maxlength="16"></label><button class="btn second">Chercher</button></form>
  ${brouillon ? '<button class="lien" data-act="scan-retour">Revenir au repas</button>' : ''}`;
  f.brouillon = brouillon;
  ouvrir(f);
  const etatScan = (t) => { if (feuille === f) $('#etat-scan').textContent = t; };
  if (!navigator.mediaDevices?.getUserMedia) return etatScan('La caméra n’est pas disponible ici. Prends une photo ou tape le code.');
  demarrerScan($('.camera video'), (code) => { if (feuille === f) codeLu(code, brouillon); }).then((arreter) => {
    if (feuille !== f) return arreter();
    arretScan = arreter;
    etatScan('Place le code-barres dans le cadre, à 15 cm environ.');
  }, (e) => etatScan(e.name === 'NotAllowedError' ? 'L’accès à la caméra est refusé. Autorise-la dans les réglages, ou utilise une photo ou les chiffres.' : 'La caméra ne s’ouvre pas. Utilise une photo ou les chiffres.'));
}

async function codeLu(brut, brouillon) {
  const code = normaliser(brut);
  if (etat.produits[code]) return ficheProduit(etat.produits[code], brouillon);
  const attente = () => `${titreFeuille('Recherche du produit')}<p role="status">Code ${code}. Je cherche dans Open Food Facts…</p>`;
  ouvrir(attente);
  try {
    const p = await chercherProduit(code);
    if (feuille !== attente) return;
    ficheProduit(p || produitVide(code), brouillon, p ? '' : 'Ce produit n’est pas dans la base. Recopie les valeurs de l’étiquette, il sera retenu pour la prochaine fois.');
  } catch {
    if (feuille !== attente) return;
    const f = () => `${titreFeuille('Produit introuvable pour l’instant')}<p>La recherche n’a pas abouti pour le code ${code}. Vérifie ta connexion, ou recopie l’étiquette.</p><button class="btn" data-act="code-reessayer">Réessayer</button><button class="btn second" data-act="code-saisir">Recopier l’étiquette</button>`;
    f.reessayer = () => codeLu(code, brouillon);
    f.saisir = () => ficheProduit(produitVide(code), brouillon);
    ouvrir(f);
  }
}

function ficheProduit(source, brouillon = null, message = '') {
  const p = { ...source };
  let edition = !p.nom || valeursManquantes(p).length > 0, g = p.portion || 100;
  const f = () => {
    const u = p.ml ? 'ml' : 'g', profil = etat.profil, idee = p.nom ? deviner(p.nom) : null;
    const contient = p.all.filter((a) => profil.allergies.includes(a)), traces = p.traces.filter((a) => profil.allergies.includes(a) && !contient.includes(a));
    const noms = (l) => l.map((a) => ALLERGENES[a].toLowerCase()).join(', ');
    const champ = (k, nom, v) => `<label class="champ">${nom}<input name="${k}" type="text" inputmode="decimal" autocomplete="off" value="${v === null ? '' : String(v).replace('.', ',')}"></label>`;
    return `${titreFeuille(p.nom || 'Nouveau produit', [p.marque, p.quantite].filter(Boolean).map(esc).join(' · '))}
    ${contient.length ? `<div class="note danger" role="alert"><b>Attention : contient ${noms(contient)}, que tu as indiqué en allergie.</b></div>` : ''}
    ${traces.length ? `<div class="note" role="alert">Peut contenir des traces de ${noms(traces)}, que tu as indiqué en allergie.</div>` : ''}
    ${message ? `<div class="note">${message}</div>` : edition && p.source === 'off' && valeursManquantes(p).length ? '<div class="note">Des valeurs manquent dans la base. Complète-les avec l’étiquette.</div>' : ''}
    ${!edition && incoherent(p) ? '<div class="note">Les calories et les macros de cette fiche ne collent pas entre elles. Compare avec l’étiquette et corrige si besoin.</div>' : ''}
    ${edition ? `<form data-form="produit" class="carte" novalidate><h3>Pour 100 ${u}</h3>
      <label class="champ">Nom du produit<input name="nom" maxlength="80" value="${esc(p.nom)}"></label>
      <div class="deux">${champ('kcal', 'Calories (kcal)', p.kcal)}${champ('prot', 'Protéines (g)', p.prot)}${champ('gluc', 'Glucides (g)', p.gluc)}${champ('lip', 'Lipides (g)', p.lip)}</div>
      <label class="puce" style="justify-self:start"><input type="checkbox" name="ml" ${p.ml ? 'checked' : ''}>C’est une boisson (ml)</label>
      <button class="btn">Valider ces valeurs</button></form>`
    : `<section class="carte"><p class="petit">Pour 100 ${u}</p>${quatre(p)}<button class="lien" data-act="produit-corriger">Corriger les valeurs</button></section>
      <section class="carte"><label class="ligne entre"><span>Quantité (${u})</span><input class="saisie" style="width:110px;text-align:right" type="text" inputmode="numeric" data-chg="produit-g" value="${g}"></label>
      ${p.portion ? `<p class="petit">Une portion : ${p.portion} ${u}.</p>` : ''}<p class="nb"><b>${resume({ kcal: p.kcal * g / 100, prot: p.prot * g / 100 })}</b></p>
      <button class="btn" data-act="produit-ajouter">${brouillon ? 'Ajouter à ce repas' : 'Ajouter à un repas'}</button>
      <button class="btn second" data-act="produit-favori" ${pression(p.favori)}>${p.favori ? '⭐ Dans tes favoris' : '☆ Ajouter aux favoris'}</button></section>`}
    ${edition ? '' : `<section class="carte"><h3>Courses et stock</h3>
      <label class="champ">Compte comme<select data-chg="produit-comme">${optionsAliments(false).replace('Choisir un aliment', 'Produit à part')}</select></label>
      ${p.comme ? '<p class="petit">Tes recettes et ta liste l’utilisent à la place de cet aliment.</p>' : `${idee ? `<button class="lien" style="text-align:left" data-act="produit-comme" data-id="${idee}">Est-ce : ${esc(ALIMENTS[idee].nom)} ?</button>` : ''}<label class="champ">Rayon<select data-chg="produit-rayon">${options(Object.fromEntries(Object.keys(RAYONS).map((r) => [r, r])), p.rayon || 'Épicerie')}</select></label>`}
      <div class="deux"><button class="btn second court" data-act="produit-stock">Mettre au stock</button><button class="btn second court" data-act="produit-liste">À racheter</button></div></section>`}
    <section class="carte"><p>Allergènes : ${p.all.length ? noms(p.all) : p.allConnus ? 'aucun signalé dans la fiche' : 'non renseignés'}.${p.traces.length ? `<br>Traces possibles : ${noms(p.traces)}.` : ''}</p>
      ${p.ingredients ? `<details><summary>Ingrédients</summary><p class="petit" style="margin-top:8px">${esc(p.ingredients)}</p></details>` : ''}
      <p class="petit">Code ${p.code}. ${p.source === 'off' ? 'Source : Open Food Facts, base remplie par des bénévoles, licence ODbL. ' : 'Valeurs saisies par toi. '}En cas d’allergie, seule l’étiquette compte.</p></section>`;
  };
  const retenir = () => { etat.produits[p.code] = { ...p }; brancher(etat); sauver(); };
  f.brouillon = brouillon;
  f.corriger = () => { edition = true; };
  f.quantite = (x) => { g = x; };
  f.favori = () => { p.favori = !p.favori; retenir(); };
  f.comme = () => p.comme || '';
  f.regler = (o) => { Object.assign(p, o); retenir(); };
  f.retenir = () => { retenir(); return idProduit(p.code); };
  f.valider = (d) => {
    const v = { ...p, nom: d.get('nom').trim(), ml: d.has('ml'), source: 'saisie' };
    for (const k of ['kcal', 'prot', 'gluc', 'lip']) v[k] = nombre(d.get(k));
    const lu = lireProduit(v);
    if (!lu) return dire('Il faut un nom, des calories (950 au plus) et des macros entre 0 et 100.');
    if (lu.prot + lu.gluc + lu.lip > 105) return dire('Protéines, glucides et lipides dépassent 100 g au total. Vérifie l’étiquette.');
    Object.assign(p, lu); edition = false; message = '';
    retenir();
    rendre();
  };
  f.ajouter = () => {
    retenir();
    const b = brouillon || brouillonRepas({ nom: p.nom });
    b.items.push({ a: idProduit(p.code), g });
    editeur(b);
  };
  ouvrir(f);
}

// ---------- Journal ----------
function vueJournal() {
  const parties = `<div class="segments">${[['repas', 'Repas'], ['sante', 'Santé'], ['bilan', 'Bilan']].map(([k, t]) => `<button data-act="journal-partie" data-v="${k}" ${pression(ui.journal === k)}>${t}</button>`).join('')}</div>`;
  if (ui.journal === 'bilan') return `<header class="entete"><h1>Bilan</h1></header>${parties}${suivi.bilan()}`;
  const cle = cleActive(), j = jour(cle), b = objectifDu(cle), auj = ui.jourJournal === 0;
  const manges = j.repas.filter((r) => r.mange), prevus = j.repas.filter((r) => !r.mange);
  const semaine = Array.from({ length: 7 }, (_, i) => -i).map((d) => {
    const c = ajouterJours(cleDate(), d), x = jour(c), l = x.repas.filter((r) => r.mange);
    return { d, c, n: l.length, t: additionner([bilan(l), x.extra]), o: objectifDu(c) };
  });
  const notes = semaine.filter((x) => x.n && x.d < 0);
  const [a, m, jj] = cle.split('-').map(Number), titre = auj ? 'Aujourd’hui' : ui.jourJournal === -1 ? 'Hier' : new Date(a, m - 1, jj).toLocaleDateString('fr-FR', { weekday: 'long' });
  return `
  <header class="ligne entre"><div class="entete"><p class="petit">${dateLongue(cle)}</p><h1 style="text-transform:capitalize">${titre}</h1></div>
    <div class="ligne"><button class="rond" data-act="journal-aller" data-v="${ui.jourJournal - 1}" aria-label="Jour précédent">‹</button><button class="rond" data-act="journal-aller" data-v="${ui.jourJournal + 1}" aria-label="Jour suivant" ${auj ? 'disabled' : ''}>›</button></div></header>
  ${parties}
  ${ui.journal === 'sante' ? suivi.sante(cle) : `${carteApports(j.repas, b, '', j.extra)}
  ${seancesDuJour(etat, cle).length ? `<section class="carte"><h2>Sport</h2><div class="liste">${seancesDuJour(etat, cle).map((s) => sport.ligneSeance(cle, s)).join('')}</div></section>` : ''}
  <section class="carte"><h2>Mangé</h2>
    ${manges.length ? `<div class="liste">${manges.map((r) => `<div><p class="petit">${CRENEAUX[r.creneau].nom}</p>${ligneRepas(r, true)}</div>`).join('')}</div>` : '<p class="petit">Rien de noté ce jour-là. Coche un repas prévu ou ajoute ce que tu as mangé.</p>'}
    <button class="btn" data-act="ajout">Ajouter un repas</button>
    <button class="btn second" data-act="scanner">Scanner un produit</button></section>
  ${prevus.length ? `<section class="carte"><h2>Prévu, pas encore noté</h2><p class="petit">Coche si tu l’as mangé. Ouvre-le d’abord pour corriger les quantités.</p><div class="liste">${prevus.map((r) => `<div><p class="petit">${CRENEAUX[r.creneau].nom}</p>${ligneRepas(r, true)}</div>`).join('')}</div></section>` : ''}
  <section class="carte"><h2>Sept derniers jours</h2><div class="liste">${semaine.map((x) => `<button class="semaine nb" data-act="journal-aller" data-v="${x.d}"><span class="ligne entre"><span>${x.d === 0 ? 'Aujourd’hui' : x.d === -1 ? 'Hier' : dateLongue(x.c)}</span><span>${x.n ? `<b>${n0(x.t.kcal)}</b> / ${n0(x.o.kcal)} kcal` : 'Non noté'}</span></span><span class="jauge" style="--c:var(--accent)"><i style="width:${x.n ? Math.min(x.t.kcal / x.o.kcal * 100, 100) : 0}%"></i></span></button>`).join('')}</div>
    ${notes.length ? `<p class="petit nb">Moyenne des jours notés, hors aujourd’hui : ${n0(notes.reduce((s, x) => s + x.t.kcal, 0) / notes.length)} kcal et ${n0(notes.reduce((s, x) => s + x.t.prot, 0) / notes.length)} g de protéines.</p>` : ''}</section>`}`;
}

// ---------- Mes repas ----------
const choixBiblio = () => `<div class="segments">${[['idees', 'Idées'], ['recettes', 'Recettes'], ['miens', 'Mes repas']].map(([k, t]) => `<button data-act="plats" data-v="${k}" ${pression((ui.onglet === 'idees' ? 'idees' : ui.biblio) === k)}>${t}</button>`).join('')}</div>`;
function vueMesRepas() {
  const produits = favorisDabord(Object.values(etat.produits));
  return `
  <header class="entete"><h1>Mes repas</h1></header>
  ${choixBiblio()}
  <section class="carte">${etat.modeles.length ? `<div class="liste">${favorisDabord(etat.modeles).map((m) => ligneModele(m, 'modele')).join('')}</div>` : '<p>Crée un repas que tu manges souvent, puis réutilise-le en deux touches. Le modifier un jour ne change pas le modèle.</p>'}
    <button class="btn" data-act="modele-nouveau">Créer un repas</button></section>
  <section class="carte"><h2>Mes produits</h2>${produits.length ? `<div class="liste">${produits.map((p) => lignePlat({ act: 'produit', id: p.code, emoji: p.favori ? '⭐' : '🏷️', nom: p.nom, sous: `${esc(p.marque)}${p.marque ? '<br>' : ''}${n0(p.kcal)} kcal pour 100 ${p.ml ? 'ml' : 'g'}` })).join('')}</div>` : '<p class="petit">Les produits que tu scannes apparaissent ici, même sans réseau.</p>'}
    <button class="btn second" data-act="scanner">Scanner un produit</button></section>`;
}

// ---------- Catalogue ----------
function vueRecettes() {
  if (ui.biblio === 'miens') return vueMesRepas();
  const F = ui.filtres;
  const cuisines = Object.fromEntries([...new Set(CATALOGUE.map((r) => r.cuisine))].sort().map((c) => [c, c]));
  const sel = (k, nom, table) => `<label class="champ">${nom}<select data-chg="filtre" data-v="${k}">${options(table, F[k], 'Tous')}</select></label>`;
  const actifs = ['temps', 'type', 'cat', 'cuisine', 'objectif', 'budget', 'diff', 'saison'].filter((k) => F[k]).length;
  return `
  <header class="entete"><p class="petit">${CATALOGUE.length} recettes</p><h1>Recettes</h1></header>
  ${choixBiblio()}
  <input class="saisie" type="search" data-inp="q" value="${esc(F.q)}" placeholder="Plat ou ingrédient" aria-label="Rechercher un plat ou un ingrédient">
  <div class="puces"><button class="puce" style="background:${F.favoris ? '' : 'var(--carte)'}" data-act="filtre-favoris" ${pression(F.favoris)}>♥ Favoris</button>${actifs || F.q || F.favoris ? '<button class="lien" data-act="filtres-zero">Tout effacer</button>' : ''}</div>
  <details class="carte" ${ui.filtresOuverts ? 'open' : ''}><summary><b>Filtres</b>${actifs ? ` (${actifs})` : ''}</summary><div class="deux" style="margin-top:14px">
    ${sel('temps', 'Temps', { 5: '5 min', 10: '10 min', 15: '15 min', 30: '30 min', 45: '45 min', 60: '60 min et plus' })}
    ${sel('type', 'Repas', TYPES)}${sel('cat', 'Catégorie', CATEGORIES)}${sel('cuisine', 'Cuisine', cuisines)}
    ${sel('objectif', 'Objectif', { masse: 'Prise de masse', seche: 'Sèche', maintien: 'Maintien', performance: 'Performance' })}
    ${sel('budget', 'Budget', BUDGETS)}${sel('diff', 'Difficulté', DIFFICULTES)}${sel('saison', 'Saison', { 1: `De saison en ${NOMS_MOIS[moisDe(cleDate()) - 1]}` })}</div></details>
  <section class="carte" id="resultats">${resultats()}</section>`;
}
function resultats() {
  const F = ui.filtres, q = sansAccent(F.q.trim());
  const l = CATALOGUE.filter((r) => compatible(r.items, etat.profil)
    && (!q || sansAccent(r.nom).includes(q) || r.items.some((i) => sansAccent(ALIMENTS[i.a].nom).includes(q)))
    && (!F.temps || F.temps === '60' || r.temps <= +F.temps) && (!F.type || r.types.includes(F.type)) && (!F.cat || r.cats.includes(F.cat))
    && (!F.cuisine || r.cuisine === F.cuisine) && (!F.objectif || r.objectifs.includes(F.objectif)) && (!F.budget || r.budget === F.budget)
    && (!F.diff || r.diff === +F.diff) && (!F.saison || deSaison(r.items, moisDe(cleDate()))) && (!F.favoris || etat.favoris.includes(r.id)));
  return `<p class="petit">${l.length} compatible${l.length > 1 ? 's' : ''} avec ton profil</p><div class="liste">${l.map((r) => lignePlat({ act: 'recette', id: r.id, emoji: r.emoji, nom: r.nom, sous: `${resume(r.n)}<br>${r.temps} min · ${r.cuisine} · ${euros(r.prix)} environ` })).join('')}</div>${l.length ? '' : '<p>Aucune recette ne correspond à ces filtres.</p>'}`;
}

// ---------- Profil ----------
/** Tendance du poids et proposition d'ajustement. Rien ne change sans l'accord de l'utilisateur. */
function carteTendance() {
  const t = proposition(etat, cleDate()), p = etat.profil, kg = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg`;
  const rythme = t.parSemaine === undefined ? '' : `<p class="nb">Tendance : <b>${kg(t.parSemaine)} par semaine</b>. Attendu avec ton objectif : ${kg(t.attendu)}.</p>`;
  const texte = {
    attente: t.parSemaine === undefined ? 'Il faut quatre pesées sur deux semaines au moins pour lire une tendance.' : `La tendance s’écarte de ton objectif. Note tes repas au moins dix jours sur quatre semaines pour savoir pourquoi (${t.repas} pour l’instant).`,
    ok: t.recent ? 'Ajusté il y a moins de deux semaines : laisse le temps au changement de se voir.' : t.limite ? 'Ton objectif est déjà à sa limite de sécurité. Parles-en à un professionnel de santé si ton poids t’inquiète.' : 'Ton objectif calorique tient la route, rien à changer.',
    'ecart-repas': `Tes repas notés sont à ${n0(t.suivi * 100)} % de ton objectif. Rapproche-t’en d’abord : changer le chiffre n’aiderait pas.`,
    proposer: `Tes repas suivent ton objectif, mais ton poids non. Proposition : passer de <b>${n0(t.avant)}</b> à <b>${n0(t.apres)} kcal</b> un jour de repos, puis observer deux semaines.`,
  }[t.etat];
  return `<section class="carte"><h2>Mes résultats</h2>${rythme}<p class="${t.etat === 'proposer' ? 'nb' : 'petit'}">${texte}</p>
    ${t.etat === 'proposer' ? '<button class="btn" data-act="ajuster">Accepter ce changement</button>' : ''}
    ${p.ajust ? `<p class="petit nb">Ajustement actuel : ${p.ajust > 0 ? '+' : '−'}${n0(Math.abs(p.ajust))} kcal par jour.</p><button class="lien" data-act="ajuster-zero">Revenir à l’estimation de départ</button>` : ''}</section>`;
}
function vueProfil() {
  const p = etat.profil, b = besoins(p);
  return `
  <header class="entete"><h1>Profil</h1></header>
  <section class="carte"><div class="ligne entre"><h2>${OBJECTIFS[p.objectif].nom}</h2><button class="lien" data-act="editer">Modifier</button></div>
    <p>${p.age} ans · ${p.taille} cm · ${p.poids.toLocaleString('fr-FR')} kg</p>
    <p class="petit">${REGIMES[p.regime].nom}${p.allergies.length ? ` · sans ${p.allergies.map((a) => ALLERGENES[a].toLowerCase()).join(', ')}` : ' · aucune allergie indiquée'}${p.refuses.length ? ` · évite ${p.refuses.map((a) => ALIMENTS[a].nom.toLowerCase()).join(', ')}` : ''}</p></section>
  <section class="carte"><h2>Un jour de repos</h2>${quatre(b)}
    ${b.motif ? `<div class="note">${b.motif}</div>` : ''}
    <p class="petit">Estimation par la formule de Mifflin-St Jeor, puis ton activité et ton objectif. Le sport s’ajoute jour par jour. Elle peut s’écarter de tes besoins réels et ne remplace pas un avis médical.</p></section>
  ${carteTendance()}
  ${rappels.carte()}
  <section class="carte"><h2>Tes données</h2><p class="petit">Elles restent sur cet appareil. Exporte-les de temps en temps : si tu supprimes l’app, elles disparaissent avec.</p>
    <button class="btn second" data-act="exporter">Exporter une sauvegarde</button>
    <label class="btn second" style="display:grid;place-items:center;cursor:pointer">Importer une sauvegarde<input type="file" accept="application/json,.json" data-chg="importer" style="position:absolute;opacity:0;width:1px;height:1px"></label>
    <button class="btn danger" data-act="effacer">Effacer toutes mes données</button></section>
  <p class="petit">Valeurs nutritionnelles : Anses, table Ciqual. Produits scannés : Open Food Facts (licence ODbL), seul le code-barres leur est envoyé. Prix : estimations, non relevés en magasin.</p>`;
}

function vueFormulaire() {
  const p = etat.profil || { age: '', taille: '', poids: '', sexe: '', objectif: 'maintien', activite: 'modere', regime: 'omnivore', allergies: [], budget: 'moyen', collation: true, temps: { pdj: 10, dej: 30, collation: 5, diner: 30 } };
  const num = (k, nom, mode) => `<label class="champ">${nom}<input name="${k}" type="text" inputmode="${mode}" value="${String(p[k]).replace('.', ',')}" autocomplete="off"><span class="erreur" data-err="${k}"></span></label>`;
  return `
  <header class="entete"><h1>${etat.profil ? 'Modifier ton profil' : 'Faisons connaissance'}</h1><p class="petit">${etat.profil ? '' : 'Deux minutes pour des plats adaptés. Tout reste sur cet appareil et se modifie quand tu veux.'}</p></header>
  <form data-form="profil" class="liste" style="gap:16px" novalidate>
    <section class="carte"><h2>Toi</h2><div class="deux">${num('age', 'Âge', 'numeric')}${num('taille', 'Taille (cm)', 'numeric')}${num('poids', 'Poids (kg)', 'decimal')}
      <label class="champ">Sexe<select name="sexe">${options({ nc: 'Non précisé', homme: 'Homme', femme: 'Femme' }, p.sexe || 'nc')}</select></label></div>
      <p class="petit">Le sexe sert seulement à affiner l’estimation des calories.</p></section>
    <section class="carte"><h2>Objectif</h2><label class="champ">Ce que tu vises<select name="objectif">${options(OBJECTIFS, p.objectif)}</select></label>
      <label class="champ">Tes journées, hors sport<select name="activite">${options(ACTIVITES, p.activite)}</select></label></section>
    <section class="carte"><h2>À table</h2><label class="champ">Alimentation<select name="regime">${options(REGIMES, p.regime)}</select></label>
      <fieldset><legend>Allergies et intolérances</legend><div class="puces">${Object.entries(ALLERGENES).map(([k, v]) => `<label class="puce"><input type="checkbox" name="allergies" value="${k}" ${p.allergies.includes(k) ? 'checked' : ''}>${v}</label>`).join('')}</div></fieldset>
      <label class="champ">Aliments que tu n’aimes pas<select data-chg="refuser">${optionsAliments()}</select></label><div class="puces" id="refuses">${pucesRefuses()}</div>
      <label class="champ">Budget<select name="budget">${options({ eco: 'Économique', moyen: 'Équilibré', proteine: 'Sportif, riche en protéines', libre: 'Sans limite' }, p.budget)}</select></label>
      <label class="puce" style="justify-self:start"><input type="checkbox" name="collation" ${p.collation ? 'checked' : ''}>Une collation chaque jour</label></section>
    <section class="carte"><h2>Temps pour cuisiner</h2><p class="petit">Tes habitudes. Tu peux changer jour par jour.</p>${ORDRE.map((c) => `<label class="ligne entre"><span>${CRENEAUX[c].nom}</span><select class="saisie" style="width:150px" name="temps-${c}">${choixTemps(p.temps[c])}</select></label>`).join('')}</section>
    <button class="btn">${etat.profil ? 'Enregistrer' : 'Voir mes besoins'}</button>
    ${etat.profil ? '<button type="button" class="lien" data-act="annuler">Annuler</button>' : ''}
  </form>`;
}
const pucesRefuses = () => ui.refuses.map((a) => `<button type="button" class="puce" data-act="accepter" data-id="${a}" aria-label="Retirer ${esc(ALIMENTS[a].nom)}">${esc(ALIMENTS[a].nom)} ✕</button>`).join('');

function confirmer(titre, texte, bouton, suite) {
  const f = () => `${titreFeuille(titre)}<p>${texte}</p><button class="btn danger" data-act="confirmer">${bouton}</button><button class="btn second" data-act="fermer">Annuler</button>`;
  f.suite = suite;
  ouvrir(f);
}

async function exporter() {
  const nom = `nutrition-${cleDate()}.json`;
  const fichier = new File([JSON.stringify(etat, null, 2)], nom, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const lien = Object.assign(document.createElement('a'), { href: URL.createObjectURL(fichier), download: nom });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
}

const sport = creerSport({ etat: () => etat, feuille: () => feuille, esc, n0, nombre, options, pression, titreFeuille, dateLongue, lignePlat, sansAccent, ouvrir, fermer, rendre, rendreFeuille, dire, sauver, confirmer });
const courses = creerCourses({ etat: () => etat, feuille: () => feuille, esc, nombre, euros, options, pression, titreFeuille, dateLongue, lignePlat, ouvrir, fermer, rendre, rendreFeuille, dire, sauver, confirmer, aller: (v) => { ui.onglet = v; rendre(); scrollTo(0, 0); } });
const suivi = creerSuivi({ etat: () => etat, feuille: () => feuille, esc, n0, nombre, options, pression, titreFeuille, dateLongue, ouvrir, fermer, rendre, rendreFeuille, dire, sauver, confirmer, objectifDu, aller: (v) => { ui.onglet = 'journal'; ui.journal = v; ui.jourJournal = 0; rendre(); scrollTo(0, 0); } });

const agenda = creerAgenda({ etat: () => etat, feuille: () => feuille, esc, options, pression, titreFeuille, dateLongue, ouvrir, fermer, rendre, dire, sauver, ligneSeance: sport.ligneSeance });
const assistant = creerAssistant({ etat: () => etat, esc, pression, titreFeuille, ouvrir, rendre, dire, editer: (b) => editeur(brouillonRepas(b)) });
const rappels = creerRappels({ etat: () => etat, esc, pression, titreFeuille, ouvrir, rendre, rendreFeuille, dire, sauver });

// ---------- Actions ----------
const actions = {
  aller: ({ v }) => { ui.onglet = v; rendre(); scrollTo(0, 0); },
  ajuster: () => { const t = proposition(etat, cleDate()); if (t.etat !== 'proposer') return; etat.profil.ajust = t.ajust; etat.profil.ajustLe = cleDate(); sauver(); rendre(); dire('Objectif ajusté'); },
  'ajuster-zero': () => { delete etat.profil.ajust; delete etat.profil.ajustLe; sauver(); rendre(); dire('Estimation de départ rétablie'); },
  onglet: ({ v }) => { ui.onglet = v; ui.idee.page = 0; rendre(); scrollTo(0, 0); },
  decalage: ({ v }) => { ui.decalage = +v; ui.idee.page = 0; rendre(); },
  fermer,
  journee: () => ouvrir(feuilleJournee),
  composer: ({ v }) => { if ($('#feuille').open) fermer(); composerJours(+v); },
  ajout: () => ouvrir(feuilleAjout),
  libre: () => editeur(brouillonRepas()),
  'libre-oter': ({ v }) => { feuille.brouillon.items.splice(+v, 1); rendreFeuille(); },
  'libre-mange': () => { feuille.brouillon.mange = !feuille.brouillon.mange; rendreFeuille(); },
  'libre-garder': () => { feuille.brouillon.garder = !feuille.brouillon.garder; rendreFeuille(); },
  'aliment-ajout': ({ id }) => { feuille.brouillon.items.push({ a: id, g: portionUsuelle(id) }); rendreFeuille(); },
  'libre-valider': () => {
    const b = feuille.brouillon;
    if (!b.items.length) return dire('Ajoute au moins un aliment.');
    const j = jourEcrit(), nom = b.nom.trim() || 'Repas libre', mange = b.mange && cleActive() <= cleDate();
    const r = { id: nouvelId(), creneau: b.creneau, recette: b.recette, nom, items: copier(b.items), garde: true, mange }, sorti = mange && courses.sortirDuStock(r);
    j.repas = trier([...j.repas, r]);
    if (b.garder) etat.modeles.push({ id: nouvelId(), nom, favori: false, items: copier(b.items) });
    sauver(); fermer(); rendre(); dire(sorti ? 'Ajouté au journal, stock mis à jour' : mange ? 'Ajouté au journal' : 'Ajouté au menu');
  },
  cocher: ({ id }) => {
    const r = trouverRepas(id);
    let rendu = false;
    if (r.mange) { r.mange = false; rendu = courses.rendreAuStock(r); }
    else if (courses.manger(r)) return; // les quantités sont à confirmer d'abord
    if (feuille) fermer();
    sauver(); rendre(); dire(r.mange ? 'Noté dans ton journal' : rendu ? 'Retiré du mangé, stock rétabli' : 'Retiré du mangé');
  },
  'reprendre-modele': ({ id }) => { const m = etat.modeles.find((x) => x.id === id); editeur(brouillonRepas({ nom: m.nom, items: copier(m.items) })); },
  'reprendre-repas': ({ id, v }) => { const r = etat.jours[v].repas.find((x) => x.id === id); editeur(brouillonRepas({ nom: r.nom, recette: r.recette, items: copier(r.items) })); },
  'vers-modele': () => { const r = trouverRepas(feuille.id); editeur({ type: 'modele', nom: r.nom, favori: false, items: copier(r.items) }); },
  plats: ({ v }) => { ui.plats = v || ui.plats; ui.onglet = ui.plats === 'idees' ? 'idees' : 'recettes'; if (ui.plats !== 'idees') ui.biblio = ui.plats; rendre(); scrollTo(0, 0); },
  'idees-stock': () => ouvrirIdees('stock', 0),
  'idees-restes': () => ouvrirIdees('restes', 1),
  modele: ({ id }) => { const m = etat.modeles.find((x) => x.id === id); editeur({ type: 'modele', id, nom: m.nom, favori: m.favori, items: copier(m.items) }); },
  'modele-nouveau': () => editeur({ type: 'modele', nom: '', favori: false, items: [] }),
  'modele-favori': () => { feuille.brouillon.favori = !feuille.brouillon.favori; rendreFeuille(); },
  'modele-valider': () => {
    const b = feuille.brouillon;
    if (!b.nom.trim()) return dire('Donne un nom à ce repas.');
    if (!b.items.length) return dire('Ajoute au moins un aliment.');
    const m = { id: b.id || nouvelId(), nom: b.nom.trim(), favori: b.favori, items: copier(b.items) };
    etat.modeles = b.id ? etat.modeles.map((x) => (x.id === b.id ? m : x)) : [...etat.modeles, m];
    sauver(); fermer(); rendre(); dire('Enregistré dans mes repas');
  },
  'modele-utiliser': () => { const b = feuille.brouillon; ui.decalage = 0; editeur(brouillonRepas({ nom: b.nom, items: copier(b.items) })); },
  'modele-supprimer': () => { const { id, nom } = feuille.brouillon; confirmer('Supprimer ce repas ?', `« ${esc(nom)} » disparaîtra de tes repas enregistrés. Ton journal ne change pas.`, 'Supprimer', () => { etat.modeles = etat.modeles.filter((m) => m.id !== id); sauver(); fermer(); rendre(); }); },
  'journal-partie': ({ v }) => { ui.journal = v; rendre(); scrollTo(0, 0); },
  'journal-aller': ({ v }) => { ui.jourJournal = Math.min(0, +v); rendre(); scrollTo(0, 0); },
  scanner: () => feuilleScan(feuille?.brouillon || null),
  'scan-retour': () => editeur(feuille.brouillon),
  'code-reessayer': () => feuille.reessayer(),
  'code-saisir': () => feuille.saisir(),
  produit: ({ id }) => ficheProduit(etat.produits[id]),
  'produit-corriger': () => { feuille.corriger(); rendreFeuille(); },
  'produit-favori': () => { feuille.favori(); rendre(); },
  'produit-ajouter': () => feuille.ajouter(),
  'produit-comme': ({ id }) => { feuille.regler({ comme: id }); rendre(); },
  'produit-stock': () => courses.lotNeuf(feuille.retenir()),
  'produit-liste': () => courses.ajouterArticle(feuille.retenir()),
  'idee-creneau': ({ v }) => { ui.plats = ui.onglet = 'idees'; ui.idee = { ...ui.idee, creneau: v, page: 0 }; rendre(); },
  'idee-cat': ({ v }) => { ui.idee.cat = v; ui.idee.page = 0; rendre(); },
  'idee-suite': () => { ui.idee.page++; rendre(); },
  idee: ({ id }) => { const c = listeIdees().liste.find((x) => x.recette.id === id); if (c) ficheRecette(id, c.items, ui.idee.creneau); },
  surprise: () => {
    const l = listeIdees().liste;
    const top = l.slice(0, Math.max(5, Math.ceil(l.length * 0.6)));
    const c = top[Math.floor(Math.random() * top.length)];
    ficheRecette(c.recette.id, c.items, ui.idee.creneau);
  },
  recette: ({ id }) => ficheRecette(id, RECETTE[id].items),
  personnes: ({ v }) => { feuille.personnes(+v); rendreFeuille(); },
  favori: ({ id }) => { etat.favoris = etat.favoris.includes(id) ? etat.favoris.filter((x) => x !== id) : [...etat.favoris, id]; sauver(); rendre(); },
  'au-menu': ({ id, v }) => {
    let items = feuille.items();
    if (ui.onglet === 'recettes') {
      const j = jour(), cible = cibles(etat.profil, j, j.repas.filter((r) => r.creneau !== v))[v];
      const c = cible && candidats(etat.profil, v, { cible: { ...cible, temps: 999 }, jour: j }).find((x) => x.recette.id === id);
      if (c) items = c.items;
    }
    mettreAuMenu(id, v, items);
  },
  repas: ({ id }) => ficheRepas(id),
  echanger: ({ v }) => feuilleEchange(feuille.id, +v),
  echange: ({ v }) => feuille.choisir(+v),
  'echange-retour': () => ficheRepas(feuille.id, true),
  modifier: () => { feuille.basculer('modifier'); rendreFeuille(); },
  remplacer: () => { feuille.basculer('remplacer'); rendreFeuille(); },
  garder: () => { const r = trouverRepas(feuille.id); r.garde = !r.garde; sauver(); rendre(); },
  'supprimer-repas': () => { const j = jourEcrit(), id = feuille.id; courses.rendreAuStock(trouverRepas(id)); j.repas = j.repas.filter((r) => r.id !== id); sauver(); fermer(); rendre(); dire('Repas supprimé'); },
  'remplacer-par': ({ id }) => {
    const c = feuille.choix.find((x) => x.recette.id === id), j = jourEcrit(), ancien = feuille.id;
    j.repas = j.repas.map((r) => (r.id === ancien ? { ...repasDepuis(r.creneau, c), garde: true } : r));
    sauver(); fermer(); rendre(); dire(`Remplacé par ${c.recette.nom}`);
  },
  'oter-ingredient': ({ v }) => {
    const r = trouverRepas(feuille.id);
    if (r.items.length === 1) return dire('Il faut au moins un ingrédient. Tu peux supprimer le repas.');
    r.items.splice(+v, 1); r.garde = true; courses.accorder(r); sauver(); rendre();
  },
  'filtre-favoris': () => { ui.filtres.favoris = !ui.filtres.favoris; rendre(); },
  'filtres-zero': () => { for (const k in ui.filtres) ui.filtres[k] = k === 'favoris' ? false : ''; rendre(); },
  editer: () => { ui.edition = true; ui.refuses = [...etat.profil.refuses]; rendre(); scrollTo(0, 0); },
  annuler: () => { ui.edition = false; rendre(); scrollTo(0, 0); },
  accepter: ({ id }) => { ui.refuses = ui.refuses.filter((a) => a !== id); $('#refuses').innerHTML = pucesRefuses(); },
  exporter,
  effacer: () => confirmer('Tout effacer ?', 'Ton profil, ton journal, tes repas, tes séances, ton suivi, ton agenda, ton stock et tes produits seront supprimés de cet appareil. C’est définitif, sauf si tu as exporté une sauvegarde.', 'Tout effacer', () => { rappels.couper().catch(() => {}); garderServeur(null); effacer(); etat = etatVide(); brancher(etat); ui.edition = true; ui.refuses = []; ui.onglet = 'accueil'; fermer(); rendre(); scrollTo(0, 0); }),
  confirmer: () => feuille.suite(),
  ...sport.actions,
  ...courses.actions,
  ...suivi.actions,
  ...agenda.actions,
  ...assistant.actions,
  ...rappels.actions,
};

const quantite = (el) => { const g = Math.round(nombre(el.value)); if (g >= 1 && g <= 5000) return g; dire('Indique une quantité entre 1 et 5000.'); return null; };
const portionUsuelle = (a) => { const u = Object.values(ALIMENTS[a].u); return u.length ? arrondir(a, Math.max(...u)) : 100; };
const changements = {
  ...sport.changements,
  ...courses.changements,
  ...suivi.changements,
  ...agenda.changements,
  ...assistant.changements,
  ...rappels.changements,
  'temps-jour': (el) => { jourEcrit().temps[el.dataset.v] = +el.value; sauver(); rendre(); },
  quantite: (el) => { const g = quantite(el), r = trouverRepas(feuille.id); if (g) { r.items[+el.dataset.v].g = g; r.garde = true; courses.accorder(r); sauver(); } rendre(); },
  'ajouter-ingredient': (el) => { if (!el.value) return; const r = trouverRepas(feuille.id); r.items.push({ a: el.value, g: portionUsuelle(el.value) }); r.garde = true; courses.accorder(r); sauver(); rendre(); },
  'libre-nom': (el) => { feuille.brouillon.nom = el.value; },
  'libre-creneau': (el) => { feuille.brouillon.creneau = el.value; },
  'produit-comme': (el) => { feuille.regler({ comme: el.value || null }); rendre(); },
  'produit-rayon': (el) => { feuille.regler({ rayon: el.value }); rendre(); },
  'produit-g': (el) => { const g = quantite(el); if (g) feuille.quantite(g); rendreFeuille(); },
  'scan-photo': async (el) => {
    const f = feuille, fichier = el.files[0];
    if (!fichier) return;
    $('#etat-scan').textContent = 'Lecture de la photo…';
    let code = null;
    try { code = await scannerPhoto(fichier); } catch { /* image illisible : même message */ }
    if (feuille !== f) return;
    if (code) codeLu(code, f.brouillon); else { el.value = ''; $('#etat-scan').textContent = 'Aucun code lu. Prends la photo de face, bien nette, ou tape les chiffres.'; }
  },
  'libre-g': (el) => { const g = quantite(el); if (g) feuille.brouillon.items[+el.dataset.v].g = g; rendreFeuille(); },
  filtre: (el) => { ui.filtres[el.dataset.v] = el.value; ui.filtresOuverts = true; rendre(); },
  refuser: (el) => { if (el.value && !ui.refuses.includes(el.value)) ui.refuses.push(el.value); el.value = ''; $('#refuses').innerHTML = pucesRefuses(); },
  importer: async (el) => {
    const f = el.files[0];
    el.value = '';
    if (!f) return;
    let nouveau;
    try { nouveau = lireEtat(JSON.parse(await f.text())); } catch { return dire('Ce fichier n’est pas une sauvegarde valable. Rien n’a changé.'); }
    confirmer('Remplacer tes données ?', `La sauvegarde contient ${Object.keys(nouveau.jours).length} jour(s). Elle remplacera tout ce qui est sur cet appareil.`, 'Remplacer', () => { etat = nouveau; brancher(etat); ui.edition = !etat.profil; sauver(); fermer(); rendre(); dire('Sauvegarde importée'); });
  },
};
const formulaires = {
  ...sport.formulaires,
  ...courses.formulaires,
  ...suivi.formulaires,
  ...agenda.formulaires,
  ...assistant.formulaires,
  ...rappels.formulaires,
  code: (d) => {
    const code = d.get('code').replace(/\D/g, '');
    if (!codeValide(code)) return dire('Ce code n’est pas valable. Il a 8, 12 ou 13 chiffres.');
    codeLu(code, feuille.brouillon);
  },
  produit: (d) => feuille.valider(d),
  profil: (d, form) => {
    const p = { age: Math.floor(nombre(d.get('age'))), taille: nombre(d.get('taille')), poids: nombre(d.get('poids')) };
    const e = erreursProfil(p);
    form.querySelectorAll('[data-err]').forEach((x) => { x.textContent = e[x.dataset.err] || ''; });
    if (Object.keys(e).length) { form.elements[Object.keys(e)[0]].focus(); return; }
    for (const k of ['sexe', 'objectif', 'activite', 'regime', 'budget']) p[k] = d.get(k);
    p.allergies = d.getAll('allergies'); p.refuses = [...ui.refuses]; p.collation = d.has('collation');
    p.temps = Object.fromEntries(ORDRE.map((c) => [c, +d.get(`temps-${c}`)]));
    const premier = !etat.profil, pese = premier || etat.profil.poids !== p.poids;
    // L'ajustement vaut pour l'objectif avec lequel il a été mesuré.
    if (!premier && etat.profil.objectif === p.objectif) for (const k of ['ajust', 'ajustLe']) if (etat.profil[k]) p[k] = etat.profil[k];
    etat.profil = p;
    // Un poids changé ici est une pesée du jour : il entre dans la courbe.
    if (pese) noterCorps(etat, cleDate(), { ...etat.suivi[cleDate()]?.corps, poids: p.poids }); ui.edition = false;
    if (premier) ui.onglet = 'accueil';
    sauver(); rendre(); scrollTo(0, 0);
    navigator.storage?.persist?.();
  },
};

document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) actions[el.dataset.act](el.dataset); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-chg]'); if (el) changements[el.dataset.chg](el); });
document.addEventListener('input', (e) => { if (e.target.dataset.inp === 'q') { ui.filtres.q = e.target.value; $('#resultats').innerHTML = resultats(); } else if (e.target.dataset.inp === 'aliment') $('#aliments').innerHTML = resultatsAliments(e.target.value); else if (e.target.dataset.inp === 'exercice') $('#exercices').innerHTML = sport.resultatsExercices(e.target.value); else if (e.target.dataset.inp === 'course') $('#trouves').innerHTML = courses.resultats(e.target.value); });
document.addEventListener('submit', (e) => { const f = e.target.dataset.form; if (f) { e.preventDefault(); formulaires[f](new FormData(e.target), e.target); } });

// Au retour dans l'app après minuit, « aujourd'hui » doit suivre la date.
let dateVue = cleDate();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && arretScan) fermer(); // la caméra ne reste pas allumée en arrière-plan
  if (document.hidden) rappels.enPartant(); else { rappels.synchro(); agenda.rafraichir(); }
  if (!document.hidden && dateVue !== cleDate()) { dateVue = cleDate(); ui.decalage = 0; ui.jourJournal = 0; if (!ui.edition) rendre(); }
});

rendre();
rappels.synchro();
agenda.rafraichir();
// En local, le mode hors ligne ne s'active qu'avec ?sw, pour toujours voir la dernière version.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) {
  const dejaActif = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (dejaActif) dire('Nouvelle version prête. Ferme et rouvre l’app pour l’utiliser.'); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
