// Écran Agenda : événements saisis, calendriers importés, conseils d'organisation.
import { TYPES_AGENDA, anticiper, evenements, lireICS, lisible } from './domaine/agenda.js';
import { ajouterJours, cleDate, dateValide } from './domaine/dates.js';
import { nouvelId } from './domaine/planning.js';
import { JOURS, seancesDuJour } from './domaine/sport.js';
import { appeler, garderServeur, lireServeur } from './serveur.js';

export function creerAgenda(o) {
  const { esc, options, titreFeuille, dateLongue, pression } = o;
  const etat = () => o.etat(), auj = () => cleDate();
  const vue = { semaine: 0 };
  const maj = (m) => { o.sauver(); o.rendre(); if (m) o.dire(m); };

  const ligne = (e, cle) => `<div class="ligne article"><button class="texte" data-act="ag-ouvrir" data-id="${e.id}" data-v="${cle}"><strong>${(TYPES_AGENDA[e.type] || TYPES_AGENDA.autre).emoji} ${esc(e.titre)}</strong><span class="petit nb">${lisible(e.debut)} à ${lisible(e.fin)}</span></button></div>`;
  const conseils = (cle) => { const l = anticiper(etat(), cle, auj()); return l.length ? `<ul class="conseils petit">${l.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''; };

  /** Carte de l'accueil. Rien à montrer sans agenda : les boutons suffisent. */
  function accueil(cle) {
    const l = evenements(etat(), cle), c = conseils(cle);
    return l.length || c ? `<section class="carte"><div class="ligne entre"><h2>Agenda</h2><button class="lien" data-act="aller" data-v="agenda">Voir</button></div>${l.length ? `<div class="liste">${l.map((e) => ligne(e, cle)).join('')}</div>` : ''}${c}</section>` : '';
  }

  function ecran() {
    const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(auj(), vue.semaine * 7 + i)), s = lireServeur();
    return `<header class="ligne entre"><div class="entete"><button class="lien" style="justify-self:start;padding:0" data-act="aller" data-v="accueil">‹ Accueil</button><h1>Agenda</h1></div>
      <div class="ligne"><button class="rond" data-act="ag-semaine" data-v="-1" aria-label="Semaine précédente" ${vue.semaine ? '' : 'disabled'}>‹</button><button class="rond" data-act="ag-semaine" data-v="1" aria-label="Semaine suivante" ${vue.semaine > 10 ? 'disabled' : ''}>›</button></div></header>
    ${vue.semaine === 0 && conseils(auj()) ? `<section class="carte"><h2>À anticiper</h2>${conseils(auj())}</section>` : ''}
    <button class="btn" data-act="ag-neuf" data-v="${jours[0]}">Ajouter un événement</button>
    <section class="carte"><div class="liste">${jours.map((c) => {
    const l = evenements(etat(), c), sp = seancesDuJour(etat(), c);
    return `<div class="liste sans"><p class="petit maj">${c === auj() ? 'Aujourd’hui' : dateLongue(c)}</p>${l.map((e) => ligne(e, c)).join('')}${sp.map((x) => o.ligneSeance(c, x)).join('')}${l.length || sp.length ? '' : '<p class="petit">Libre</p>'}</div>`;
  }).join('')}</div></section>
    <section class="carte"><h2>Mes calendriers</h2>
      ${etat().agendas.length ? `<div class="liste">${etat().agendas.map((a) => `<div class="ligne article"><button class="texte" data-act="ag-source" data-id="${a.id}"><strong>${esc(a.nom)}</strong><span class="petit nb">${etat().agenda.filter((e) => e.source === a.id).length} événements · lu le ${+a.le.slice(8)}/${+a.le.slice(5, 7)}</span></button><button class="coche" data-act="ag-actif" data-id="${a.id}" ${pression(a.actif)} aria-label="Utiliser ${esc(a.nom)}">✓</button></div>`).join('')}</div>` : '<p class="petit">Importe ton emploi du temps ou ton calendrier : l’app adapte les repas à tes horaires.</p>'}
      <label class="btn second" style="display:grid;place-items:center;cursor:pointer">Importer un fichier .ics<input type="file" accept=".ics,text/calendar" data-chg="ag-fichier" class="invisible"></label>
      ${s ? '<button class="btn second" data-act="ag-lien">Suivre un lien de calendrier</button>' : '<p class="petit">Avec le serveur des rappels, tu pourras aussi suivre un lien de calendrier, mis à jour tout seul.</p>'}
      <p class="petit">Les événements sur toute la journée, sans horaire, ne sont pas repris. Rien n’est modifié dans tes calendriers.</p></section>`;
  }

  // ---------- Événement ----------
  function edition(e, cle) {
    const f = () => (e.source ? `${titreFeuille(e.titre, `${dateLongue(cle)}, ${lisible(e.debut)} à ${lisible(e.fin)}`)}<p>Cet événement vient du calendrier « ${esc(etat().agendas.find((a) => a.id === e.source)?.nom || '')} ». Modifie-le là-bas, puis mets le calendrier à jour ici.</p><button class="btn second" data-act="ag-source" data-id="${e.source}">Voir ce calendrier</button>`
      : `${titreFeuille(e.id ? 'Modifier' : 'Nouvel événement')}<form data-form="agenda" class="liste sans" novalidate>
      <section class="carte"><label class="champ">Nom<input name="titre" maxlength="80" value="${esc(e.titre)}" placeholder="Par exemple : cours à la fac"></label>
        <label class="champ">Type<select name="type">${options(TYPES_AGENDA, e.type)}</select></label>
        <div class="deux"><label class="champ">Début<input type="time" name="debut" value="${e.debut}"></label><label class="champ">Fin<input type="time" name="fin" value="${e.fin}"></label></div></section>
      <section class="carte"><fieldset><legend>Chaque semaine</legend><div class="semaine-jours">${Object.entries(JOURS).map(([k, t]) => `<label class="puce"><input type="checkbox" name="jours" value="${k}" ${e.jours.includes(+k) ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>
        <p class="petit">Sans jour choisi, l’événement a lieu une seule fois, à la date ci-dessous.</p>
        <div class="deux"><label class="champ">Date, ou début<input type="date" name="du" value="${e.date || e.du}"></label><label class="champ">Jusqu’au (facultatif)<input type="date" name="au" value="${e.au || ''}"></label></div></section>
      <button class="btn">Enregistrer</button></form>
      ${e.id && !e.date ? `<button class="btn second" data-act="ag-sauf">Annuler seulement ce jour-là</button>` : ''}${e.id ? '<button class="btn danger" data-act="ag-oter">Supprimer</button>' : ''}`);
    f.e = e; f.cle = cle;
    o.ouvrir(f);
  }

  // ---------- Calendriers importés ----------
  function importer(texte, nom, id = null, type = 'autre') {
    const lu = lireICS(texte, auj()), a = etat().agendas.find((x) => x.id === id) || { id: id || nouvelId(), nom, type, actif: true };
    a.le = auj();
    if (!etat().agendas.includes(a)) etat().agendas.push(a);
    etat().agenda = [...etat().agenda.filter((e) => e.source !== a.id), ...lu.evenements.map((e) => ({ id: nouvelId(), titre: e.titre, type: a.type, date: e.date, jours: [], du: e.date, au: null, sauf: [], debut: e.debut, fin: e.fin, source: a.id }))];
    return { a, message: `${lu.evenements.length} événement${lu.evenements.length > 1 ? 's' : ''} sur trois mois${lu.partiels ? `. ${lu.partiels} répétition${lu.partiels > 1 ? 's' : ''} trop particulière${lu.partiels > 1 ? 's' : ''} : seule la première date est reprise` : ''}` };
  }
  function source(id) {
    const f = () => {
      const a = etat().agendas.find((x) => x.id === id), lien = lireServeur()?.liens[id];
      return `${titreFeuille(a.nom, `Lu le ${dateLongue(a.le)}`)}
      <section class="carte"><label class="champ">Nom<input data-chg="ag-nom" maxlength="60" value="${esc(a.nom)}"></label><label class="champ">Type<select data-chg="ag-type">${options(TYPES_AGENDA, a.type)}</select></label></section>
      ${lien ? '<button class="btn" data-act="ag-relire">Mettre à jour maintenant</button><p class="petit">L’app le relit aussi chaque jour, à l’ouverture.</p>' : `<label class="btn second" style="display:grid;place-items:center;cursor:pointer">Remplacer par un fichier plus récent<input type="file" accept=".ics,text/calendar" data-chg="ag-fichier" data-id="${id}" class="invisible"></label>`}
      <button class="btn danger" data-act="ag-source-oter">Retirer ce calendrier</button>`;
    };
    f.id = id;
    o.ouvrir(f);
  }
  function feuilleLien() {
    o.ouvrir(() => `${titreFeuille('Suivre un calendrier')}<form data-form="ag-lien" class="carte" novalidate>
      <label class="champ">Lien du calendrier<input name="url" type="url" autocomplete="off" autocapitalize="off" placeholder="https://… ou webcal://…"></label>
      <label class="champ">Nom<input name="nom" maxlength="60" placeholder="Par exemple : emploi du temps"></label>
      <label class="champ">Type<select name="type">${options(TYPES_AGENDA, 'cours')}</select></label>
      <button class="btn">Ajouter</button></form>
      <p class="petit">Google Agenda : Paramètres du calendrier, puis « Adresse secrète au format iCal ». Pour une école ou un travail, cherche « exporter » ou « s’abonner ». Ce lien donne accès au calendrier : il reste sur ce téléphone et passe par ton serveur, qui ne le garde pas.</p>`);
  }
  const telecharger = async (url) => (await appeler(lireServeur(), 'POST', '/agenda', { url })).text();
  async function relire(id) {
    const a = etat().agendas.find((x) => x.id === id), texte = await telecharger(lireServeur().liens[id]);
    return importer(texte, a.nom, id).message;
  }
  /** À l'ouverture : relit les liens une fois par jour, sans déranger en cas d'échec. */
  async function rafraichir() {
    const s = lireServeur();
    let change = false;
    for (const a of [...etat().agendas]) {
      if (!s?.liens[a.id] || a.le === auj()) continue;
      try { await relire(a.id); change = true; } catch { /* sans réseau : on garde la dernière lecture */ }
    }
    if (change) { o.sauver(); if (!o.feuille()) o.rendre(); }
  }

  const trouver = (id) => etat().agenda.find((e) => e.id === id);
  return {
    accueil, ecran, rafraichir,
    actions: {
      'ag-semaine': ({ v }) => { vue.semaine = Math.max(0, vue.semaine + +v); o.rendre(); },
      'ag-neuf': ({ v }) => edition({ titre: '', type: 'cours', date: v, jours: [], du: v, au: null, sauf: [], debut: '09:00', fin: '17:00', source: null }, v),
      'ag-ouvrir': ({ id, v }) => edition(trouver(id), v),
      'ag-oter': () => { const { id } = o.feuille().e; etat().agenda = etat().agenda.filter((e) => e.id !== id); o.fermer(); maj('Événement supprimé'); },
      'ag-sauf': () => { const { e, cle } = o.feuille(); trouver(e.id).sauf.push(cle); o.fermer(); maj('Annulé ce jour-là seulement'); },
      'ag-source': ({ id }) => source(id),
      'ag-actif': ({ id }) => { const a = etat().agendas.find((x) => x.id === id); a.actif = !a.actif; maj(); },
      'ag-lien': feuilleLien,
      'ag-relire': async () => { try { const m = await relire(o.feuille().id); maj(m); } catch (e) { o.dire(e.message === 'Pas un calendrier' ? 'Ce lien ne donne pas un calendrier.' : e.message); } },
      'ag-source-oter': () => {
        const { id } = o.feuille(), s = lireServeur();
        etat().agendas = etat().agendas.filter((a) => a.id !== id); etat().agenda = etat().agenda.filter((e) => e.source !== id);
        if (s) { delete s.liens[id]; garderServeur(s); }
        o.fermer(); maj('Calendrier retiré de l’app');
      },
    },
    changements: {
      'ag-fichier': async (el) => {
        const f = el.files[0], id = el.dataset.id || null;
        el.value = '';
        if (!f) return;
        try { const { a, message } = importer(await f.text(), f.name.replace(/\.ics$/i, '').slice(0, 60) || 'Calendrier', id); maj(message); if (!id) source(a.id); } catch { o.dire('Ce fichier n’est pas un calendrier .ics lisible. Rien n’a changé.'); }
      },
      'ag-nom': (el) => { const a = etat().agendas.find((x) => x.id === o.feuille().id); a.nom = el.value.trim() || a.nom; maj(); },
      'ag-type': (el) => { const { id } = o.feuille(); etat().agendas.find((x) => x.id === id).type = el.value; for (const e of etat().agenda) if (e.source === id) e.type = el.value; maj(); },
    },
    formulaires: {
      agenda: (d) => {
        const { e } = o.feuille(), titre = d.get('titre').trim(), debut = d.get('debut'), fin = d.get('fin'), du = d.get('du'), au = d.get('au'), jours = d.getAll('jours').map(Number);
        if (!titre) return o.dire('Donne un nom à cet événement.');
        if (!debut || !fin || fin <= debut) return o.dire('L’heure de fin doit être après le début, le même jour.');
        if (!dateValide(du)) return o.dire('Choisis une date.');
        if (jours.length && au && au < du) return o.dire('La date de fin est avant le début.');
        const x = { id: e.id || nouvelId(), titre, type: d.get('type'), date: jours.length ? null : du, jours, du, au: jours.length && au ? au : null, sauf: e.sauf, debut, fin, source: null };
        etat().agenda = e.id ? etat().agenda.map((y) => (y.id === e.id ? x : y)) : [...etat().agenda, x];
        o.fermer(); maj('Agenda mis à jour');
      },
      'ag-lien': async (d) => {
        const url = d.get('url').trim().replace(/^webcal:/i, 'https:'), nom = d.get('nom').trim() || 'Calendrier';
        if (!/^https:\/\/\S+$/.test(url)) return o.dire('Le lien doit commencer par https:// ou webcal://');
        o.dire('Lecture du calendrier…');
        try {
          const { a, message } = importer(await telecharger(url), nom, null, d.get('type')), s = lireServeur();
          s.liens[a.id] = url; garderServeur(s);
          o.fermer(); maj(message);
        } catch (e) { o.dire(e.message === 'Pas un calendrier' ? 'Ce lien ne donne pas un calendrier.' : e.message); }
      },
    },
  };
}
