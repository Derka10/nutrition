// Onglet Sport : séances, modèles récurrents, progression.
import { CHAMPS, EXERCICES, GROUPES, MODES } from './data/exercices.js';
import { INTENSITES, SPORTS } from './domaine/besoins.js';
import { ajouterJours, cleDate, dateValide } from './domaine/dates.js';
import { nouvelId } from './domaine/planning.js';
import { MESURES, historique, piste, records, recordsBattus, repartition, semaines, seancesFaites } from './domaine/progression.js';
import { JOURS, RESSENTIS, aConfirmer, aLieu, copierExos, depuisModele, ecrireSeance, exercice, groupesDe, retirerSeance, seancesDuJour } from './domaine/sport.js';
import { valeurSerie } from './stockage.js';
import { barres, colonnes, courbe } from './graphiques.js';

/** `o` : outils de l'app (état, rendu, feuilles). */
export function creerSport(o) {
  const { esc, n0, nombre, options, pression, titreFeuille, dateLongue, lignePlat, sansAccent } = o;
  const vue = { partie: 'seances', histo: 10, mesureSemaine: 'seances' };
  const etat = () => o.etat();
  const auj = () => cleDate();
  const nomSeance = (s) => s.nom || SPORTS[s.type].nom;
  const heure = (h) => h.replace(':', ' h ');
  const duree = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);
  const courte = (cle) => `${+cle.slice(8)}/${+cle.slice(5, 7)}`;
  const quand = (cle) => (cle === auj() ? 'Aujourd’hui' : cle === ajouterJours(auj(), 1) ? 'Demain' : cle === ajouterJours(auj(), -1) ? 'Hier' : dateLongue(cle));
  const nb = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const minutesActuelles = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const trouver = (cle, id) => seancesDuJour(etat(), cle).find((s) => s.id === id);

  // ---------- Listes ----------
  const STATUT = { faite: ' · faite', manquee: ' · pas faite', prevue: '' };
  const sousSeance = (s) => `${heure(s.heure)} · ${duree(s.duree)} · ${INTENSITES[s.intensite].toLowerCase()}${s.exos.length ? ` · ${s.exos.length} exercice${s.exos.length > 1 ? 's' : ''}` : ''}${STATUT[s.statut]}`;
  const ligneSeance = (cle, s, avant = '') => lignePlat({ act: 'seance', id: s.id, plus: `data-v="${cle}"`, emoji: SPORTS[s.type].emoji, nom: nomSeance(s), sous: avant + sousSeance(s) });

  const reprise = () => {
    const b = etat().brouillon;
    return b ? `<div class="note" role="status"><b>Séance en cours de saisie : ${esc(nomSeance(b))}</b><span>${quand(b.cle)}. Elle n’est pas encore enregistrée.</span><div class="ligne"><button class="lien" data-act="brouillon-reprendre">Reprendre</button><button class="lien" data-act="brouillon-jeter">Abandonner</button></div></div>` : '';
  };
  const carteConfirmer = () => {
    const l = aConfirmer(etat(), auj(), minutesActuelles());
    return l.length ? `<section class="carte"><h2>À confirmer</h2><p class="petit">Une séance prévue ne compte dans ton suivi qu’une fois confirmée. Ouvre-la si elle s’est passée autrement.</p>
      <div class="liste">${l.slice(0, 5).map(({ cle, s }) => `<div class="liste sans">${ligneSeance(cle, s, `${quand(cle)}, `)}<div class="deux"><button class="btn second court" data-act="seance-statut" data-id="${s.id}" data-v="${cle}" data-s="faite">Faite</button><button class="btn neutre court" data-act="seance-statut" data-id="${s.id}" data-v="${cle}" data-s="manquee">Pas faite</button></div></div>`).join('')}</div>${l.length > 5 ? `<p class="petit">Et ${l.length - 5} autre${l.length > 6 ? 's' : ''} ensuite.</p>` : ''}</section>` : '';
  };

  function vueSeances() {
    const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(auj(), i)).map((cle) => ({ cle, l: seancesDuJour(etat(), cle) })).filter((x) => x.l.length);
    const faites = seancesFaites(etat()).reverse();
    return `${reprise()}
    <button class="btn" data-act="seance-neuve">Ajouter une séance</button>
    ${carteConfirmer()}
    <section class="carte"><h2>Sept prochains jours</h2>${jours.length ? `<div class="liste">${jours.map(({ cle, l }) => `<div class="liste sans"><p class="petit maj">${quand(cle)}</p>${l.map((s) => ligneSeance(cle, s)).join('')}</div>`).join('')}</div>` : '<p class="petit">Rien de prévu. Crée un modèle pour les séances qui reviennent chaque semaine.</p>'}</section>
    <section class="carte"><h2>Historique</h2>${faites.length ? `<div class="liste">${faites.slice(0, vue.histo).map(({ cle, s }) => ligneSeance(cle, s, `${quand(cle)}, `)).join('')}</div>${faites.length > vue.histo ? '<button class="btn second" data-act="histo-plus">Voir plus</button>' : ''}` : '<p class="petit">Tes séances faites s’afficheront ici.</p>'}</section>`;
  }

  // ---------- Modèles ----------
  const rythme = (m) => (m.jours.length ? `${m.jours.length === 7 ? 'Tous les jours' : m.jours.map((d) => JOURS[d]).join(', ')} à ${heure(m.heure)}${m.fin ? `, jusqu’au ${courte(m.fin)}` : ''}` : 'Sans répétition');
  function vueModeles() {
    const l = etat().seances;
    return `<section class="carte">${l.length ? `<div class="liste">${l.map((m) => `<div class="liste sans">${lignePlat({ act: 'ms', id: m.id, emoji: SPORTS[m.type].emoji, nom: m.nom, sous: `${rythme(m)}<br>${duree(m.duree)}${m.exos.length ? ` · ${m.exos.length} exercice${m.exos.length > 1 ? 's' : ''}` : ''}${m.actif ? '' : ' · en pause'}` })}
      <div class="puces"><button class="puce" data-act="ms-lancer" data-id="${m.id}">Faire aujourd’hui</button>${m.jours.length ? `<button class="puce" data-act="ms-pause" data-id="${m.id}">${m.actif ? 'Mettre en pause' : 'Reprendre'}</button>` : ''}<button class="puce" data-act="ms-dupliquer" data-id="${m.id}">Dupliquer</button></div></div>`).join('')}</div>`
      : '<p>Un modèle garde une séance prête à refaire. Donne-lui des jours et elle s’ajoute seule chaque semaine : football le mardi, dos et biceps le samedi…</p>'}
      <button class="btn" data-act="ms-neuf">Créer un modèle</button></section>`;
  }

  // ---------- Progression ----------
  const PAR_SEMAINE = {
    seances: ['Séances', (x) => `${x} séance${x > 1 ? 's' : ''}`],
    minutes: ['Durée', duree],
    volume: ['Volume', (x) => `${n0(x)} kg`],
    charge: ['Effort', (x) => `${n0(x)} points`],
  };
  function vueProgression() {
    const faites = seancesFaites(etat());
    if (!faites.length) return '<section class="carte"><p>Confirme ta première séance pour voir tes progrès ici.</p></section>';
    const s = semaines(etat(), auj()), k = vue.mesureSemaine, [titre, dire] = PAR_SEMAINE[k], r = repartition(etat(), auj());
    const vus = new Map();
    for (const { cle, s: x } of faites) for (const e of x.exos) if (e.series.length) vus.set(e.ex, cle);
    const exos = [...vus].sort((a, b) => b[1].localeCompare(a[1]));
    return `<section class="carte"><h2>Huit dernières semaines</h2>
      <div class="segments">${Object.entries(PAR_SEMAINE).map(([c, [t]]) => `<button data-act="semaine-mesure" data-v="${c}" ${pression(c === k)}>${t}</button>`).join('')}</div>
      ${colonnes(s.map((x, i) => ({ v: x[k], nom: i === 7 ? 'Cette semaine' : `Semaine du ${courte(x.cle)}`, court: courte(x.cle), texte: dire(x[k]) })), titre)}
      ${k === 'charge' ? '<p class="petit">Durée multipliée par l’intensité : 1 légère, 2 modérée, 3 intense. Une forte hausse d’une semaine à l’autre demande de la prudence.</p>' : k === 'volume' ? '<p class="petit">Charge multipliée par les répétitions, sur toutes les séries.</p>' : ''}</section>
    ${r.sports.length ? `<section class="carte"><h2>Par sport</h2><p class="petit">Séances sur 28 jours</p>${barres(r.sports.map(([t, x]) => ({ nom: SPORTS[t].nom, v: x.n, texte: x.n })))}</section>` : ''}
    ${r.groupes.length ? `<section class="carte"><h2>Muscles travaillés</h2><p class="petit">Séries sur 28 jours, comptées pour le muscle principal de l’exercice</p>${barres(r.groupes.map(([g, n]) => ({ nom: GROUPES[g], v: n, texte: n })))}</section>` : ''}
    <section class="carte"><h2>Par exercice</h2>${exos.length ? `<div class="liste">${exos.map(([ex, cle]) => { const x = exercice(etat(), ex), rec = records(historique(etat(), ex), x.mode)[0]; return `<button class="semaine" data-act="exo" data-id="${ex}"><span class="ligne entre"><strong>${esc(x.nom)}</strong><span class="nb">${rec ? unite(x.mode, rec.k, rec.valeur) : ''}</span></span><span class="petit">${GROUPES[x.groupe]} · dernière fois : ${quand(cle).toLowerCase()}</span></button>`; }).join('')}</div>` : '<p class="petit">Décris une séance exercice par exercice pour suivre tes charges.</p>'}</section>`;
  }
  const unite = (mode, k, v) => `${k === 'volume' ? n0(v) : k === 'rm' ? nb(Math.round(v)) : nb(v)} ${MESURES[mode][k][1]}`;
  const texteSerie = (s) => [s.reps && `${s.reps} rép.`, s.kg && `${nb(s.kg)} kg`, s.sec && `${s.sec} s`, s.km && `${nb(s.km)} km`, s.min && `${nb(s.min)} min`].filter(Boolean).join(' × ') || 'non notée';
  /** Séries identiques à la suite regroupées : « 3 × (10 rép. × 40 kg) ». */
  function resumeSeries(series) {
    const l = [];
    for (const s of series) { const t = texteSerie(s), d = l.at(-1); if (d?.t === t) d.n++; else l.push({ t, n: 1 }); }
    return l.map(({ t, n }) => (n > 1 ? `${n} séries de ${t}` : t)).join(', ');
  }
  function ficheExercice(ex) {
    let k = Object.keys(MESURES[exercice(etat(), ex).mode])[0];
    const f = () => {
      const x = exercice(etat(), ex), h = historique(etat(), ex), pts = h.filter((p) => p.m[k] !== null), idee = piste(h, x);
      return `${titreFeuille(x.nom, GROUPES[x.groupe])}
      <section class="carte"><h3>Évolution</h3>${Object.keys(MESURES[x.mode]).length > 1 ? `<div class="segments">${Object.entries(MESURES[x.mode]).map(([c, [t]]) => `<button data-act="exo-mesure" data-v="${c}" ${pression(c === k)}>${t}</button>`).join('')}</div>` : ''}
        ${pts.length ? courbe(pts.map((p) => ({ x: Date.parse(p.cle), v: p.m[k], nom: dateLongue(p.cle), court: courte(p.cle), texte: unite(x.mode, k, p.m[k]) })), MESURES[x.mode][k][0]) : '<p class="petit">Pas encore de valeur notée.</p>'}
        ${k === 'rm' ? '<p class="petit">Estimation de ta charge maximale sur une répétition (formule d’Epley), à partir de tes séries de 12 répétitions au plus. Ne la teste pas sans te faire assurer.</p>' : ''}</section>
      ${idee ? `<div class="note">${idee} À toi de décider, rien n’est changé dans tes séances.</div>` : ''}
      <section class="carte"><h3>Records</h3><ul class="ingredients">${records(h, x.mode).map((r) => `<li><span>${MESURES[x.mode][r.k][0]}<br><span class="petit">${dateLongue(r.cle)}</span></span><b class="nb">${unite(x.mode, r.k, r.valeur)}</b></li>`).join('') || '<li>Aucun pour l’instant.</li>'}</ul></section>
      <section class="carte"><h3>Derniers passages</h3><div class="liste">${[...h].reverse().slice(0, 15).map((p) => `<div><p class="petit maj">${quand(p.cle)}${p.ressenti ? ` · ${RESSENTIS[p.ressenti].toLowerCase()}` : ''}</p><p class="nb">${resumeSeries(p.series)}</p>${p.note ? `<p class="petit">${esc(p.note)}</p>` : ''}</div>`).join('')}</div></section>
      ${ex.startsWith('x-') ? `<form data-form="exo-nom" class="carte"><label class="champ">Nom de ton exercice<input name="nom" maxlength="60" value="${esc(x.nom)}"></label><button class="btn second">Renommer</button></form>` : ''}`;
    };
    f.mesure = (v) => { k = v; };
    f.ex = ex;
    o.ouvrir(f);
  }

  // ---------- Éditeur de séance ou de modèle ----------
  const seanceNeuve = (cle) => ({ quoi: 'seance', neuve: true, cle, origine: cle, id: nouvelId(), occ: null, nom: '', type: 'football', heure: '18:00', duree: 60, intensite: 1, statut: 'prevue', ressenti: null, note: '', exos: [] });
  const modeleNeuf = () => ({ quoi: 'modele', id: null, nom: '', type: 'musculation', heure: '18:00', duree: 60, intensite: 1, jours: [], debut: auj(), fin: null, actif: true, exos: [] });
  /** Une séance en cours de saisie survit à la fermeture de l'app. */
  function garder(b) { if (b.quoi === 'seance') { etat().brouillon = { ...b, exos: copierExos(b.exos) }; o.sauver(); } }

  function blocExercice(b, e, i) {
    const x = exercice(etat(), e.ex), h = historique(etat(), e.ex, b.id), d = h.at(-1), champs = MODES[x.mode].champs, idee = piste(h, x);
    return `<section class="carte"><div class="ligne entre"><h3>${esc(x.nom)}</h3><div class="ligne">${i ? `<button class="rond" data-act="exo-monter" data-v="${i}" aria-label="Monter ${esc(x.nom)}">↑</button>` : ''}<button class="rond" data-act="exo-oter" data-v="${i}" aria-label="Retirer ${esc(x.nom)}">✕</button></div></div>
      ${d ? `<p class="petit nb">Dernière fois, ${quand(d.cle).toLowerCase()} : ${resumeSeries(d.series)}${idee ? `<br>${idee}` : ''}</p>` : '<p class="petit">Première fois que tu le notes.</p>'}
      <div class="series">${e.series.map((s, j) => `<div class="serie"><span class="petit nb">${j + 1}</span>${champs.map((c) => `<label><input type="text" inputmode="${CHAMPS[c].entier ? 'numeric' : 'decimal'}" value="${s[c] === null || s[c] === undefined ? '' : String(s[c]).replace('.', ',')}" data-chg="serie" data-i="${i}" data-j="${j}" data-c="${c}" aria-label="${esc(x.nom)}, série ${j + 1}, ${CHAMPS[c].nom}"><span class="petit">${CHAMPS[c].court}</span></label>`).join('')}<button class="rond" data-act="serie-oter" data-i="${i}" data-j="${j}" aria-label="Retirer la série ${j + 1}">✕</button></div>`).join('')}</div>
      <button class="btn second court" data-act="serie-plus" data-v="${i}">Ajouter une série</button>
      <details ${e.repos || e.note || e.ressenti ? 'open' : ''}><summary class="petit">Repos, sensations, commentaire</summary><div class="liste sans" style="margin-top:12px"><div class="deux"><label class="champ">Repos (s)<input type="text" inputmode="numeric" value="${e.repos ?? ''}" data-chg="exo-repos" data-i="${i}"></label>${b.quoi === 'seance' ? `<label class="champ">Sensations<select data-chg="exo-ressenti" data-i="${i}">${options(RESSENTIS, e.ressenti, 'Non noté')}</select></label>` : ''}</div>
      <label class="champ">Commentaire<input maxlength="300" value="${esc(e.note)}" data-chg="exo-note" data-i="${i}"></label></div></details></section>`;
  }

  function editeur(b) {
    const modele = b.quoi === 'modele';
    const f = () => {
      const passe = !modele && b.cle <= auj(), detail = b.type === 'musculation' || b.exos.length > 0 || b.detail;
      const autres = etat().seances.filter((m) => m.id !== b.occ);
      return `${titreFeuille(modele ? (b.id ? 'Modèle' : 'Nouveau modèle') : b.neuve ? 'Nouvelle séance' : nomSeance(b), modele ? 'Le modifier ne change pas tes séances déjà faites.' : quand(b.cle))}
      ${!modele && b.occ ? '<div class="note">Séance d’un modèle. Tes changements ne valent que pour ce jour, les autres semaines restent pareilles.</div>' : ''}
      ${!modele && autres.length && b.statut !== 'faite' ? `<label class="champ">${b.occ ? 'Remplacer par un autre modèle, ce jour-là' : 'Partir d’un modèle'}<select data-chg="seance-modele">${options(Object.fromEntries(autres.map((m) => [m.id, m.nom])), '', 'Choisir')}</select></label>` : ''}
      <section class="carte">
        <div class="deux"><label class="champ">Sport<select data-chg="s-type">${options(SPORTS, b.type)}</select></label>
        <label class="champ">Intensité<select data-chg="s-intensite">${options(INTENSITES, b.intensite)}</select></label></div>
        <label class="champ">${modele ? 'Nom' : 'Nom (facultatif)'}<input data-chg="s-nom" maxlength="60" value="${esc(b.nom)}" placeholder="Par exemple : dos et biceps"></label>
        ${modele ? '' : `<label class="champ">Date<input type="date" data-chg="s-cle" value="${b.cle}" required></label>`}
        <div class="deux"><label class="champ">Début<input type="time" data-chg="s-heure" value="${b.heure}" required></label>
        <label class="champ">Durée (min)<input type="text" inputmode="numeric" data-chg="s-duree" value="${b.duree}"></label></div></section>
      ${modele ? `<section class="carte"><h3>Répéter chaque semaine</h3><div class="semaine-jours">${Object.entries(JOURS).map(([d, t]) => `<button class="puce" data-act="ms-jour" data-v="${d}" ${pression(b.jours.includes(+d))}>${t}</button>`).join('')}</div>
        ${b.jours.length ? `<div class="deux"><label class="champ">À partir du<input type="date" data-chg="s-debut" value="${b.debut}" required></label><label class="champ">Jusqu’au (facultatif)<input type="date" data-chg="s-fin" value="${b.fin || ''}"></label></div>` : '<p class="petit">Sans jour choisi, le modèle reste disponible sans s’ajouter seul.</p>'}</section>` : ''}
      ${detail ? `${b.exos.map((e, i) => blocExercice(b, e, i)).join('')}
      <section class="carte"><h3>Ajouter un exercice</h3><input class="saisie" type="search" data-inp="exercice" placeholder="Développé, squat, tractions…" autocomplete="off" aria-label="Chercher un exercice"><div id="exercices">${resultatsExercices('')}</div>
        ${b.creer === undefined ? '' : `<form data-form="exo-creer" class="liste sans"><label class="champ">Nom<input name="nom" maxlength="60" value="${esc(b.creer)}"></label><div class="deux"><label class="champ">Muscle principal<select name="groupe">${options(GROUPES, 'autre')}</select></label><label class="champ">Ce que tu notes<select name="mode">${options(MODES, 'charge')}</select></label></div><button class="btn second">Créer l’exercice</button></form>`}
        <p class="petit">Haltères : note toujours le poids d’un seul, ou toujours le total, pour comparer d’une fois à l’autre.</p></section>` : '<button class="lien" data-act="s-detail">Décrire exercice par exercice</button>'}
      ${modele ? `<button class="btn" data-act="ms-valider">Enregistrer le modèle</button>${b.id ? '<button class="btn danger" data-act="ms-supprimer">Supprimer le modèle</button>' : ''}`
        : `${passe ? `<section class="carte"><h3>Sensations</h3><div class="puces">${Object.entries(RESSENTIS).map(([v, t]) => `<button class="puce" data-act="s-ressenti" data-v="${v}" ${pression(b.ressenti === +v)}>${t}</button>`).join('')}</div></section>` : ''}
      <section class="carte"><label class="champ">Commentaire (facultatif)<textarea data-chg="s-note" maxlength="500" rows="2">${esc(b.note)}</textarea></label></section>
      ${passe ? `<button class="btn" data-act="s-valider" data-v="faite">${b.statut === 'faite' ? 'Enregistrer' : 'Séance faite'}</button>` : ''}
      ${b.statut === 'faite' && passe ? '<button class="btn second" data-act="s-valider" data-v="prevue">Finalement, pas encore faite</button>' : `<button class="btn ${passe ? 'second' : ''}" data-act="s-valider" data-v="prevue">Enregistrer comme prévue</button>`}
      <div class="puces"><button class="puce" data-act="s-vers-modele">Enregistrer comme modèle</button>${b.neuve ? '' : `<button class="puce" data-act="s-supprimer">${b.occ ? 'Annuler ce jour-là' : 'Supprimer'}</button>`}</div>`}`;
    };
    f.seance = b;
    o.ouvrir(f);
  }
  function resultatsExercices(q) {
    const mots = sansAccent(q.trim()).split(/\s+/).filter(Boolean), tous = [...Object.values(etat().exercices), ...Object.values(EXERCICES)];
    const l = mots.length ? tous.filter((x) => mots.every((m) => sansAccent(`${x.nom} ${GROUPES[x.groupe]}`).includes(m))).slice(0, 10) : [];
    return `<div class="puces">${l.map((x) => `<button class="puce longue" data-act="exo-ajout" data-id="${x.id}">+ ${esc(x.nom)}</button>`).join('')}<button class="puce longue" data-act="exo-creation">${mots.length && !l.length ? `Créer « ${esc(q.trim())} »` : 'Créer un exercice'}</button></div>`;
  }

  // ---------- Écriture ----------
  function appliquer(cles) { for (const c of cles) o.sauver(c, true); }
  function marquer(cle, s, statut) {
    ecrireSeance(etat(), cle, { ...s, statut });
    if (etat().brouillon?.id === s.id) etat().brouillon = null;
    appliquer([cle]);
  }
  const bravo = (s) => { const l = recordsBattus(etat(), s); return l.length ? `Séance faite. Nouveau record : ${l.map((e) => exercice(etat(), e).nom).join(', ')} !` : 'Séance faite, bien joué'; };
  const b = () => o.feuille().seance;
  const maj = () => { garder(b()); o.rendreFeuille(); };
  const modele = (id) => etat().seances.find((m) => m.id === id);
  const occLibre = (m, cle) => (aLieu(m, cle) && !(etat().jours[cle]?.sport || []).some((s) => s.occ === m.id && s.statut !== 'annulee') ? m.id : null);

  const actions = {
    'sport-partie': ({ v }) => { vue.partie = v; o.rendre(); scrollTo(0, 0); },
    'histo-plus': () => { vue.histo += 20; o.rendre(); },
    'semaine-mesure': ({ v }) => { vue.mesureSemaine = v; o.rendre(); },
    seance: ({ id, v }) => { const s = trouver(v, id); if (s) editeur({ ...s, exos: copierExos(s.exos), quoi: 'seance', cle: v, origine: v }); },
    'seance-neuve': ({ v }) => editeur(seanceNeuve(v || auj())),
    'seance-statut': ({ id, v, s }) => { const x = trouver(v, id); marquer(v, x, s); o.rendre(); o.dire(s === 'faite' ? bravo(trouver(v, id) || seancesDuJour(etat(), v).find((y) => y.occ && y.occ === x.occ)) : 'Notée comme pas faite'); },
    'brouillon-reprendre': () => editeur({ ...etat().brouillon, exos: copierExos(etat().brouillon.exos) }),
    'brouillon-jeter': () => { etat().brouillon = null; o.sauver(); o.rendre(); },
    's-detail': () => { b().detail = true; o.rendreFeuille(); },
    's-ressenti': ({ v }) => { b().ressenti = b().ressenti === +v ? null : +v; maj(); },
    's-valider': ({ v }) => {
      const { quoi, cle, origine, neuve, detail, creer, ...s } = b();
      const ecrite = ecrireSeance(etat(), cle, { ...s, nom: s.nom.trim(), statut: v }, origine);
      etat().brouillon = null;
      appliquer(new Set([cle, origine]));
      o.fermer(); o.rendre();
      o.dire(v === 'faite' ? bravo(ecrite) : 'Séance enregistrée');
    },
    's-supprimer': () => {
      const x = b();
      o.confirmer(x.occ ? 'Annuler cette séance ?' : 'Supprimer cette séance ?', x.occ ? 'Elle disparaît ce jour-là seulement. Le modèle continue les autres semaines.' : 'Elle disparaît de ton suivi et de ta progression.', x.occ ? 'Annuler la séance' : 'Supprimer', () => {
        retirerSeance(etat(), x.origine, x);
        etat().brouillon = null;
        appliquer([x.origine]); o.fermer(); o.rendre();
      });
    },
    's-vers-modele': () => { const x = b(); editeur({ ...modeleNeuf(), nom: x.nom || SPORTS[x.type].nom, type: x.type, heure: x.heure, duree: x.duree, intensite: x.intensite, exos: copierExos(x.exos).map((e) => ({ ...e, ressenti: null })) }); },
    'exo-ajout': ({ id }) => {
      const x = exercice(etat(), id), d = historique(etat(), id, b().id).at(-1);
      b().exos.push({ ex: id, repos: null, ressenti: null, note: '', series: d ? d.series.map((s) => ({ ...s })) : Array.from({ length: x.mode === 'distance' ? 1 : 3 }, () => ({ ...MODES[x.mode].defaut })) });
      delete b().creer;
      maj();
    },
    'exo-creation': () => { b().creer = document.querySelector('[data-inp=exercice]').value.trim(); o.rendreFeuille(); },
    'exo-oter': ({ v }) => { b().exos.splice(+v, 1); maj(); },
    'exo-monter': ({ v }) => { const l = b().exos; [l[v - 1], l[v]] = [l[v], l[v - 1]]; maj(); },
    'serie-plus': ({ v }) => { const e = b().exos[v]; e.series.push({ ...(e.series.at(-1) || MODES[exercice(etat(), e.ex).mode].defaut) }); maj(); },
    'serie-oter': ({ i, j }) => { b().exos[i].series.splice(+j, 1); maj(); },
    exo: ({ id }) => ficheExercice(id),
    'exo-mesure': ({ v }) => { o.feuille().mesure(v); o.rendreFeuille(); },
    'ms-neuf': () => editeur(modeleNeuf()),
    ms: ({ id }) => { const m = modele(id); editeur({ ...m, jours: [...m.jours], exos: copierExos(m.exos), quoi: 'modele' }); },
    'ms-lancer': ({ id }) => { const m = modele(id), cle = auj(), occ = occLibre(m, cle); editeur({ ...depuisModele(m, occ), ...(occ && { id: `v:${occ}` }), quoi: 'seance', neuve: !occ, cle, origine: cle }); },
    'ms-pause': ({ id }) => {
      const m = modele(id);
      m.actif = !m.actif;
      // À la reprise, les semaines de pause ne reviennent pas « à confirmer ».
      if (m.actif && m.debut < auj()) m.debut = auj();
      if (m.fin && m.fin < m.debut) m.fin = null;
      o.sauver(); o.rendre(); o.dire(m.actif ? 'Le modèle reprend aujourd’hui' : 'Modèle en pause');
    },
    'ms-dupliquer': ({ id }) => { const m = modele(id); editeur({ ...m, id: null, nom: `${m.nom} (copie)`.slice(0, 60), jours: [], debut: auj(), fin: null, actif: true, exos: copierExos(m.exos), quoi: 'modele' }); },
    'ms-jour': ({ v }) => { const l = b().jours; b().jours = l.includes(+v) ? l.filter((d) => d !== +v) : [...l, +v].sort(); o.rendreFeuille(); },
    'ms-valider': () => {
      const { quoi, detail, creer, ...m } = b();
      m.nom = m.nom.trim();
      if (!m.nom) return o.dire('Donne un nom à ce modèle.');
      if (m.fin && m.fin < m.debut) return o.dire('La fin doit venir après le début.');
      const e = etat();
      if (m.id) e.seances = e.seances.map((x) => (x.id === m.id ? m : x)); else e.seances.push({ ...m, id: nouvelId() });
      o.sauver(); o.fermer(); o.rendre(); o.dire('Modèle enregistré');
    },
    'ms-supprimer': () => { const { id, nom } = b(); o.confirmer('Supprimer ce modèle ?', `« ${esc(nom)} » ne s’ajoutera plus à tes semaines. Tes séances déjà faites restent.`, 'Supprimer', () => { etat().seances = etat().seances.filter((m) => m.id !== id); o.sauver(); o.fermer(); o.rendre(); }); },
  };

  // Les champs ne redessinent pas la feuille : passer d'une case à l'autre garde le clavier ouvert.
  const changements = {
    's-type': (el) => { b().type = el.value; maj(); },
    's-intensite': (el) => { b().intensite = +el.value; garder(b()); },
    's-nom': (el) => { b().nom = el.value; garder(b()); },
    's-note': (el) => { b().note = el.value; garder(b()); },
    's-cle': (el) => { if (dateValide(el.value)) b().cle = el.value; maj(); },
    's-heure': (el) => { if (el.value) b().heure = el.value.slice(0, 5); else el.value = b().heure; garder(b()); },
    's-duree': (el) => { const v = Math.round(nombre(el.value)); if (v >= 5 && v <= 600) b().duree = v; else { o.dire('Indique une durée entre 5 et 600 minutes.'); el.value = b().duree; } garder(b()); },
    's-debut': (el) => { if (dateValide(el.value)) b().debut = el.value; else el.value = b().debut; },
    's-fin': (el) => { b().fin = dateValide(el.value) ? el.value : null; },
    'seance-modele': (el) => { const m = modele(el.value); if (!m) return; const { nom, type, heure: h, duree: d, intensite, exos } = depuisModele(m); Object.assign(b(), { nom, type, duree: d, intensite, exos }, b().occ ? {} : { heure: h }); maj(); },
    serie: (el) => {
      const { i, j, c } = el.dataset, s = b().exos[i].series[j];
      if (el.value.trim() === '') s[c] = null;
      else {
        const v = valeurSerie(c, nombre(el.value));
        if (v === null) { o.dire(`Valeur impossible pour les ${CHAMPS[c].nom}.`); el.value = s[c] === null ? '' : String(s[c]).replace('.', ','); } else s[c] = v;
      }
      garder(b());
    },
    'exo-repos': (el) => { const v = Math.round(nombre(el.value)); b().exos[el.dataset.i].repos = v >= 0 && v <= 1800 ? v : null; if (!(v >= 0 && v <= 1800)) el.value = ''; garder(b()); },
    'exo-ressenti': (el) => { b().exos[el.dataset.i].ressenti = +el.value || null; garder(b()); },
    'exo-note': (el) => { b().exos[el.dataset.i].note = el.value; garder(b()); },
  };
  const formulaires = {
    'exo-creer': (d) => {
      const nom = d.get('nom').trim();
      if (!nom) return o.dire('Donne un nom à l’exercice.');
      const id = `x-${nouvelId()}`;
      etat().exercices[id] = { id, nom, groupe: d.get('groupe'), mode: d.get('mode') };
      o.sauver();
      actions['exo-ajout']({ id });
    },
    'exo-nom': (d) => { const nom = d.get('nom').trim(); if (!nom) return o.dire('Donne un nom à l’exercice.'); etat().exercices[o.feuille().ex].nom = nom; o.sauver(); o.rendre(); o.dire('Exercice renommé'); },
  };

  return {
    actions, changements, formulaires, ligneSeance, resultatsExercices, aConfirmer: () => aConfirmer(etat(), auj(), minutesActuelles()).length,
    prochaine: () => { for (let i = 1; i <= 7; i++) { const cle = ajouterJours(auj(), i), s = seancesDuJour(etat(), cle).find((x) => x.statut === 'prevue'); if (s) return `Prochaine séance : ${nomSeance(s)}, ${quand(cle).toLowerCase()} à ${heure(s.heure)}.`; } return ''; },
    vue: () => `<header class="entete"><h1>Sport</h1></header>
      <div class="segments">${[['seances', 'Séances'], ['modeles', 'Modèles'], ['progression', 'Progression']].map(([k, t]) => `<button data-act="sport-partie" data-v="${k}" ${pression(vue.partie === k)}>${t}</button>`).join('')}</div>
      ${{ seances: vueSeances, modeles: vueModeles, progression: vueProgression }[vue.partie]()}`,
  };
}
