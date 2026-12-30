// Onglet Suivi, parties Santé et Bilan : eau, sommeil, forme, corps, compléments, semaine.
import { ALLERGENES } from './data/aliments.js';
import { ajouterJours, cleDate, ecartJours, lundi } from './domaine/dates.js';
import { nouvelId } from './domaine/planning.js';
import { comptees } from './domaine/sport.js';
import { COMPLEMENTS, FORME, MACROS, MESURES_CORPS, QUALITES, UNITES, annulerPrise, bilanSemaine, boire, conseilForme, dosesRestantes, dureeNuit, mesures, motForme, noteForme, noterCorps, objectifEau, prendre, prevus, prisesDe, suiviDu, suiviEcrit, texteDuree } from './domaine/suivi.js';
import { colonnes, courbe } from './graphiques.js';

const LETTRES = { 1: 'L', 2: 'M', 3: 'M', 4: 'J', 5: 'V', 6: 'S', 7: 'D' };
const NOMS = { 1: 'Lundi', 2: 'Mardi', 3: 'Mercredi', 4: 'Jeudi', 5: 'Vendredi', 6: 'Samedi', 7: 'Dimanche' };

/** `o` : outils de l'app (état, rendu, feuilles). `o.cle()` : jour affiché. */
export function creerSuivi(o) {
  const { esc, n0, nombre, options, pression, titreFeuille, dateLongue } = o;
  const vue = { semaine: 0, mesure: 'poids' };
  const etat = () => o.etat(), auj = () => cleDate();
  const courte = (cle) => `${+cle.slice(8)}/${+cle.slice(5, 7)}`;
  const n1 = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const litres = (ml) => `${(ml / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} l`;
  const signe = (x, u) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${n1(Math.abs(x))} ${u}`;
  const quantite = (q, unite) => `${n1(q)} ${unite}${['g', 'ml'].includes(unite) || q < 2 ? '' : 's'}`;
  const heure = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const maj = (message) => { o.sauver(); o.rendre(); if (message) o.dire(message); };
  const fini = (message) => { o.fermer(); maj(message); };
  const eauDu = (cle) => { const s = suiviDu(etat(), cle), but = cle < auj() && s.but ? s.but : objectifEau(etat(), comptees(etat(), cle, auj())); return { ml: s.eau || 0, but }; };

  // ---------- Morceaux ----------
  function blocEau(cle) {
    const { ml, but } = eauDu(cle), { verre } = etat().reglages;
    return `<div class="macro nb"><div class="ligne entre"><span>Eau</span><span><b>${litres(ml)}</b> / ${litres(but)}</span></div><div class="jauge haute" style="--c:var(--lip)"><i style="width:${Math.min(ml / but, 1) * 100}%"></i></div></div>
      <div class="ligne"><button class="btn second court" data-act="eau" data-v="${verre}" data-id="${cle}">+ ${verre} ml</button><button class="btn second court" data-act="eau" data-v="500" data-id="${cle}">+ 500 ml</button><button class="rond" data-act="eau" data-v="${-verre}" data-id="${cle}" aria-label="Retirer ${verre} ml" ${ml ? '' : 'disabled'}>−</button></div>`;
  }
  function lignePrise(c, cle) {
    const l = prisesDe(etat(), cle, c.id), reste = dosesRestantes(c);
    const peu = reste !== null && reste <= 5 ? ` · ${reste ? `reste ${reste} dose${reste > 1 ? 's' : ''}` : 'stock vide'}` : '';
    return `<div class="ligne article"><button class="texte" data-act="complement" data-id="${c.id}"><strong>${COMPLEMENTS[c.type].emoji} ${esc(c.nom)}</strong><span class="petit nb">${quantite(c.dose, c.unite)}${c.heure ? ` · ${c.heure.replace(':', ' h ')}` : ''}${l.length > 1 ? ` · ${l.length} prises` : ''}${peu}</span></button><button class="coche" data-act="prise" data-id="${c.id}" data-v="${cle}" ${pression(l.length)} aria-label="${esc(c.nom)} : pris">✓</button></div>`;
  }

  /** Carte de l'accueil : l'essentiel du jour en une touche. */
  function accueil() {
    const cle = auj(), s = suiviDu(etat(), cle), c = prevus(etat(), cle), n = noteForme(s.forme), conseil = conseilForme(etat(), cle, auj());
    return `<section class="carte"><div class="ligne entre"><h2>Ma forme</h2><button class="lien" data-act="suivi-voir" data-v="sante">Voir mon suivi</button></div>
      ${blocEau(cle)}
      <div class="deux"><button class="btn neutre court" data-act="nuit" data-id="${cle}">${s.nuit ? `Nuit : ${texteDuree(dureeNuit(s.nuit))}` : 'Noter ma nuit'}</button><button class="btn neutre court" data-act="forme" data-id="${cle}">${n ? motForme(n) : 'Noter ma forme'}</button></div>
      ${c.length ? `<div class="liste">${c.map((x) => lignePrise(x, cle)).join('')}</div>` : ''}
      ${conseil ? `<p class="petit">${conseil}</p>` : ''}</section>
    ${bilanPret()}`;
  }
  /** En début de semaine, signale le bilan de la semaine finie s'il contient quelque chose. */
  function bilanPret() {
    const debut = lundi(auj());
    if (ecartJours(debut, auj()) > 1) return '';
    const b = semaine(-1);
    return b.nutrition.n + b.eau.n + b.sommeil.n + b.forme.n + b.sport.faites ? '<div class="note">Ton bilan de la semaine dernière est prêt.<button class="lien" data-act="suivi-voir" data-v="bilan" data-id="-1">Le lire</button></div>' : '';
  }

  // ---------- Santé ----------
  function sante(cle) {
    const e = etat(), s = suiviDu(e, cle), n = noteForme(s.forme), dus = prevus(e, cle), autres = e.complements.filter((c) => c.actif && !dus.includes(c));
    const jours = Array.from({ length: 14 }, (_, i) => ajouterJours(auj(), i - 13));
    const pts = (f, texte) => jours.map((c) => ({ v: f(suiviDu(e, c)) || 0, nom: c === auj() ? 'Aujourd’hui' : courte(c), court: courte(c), texte: f(suiviDu(e, c)) ? texte(f(suiviDu(e, c))) : 'non noté' }));
    const graphe = (titre, f, texte, nom) => (jours.some((c) => f(suiviDu(e, c))) ? `<details><summary class="petit">${titre}</summary>${colonnes(pts(f, texte), nom)}</details>` : '');
    const prises = s.prises || [];
    return `<section class="carte"><div class="ligne entre"><h2>Hydratation</h2><button class="lien" data-act="reglages-suivi">Régler</button></div>${blocEau(cle)}
      <p class="petit">Repère indicatif, augmenté les jours de sport. Écoute ta soif.</p>${graphe('Deux dernières semaines', (x) => (x.eau || 0) / 1000, (v) => `${n1(v)} l`, 'Litres bus')}</section>
    <section class="carte"><div class="ligne entre"><h2>Sommeil</h2><button class="lien" data-act="nuit" data-id="${cle}">${s.nuit ? 'Modifier' : 'Noter'}</button></div>
      ${s.nuit ? `<p class="nb"><b>${texteDuree(dureeNuit(s.nuit))}</b>, de ${s.nuit.coucher.replace(':', ' h ')} à ${s.nuit.lever.replace(':', ' h ')}${s.nuit.qualite ? ` · ${QUALITES[s.nuit.qualite - 1].toLowerCase()}` : ''}</p>` : '<p class="petit">Nuit qui se termine ce jour-là, pas encore notée.</p>'}
      ${graphe('Deux dernières semaines', (x) => (x.nuit ? dureeNuit(x.nuit) / 60 : 0), (v) => texteDuree(v * 60), 'Heures de sommeil')}</section>
    <section class="carte"><div class="ligne entre"><h2>Récupération</h2><button class="lien" data-act="forme" data-id="${cle}">${s.forme ? 'Modifier' : 'Noter'}</button></div>
      ${s.forme ? `<p><b>${motForme(n)}</b></p><p class="petit">${Object.entries(FORME).filter(([k]) => s.forme[k]).map(([k, [t, l]]) => `${t} : ${l[s.forme[k] - 1].toLowerCase()}`).join(' · ')}</p>${s.forme.note ? `<p class="petit">${esc(s.forme.note)}</p>` : ''}` : '<p class="petit">Énergie, courbatures et motivation, en trois touches.</p>'}
      ${graphe('Deux dernières semaines', (x) => noteForme(x.forme), (v) => `${n1(v)} sur 5`, 'Forme sur 5')}</section>
    <section class="carte"><div class="ligne entre"><h2>Compléments</h2><button class="lien" data-act="complement-neuf">Ajouter</button></div>
      ${dus.length ? `<div class="liste">${dus.map((c) => lignePrise(c, cle)).join('')}</div>` : ''}
      ${autres.length ? `<p class="petit">Pas prévus ce jour-là</p><div class="liste">${autres.map((c) => lignePrise(c, cle)).join('')}</div>` : ''}
      ${prises.length ? `<details><summary class="petit">Prises du jour (${prises.length})</summary><div class="liste">${prises.map((p) => `<div class="ligne entre"><span>${esc(p.nom)}<br><span class="petit nb">${p.heure.replace(':', ' h ')} · ${quantite(p.q, p.unite)}${p.kcal ? ` · ${n0(p.kcal)} kcal` : ''}</span></span><button class="rond" data-act="prise-oter" data-id="${p.id}" data-v="${cle}" aria-label="Retirer la prise de ${esc(p.nom)}">✕</button></div>`).join('')}</div></details>` : ''}
      ${e.complements.some((c) => !c.actif) ? `<details><summary class="petit">En pause</summary><div class="puces" style="margin-top:8px">${e.complements.filter((c) => !c.actif).map((c) => `<button class="puce longue" data-act="complement" data-id="${c.id}">${esc(c.nom)}</button>`).join('')}</div></details>` : ''}
      <p class="petit">${e.complements.length ? 'L’app suit tes prises, elle ne recommande ni produit ni dose.' : 'Rien à noter si tu n’en prends pas : une alimentation variée suffit souvent. L’app suit, elle ne recommande rien.'}</p></section>
    ${corps(cle)}`;
  }
  function corps(cle) {
    const e = etat(), dispo = Object.keys(MESURES_CORPS).filter((k) => mesures(e, k).length), k = dispo.includes(vue.mesure) ? vue.mesure : dispo[0];
    const l = k ? mesures(e, k) : [], u = k && MESURES_CORPS[k][1];
    return `<section class="carte"><div class="ligne entre"><h2>Corps</h2><button class="lien" data-act="corps" data-id="${cle}">Noter</button></div>
      ${dispo.length > 1 ? `<div class="puces">${dispo.map((x) => `<button class="puce" data-act="corps-mesure" data-v="${x}" ${pression(x === k)}>${MESURES_CORPS[x][0]}</button>`).join('')}</div>` : ''}
      ${l.length ? courbe(l.map((p) => ({ x: ecartJours(l[0].cle, p.cle), v: p.v, nom: dateLongue(p.cle), court: courte(p.cle), texte: `${n1(p.v)} ${u}` })), MESURES_CORPS[k][0]) : '<p class="petit">Note ton poids une à deux fois par semaine, le matin : la tendance compte plus qu’une pesée.</p>'}
      ${l.length > 1 ? `<p class="petit nb">${signe(l.at(-1).v - l[0].v, u)} depuis le ${courte(l[0].cle)}.</p>` : ''}</section>`;
  }

  // ---------- Feuilles ----------
  function feuilleNuit(cle) {
    const veille = Object.keys(etat().suivi).sort().filter((c) => c < cle && etat().suivi[c].nuit).at(-1), s = suiviDu(etat(), cle).nuit;
    const d = s || { ...(veille ? etat().suivi[veille].nuit : { coucher: '23:00', lever: '07:00' }), qualite: null };
    const f = () => `${titreFeuille('Ma nuit', `Terminée ${dateLongue(cle)}`)}<form data-form="nuit" class="carte" novalidate>
      <div class="deux"><label class="champ">Coucher<input type="time" name="coucher" value="${d.coucher}"></label><label class="champ">Réveil<input type="time" name="lever" value="${d.lever}"></label></div>
      <fieldset><legend>Qualité ressentie</legend><div class="puces">${QUALITES.map((t, i) => `<label class="puce"><input type="radio" name="qualite" value="${i + 1}" ${d.qualite === i + 1 ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>
      <button class="btn">Enregistrer</button></form>${s ? '<button class="btn danger" data-act="nuit-oter">Effacer cette nuit</button>' : ''}`;
    f.cle = cle;
    o.ouvrir(f);
  }
  function feuilleForme(cle) {
    const s = suiviDu(etat(), cle).forme || {};
    const f = () => `${titreFeuille('Ma forme', dateLongue(cle))}<form data-form="forme" class="carte" novalidate>
      ${Object.entries(FORME).map(([k, [t, l]]) => `<fieldset><legend>${t}</legend><div class="puces">${l.map((x, i) => `<label class="puce"><input type="radio" name="${k}" value="${i + 1}" ${s[k] === i + 1 ? 'checked' : ''}>${x}</label>`).join('')}</div></fieldset>`).join('')}
      <label class="champ">Commentaire (facultatif)<textarea name="note" rows="2" maxlength="300">${esc(s.note || '')}</textarea></label>
      <button class="btn">Enregistrer</button></form>${s.energie || s.courbatures || s.motivation ? '<button class="btn danger" data-act="forme-oter">Effacer</button>' : ''}`;
    f.cle = cle;
    o.ouvrir(f);
  }
  function feuilleCorps(cle) {
    const s = suiviDu(etat(), cle).corps || {};
    const champ = (k) => `<label class="champ">${MESURES_CORPS[k][0]} (${MESURES_CORPS[k][1]})<input name="${k}" type="text" inputmode="decimal" autocomplete="off" value="${s[k] ? String(s[k]).replace('.', ',') : ''}"></label>`;
    const f = () => `${titreFeuille('Mes mesures', dateLongue(cle))}<form data-form="corps" class="carte" novalidate>
      <div class="deux">${champ('poids')}${champ('ventre')}</div>
      <details ${['poitrine', 'hanches', 'bras', 'cuisse'].some((k) => s[k]) ? 'open' : ''}><summary class="petit">Autres mensurations</summary><div class="deux" style="margin-top:10px">${['poitrine', 'hanches', 'bras', 'cuisse'].map(champ).join('')}</div></details>
      <p class="petit">Remplis ce que tu veux. Ton dernier poids sert à recalculer tes besoins.</p><button class="btn">Enregistrer</button></form>`;
    f.cle = cle;
    o.ouvrir(f);
  }
  function feuilleReglages() {
    const r = etat().reglages;
    const f = () => `${titreFeuille('Eau et sommeil')}<form data-form="reglages-suivi" class="carte" novalidate>
      <label class="champ">Objectif d’eau par jour de repos (ml)<input name="eau" type="text" inputmode="numeric" value="${r.eau ?? ''}" placeholder="Calculé : ${objectifEau({ ...etat(), reglages: { ...r, eau: null } }, [])}"></label><p class="petit">Vide, il est calculé selon ton poids. Le sport s’ajoute dans les deux cas.</p>
      <label class="champ">Mon verre ou ma gourde (ml)<input name="verre" type="text" inputmode="numeric" value="${r.verre}"></label>
      <label class="champ">Objectif de sommeil<select name="nuit">${options(Object.fromEntries([360, 390, 420, 450, 480, 510, 540, 570, 600].map((m) => [m, texteDuree(m)])), r.nuit)}</select></label>
      <button class="btn">Enregistrer</button></form>`;
    o.ouvrir(f);
  }
  const neuf = () => ({ id: null, type: 'whey', nom: '', marque: '', compo: '', dose: null, unite: 'g', jours: [1, 2, 3, 4, 5, 6, 7], heure: '', kcal: null, prot: null, gluc: null, lip: null, stock: null, actif: true, debut: auj() });
  function feuilleComplement(source) {
    const b = { ...source, jours: [...source.jours] };
    const val = (v) => (v === null ? '' : String(v).replace('.', ','));
    const champ = (k, t, mode = 'decimal') => `<label class="champ">${t}<input data-chg="cp" data-v="${k}" type="text" inputmode="${mode}" autocomplete="off" value="${esc(val(b[k]))}"></label>`;
    const f = () => {
      const T = COMPLEMENTS[b.type], risque = T.all.filter((a) => etat().profil.allergies.includes(a));
      return `${titreFeuille(b.id ? b.nom : 'Nouveau complément')}
      ${risque.length ? `<div class="note danger" role="alert"><b>Attention : ce type de produit vient souvent d’un allergène que tu as indiqué (${risque.map((a) => ALLERGENES[a].toLowerCase()).join(', ')}). Vérifie l’étiquette.</b></div>` : ''}
      <section class="carte"><label class="champ">Type<select data-chg="cp-type">${options(COMPLEMENTS, b.type)}</select></label>
        <label class="champ">Nom<input data-chg="cp-texte" data-v="nom" maxlength="60" value="${esc(b.nom)}" placeholder="${T.nom}"></label>
        <label class="champ">Marque<input data-chg="cp-texte" data-v="marque" maxlength="60" value="${esc(b.marque)}"></label>
        <label class="champ">Composition (facultatif)<textarea data-chg="cp-texte" data-v="compo" rows="2" maxlength="500">${esc(b.compo)}</textarea></label></section>
      <section class="carte"><h3>Une dose</h3><div class="deux">${champ('dose', 'Quantité')}<label class="champ">Unité<select data-chg="cp-unite">${options(Object.fromEntries(UNITES.map((u) => [u, u])), b.unite)}</select></label></div>
        <p class="petit">Recopie la dose de l’étiquette ou celle de ton professionnel de santé.</p>
        ${T.muet ? `<p class="petit">Aucune calorie comptée pour ce type.</p>` : `<div class="deux">${champ('kcal', 'Calories (kcal)')}${champ('prot', 'Protéines (g)')}${champ('gluc', 'Glucides (g)')}${champ('lip', 'Lipides (g)')}</div><p class="petit">Valeurs pour une dose, d’après l’étiquette. Vides, elles ne sont pas comptées.</p>`}</section>
      <section class="carte"><h3>Quand</h3><div class="semaine-jours">${Object.entries(LETTRES).map(([d, t]) => `<button class="puce" data-act="cp-jour" data-v="${d}" ${pression(b.jours.includes(+d))} aria-label="${NOMS[d]}">${t}</button>`).join('')}</div>
        <p class="petit">${b.jours.length ? '' : 'Aucun jour : tu le notes quand tu en prends.'}</p><label class="champ">Heure (facultatif)<input type="time" data-chg="cp-texte" data-v="heure" value="${b.heure}"></label></section>
      <section class="carte">${champ('stock', `En stock, en ${['g', 'ml'].includes(b.unite) ? b.unite : `${b.unite}s`} (facultatif)`)}<p class="petit">Baisse à chaque prise notée.</p>${b.id ? '<button class="btn second" data-act="cp-racheter">À racheter</button>' : ''}</section>
      <button class="btn" data-act="cp-valider">Enregistrer</button>
      ${b.id ? `<div class="deux"><button class="btn neutre" data-act="cp-pause">${b.actif ? 'Mettre en pause' : 'Reprendre'}</button><button class="btn danger" data-act="cp-supprimer">Supprimer</button></div>` : ''}`;
    };
    f.b = b;
    o.ouvrir(f);
  }

  // ---------- Bilan ----------
  const semaine = (d) => bilanSemaine(etat(), ajouterJours(lundi(auj()), d * 7), auj(), o.objectifDu);
  function bilan() {
    const b = semaine(vue.semaine), { nutrition: n, eau, sommeil: d, forme: f, sport: s, corps: c, prises: p } = b;
    const ligne = (t, valeur, sous = '') => `<div class="ligne entre"><span>${t}${sous ? `<br><span class="petit nb">${sous}</span>` : ''}</span><b class="nb" style="text-align:right">${valeur}</b></div>`;
    const jours = (x) => `${x} jour${x > 1 ? 's' : ''} noté${x > 1 ? 's' : ''}`;
    const liste = (l) => `<ul class="conseils">${l.map((t) => `<li>${t}</li>`).join('')}</ul>`;
    const vide = !(n.n + eau.n + d.n + f.n + s.total) && c.poids === null;
    return `<div class="ligne entre"><div><h2>${vue.semaine === 0 ? 'Cette semaine' : vue.semaine === -1 ? 'Semaine dernière' : `Semaine du ${courte(b.debut)}`}</h2><p class="petit nb">Du ${courte(b.debut)} au ${courte(b.fin)}${b.enCours ? ', en cours' : ''}</p></div>
      <div class="ligne"><button class="rond" data-act="bilan-aller" data-v="-1" aria-label="Semaine précédente">‹</button><button class="rond" data-act="bilan-aller" data-v="1" aria-label="Semaine suivante" ${vue.semaine === 0 ? 'disabled' : ''}>›</button></div></div>
    ${vide ? '<section class="carte"><p>Rien de noté cette semaine-là. Le bilan se remplit seul avec tes repas, tes séances et ton suivi.</p></section>' : `
    ${b.plus.length ? `<section class="carte"><h2>Points positifs</h2>${liste(b.plus)}</section>` : ''}
    ${b.axes.length ? `<section class="carte"><h2>À améliorer</h2>${liste(b.axes)}</section>` : ''}
    ${b.manque.length ? `<p class="petit">Moins de trois jours notés pour : ${b.manque.join(', ')}. L’app n’en tire pas de conclusion.</p>` : ''}
    <section class="carte"><h2>En chiffres</h2><div class="liste">
      ${ligne('Calories par jour', n.n ? `${n0(n.kcal)} / ${n0(n.but)}` : '–', jours(n.n))}
      ${ligne('Protéines par jour', n.n ? `${n0(n.prot)} / ${n0(n.butProt)} g` : '–')}
      ${ligne('Sport', s.faites ? `${s.faites} séance${s.faites > 1 ? 's' : ''}, ${texteDuree(s.minutes)}` : 'Aucune séance faite', `Semaine d’avant : ${s.avant.faites ? `${s.avant.faites}, ${texteDuree(s.avant.minutes)}` : 'aucune'}`)}
      ${ligne('Eau par jour', eau.n ? litres(eau.ml) : '–', eau.n ? `Repère atteint ${eau.atteints} jour${eau.atteints > 1 ? 's' : ''} sur ${eau.n}` : jours(0))}
      ${ligne('Sommeil', d.n ? texteDuree(d.duree) : '–', d.n ? `${d.n} nuit${d.n > 1 ? 's' : ''}${d.qualite ? ` · qualité ${n1(d.qualite)} sur 5` : ''}` : 'Aucune nuit notée')}
      ${ligne('Récupération', f.n ? `${n1(f.note)} sur 5` : '–', jours(f.n))}
      ${ligne('Poids moyen', c.poids === null ? '–' : `${n1(c.poids)} kg`, c.delta === null ? 'Il faut une pesée cette semaine et la précédente' : `${signe(c.delta, 'kg')} en une semaine`)}
      ${c.ventre === null ? '' : ligne('Tour de taille', `${n1(c.ventre)} cm`, c.deltaVentre === null ? '' : `${signe(c.deltaVentre, 'cm')} depuis la mesure d’avant`)}
      ${p.prevues ? ligne('Compléments', `${p.prises} sur ${p.prevues}`, 'Jours prévus où tu as noté une prise') : ''}</div>
      <p class="petit">Moyennes sur les jours notés${b.enCours ? ', sans aujourd’hui pour les repas et l’eau' : ''}. Ce sont des repères, pas un avis médical.</p></section>`}`;
  }

  const B = () => o.feuille().b;
  const trouver = (id) => etat().complements.find((c) => c.id === id);
  const actions = {
    eau: ({ v, id }) => { boire(etat(), id, +v, eauDu(id).but); maj(); },
    nuit: ({ id }) => feuilleNuit(id),
    'nuit-oter': () => { delete suiviEcrit(etat(), o.feuille().cle).nuit; fini('Nuit effacée'); },
    forme: ({ id }) => feuilleForme(id),
    'forme-oter': () => { delete suiviEcrit(etat(), o.feuille().cle).forme; fini('Effacé'); },
    corps: ({ id }) => feuilleCorps(id),
    'corps-mesure': ({ v }) => { vue.mesure = v; o.rendre(); },
    'reglages-suivi': feuilleReglages,
    complement: ({ id }) => feuilleComplement(trouver(id)),
    'complement-neuf': () => feuilleComplement(neuf()),
    prise: ({ id, v }) => {
      const c = trouver(id), l = prisesDe(etat(), v, id);
      if (l.length) { annulerPrise(etat(), v, l.at(-1).id); return maj('Prise retirée'); }
      prendre(etat(), v, c, v === auj() ? heure() : c.heure || '12:00');
      maj(c.kcal ? `Noté, ${n0(c.kcal)} kcal comptées dans ton journal` : 'Prise notée');
    },
    'prise-oter': ({ id, v }) => { annulerPrise(etat(), v, id); maj('Prise retirée'); },
    'cp-jour': ({ v }) => { const b = B(); b.jours = b.jours.includes(+v) ? b.jours.filter((d) => d !== +v) : [...b.jours, +v].sort(); o.rendreFeuille(); },
    'cp-valider': () => {
      const b = B(), T = COMPLEMENTS[b.type];
      if (!(b.dose > 0)) return o.dire('Indique la quantité d’une dose.');
      b.nom = b.nom.trim() || T.nom;
      if (T.muet) for (const k of MACROS) b[k] = null;
      const calcul = (b.prot || 0) * 4 + (b.gluc || 0) * 4 + (b.lip || 0) * 9;
      if (b.kcal === null && calcul) return o.dire('Ajoute aussi les calories d’une dose.');
      if (b.kcal !== null && Math.abs(calcul - b.kcal) > Math.max(30, b.kcal * 0.3) && calcul && !b.vu) { b.vu = true; return o.dire('Calories et macros ne collent pas. Vérifie l’étiquette, ou enregistre à nouveau pour garder ces valeurs.'); }
      delete b.vu;
      if (b.id) Object.assign(trouver(b.id), b); else etat().complements.push({ ...b, id: nouvelId() });
      fini('Complément enregistré');
    },
    'cp-pause': () => { const c = trouver(B().id); c.actif = !c.actif; fini(c.actif ? 'Repris' : 'Mis en pause'); },
    'cp-racheter': () => { etat().courses.manuels.push({ id: nouvelId(), a: null, nom: [B().nom, B().marque].filter(Boolean).join(' ').slice(0, 60), coche: false }); fini('Ajouté à ta liste de courses'); },
    'cp-supprimer': () => { const { id, nom } = B(); o.confirmer('Supprimer ce complément ?', `« ${esc(nom)} » disparaîtra de ta liste. Les prises déjà notées restent dans ton journal.`, 'Supprimer', () => { etat().complements = etat().complements.filter((c) => c.id !== id); fini('Supprimé'); }); },
    'bilan-aller': ({ v }) => { vue.semaine = Math.min(0, vue.semaine + +v); o.rendre(); scrollTo(0, 0); },
    'suivi-voir': ({ v, id }) => { if (v === 'bilan') vue.semaine = +id || 0; o.aller(v); },
  };
  const changements = {
    'cp-texte': (el) => { B()[el.dataset.v] = el.value; },
    'cp-unite': (el) => { B().unite = el.value; o.rendreFeuille(); },
    'cp-type': (el) => { const b = B(); b.type = el.value; b.unite = COMPLEMENTS[el.value].unite; o.rendreFeuille(); },
    cp: (el) => {
      const k = el.dataset.v, x = nombre(el.value), max = { dose: 1000, stock: 100000, kcal: 2000 }[k] || 300, b = B();
      if (el.value.trim() === '') b[k] = null;
      else if (x >= (k === 'dose' ? 0.01 : 0) && x <= max) b[k] = Math.round(x * 100) / 100;
      else { o.dire(`Indique un nombre jusqu’à ${n0(max)}.`); el.value = val2(b[k]); }
    },
  };
  const val2 = (v) => (v === null ? '' : String(v).replace('.', ','));
  const formulaires = {
    nuit: (d) => {
      const n = { coucher: d.get('coucher'), lever: d.get('lever'), qualite: +d.get('qualite') || null }, { cle } = o.feuille();
      if (!n.coucher || !n.lever) return o.dire('Indique l’heure du coucher et celle du réveil.');
      const m = dureeNuit(n);
      if (m < 30 || m > 960) return o.dire('Entre 30 minutes et 16 heures. Vérifie les deux heures.');
      suiviEcrit(etat(), cle).nuit = n;
      fini(`Nuit notée : ${texteDuree(m)}`);
    },
    forme: (d) => {
      const f = Object.fromEntries(Object.keys(FORME).map((k) => [k, +d.get(k) || null]));
      if (!Object.values(f).some(Boolean)) return o.dire('Choisis au moins une réponse.');
      suiviEcrit(etat(), o.feuille().cle).forme = { ...f, note: d.get('note').trim() };
      fini('Forme notée');
    },
    corps: (d) => {
      const v = {};
      for (const [k, [t, u, min, max]] of Object.entries(MESURES_CORPS)) {
        if (!d.get(k).trim()) continue;
        const x = Math.round(nombre(d.get(k)) * 10) / 10;
        if (!(x >= min && x <= max)) return o.dire(`${t} : entre ${min} et ${max} ${u}.`);
        v[k] = x;
      }
      noterCorps(etat(), o.feuille().cle, v);
      fini(v.poids ? 'Mesures notées, besoins recalculés' : 'Mesures enregistrées');
    },
    'reglages-suivi': (d) => {
      const brut = d.get('eau').trim(), eau = brut ? Math.round(nombre(brut)) : null, verre = Math.round(nombre(d.get('verre')));
      if (brut && !(eau >= 500 && eau <= 5000)) return o.dire('Objectif d’eau entre 500 et 5000 ml.');
      if (!(verre >= 50 && verre <= 2000)) return o.dire('Verre entre 50 et 2000 ml.');
      etat().reglages = { eau, verre, nuit: +d.get('nuit') };
      fini('Réglages enregistrés');
    },
  };
  return { actions, changements, formulaires, accueil, sante, bilan };
}
