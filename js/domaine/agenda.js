// Agenda : cours, travail, déplacements. Il règle le temps de cuisine et ce qu'il faut préparer d'avance.
import { SPORTS } from './besoins.js';
import { listeCourses } from './courses.js';
import { ajouterJours, cleDate, ecartJours, jourSemaine, lundi } from './dates.js';
import { CRENEAUX, creneauxDuJour } from './planning.js';
import { comptees } from './sport.js';

export const TYPES_AGENDA = {
  cours: { nom: 'Cours', emoji: '🎓' },
  travail: { nom: 'Travail', emoji: '💼' },
  deplacement: { nom: 'Déplacement', emoji: '🚆' },
  autre: { nom: 'Autre', emoji: '📌' },
};
export const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const enHeure = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const lisible = (h) => { const [a, b] = h.split(':'); return `${+a} h${b === '00' ? '' : ` ${b}`}`; };

/** L'événement tombe-t-il ce jour-là ? Un événement daté a `date`, un événement hebdomadaire a `jours`. */
export const tombe = (e, cle) => (e.date ? e.date === cle : e.jours.includes(jourSemaine(cle)) && cle >= e.du && (!e.au || cle <= e.au) && !e.sauf.includes(cle));
export function evenements(etat, cle) {
  const eteints = new Set(etat.agendas.filter((a) => !a.actif).map((a) => a.id));
  return etat.agenda.filter((e) => !eteints.has(e.source) && tombe(e, cle)).sort((a, b) => a.debut.localeCompare(b.debut));
}

/** Tout ce qui occupe la journée, sport compris, dans l'ordre. */
export function occupations(etat, cle, auj) {
  return [
    ...evenements(etat, cle).map((e) => ({ nom: e.titre, de: minutes(e.debut), a: minutes(e.fin), sport: false })),
    ...comptees(etat, cle, auj).map((s) => ({ nom: s.nom || SPORTS[s.type].nom, de: minutes(s.heure), a: Math.min(1440, minutes(s.heure) + s.duree), sport: true })),
  ].sort((x, y) => x.de - y.de);
}

/** Plus long moment libre entre deux heures. */
function plusLong(occ, de, a) {
  let t = de, mieux = { de, a: de };
  for (const o of [...occ, { de: a, a }]) {
    const fin = Math.min(o.de, a);
    if (fin - t > mieux.a - mieux.de) mieux = { de: t, a: fin };
    t = Math.max(t, o.a);
  }
  return mieux;
}

// Heures où l'on mange d'habitude, et temps gardé pour manger.
const FENETRES = { pdj: [390, 600, 10], dej: [690, 870, 20], collation: [930, 1110, 5], diner: [1110, 1320, 20] };

/**
 * Temps de cuisine laissé par l'agenda, par repas : { temps, emporter }.
 * `emporter` : pas le temps de rentrer cuisiner, le repas se prépare avant.
 */
export function tempsLibres(etat, cle, auj) {
  if (!evenements(etat, cle).length) return {};
  const occ = occupations(etat, cle, auj), dehors = occ.filter((o) => !o.sport), res = {};
  for (const [c, [de, a, manger]] of Object.entries(FENETRES)) {
    if (!occ.some((o) => o.de < a && o.a > de)) continue;
    const l = plusLong(occ, de, a), duree = l.a - l.de;
    // Une pause entre deux obligations proches se passe sur place.
    const coince = duree < 90 && dehors.some((o) => o.a <= l.de && l.de - o.a < 45) && dehors.some((o) => o.de >= l.a && o.de - l.a < 45);
    res[c] = { temps: Math.max(5, duree - manger), emporter: ['dej', 'diner'].includes(c) && (duree < 30 || coince) };
  }
  return res;
}

export const chargee = (etat, cle) => evenements(etat, cle).reduce((t, e) => t + minutes(e.fin) - minutes(e.debut), 0) >= 360;

