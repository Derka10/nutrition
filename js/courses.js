// Onglet Courses : liste, stock, budget. Et validation d'un repas mangé, qui met le stock à jour.
import { ALIMENTS } from './data/aliments.js';
import { RAYONS } from './data/formats.js';
import { PERIODES, aFinir, ajouterStock, auPoids, budgetPour, chercherAliments, contexteStock, deduire, depensesParSemaine, disponible, formatDe, listeCourses, perime, ranger, restesPrevus, restituer, retirerLigne, suiviBudget } from './domaine/courses.js';
import { cout, coutComplet, famille, mesurePrecise } from './domaine/cuisine.js';
import { ajouterJours, cleDate, dateValide } from './domaine/dates.js';
import { nouvelId } from './domaine/planning.js';
import { colonnes } from './graphiques.js';
import { brancher } from './stockage.js';

/** `o` : outils de l'app (état, rendu, feuilles). */
export function creerCourses(o) {
  const { esc, nombre, euros, options, pression, titreFeuille, dateLongue, lignePlat } = o;
  const vue = { partie: 'liste', depenses: 8 };
  const etat = () => o.etat(), auj = () => cleDate();
  const nom = (a) => ALIMENTS[a].nom;
  const unite = (a) => (ALIMENTS[a].ml ? 'ml' : 'g');
  const courte = (cle) => `${+cle.slice(8)}/${+cle.slice(5, 7)}`;
  const magasin = () => etat().magasins.find((m) => m.id === etat().magasin).nom;
  /** Un prix estimé porte toujours « ≈ ». */
  const prix = (l) => (l.prix === null ? 'prix inconnu' : `${l.confirme ? '' : '≈ '}${euros(l.prix)}`);
  const parRayon = (l, rayon) => Object.keys(RAYONS).map((r) => [r, l.filter((x) => rayon(x) === r)]).filter(([, x]) => x.length);
  const fini = (message) => { o.sauver(); o.fermer(); o.rendre(); if (message) o.dire(message); };
  const maj = () => { o.sauver(); o.rendre(); };

  // ---------- Liste ----------
  const achat = (l) => (l.pris ? mesurePrecise(l.a, l.achat) : l.format ? (l.format.nom === 'pièce' ? `${l.n} pièce${l.n > 1 ? 's' : ''}, environ ${mesurePrecise(l.a, l.achat)}` : `${l.n > 1 ? `${l.n} × ` : ''}${l.format.nom} de ${mesurePrecise(l.a, l.format.g)}`) : mesurePrecise(l.a, l.achat));
  const ligne = (l) => `<div class="ligne article ${l.coche ? 'fait' : ''}"><button class="coche" data-act="article-cocher" data-id="${l.a}" data-n="${l.n}" ${pression(l.coche)} aria-label="${esc(nom(l.a))} : dans le panier">✓</button><button class="texte" data-act="article" data-id="${l.a}"><strong>${esc(nom(l.a))}</strong><span class="petit nb">${achat(l)}${l.manque ? ` · besoin de ${mesurePrecise(l.a, l.manque)}` : ''}${l.restera >= 40 && l.besoin ? ` · il en restera ${n10(l.restera)} g` : ''}</span></button><span class="petit nb prix">${prix(l)}</span></div>`;

  const n10 = (g) => Math.round(g / 10) * 10;
  const listeRestes = (m) => { const l = [...m].slice(0, 4).map(([a, g]) => `<b>${esc(nom(a))}</b> (${n10(g)} g)`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0]; };
  /** Ce qui restera une fois les repas prévus cuisinés, et de quoi le finir. */
  function carteRestes() {
    const m = restesPrevus(etat(), auj());
    return m.size ? `<section class="carte"><h3>Restes à finir</h3><p class="nb">Après tes repas prévus, il devrait rester environ : ${listeRestes(m)}.</p><button class="btn second" data-act="idees-restes">Trouver un plat pour demain</button><p class="petit">Quand tu composes tes journées, l’app cherche déjà des plats qui les utilisent.</p></section>` : '';
  }

  function vueListe() {
    const { lignes, libres, total, sansPrix } = listeCourses(etat(), auj()), c = etat().courses;
    const liste = lignes.filter((l) => !l.placard), placard = lignes.filter((l) => l.placard), coches = lignes.filter((l) => l.coche).length + libres.filter((m) => m.coche).length;
    const retires = Object.keys(c.retires).filter((a) => c.retires[a] >= auj());
    const repas = [0, 1].slice(0, c.periode).some((i) => etat().jours[ajouterJours(auj(), i)]?.repas.some((r) => !r.mange));
    const budget = budgetPour(etat().budget, 'semaine'), reste = budget === null ? null : budget - suiviBudget(etat(), auj()).semaine;
    return `<div class="segments">${[[1, 'Aujourd’hui'], [2, 'Aujourd’hui et demain']].map(([k, t]) => `<button data-act="courses-periode" data-v="${k}" ${pression(c.periode === k)}>${t}</button>`).join('')}</div>
    <section class="carte"><div class="ligne entre"><h2>${liste.length + libres.length ? `${liste.length + libres.length} article${liste.length + libres.length > 1 ? 's' : ''}` : 'Rien à acheter'}</h2><b class="nb" style="font-size:21px">${liste.length ? `≈ ${euros(total)}` : ''}</b></div>
      <p class="petit">${liste.length || libres.length ? `Paquets entiers, stock déduit.${sansPrix ? ` ${sansPrix} article${sansPrix > 1 ? 's' : ''} sans prix connu, non compté${sansPrix > 1 ? 's' : ''}.` : ''} « ≈ » : prix estimé, non relevé en magasin.` : repas ? 'Ton stock couvre tous les repas prévus.' : 'Aucun repas prévu sur cette période. Compose tes journées et la liste se remplit seule.'}</p>
      ${reste !== null && liste.length ? `<p class="petit nb">${total <= reste ? `Il te reste ${euros(reste)} sur ton budget de la semaine.` : `C’est ${euros(total - reste)} de plus que ce qu’il te reste cette semaine.`}</p>` : ''}
      <button class="btn second" data-act="article-ajouter">Ajouter un article</button>
      ${repas || liste.length ? '' : '<button class="btn" data-act="onglet" data-v="accueil">Composer mes repas</button>'}</section>
    ${parRayon(liste, (l) => l.rayon).map(([r, l]) => `<section class="carte"><h3>${RAYONS[r]} ${r}</h3><div class="liste">${l.map(ligne).join('')}</div></section>`).join('')}
    ${libres.length ? `<section class="carte"><h3>🛒 Autres</h3><div class="liste">${libres.map((m) => `<div class="ligne article ${m.coche ? 'fait' : ''}"><button class="coche" data-act="libre-cocher" data-id="${m.id}" ${pression(m.coche)} aria-label="${esc(m.nom)} : dans le panier">✓</button><span class="texte"><strong>${esc(m.nom)}</strong></span><button class="rond" data-act="libre-retirer" data-id="${m.id}" aria-label="Retirer ${esc(m.nom)}">✕</button></div>`).join('')}</div></section>` : ''}
    ${carteRestes()}
    ${placard.length ? `<section class="carte"><h3>À vérifier dans tes placards</h3><p class="petit">Tes plats en demandent un peu. Coche seulement ce qu’il te manque.</p><div class="liste">${placard.map(ligne).join('')}</div></section>` : ''}
    ${retires.length ? `<details class="carte"><summary>Retirés de la liste (${retires.length})</summary><div class="puces" style="margin-top:12px">${retires.map((a) => `<button class="puce longue" data-act="article-remettre" data-id="${a}">Remettre ${esc(nom(a))}</button>`).join('')}</div></details>` : ''}
    ${coches ? `<button class="btn" data-act="ranger">J’ai fait mes courses (${coches})</button>` : ''}`;
  }

  function ficheArticle(a) {
    const f = () => {
      const l = listeCourses(etat(), auj()).lignes.find((x) => x.a === a);
      if (!l) return titreFeuille('Article retiré');
      const note = etat().prix[etat().magasin]?.[a];
      return `${titreFeuille(nom(a), l.rayon)}
      <section class="carte"><div class="ligne entre"><div><b>${achat(l)}</b><p class="petit nb">${prix(l)}</p></div><div class="ligne"><button class="rond" data-act="article-n" data-v="-1" aria-label="Un de moins">−</button><b class="nb">${l.n}</b><button class="rond" data-act="article-n" data-v="1" aria-label="Un de plus">+</button></div></div>
        <p class="petit nb">${l.besoin ? `Prévu dans tes repas : ${mesurePrecise(a, l.besoin)}. En stock : ${l.stock ? mesurePrecise(a, l.stock) : 'rien'}.` : ''}${l.voulu ? ` Ajouté par toi : ${mesurePrecise(a, l.voulu)}.` : ''}</p>
        ${l.repas.length ? `<p class="petit">Pour : ${l.repas.map(esc).join(', ')}.</p>` : ''}
        ${l.restera >= 40 && l.besoin ? `<p class="petit nb">Il en restera environ ${n10(l.restera)} g. L’app en tiendra compte pour les plats suivants.</p>` : ''}</section>
      <form data-form="pris" class="carte" novalidate><h3>Tu en as pris plus ?</h3><p class="petit">Si le magasin ne vend qu’un gros sachet, note son poids. Le reste servira aux prochains plats.</p>${champ('g', `Quantité prise (${unite(a)})`, l.pris ?? '')}<button class="btn second">Enregistrer</button></form>
      ${formPrix(a, note, l.format)}
      <button class="btn danger" data-act="article-retirer">Retirer de la liste</button>`;
    };
    f.a = a;
    o.ouvrir(f);
  }
  const champ = (k, t, v, plus = '') => `<label class="champ">${t}<input name="${k}" type="text" inputmode="decimal" autocomplete="off" value="${v ?? ''}" ${plus}></label>`;
  const formPrix = (a, note, format) => `<form data-form="prix" class="carte" novalidate><h3>Prix chez ${esc(magasin())}</h3><p class="petit">${note ? `Noté par toi le ${courte(note.le)}.` : 'Prix estimé pour l’instant. Note celui du rayon pour un total juste.'}</p>
      <input type="hidden" name="a" value="${a}">${auPoids(a) ? `<input type="hidden" name="g" value="1000">${champ('prix', 'Prix au kilo (€)', note ? String(note.prix).replace('.', ',') : '')}` : `<div class="deux">${champ('g', `Format (${unite(a)})`, note?.g ?? format?.g)}${champ('prix', 'Prix du format (€)', note ? String(note.prix).replace('.', ',') : '')}</div>`}
      <button class="btn second">Enregistrer le prix</button>${note ? '<button type="button" class="lien" data-act="prix-oublier">Revenir au prix estimé</button>' : ''}</form>`;

  // ---------- Ajouter (liste ou stock) ----------
  function feuilleChercher(pour) {
    const f = () => `${titreFeuille(pour === 'stock' ? 'Ajouter au stock' : 'Ajouter un article')}
    <input class="saisie" type="search" data-inp="course" placeholder="Lait, tomates, arroz…" autocomplete="off" aria-label="Chercher un aliment"><div id="trouves">${resultats('')}</div>
    <button class="btn second" data-act="scanner">Scanner un produit</button>`;
    f.pour = pour;
    o.ouvrir(f);
  }
  function resultats(q) {
    const l = chercherAliments(q, 10), pour = o.feuille()?.pour;
    return `<div class="puces">${l.map((a) => `<button class="puce longue" data-act="course-choisir" data-id="${a.id}">+ ${esc(a.nom)}</button>`).join('')}${q.trim() && pour === 'liste' ? `<button class="puce longue" data-act="course-libre">Ajouter « ${esc(q.trim())} » tel quel</button>` : ''}</div>${q.trim() && !l.length && pour === 'stock' ? '<p class="petit">Aucun aliment trouvé. Scanne le produit pour l’ajouter.</p>' : ''}`;
  }

  // ---------- Stock ----------
  const reste = (n) => (n < -1 ? `date dépassée de ${-n} jours` : n === -1 ? 'date dépassée d’hier' : n === 0 ? 'à finir aujourd’hui' : n === 1 ? 'à finir demain' : `à finir dans ${n} jours`);
  const ligneLot = (l, sous) => lignePlat({ act: 'lot', id: l.id, emoji: RAYONS[ALIMENTS[l.a].rayon], nom: nom(l.a), sous: `${mesurePrecise(l.a, l.g)}${sous ?? (l.peremption ? ` · jusqu’au ${courte(l.peremption)}` : '')}` });
  function vueStock() {
    const s = etat().stock, urgents = aFinir(etat(), auj()), vieux = urgents.filter((l) => l.reste < 0);
    return `<button class="btn" data-act="stock-ajouter">Ajouter au stock</button>
    ${urgents.length ? `<section class="carte"><h2>À surveiller</h2><div class="liste">${urgents.map((l) => ligneLot(l, ` · ${reste(l.reste)}`)).join('')}</div>
      ${vieux.length ? '<p class="petit">« À consommer jusqu’au » dépassée : ne le mange pas. « De préférence avant » : souvent encore bon, vérifie l’aspect et l’odeur.</p>' : ''}
      ${urgents.length > vieux.length ? '<button class="btn second" data-act="idees-stock">Des plats pour les utiliser</button>' : ''}</section>` : ''}
    ${s.length ? parRayon(s, (l) => ALIMENTS[l.a].rayon).map(([r, l]) => `<section class="carte"><h3>${r}</h3><div class="liste">${[...l].sort((x, y) => nom(x.a).localeCompare(nom(y.a), 'fr')).map((x) => ligneLot(x)).join('')}</div></section>`).join('')
      : '<section class="carte"><p>Ajoute ce que tu as déjà chez toi. La liste de courses en tiendra compte, et le stock baissera quand tu confirmeras un repas.</p></section>'}`;
  }
  function ficheLot(l) {
    const f = () => `${titreFeuille(nom(l.a), ALIMENTS[l.a].rayon)}
    <form data-form="lot" class="carte" novalidate>${champ('g', `Quantité (${unite(l.a)})`, l.g ? String(Math.round(l.g)) : '')}
      <label class="champ">Date limite (facultatif)<input type="date" name="peremption" value="${l.peremption || ''}"></label>
      <p class="petit">Recopie celle de l’emballage : l’app ne la devine jamais.${ALIMENTS[l.a].rayon === 'Épicerie' && !ALIMENTS[l.a].produit && /conserve|égoutt/.test(nom(l.a)) ? ' Pour une conserve, compte le poids égoutté.' : ''}</p>
      <button class="btn">${l.id ? 'Enregistrer' : 'Ajouter au stock'}</button></form>
    ${l.id ? '<button class="btn second" data-act="lot-fini">Terminé, le retirer</button>' : ''}`;
    f.lot = l;
    o.ouvrir(f);
  }
  const lotNeuf = (a) => ficheLot({ a, g: formatDe(etat(), a)?.g || 100, peremption: null });

  // ---------- Ranger les courses ----------
  function feuilleRanger() {
    const { lignes, libres } = listeCourses(etat(), auj()), l = lignes.filter((x) => x.coche), t = l.reduce((s, x) => s + (x.prix || 0), 0);
    const f = () => `${titreFeuille('Ranger mes courses', `${l.length + libres.filter((m) => m.coche).length} article(s)`)}
    <form data-form="ranger" class="liste sans" style="gap:16px" novalidate>
      ${l.length ? `<section class="carte"><h3>Dates limites</h3><p class="petit">Facultatif. Utile pour le frais, pour être prévenu à temps.</p>${[...l].sort((a, b) => (a.rayon === 'Épicerie') - (b.rayon === 'Épicerie')).map((x) => `<label class="champ">${esc(nom(x.a))}<input type="date" name="d-${x.a}"></label>`).join('')}</section>` : ''}
      <section class="carte"><h3>Dépense</h3>${champ('montant', 'Montant du ticket (€)', t ? t.toFixed(2).replace('.', ',') : '')}<p class="petit">${t ? 'Le montant proposé est estimé. Remplace-le par celui du ticket. ' : ''}Vide le champ pour ne rien noter.</p></section>
      <button class="btn">Mettre au stock</button></form>`;
    f.estime = Math.round(t * 100) / 100;
    o.ouvrir(f);
  }

  // ---------- Budget ----------
  function vueBudget() {
    const e = etat(), b = e.budget, s = suiviBudget(e, auj()), jours = [0, 1].map((i) => (e.jours[ajouterJours(auj(), i)]?.repas || []).flatMap((r) => r.items));
    const suivi = (t, v, p) => { const m = budgetPour(b, p); return `<div class="macro nb"><div class="ligne entre"><span>${t}</span><span><b>${euros(v)}</b>${m ? ` / ${euros(m)}` : ''}</span></div>${m ? `<div class="jauge" style="--c:var(--${v > m ? 'danger' : 'accent'})"><i style="width:${Math.min(v / m, 1) * 100}%"></i></div>${v > m ? `<span class="petit">Dépassé de ${euros(v - m)}</span>` : ''}` : ''}</div>`; };
    const l = [...e.depenses].sort((x, y) => y.le.localeCompare(x.le)), sem = depensesParSemaine(e, auj());
    return `<section class="carte"><h2>Dépensé</h2>${suivi('Cette semaine', s.semaine, 'semaine')}${suivi('Ce mois-ci', s.mois, 'mois')}</section>
    <section class="carte"><h2>Coût de tes repas</h2>${suivi('Aujourd’hui', cout(jours[0]), 'jour')}${suivi('Aujourd’hui et demain', cout(jours.flat()), 'deux')}<p class="petit">Estimation des quantités utilisées, pas des paquets entiers.${coutComplet(jours.flat()) ? '' : ' Des produits sans prix ne sont pas comptés.'}</p></section>
    <form data-form="budget" class="carte" novalidate><h2>Ton budget</h2><div class="deux">${champ('montant', 'Montant (€)', b ? String(b.montant).replace('.', ',') : '')}<label class="champ">Période<select name="periode">${options(Object.fromEntries(Object.entries(PERIODES).map(([k, [t]]) => [k, t])), b?.periode || 'semaine')}</select></label></div>
      ${b ? `<p class="petit nb">Soit ${euros(budgetPour(b, 'jour'))} par jour, ${euros(budgetPour(b, 'semaine'))} par semaine et ${euros(budgetPour(b, 'mois'))} par mois. Les plats composés essaient d’en tenir compte.</p>` : ''}<button class="btn second">Enregistrer</button></form>
    ${e.depenses.length ? `<section class="carte"><h2>Huit dernières semaines</h2>${colonnes(sem.map((x, i) => ({ v: x.v, nom: i === 7 ? 'Cette semaine' : `Semaine du ${courte(x.cle)}`, court: courte(x.cle), texte: euros(x.v) })), 'Dépenses')}</section>` : ''}
    <section class="carte"><h2>Dépenses</h2><form data-form="depense" class="liste sans" novalidate><div class="deux">${champ('montant', 'Montant (€)', '')}<label class="champ">Date<input type="date" name="le" value="${auj()}" max="${auj()}"></label></div><button class="btn second">Ajouter une dépense</button></form>
      ${l.length ? `<div class="liste">${l.slice(0, vue.depenses).map((d) => `<div class="ligne entre"><span>${dateLongue(d.le)}<br><span class="petit">${esc(d.magasin)}${d.estime ? ' · montant estimé' : ''}</span></span><span class="ligne nb"><b>${euros(d.montant)}</b><button class="rond" data-act="depense-oter" data-id="${d.id}" aria-label="Supprimer la dépense de ${euros(d.montant)}">✕</button></span></div>`).join('')}</div>${l.length > vue.depenses ? '<button class="lien" data-act="depenses-plus">Voir plus</button>' : ''}` : ''}</section>
    <section class="carte"><h2>Magasin</h2><label class="champ">Les prix notés sont ceux de<select data-chg="magasin">${options(Object.fromEntries(e.magasins.map((m) => [m.id, m.nom])), e.magasin)}</select></label>
      <form data-form="magasin" class="ligne"><input class="saisie" name="nom" maxlength="40" placeholder="Autre enseigne" aria-label="Nom d’une autre enseigne"><button class="btn second" style="width:auto">Ajouter</button></form>
      <p class="petit">Aucun prix n’est relevé en direct. Sans prix noté par toi, l’app utilise ses estimations.</p></section>`;
  }

  // ---------- Repas mangé ----------
  const enStock = (items) => { const d = disponible(etat(), '0000-00-00'); return items.some((i) => d.has(famille(i.a))); };
  /** Marque un repas mangé. S'il touche au stock, montre d'abord les quantités à confirmer. */
  function manger(r) {
    if (!enStock(r.items)) { r.mange = true; delete r.pris; return false; }
    const items = r.items.map((i) => ({ ...i }));
    const f = () => {
      const d = disponible(etat(), '0000-00-00');
      return `${titreFeuille('Tu as mangé quoi ?', esc(r.nom))}<p class="petit">Corrige si besoin : ces quantités comptent dans ton journal et sortent de ton stock.</p>
      <section class="carte"><ul class="ingredients">${items.map(({ a, g }, i) => { const q = d.get(famille(a)); return `<li><span>${esc(nom(a))}<br><span class="petit nb">${q === undefined ? 'pas dans ton stock' : `en stock : ${mesurePrecise(a, q)}`}</span></span><span class="ligne"><input type="text" inputmode="numeric" value="${g}" data-chg="conso" data-v="${i}" aria-label="Quantité de ${esc(nom(a))}">${unite(a)}<button class="rond" data-act="conso-oter" data-v="${i}" aria-label="Retirer ${esc(nom(a))}">✕</button></span></li>`; }).join('')}</ul></section>
      <button class="btn" data-act="conso-valider">Valider</button>`;
    };
    f.conso = { r, items };
    o.ouvrir(f);
    return true;
  }
  /** Annule un repas mangé : ce qui était sorti du stock y revient. */
  function rendreAuStock(r) { const n = r.pris?.length || 0; restituer(etat(), r.pris); delete r.pris; return n > 0; }
  function sortirDuStock(r) { r.pris = deduire(etat(), r.items, auj()); if (!r.pris.length) delete r.pris; return !!r.pris; }

  const choix = (a) => (etat().courses.choix[a] ||= { coche: false });
  const argent = (x) => { const v = Math.round(nombre(x) * 100) / 100; return v >= 0.01 && v <= 100000 ? v : null; };
  const actions = {
    'courses-partie': ({ v }) => { vue.partie = v; o.rendre(); scrollTo(0, 0); },
    'courses-voir': ({ v }) => { vue.partie = v; o.aller('courses'); },
    'courses-periode': ({ v }) => { etat().courses.periode = +v; maj(); },
    article: ({ id }) => ficheArticle(id),
    'article-cocher': ({ id, n }) => { const c = choix(id); c.coche = !c.coche; if (c.coche) c.n = +n; maj(); },
    'article-n': ({ v }) => { const a = o.feuille().a, l = listeCourses(etat(), auj()).lignes.find((x) => x.a === a); choix(a).n = Math.min(99, Math.max(1, l.n + +v)); delete choix(a).g; maj(); },
    'article-retirer': () => { retirerLigne(etat(), o.feuille().a, auj()); fini('Retiré de la liste'); },
    'article-remettre': ({ id }) => { delete etat().courses.retires[id]; maj(); },
    'article-ajouter': () => feuilleChercher('liste'),
    'stock-ajouter': () => feuilleChercher('stock'),
    'course-choisir': ({ id }) => {
      if (o.feuille().pour === 'stock') return lotNeuf(id);
      ajouterArticle(id);
    },
    'course-libre': () => { etat().courses.manuels.push({ id: nouvelId(), a: null, nom: document.querySelector('[data-inp=course]').value.trim().slice(0, 60), coche: false }); fini('Ajouté à la liste'); },
    'libre-cocher': ({ id }) => { const m = etat().courses.manuels.find((x) => x.id === id); m.coche = !m.coche; maj(); },
    'libre-retirer': ({ id }) => { etat().courses.manuels = etat().courses.manuels.filter((m) => m.id !== id); maj(); },
    'prix-oublier': () => { delete etat().prix[etat().magasin][o.feuille().a]; brancher(etat()); maj(); },
    ranger: feuilleRanger,
    lot: ({ id }) => ficheLot({ ...etat().stock.find((l) => l.id === id) }),
    'lot-fini': () => { const { id } = o.feuille().lot; etat().stock = etat().stock.filter((l) => l.id !== id); fini('Retiré du stock'); },
    'depense-oter': ({ id }) => o.confirmer('Supprimer cette dépense ?', 'Elle ne comptera plus dans ton budget.', 'Supprimer', () => { etat().depenses = etat().depenses.filter((d) => d.id !== id); fini(); }),
    'depenses-plus': () => { vue.depenses += 20; o.rendre(); },
    'conso-oter': ({ v }) => { const { items } = o.feuille().conso; if (items.length === 1) return o.dire('Il faut au moins un ingrédient.'); items.splice(+v, 1); o.rendreFeuille(); },
    'conso-valider': () => { const { r, items } = o.feuille().conso; r.items = items; r.mange = true; const s = sortirDuStock(r); fini(s ? 'Noté, et stock mis à jour' : 'Noté dans ton journal'); },
  };
  function ajouterArticle(a) {
    delete etat().courses.retires[famille(a)];
    etat().courses.manuels.push({ id: nouvelId(), a, g: formatDe(etat(), a)?.g || 100 });
    fini('Ajouté à la liste');
  }
  const changements = {
    magasin: (el) => { etat().magasin = el.value; brancher(etat()); maj(); },
    conso: (el) => { const { items } = o.feuille().conso, g = Math.round(nombre(el.value)); if (g >= 1 && g <= 5000) items[+el.dataset.v].g = g; else { o.dire('Indique une quantité entre 1 et 5000.'); el.value = items[+el.dataset.v].g; } },
  };
  const formulaires = {
    pris: (d) => {
      const { a } = o.feuille(), brut = d.get('g').trim(), g = Math.round(nombre(brut));
      if (brut && !(g >= 1 && g <= 100000)) return o.dire('Indique un poids, ou vide le champ.');
      if (brut) choix(a).g = g; else delete choix(a).g;
      fini(brut ? 'Quantité notée' : 'Quantité conseillée rétablie');
    },
    prix: (d) => {
      const g = Math.round(nombre(d.get('g'))), p = argent(d.get('prix'));
      if (!(g >= 1 && g <= 100000) || !p || p > 10000) return o.dire('Indique le poids du format et son prix.');
      (etat().prix[etat().magasin] ||= {})[d.get('a')] = { g, prix: p, le: auj() };
      brancher(etat()); maj(); o.dire('Prix enregistré');
    },
    lot: (d) => {
      const l = o.feuille().lot, g = Math.round(nombre(d.get('g'))), peremption = dateValide(d.get('peremption')) ? d.get('peremption') : null;
      if (!(g >= 1 && g <= 100000)) return o.dire('Indique une quantité.');
      if (l.id) etat().stock = etat().stock.filter((x) => x.id !== l.id);
      ajouterStock(etat(), { a: l.a, g, peremption, entree: l.entree || auj() });
      vue.partie = 'stock';
      fini(l.id ? 'Stock corrigé' : 'Ajouté au stock');
    },
    ranger: (d) => {
      const brut = d.get('montant').trim(), m = argent(brut);
      if (brut && !m) return o.dire('Ce montant n’est pas valable.');
      const { estime } = o.feuille(), dates = {};
      for (const [k, v] of d) if (k.startsWith('d-') && dateValide(v)) dates[k.slice(2)] = v;
      ranger(etat(), auj(), dates);
      if (m) etat().depenses.push({ id: nouvelId(), le: auj(), montant: m, magasin: magasin(), estime: m === estime });
      vue.partie = 'stock';
      fini('Courses rangées dans ton stock');
    },
    budget: (d) => {
      const brut = d.get('montant').trim(), m = argent(brut);
      if (brut && !(m >= 1)) return o.dire('Indique un montant d’au moins 1 €.');
      etat().budget = brut ? { montant: m, periode: d.get('periode') } : null;
      maj(); o.dire(brut ? 'Budget enregistré' : 'Budget retiré');
    },
    depense: (d) => {
      const m = argent(d.get('montant')), le = d.get('le');
      if (!m || !dateValide(le) || le > auj()) return o.dire('Indique un montant et une date passée.');
      etat().depenses.push({ id: nouvelId(), le, montant: m, magasin: magasin(), estime: false });
      maj(); o.dire('Dépense ajoutée');
    },
    magasin: (d) => {
      const n = d.get('nom').trim();
      if (!n) return o.dire('Donne le nom de l’enseigne.');
      const id = `m-${nouvelId()}`;
      etat().magasins.push({ id, nom: n }); etat().magasin = id;
      brancher(etat()); maj(); o.dire(`Magasin choisi : ${n}`);
    },
  };

  return {
    actions, changements, formulaires, resultats, manger, rendreAuStock, sortirDuStock, lotNeuf, ajouterArticle, formPrix,
    accorder: (r) => { if (r.mange && r.pris) { rendreAuStock(r); sortirDuStock(r); } },
    stock: () => contexteStock(etat(), auj()),
    /** Restes à finir, pour le choix des plats. `remplace` : voir restesPrevus. */
    gaspi: (remplace) => ({ restes: restesPrevus(etat(), auj(), remplace), format: (a) => formatDe(etat(), a)?.g }),
    noteRestes: () => {
      // Seulement ce qui est vraiment à la maison et en quantité : pas d'alerte pour un simple calcul.
      const d = disponible(etat(), auj()), m = [...restesPrevus(etat(), auj())].filter(([a, g]) => d.has(a) && g >= 100);
      return m.length ? `<div class="note" role="status"><span class="nb">À cuisiner bientôt : ${listeRestes(m)}.</span><button class="lien" data-act="idees-restes">Trouver un plat</button></div>` : '';
    },
    note: () => {
      const l = aFinir(etat(), auj(), 2);
      return l.length ? `<div class="note" role="status"><span>${l.slice(0, 3).map((x) => `<b>${esc(nom(x.a))}</b> : ${reste(x.reste)}`).join('<br>')}${l.length > 3 ? `<br>et ${l.length - 3} autre${l.length > 4 ? 's' : ''}` : ''}</span><button class="lien" data-act="courses-voir" data-v="stock">Voir mon stock</button></div>` : '';
    },
    vue: () => `<header class="entete"><h1>Courses</h1></header>
      <div class="segments">${[['liste', 'Liste'], ['stock', 'Stock'], ['budget', 'Budget']].map(([k, t]) => `<button data-act="courses-partie" data-v="${k}" ${pression(vue.partie === k)}>${t}</button>`).join('')}</div>
      ${{ liste: vueListe, stock: vueStock, budget: vueBudget }[vue.partie]()}`,
  };
}
