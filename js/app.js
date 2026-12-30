import { ALIMENTS, ALLERGENES } from './data/aliments.js';
import { ACTIVITES, INTENSITES, OBJECTIFS, SPORTS, besoins } from './domaine/besoins.js';
import { REGIMES, additionner, allergenes, apports, arrondir, compatible, cout, mesurePratique, mesurePrecise } from './domaine/cuisine.js';
import { CATALOGUE, CRENEAUX, ORDRE, RECETTE, candidats, cibles, composer, creneauxDuJour, nouvelId, raisons, repasDepuis, tempsPour, trier } from './domaine/planning.js';
import { ajouterJours, charger, cleDate, ecartJours, effacer, enregistrer, erreursProfil, etatVide, lireEtat } from './stockage.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (x) => Math.round(x).toLocaleString('fr-FR');
const euros = (x) => x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const nombre = (x) => { const v = String(x).trim().replace(',', '.'); return v === '' ? NaN : Number(v); };

let etat = charger();
const ui = {
  onglet: 'accueil', decalage: 0, edition: !etat.profil, refuses: [],
  idee: { creneau: null, cat: '', page: 0 },
  filtres: { q: '', temps: '', type: '', cat: '', cuisine: '', objectif: '', budget: '', diff: '', favoris: false },
};
let feuille = null; // fonction qui rend la feuille ouverte

const CATEGORIES = { express: 'Express', rapide: 'Rapide', classique: 'Classique', elaboree: 'Élaborée', 'meal-prep': 'À l’avance', transportable: 'À emporter', 'sans-cuisson': 'Sans cuisson' };
const BUDGETS = { eco: 'Économique', moyen: 'Intermédiaire', eleve: 'Élevé' };
const DIFFICULTES = { 1: 'Facile', 2: 'Intermédiaire', 3: 'Avancée' };
const TYPES = { pdj: 'Petit-déjeuner', dej: 'Déjeuner', diner: 'Dîner', collation: 'Collation' };
const TEMPS = [5, 10, 15, 30, 45, 60];

// ---------- Données du jour ----------
const cleActive = () => ajouterJours(cleDate(), ui.decalage);
const jourVide = () => ({ sport: [], temps: {}, repas: [] });
const jour = (cle = cleActive()) => etat.jours[cle] || jourVide();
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

function sauver() {
  try { enregistrer(etat); } catch { dire('Enregistrement impossible : le stockage du téléphone est plein ou bloqué.'); }
}
let minuterie;
function dire(texte) {
  const m = $('#message');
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
  idees: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  recettes: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
};

function rendre() {
  const vues = { accueil: vueAccueil, idees: vueIdees, recettes: vueRecettes, profil: vueProfil };
  $('#vue').innerHTML = ui.edition ? vueFormulaire() : vues[ui.onglet]();
  $('#onglets').innerHTML = ui.edition ? '' : [['accueil', 'Accueil'], ['idees', 'Idées'], ['recettes', 'Recettes'], ['profil', 'Profil']]
    .map(([k, nom]) => `<button data-act="onglet" data-v="${k}" ${ui.onglet === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[k]}</svg>${nom}</button>`).join('');
  if (feuille) rendreFeuille();
}
function rendreFeuille() {
  const d = $('#feuille'), haut = d.scrollTop;
  d.innerHTML = `<div class="feuille">${feuille()}</div>`;
  if (!d.open) d.showModal();
  d.scrollTop = haut;
}
function ouvrir(f) { feuille = f; $('#feuille').scrollTop = 0; rendreFeuille(); $('#feuille').scrollTop = 0; }
function fermer() { feuille = null; $('#feuille').close(); }
$('#feuille').addEventListener('close', (e) => { if (!e.target.open) feuille = null; });
$('#feuille').addEventListener('click', (e) => { if (e.target === e.currentTarget) fermer(); });