const liste = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0]);
const nomJour = (cle) => { const [a, m, j] = cle.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long' }); };

/** Conseils d'organisation pour un jour. Peu nombreux, et seulement quand l'agenda en donne la raison. */
export function anticiper(etat, cle, auj) {
  const res = [], ce = cle === auj ? 'Aujourd’hui' : 'Ce jour-là', libres = tempsLibres(etat, cle, auj), occ = occupations(etat, cle, auj);
  const seance = occ.find((o) => o.sport && o.de >= 17 * 60 && o.de < 22 * 60), avant = seance && occ.filter((o) => !o.sport && o.a <= seance.de && seance.de - o.a <= 120).at(-1);
  if (avant) res.push(`${avant.nom} jusqu’à ${lisible(enHeure(avant.a))}, puis ${seance.nom.toLowerCase()} à ${lisible(enHeure(seance.de))} : garde une collation sur toi et prépare le dîner avant de partir.`);
  const emporter = Object.keys(libres).filter((c) => libres[c].emporter && creneauxDuJour(etat.profil, etat.jours[cle] || { sport: [] }).includes(c));
  if (emporter.length && !(avant && emporter.every((c) => c === 'diner'))) res.push(`${ce}, pas le temps de cuisiner pour ${liste(emporter.map((c) => `le ${CRENEAUX[c].nom.toLowerCase()}`))} : prévois un plat à emporter, préparé la veille.`);
  if (cle !== auj) return res;
  const demain = ajouterJours(auj, 1), ld = tempsLibres(etat, demain, auj);
  if (ld.dej?.emporter) {
    const r = etat.jours[demain]?.repas.find((x) => x.creneau === 'dej');
    res.push(`Demain midi, tu ne pourras pas cuisiner : prépare ${r ? `« ${r.nom} »` : 'ton déjeuner'} ce soir.`);
  }
  if (chargee(etat, demain)) {
    const n = listeCourses(etat, auj).lignes.filter((l) => !l.placard && !l.coche).length;
    if (n) res.push(`Demain est chargé et il reste ${n} article${n > 1 ? 's' : ''} à acheter : fais tes courses aujourd’hui si tu peux.`);
  }
  const semaine = Array.from({ length: 7 }, (_, i) => ajouterJours(auj, i)), pleins = semaine.filter((c) => chargee(etat, c));
  if (pleins.length >= 2) {
    const calme = semaine.filter((c) => !pleins.includes(c)).map((c) => ({ c, l: plusLong(occupations(etat, c, auj), 540, 1200) })).sort((x, y) => (y.l.a - y.l.de) - (x.l.a - x.l.de) || x.c.localeCompare(y.c))[0];
    if (calme && calme.l.a - calme.l.de >= 120) res.push(`${pleins.length} jours chargés cette semaine : ${calme.c === auj ? 'aujourd’hui' : nomJour(calme.c)} est le meilleur moment pour cuisiner plusieurs repas d’avance.`);
  }
  return res;
}

// ---------- Import de calendriers (.ics) ----------
const SEMAINE = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 7 };
const deux = (n) => String(n).padStart(2, '0');

/** Instant d'une heure murale dans un fuseau : 'Z', un nom IANA, ou null pour l'heure du téléphone. */
function instant(cle, h, mi, zone) {
  const [a, m, j] = cle.split('-').map(Number), utc = Date.UTC(a, m - 1, j, h, mi);
  if (zone === 'Z') return utc;
  if (zone) {
    try {
      const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
      const decalage = (t) => { const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
      return utc - decalage(utc - decalage(utc));
    } catch { /* fuseau inconnu : heure du téléphone */ }
  }
  return new Date(a, m - 1, j, h, mi).getTime();
}
function lireMoment(v, zone) {
  const x = v.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?$/);
  if (!x) return null;
  const cle = `${x[1]}-${x[2]}-${x[3]}`;
  if (x[4] === undefined) return { cle, journee: true, t: instant(cle, 0, 0, null) };
  const z = x[6] || zone;
  return { cle, h: +x[4], mi: +x[5], zone: z, t: instant(cle, +x[4], +x[5], z) };
}
function lireDuree(v) {
  const x = v?.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/);
  return x ? ((+x[1] || 0) * 10080 + (+x[2] || 0) * 1440 + (+x[3] || 0) * 60 + (+x[4] || 0)) * 6e4 : null;
}
const nettoyer = (t) => t.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();

/** Jours d'une répétition, du début à `fin`. Renvoie null pour une règle qu'on ne sait pas lire. */
function jours(debut, regle, fin) {
  const r = Object.fromEntries(regle.split(';').map((x) => x.split('='))), pas = Math.max(1, +r.INTERVAL || 1);
  const connus = ['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'WKST', 'BYDAY', 'BYMONTHDAY', 'BYMONTH'];
  const js = r.BYDAY ? r.BYDAY.split(',').map((d) => SEMAINE[d]) : null;
  if (Object.keys(r).some((k) => !connus.includes(k)) || js?.some((d) => !d) || (js && !['DAILY', 'WEEKLY'].includes(r.FREQ))
    || ((r.BYMONTHDAY || r.BYMONTH) && !['MONTHLY', 'YEARLY'].includes(r.FREQ))) return null;
  const [a0, m0, j0] = debut.cle.split('-').map(Number);
  if ((r.BYMONTHDAY && r.BYMONTHDAY !== String(j0)) || (r.BYMONTH && r.BYMONTH !== String(m0))) return null;
  const garde = {
    DAILY: (c, n) => n % pas === 0 && (!js || js.includes(jourSemaine(c))),
    WEEKLY: (c) => (ecartJours(lundi(debut.cle), lundi(c)) / 7) % pas === 0 && (js || [jourSemaine(debut.cle)]).includes(jourSemaine(c)),
    MONTHLY: (c) => { const [a, m, j] = c.split('-').map(Number); return j === j0 && ((a - a0) * 12 + m - m0) % pas === 0; },
    YEARLY: (c) => { const [a, m, j] = c.split('-').map(Number); return j === j0 && m === m0 && (a - a0) % pas === 0; },
  }[r.FREQ];
  if (!garde) return null;
  const jusqu = r.UNTIL && lireMoment(r.UNTIL, debut.zone), max = +r.COUNT || Infinity, res = [];
  for (let n = 0, c = debut.cle; c <= fin && res.length < max && n < 11000; n++, c = ajouterJours(c, 1)) {
    if (jusqu && (jusqu.journee ? c > jusqu.cle : instant(c, debut.h, debut.mi, debut.zone) > jusqu.t)) break;
    if (garde(c, n)) res.push(c);
  }
  return res;
}

/**
 * Lit un calendrier .ics et renvoie les événements horaires à venir, heure du téléphone.
 * { evenements: [{ titre, date, debut, fin }], journees, partiels } : `journees` sans horaire ignorées,
 * `partiels` répétitions trop particulières, dont seule la première date est gardée.
 */
export function lireICS(texte, auj, nbJours = 90) {
  if (!/BEGIN:VCALENDAR/i.test(texte)) throw new Error('Pas un calendrier');
  const bruts = [];
  let e = null, dans = 0;
  for (const l of texte.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (/^BEGIN:VEVENT/i.test(l)) { e = { exclus: [] }; dans = 0; continue; }
    if (!e) continue;
    if (/^BEGIN:/i.test(l)) { dans++; continue; }
    if (/^END:VEVENT/i.test(l)) { bruts.push(e); e = null; continue; }
    if (/^END:/i.test(l)) { dans--; continue; }
    const x = !dans && l.match(/^([\w-]+)((?:;[^=;:]+=(?:"[^"]*"|[^;:]*))*):(.*)$/);
    if (!x) continue;
    const nom = x[1].toUpperCase(), zone = x[2].match(/TZID=(?:"([^"]*)"|([^;:]*))/i), z = zone ? zone[1] || zone[2] : null;
    if (nom === 'SUMMARY') e.titre = nettoyer(x[3]);
    else if (nom === 'DTSTART') e.debut = lireMoment(x[3], z);
    else if (nom === 'DTEND') e.fin = lireMoment(x[3], z);
    else if (nom === 'DURATION') e.duree = lireDuree(x[3]);
    else if (nom === 'RRULE') e.regle = x[3].toUpperCase();
    else if (nom === 'EXDATE') e.exclus.push(...x[3].split(',').map((v) => lireMoment(v, z)).filter(Boolean));
    else if (nom === 'RECURRENCE-ID') e.remplace = lireMoment(x[3], z);
    else if (nom === 'UID') e.uid = x[3];
    else if (nom === 'STATUS') e.annule = /^CANCELLED/i.test(x[3]);
    else if (nom === 'TRANSP') e.libre = /^TRANSPARENT/i.test(x[3]);
  }
  const fin = ajouterJours(auj, nbJours), remplaces = new Set(bruts.filter((b) => b.remplace).map((b) => `${b.uid} ${b.remplace.t}`));
  const res = [];
  let journees = 0, partiels = 0;
  for (const b of bruts) {
    if (!b.debut || b.annule || b.libre) continue;
    if (b.debut.journee) { journees++; continue; }
    const duree = b.fin ? b.fin.t - b.debut.t : b.duree ?? 0;
    if (duree <= 0) continue;
    let dates = [b.debut.cle];
    if (b.regle && !b.remplace) { const l = jours(b.debut, b.regle, ajouterJours(fin, 1)); if (l) dates = l; else partiels++; }
    for (const c of dates) {
      const t = instant(c, b.debut.h, b.debut.mi, b.debut.zone);
      if (b.exclus.some((x) => (x.journee ? x.cle === c : x.t === t)) || (!b.remplace && remplaces.has(`${b.uid} ${t}`))) continue;
      const d = new Date(t), f = new Date(t + duree), date = cleDate(d);
      if (date < auj || date > fin || res.length >= 1500) continue;
      const h = (x) => `${deux(x.getHours())}:${deux(x.getMinutes())}`, bout = cleDate(f) === date ? h(f) : '23:59';
      if (bout > h(d)) res.push({ titre: (b.titre || 'Occupé').slice(0, 80), date, debut: h(d), fin: bout });
    }
  }
  return { evenements: res.sort((x, y) => (x.date + x.debut).localeCompare(y.date + y.debut)), journees, partiels };
}