const titreFeuille = (t, sous = '') => `<div class="ligne entre"><div><h2>${esc(t)}</h2>${sous ? `<p class="petit">${sous}</p>` : ''}</div><button class="rond" data-act="fermer" aria-label="Fermer">✕</button></div>`;
const dateLongue = (cle) => { const [a, m, j] = cle.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
const choixJour = () => `<div class="segments">${['Aujourd’hui', 'Demain'].map((t, i) => `<button data-act="decalage" data-v="${i}" ${pression(ui.decalage === i)}>${t}</button>`).join('')}</div>`;

function lignePlat({ act, id, emoji, nom, sous, plus = '' }) {
  return `<button class="plat" data-act="${act}" data-id="${id}" ${plus}><span class="vignette" aria-hidden="true">${emoji}</span><span><strong>${esc(nom)}</strong><span class="petit nb">${sous}</span></span></button>`;
}
const resume = (n) => `${n0(n.kcal)} kcal · ${n0(n.prot)} g de protéines`;
const quatre = (n) => `<div class="quatre nb">${[['kcal', 'kcal', ''], ['prot', 'protéines', ' g'], ['gluc', 'glucides', ' g'], ['lip', 'lipides', ' g']].map(([k, t, u]) => `<div><b>${n0(n[k])}${u}</b><span class="petit">${t}</span></div>`).join('')}</div>`;

// ---------- Accueil ----------
function vueAccueil() {
  const cle = cleActive(), j = jour(cle), b = besoins(etat.profil, j.sport);
  const t = additionner(j.repas.map((r) => apports(r.items)));
  const tour = 2 * Math.PI * 52, part = Math.min(t.kcal / b.kcal, 1);
  const creneaux = ORDRE.filter((c) => creneauxDuJour(etat.profil, j).includes(c) || j.repas.some((r) => r.creneau === c));
  const complet = creneauxDuJour(etat.profil, j).every((c) => j.repas.some((r) => r.creneau === c));
  const ecart = (t.kcal - b.kcal) / b.kcal;
  const conflit = j.repas.some((r) => !compatible(r.items, etat.profil));
  let note = '';
  if (conflit) note = 'Un repas prévu contient un aliment que ton profil exclut.';
  else if (complet && Math.abs(ecart) > 0.08) note = `Tes repas sont ${n0(Math.abs(t.kcal - b.kcal))} kcal ${ecart > 0 ? 'au-dessus' : 'en dessous'} de ton objectif du jour.`;
  else if (complet && t.prot < b.prot * 0.85) note = `Il manque environ ${n0(b.prot - t.prot)} g de protéines pour atteindre ton repère du jour.`;
  const macro = (nom, k, c) => `<div class="macro nb"><div class="ligne entre"><span>${nom}</span><span><b>${n0(t[k])}</b> / ${b[k]} g</span></div><div class="jauge" style="--c:var(--${c})"><i style="width:${Math.min(t[k] / b[k] * 100, 100)}%"></i></div></div>`;
  return `
  <header class="entete"><p class="petit">${dateLongue(cle)}</p><h1>Au menu</h1></header>
  ${choixJour()}
  <section class="carte" aria-label="Apports prévus">
    <div class="energie">
      <div class="anneau nb"><svg viewBox="0 0 124 124" aria-hidden="true"><circle cx="62" cy="62" r="52"/><circle class="plein" cx="62" cy="62" r="52" stroke-dasharray="${tour}" stroke-dashoffset="${tour * (1 - part)}" ${t.kcal ? '' : 'style="stroke:none"'}/></svg><div><b>${n0(t.kcal)}</b>sur ${n0(b.kcal)} kcal</div></div>
      <div class="macros">${macro('Protéines', 'prot', 'prot')}${macro('Glucides', 'gluc', 'gluc')}${macro('Lipides', 'lip', 'lip')}</div>
    </div>
    <p class="petit">${b.sport ? `Dont ${n0(b.sport)} kcal pour ton sport. ` : ''}Repère d’eau : ${b.eau.toLocaleString('fr-FR')} l. Ce sont des estimations.</p>
  </section>
  <section class="carte">
    <div class="ligne entre"><h2>Sport et temps</h2><button class="lien" data-act="journee">Modifier</button></div>
    <p>${j.sport.length ? j.sport.map((s) => `${SPORTS[s.type].emoji} ${SPORTS[s.type].nom}, ${s.heure.replace(':', ' h ')}, ${s.duree} min`).join('<br>') : 'Repos, aucune séance indiquée.'}</p>
  </section>
  ${note ? `<div class="note" role="status">${note}<button class="lien" data-act="composer" data-v="1">Réadapter les plats</button></div>` : ''}
  <section class="carte">
    <h2>Repas</h2>
    <div class="liste">${creneaux.map((c) => {
    const repas = j.repas.filter((r) => r.creneau === c);
    return `<div class="liste"><p class="petit">${CRENEAUX[c].nom}</p>${repas.map((r) => lignePlat({ act: 'repas', id: r.id, emoji: r.recette ? RECETTE[r.recette].emoji : '🍽️', nom: r.nom, sous: `${resume(apports(r.items))}${r.recette ? ` · ${RECETTE[r.recette].temps} min` : ''}${r.garde ? ' · gardé' : ''}` })).join('') || `<button class="lien" style="text-align:left" data-act="idee-creneau" data-v="${c}">Choisir un plat</button>`}</div>`;
  }).join('')}</div>
    <button class="btn" data-act="composer" data-v="1">${j.repas.length ? 'Proposer d’autres plats' : 'Composer cette journée'}</button>
    ${ui.decalage === 0 ? '<button class="btn second" data-act="composer" data-v="2">Composer aujourd’hui et demain</button>' : ''}
    <button class="lien" data-act="libre">Ajouter un repas libre</button>
  </section>`;
}

function composerJours(nb) {
  const cles = Array.from({ length: nb }, (_, i) => ajouterJours(cleActive(), i));
  const jours = cles.map((c) => jour(c));
  // Les plats affichés comptent comme récents : redemander donne autre chose.
  const r = recents(cles[0]);
  for (const c of cles) r.delete(c);
  for (const j of jours) for (const x of j.repas) if (x.recette && !x.garde) r.set(x.recette, 1);
  const { repas, manques } = composer(etat.profil, jours, { recents: r, favoris: etat.favoris });
  cles.forEach((c, i) => { jourEcrit(c).repas = repas[i]; });
  sauver();
  rendre();
  dire(manques.length ? `Aucun plat ne convient pour : ${[...new Set(manques.map((m) => CRENEAUX[m.creneau].nom.toLowerCase()))].join(', ')}. Donne-toi plus de temps ou allège tes restrictions.` : nb === 2 ? 'Deux journées composées' : 'Journée composée');
}

// ---------- Sport et temps du jour ----------
function feuilleJournee() {
  const cle = cleActive(), j = jour(cle);
  return `${titreFeuille('Sport et temps', dateLongue(cle))}
  <section class="carte"><h3>Séances</h3>
    ${j.sport.map((s, i) => `<div class="ligne entre"><span>${SPORTS[s.type].emoji} ${SPORTS[s.type].nom} · ${INTENSITES[s.intensite].toLowerCase()}<br><span class="petit">${s.heure}, ${s.duree} min</span></span><button class="rond" data-act="oter-sport" data-v="${i}" aria-label="Retirer la séance ${SPORTS[s.type].nom}">✕</button></div>`).join('') || '<p class="petit">Aucune séance ce jour-là.</p>'}
    <form data-form="sport" class="carte" style="padding:0">
      <div class="deux"><label class="champ">Sport<select name="type">${options(SPORTS, 'football')}</select></label>
      <label class="champ">Intensité<select name="intensite">${options(INTENSITES, 1)}</select></label></div>
      <div class="deux"><label class="champ">Début<input type="time" name="heure" value="18:00" required></label>
      <label class="champ">Durée (min)<input type="number" inputmode="numeric" name="duree" value="60" min="5" max="600" required></label></div>
      <button class="btn second">Ajouter la séance</button>
    </form></section>
  <section class="carte"><h3>Temps pour cuisiner</h3>
    ${creneauxDuJour(etat.profil, j).map((c) => `<label class="ligne entre"><span>${CRENEAUX[c].nom}</span><select class="saisie" style="width:150px" data-chg="temps-jour" data-v="${c}">${choixTemps(j.temps[c] ?? etat.profil.temps[c])}</select></label>`).join('')}
    ${tempsPour(etat.profil, j, 'diner') < (j.temps.diner ?? etat.profil.temps.diner) ? '<p class="petit">Ta séance finit tard : les dîners proposés prennent 20 minutes au plus.</p>' : ''}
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
  const liste = candidats(etat.profil, c, { cible, jour: j, recents: recents(cleActive()), favoris: etat.favoris, evites: actuels, filtre: cat ? (r) => r.cats.includes(cat) : null });
  return { liste, cible, fixes };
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
  ${choixJour()}
  <div class="puces defile" role="group" aria-label="Repas">${dispo.map((c) => `<button class="puce" data-act="idee-creneau" data-v="${c}" ${pression(ui.idee.creneau === c)}>${CRENEAUX[c].nom}</button>`).join('')}</div>
  <div class="puces defile" role="group" aria-label="Catégorie"><button class="puce" data-act="idee-cat" data-v="" ${pression(!ui.idee.cat)}>Toutes</button>${Object.entries(CATEGORIES).map(([k, v]) => `<button class="puce" data-act="idee-cat" data-v="${k}" ${pression(ui.idee.cat === k)}>${v}</button>`).join('')}</div>
  <section class="carte">
    ${cible ? `<p class="petit nb">Environ ${n0(cible.kcal)} kcal, en ${cible.temps >= 240 ? '60 min et plus' : `${cible.temps} min maximum`}</p>` : ''}
    <div class="liste">${page.map((c) => lignePlat({ act: 'idee', id: c.recette.id, emoji: c.recette.emoji, nom: c.recette.nom, sous: `${resume(c.n)}<br>${raisons(c, cible, fixes).join(' · ')}` })).join('') || '<p>Aucun plat ne correspond. Choisis une autre catégorie, ou donne-toi plus de temps dans « Sport et temps ».</p>'}</div>
    ${liste.length > 4 ? '<button class="btn second" data-act="idee-suite">Voir d’autres idées</button>' : ''}
    ${liste.length ? '<button class="btn" data-act="surprise">Surprends-moi</button>' : ''}
  </section>`;
}
function mettreAuMenu(id, creneau, items) {
  const j = jourEcrit();
  j.repas = trier([...j.repas.filter((r) => r.creneau !== creneau || !r.recette), { ...repasDepuis(creneau, { recette: RECETTE[id], items }), garde: true }]);
  sauver();
  fermer();
  rendre();
  dire(`Ajouté : ${CRENEAUX[creneau].nom.toLowerCase()}, ${ui.decalage ? 'demain' : 'aujourd’hui'}`);
}

// ---------- Fiche recette ----------
const listeIngredients = (items, fois = 1) => `<ul class="ingredients">${items.map(({ a, g }) => `<li><span>${esc(ALIMENTS[a].nom)}</span><span class="nb"><b>${mesurePrecise(a, g * fois)}</b><br><span class="petit">${mesurePratique(a, g * fois)}</span></span></li>`).join('')}</ul>`;
const etapes = (r) => `<section class="carte"><h3>Préparation</h3><p class="petit">${r.prep} min de préparation${r.cuisson ? `, ${r.cuisson} min de cuisson` : ', sans cuisson'} · ${DIFFICULTES[r.diff].toLowerCase()}</p><ol class="etapes">${r.etapes.map((e) => `<li>${esc(e)}</li>`).join('')}</ol></section>`;
const infos = (items) => { const al = allergenes(items); return `<p class="petit">Allergènes d’après les ingrédients : ${al.length ? al.map((a) => ALLERGENES[a].toLowerCase()).join(', ') : 'aucun repéré'}. Vérifie toujours les étiquettes.<br>Coût estimé : ${euros(cout(items))} par portion.</p>`; };

function ficheRecette(id, items, creneau) {
  const r = RECETTE[id];
  let personnes = 1;
  const f = () => {
    const ok = compatible(items, etat.profil);
    return `${titreFeuille(r.nom, `${r.cuisine} · ${r.temps} min`)}
    <div class="ligne"><span class="vignette" aria-hidden="true">${r.emoji}</span><button class="btn second" data-act="favori" data-id="${id}" ${pression(etat.favoris.includes(id))}>${etat.favoris.includes(id) ? '♥ Dans tes favoris' : '♡ Ajouter aux favoris'}</button></div>
    ${ok ? '' : '<div class="note">Cette recette contient un aliment que ton profil exclut.</div>'}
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
function ficheRepas(id) {
  let modifier = false, remplacer = false;
  const f = () => {
    const r = trouverRepas(id);
    if (!r) return titreFeuille('Repas supprimé');
    const rec = r.recette && RECETTE[r.recette];
    let autres = '';
    if (remplacer) {
      const j = jour(), fixes = j.repas.filter((x) => x.id !== id);
      const cible = cibles(etat.profil, { ...j }, fixes.filter((x) => x.creneau !== r.creneau))[r.creneau];
      const liste = cible ? candidats(etat.profil, r.creneau, { cible, jour: j, recents: recents(cleActive()), favoris: etat.favoris, evites: new Set(j.repas.map((x) => x.recette)) }).slice(0, 5) : [];
      f.choix = liste;
      autres = `<section class="carte"><h3>Remplacer par</h3><div class="liste">${liste.map((c) => lignePlat({ act: 'remplacer-par', id: c.recette.id, emoji: c.recette.emoji, nom: c.recette.nom, sous: `${resume(c.n)}<br>${raisons(c, cible, fixes).join(' · ')}` })).join('') || '<p>Aucun autre plat ne convient avec ce temps et tes restrictions.</p>'}</div></section>`;
    }
    return `${titreFeuille(r.nom, `${CRENEAUX[r.creneau].nom}${rec ? ` · ${rec.temps} min` : ' · repas libre'}`)}
    <section class="carte">${quatre(apports(r.items))}</section>
    <div class="puces"><button class="puce" data-act="remplacer" ${pression(remplacer)}>Remplacer</button><button class="puce" data-act="garder" ${pression(r.garde)}>${r.garde ? 'Gardé' : 'Garder ce plat'}</button><button class="puce" data-act="supprimer-repas">Supprimer</button></div>
    ${autres}
    <section class="carte"><div class="ligne entre"><h3>Ingrédients</h3><button class="lien" data-act="modifier">${modifier ? 'Terminer' : 'Modifier'}</button></div>
      ${modifier ? `<ul class="ingredients">${r.items.map(({ a, g }, i) => `<li><span>${esc(ALIMENTS[a].nom)}</span><span class="ligne"><input type="text" inputmode="numeric" value="${g}" data-chg="quantite" data-v="${i}" aria-label="Quantité de ${esc(ALIMENTS[a].nom)} en ${ALIMENTS[a].ml ? 'ml' : 'g'}">${ALIMENTS[a].ml ? 'ml' : 'g'}<button class="rond" data-act="oter-ingredient" data-v="${i}" aria-label="Retirer ${esc(ALIMENTS[a].nom)}">✕</button></span></li>`).join('')}</ul>
      <label class="champ">Ajouter un ingrédient<select data-chg="ajouter-ingredient">${optionsAliments()}</select></label>` : `${listeIngredients(r.items)}${infos(r.items)}`}</section>
    ${rec ? etapes(rec) : ''}`;
  };
  f.id = id;
  f.basculer = (quoi) => { if (quoi === 'modifier') modifier = !modifier; else remplacer = !remplacer; };
  ouvrir(f);
}
const optionsAliments = () => '<option value="">Choisir un aliment</option>' + Object.values(ALIMENTS).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((a) => `<option value="${a.id}">${esc(a.nom)}</option>`).join('');

// ---------- Repas libre ----------
function feuilleLibre() {
  const h = new Date().getHours();
  const b = { nom: '', creneau: h < 10 ? 'pdj' : h < 15 ? 'dej' : h < 18 ? 'collation' : 'diner', items: [] };
  const f = () => `${titreFeuille('Repas libre', 'Mange ce que tu veux, les totaux suivent.')}
  <section class="carte"><label class="champ">Nom<input data-chg="libre-nom" value="${esc(b.nom)}" maxlength="80" placeholder="Par exemple : resto entre amis"></label>
  <label class="champ">Moment<select data-chg="libre-creneau">${options(CRENEAUX, b.creneau)}</select></label></section>
  <section class="carte"><h3>Aliments</h3>
  ${b.items.length ? `<ul class="ingredients">${b.items.map(({ a, g }, i) => `<li><span>${esc(ALIMENTS[a].nom)}<br><span class="petit">${mesurePratique(a, g)}</span></span><span class="ligne"><input type="text" inputmode="numeric" value="${g}" data-chg="libre-g" data-v="${i}" aria-label="Quantité de ${esc(ALIMENTS[a].nom)}">${ALIMENTS[a].ml ? 'ml' : 'g'}<button class="rond" data-act="libre-oter" data-v="${i}" aria-label="Retirer ${esc(ALIMENTS[a].nom)}">✕</button></span></li>`).join('')}</ul>${quatre(apports(b.items))}` : ''}
  <label class="champ">Ajouter un aliment<select data-chg="libre-ajout">${optionsAliments()}</select></label>
  <p class="petit">Les poids des féculents sont donnés crus.</p></section>
  <button class="btn" data-act="libre-valider">Ajouter au menu</button>`;
  f.brouillon = b;
  ouvrir(f);
}

// ---------- Catalogue ----------
function vueRecettes() {
  const F = ui.filtres;
  const cuisines = Object.fromEntries([...new Set(CATALOGUE.map((r) => r.cuisine))].sort().map((c) => [c, c]));
  const sel = (k, nom, table) => `<label class="champ">${nom}<select data-chg="filtre" data-v="${k}">${options(table, F[k], 'Tous')}</select></label>`;
  const actifs = ['temps', 'type', 'cat', 'cuisine', 'objectif', 'budget', 'diff'].filter((k) => F[k]).length;
  return `
  <header class="entete"><p class="petit">${CATALOGUE.length} recettes</p><h1>Recettes</h1></header>
  <input class="saisie" type="search" data-inp="q" value="${esc(F.q)}" placeholder="Plat ou ingrédient" aria-label="Rechercher un plat ou un ingrédient">
  <div class="puces"><button class="puce" style="background:${F.favoris ? '' : 'var(--carte)'}" data-act="filtre-favoris" ${pression(F.favoris)}>♥ Favoris</button>${actifs || F.q || F.favoris ? '<button class="lien" data-act="filtres-zero">Tout effacer</button>' : ''}</div>
  <details class="carte" ${ui.filtresOuverts ? 'open' : ''}><summary><b>Filtres</b>${actifs ? ` (${actifs})` : ''}</summary><div class="deux" style="margin-top:14px">
    ${sel('temps', 'Temps', { 5: '5 min', 10: '10 min', 15: '15 min', 30: '30 min', 45: '45 min', 60: '60 min et plus' })}
    ${sel('type', 'Repas', TYPES)}${sel('cat', 'Catégorie', CATEGORIES)}${sel('cuisine', 'Cuisine', cuisines)}
    ${sel('objectif', 'Objectif', { masse: 'Prise de masse', seche: 'Sèche', maintien: 'Maintien', performance: 'Performance' })}
    ${sel('budget', 'Budget', BUDGETS)}${sel('diff', 'Difficulté', DIFFICULTES)}</div></details>
  <section class="carte" id="resultats">${resultats()}</section>`;
}
const sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase();
function resultats() {
  const F = ui.filtres, q = sansAccent(F.q.trim());
  const l = CATALOGUE.filter((r) => compatible(r.items, etat.profil)
    && (!q || sansAccent(r.nom).includes(q) || r.items.some((i) => sansAccent(ALIMENTS[i.a].nom).includes(q)))
    && (!F.temps || F.temps === '60' || r.temps <= +F.temps) && (!F.type || r.types.includes(F.type)) && (!F.cat || r.cats.includes(F.cat))
    && (!F.cuisine || r.cuisine === F.cuisine) && (!F.objectif || r.objectifs.includes(F.objectif)) && (!F.budget || r.budget === F.budget)
    && (!F.diff || r.diff === +F.diff) && (!F.favoris || etat.favoris.includes(r.id)));
  return `<p class="petit">${l.length} compatible${l.length > 1 ? 's' : ''} avec ton profil</p><div class="liste">${l.map((r) => lignePlat({ act: 'recette', id: r.id, emoji: r.emoji, nom: r.nom, sous: `${resume(r.n)}<br>${r.temps} min · ${r.cuisine} · ${euros(r.prix)} environ` })).join('')}</div>${l.length ? '' : '<p>Aucune recette ne correspond à ces filtres.</p>'}`;
}

// ---------- Profil ----------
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
  <section class="carte"><h2>Tes données</h2><p class="petit">Elles restent sur cet appareil. Exporte-les de temps en temps : si tu supprimes l’app, elles disparaissent avec.</p>
    <button class="btn second" data-act="exporter">Exporter une sauvegarde</button>
    <label class="btn second" style="display:grid;place-items:center;cursor:pointer">Importer une sauvegarde<input type="file" accept="application/json,.json" data-chg="importer" style="position:absolute;opacity:0;width:1px;height:1px"></label>
    <button class="btn danger" data-act="effacer">Effacer toutes mes données</button></section>
  <p class="petit">Valeurs nutritionnelles : Anses, table Ciqual. Prix : estimations, non relevés en magasin.</p>`;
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
      <label class="champ">Budget<select name="budget">${options({ eco: 'Économique', moyen: 'Équilibré', libre: 'Sans limite' }, p.budget)}</select></label>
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

// ---------- Actions ----------
const actions = {
  onglet: ({ v }) => { ui.onglet = v; ui.idee.page = 0; rendre(); scrollTo(0, 0); },
  decalage: ({ v }) => { ui.decalage = +v; ui.idee.page = 0; rendre(); },
  fermer,
  journee: () => ouvrir(feuilleJournee),
  composer: ({ v }) => { if ($('#feuille').open) fermer(); composerJours(+v); },
  'oter-sport': ({ v }) => { jourEcrit().sport.splice(+v, 1); sauver(); rendre(); },
  libre: feuilleLibre,
  'libre-oter': ({ v }) => { feuille.brouillon.items.splice(+v, 1); rendreFeuille(); },
  'libre-valider': () => {
    const b = feuille.brouillon;
    if (!b.items.length) return dire('Ajoute au moins un aliment.');
    const j = jourEcrit();
    j.repas = trier([...j.repas, { id: nouvelId(), creneau: b.creneau, recette: null, nom: b.nom.trim() || 'Repas libre', items: b.items, garde: true }]);
    sauver(); fermer(); rendre();
  },
  'idee-creneau': ({ v }) => { ui.onglet = 'idees'; ui.idee = { ...ui.idee, creneau: v, page: 0 }; rendre(); },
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
  modifier: () => { feuille.basculer('modifier'); rendreFeuille(); },
  remplacer: () => { feuille.basculer('remplacer'); rendreFeuille(); },
  garder: () => { const r = trouverRepas(feuille.id); r.garde = !r.garde; sauver(); rendre(); },
  'supprimer-repas': () => { const j = jourEcrit(), id = feuille.id; j.repas = j.repas.filter((r) => r.id !== id); sauver(); fermer(); rendre(); dire('Repas supprimé'); },
  'remplacer-par': ({ id }) => {
    const c = feuille.choix.find((x) => x.recette.id === id), j = jourEcrit(), ancien = feuille.id;
    j.repas = j.repas.map((r) => (r.id === ancien ? { ...repasDepuis(r.creneau, c), garde: true } : r));
    sauver(); fermer(); rendre(); dire(`Remplacé par ${c.recette.nom}`);
  },
  'oter-ingredient': ({ v }) => {
    const r = trouverRepas(feuille.id);
    if (r.items.length === 1) return dire('Il faut au moins un ingrédient. Tu peux supprimer le repas.');
    r.items.splice(+v, 1); r.garde = true; sauver(); rendre();
  },
  'filtre-favoris': () => { ui.filtres.favoris = !ui.filtres.favoris; rendre(); },
  'filtres-zero': () => { for (const k in ui.filtres) ui.filtres[k] = k === 'favoris' ? false : ''; rendre(); },
  editer: () => { ui.edition = true; ui.refuses = [...etat.profil.refuses]; rendre(); scrollTo(0, 0); },
  annuler: () => { ui.edition = false; rendre(); scrollTo(0, 0); },
  accepter: ({ id }) => { ui.refuses = ui.refuses.filter((a) => a !== id); $('#refuses').innerHTML = pucesRefuses(); },
  exporter,
  effacer: () => confirmer('Tout effacer ?', 'Ton profil, tes repas et tes favoris seront supprimés de cet appareil. C’est définitif, sauf si tu as exporté une sauvegarde.', 'Tout effacer', () => { effacer(); etat = etatVide(); ui.edition = true; ui.refuses = []; ui.onglet = 'accueil'; fermer(); rendre(); scrollTo(0, 0); }),
  confirmer: () => feuille.suite(),
};

const quantite = (el) => { const g = Math.round(nombre(el.value)); if (g >= 1 && g <= 5000) return g; dire('Indique une quantité entre 1 et 5000.'); return null; };
const portionUsuelle = (a) => { const u = Object.values(ALIMENTS[a].u); return u.length ? arrondir(a, Math.max(...u)) : 100; };
const changements = {
  'temps-jour': (el) => { jourEcrit().temps[el.dataset.v] = +el.value; sauver(); rendre(); },
  quantite: (el) => { const g = quantite(el), r = trouverRepas(feuille.id); if (g) { r.items[+el.dataset.v].g = g; r.garde = true; sauver(); } rendre(); },
  'ajouter-ingredient': (el) => { if (!el.value) return; const r = trouverRepas(feuille.id); r.items.push({ a: el.value, g: portionUsuelle(el.value) }); r.garde = true; sauver(); rendre(); },
  'libre-nom': (el) => { feuille.brouillon.nom = el.value; },
  'libre-creneau': (el) => { feuille.brouillon.creneau = el.value; },
  'libre-ajout': (el) => { if (el.value) { feuille.brouillon.items.push({ a: el.value, g: portionUsuelle(el.value) }); rendreFeuille(); } },
  'libre-g': (el) => { const g = quantite(el); if (g) feuille.brouillon.items[+el.dataset.v].g = g; rendreFeuille(); },
  filtre: (el) => { ui.filtres[el.dataset.v] = el.value; ui.filtresOuverts = true; rendre(); },
  refuser: (el) => { if (el.value && !ui.refuses.includes(el.value)) ui.refuses.push(el.value); el.value = ''; $('#refuses').innerHTML = pucesRefuses(); },
  importer: async (el) => {
    const f = el.files[0];
    el.value = '';
    if (!f) return;
    let nouveau;
    try { nouveau = lireEtat(JSON.parse(await f.text())); } catch { return dire('Ce fichier n’est pas une sauvegarde valable. Rien n’a changé.'); }
    confirmer('Remplacer tes données ?', `La sauvegarde contient ${Object.keys(nouveau.jours).length} jour(s). Elle remplacera tout ce qui est sur cet appareil.`, 'Remplacer', () => { etat = nouveau; ui.edition = !etat.profil; sauver(); fermer(); rendre(); dire('Sauvegarde importée'); });
  },
};
const formulaires = {
  sport: (d) => {
    const s = { type: d.get('type'), intensite: +d.get('intensite'), heure: d.get('heure'), duree: Math.round(nombre(d.get('duree'))) };
    if (!s.heure || !(s.duree >= 5 && s.duree <= 600)) return dire('Indique une heure et une durée entre 5 et 600 minutes.');
    jourEcrit().sport.push(s); sauver(); rendre();
  },
  profil: (d, form) => {
    const p = { age: Math.floor(nombre(d.get('age'))), taille: nombre(d.get('taille')), poids: nombre(d.get('poids')) };
    const e = erreursProfil(p);
    form.querySelectorAll('[data-err]').forEach((x) => { x.textContent = e[x.dataset.err] || ''; });
    if (Object.keys(e).length) { form.elements[Object.keys(e)[0]].focus(); return; }
    for (const k of ['sexe', 'objectif', 'activite', 'regime', 'budget']) p[k] = d.get(k);
    p.allergies = d.getAll('allergies'); p.refuses = [...ui.refuses]; p.collation = d.has('collation');
    p.temps = Object.fromEntries(ORDRE.map((c) => [c, +d.get(`temps-${c}`)]));
    const premier = !etat.profil;
    etat.profil = p; ui.edition = false;
    if (premier) ui.onglet = 'accueil';
    sauver(); rendre(); scrollTo(0, 0);
    navigator.storage?.persist?.();
  },
};

document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) actions[el.dataset.act](el.dataset); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-chg]'); if (el) changements[el.dataset.chg](el); });
document.addEventListener('input', (e) => { if (e.target.dataset.inp === 'q') { ui.filtres.q = e.target.value; $('#resultats').innerHTML = resultats(); } });
document.addEventListener('submit', (e) => { const f = e.target.dataset.form; if (f) { e.preventDefault(); formulaires[f](new FormData(e.target), e.target); } });

// Au retour dans l'app après minuit, « aujourd'hui » doit suivre la date.
let dateVue = cleDate();
document.addEventListener('visibilitychange', () => { if (!document.hidden && dateVue !== cleDate()) { dateVue = cleDate(); ui.decalage = 0; if (!ui.edition) rendre(); } });

rendre();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
