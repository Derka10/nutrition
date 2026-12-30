// Réglage des rappels, abonnement aux notifications et envoi du programme au serveur.
import { HEURES_RAPPELS, MAX_PAR_JOUR, RAPPELS, planRappels } from './domaine/rappels.js';
import { cleDate } from './domaine/dates.js';
import { adresseValide, appeler, garderServeur, lireServeur } from './serveur.js';

const GUIDE = 'https://github.com/Derka10/nutrition/blob/lot-1/serveur/LISEZMOI.md';

export function creerRappels(o) {
  const { esc, pression, titreFeuille } = o;
  const etat = () => o.etat(), possible = () => 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator;
  let occupe = false, minuterie;

  function carte() {
    const s = lireServeur(), n = etat().rappels.types.length;
    return `<section class="carte"><div class="ligne entre"><h2>Rappels</h2><button class="lien" data-act="rappels">Régler</button></div>
      <p class="petit">${s?.abonne ? (n ? `${n} type${n > 1 ? 's' : ''} de rappel actif${n > 1 ? 's' : ''}.` : 'Notifications prêtes. Choisis ce que tu veux recevoir.') : 'Repas, sport, eau, sommeil… Rien n’est activé.'}</p></section>`;
  }

  function feuille() {
    const s = lireServeur(), r = etat().rappels, plan = planRappels(etat()), auj = plan.filter((x) => cleDate(new Date(x.at)) === cleDate());
    const branchement = !possible() ? '<div class="note">Les notifications marchent seulement dans l’app ajoutée à l’écran d’accueil : ouvre-la depuis son icône, avec iOS 16.4 ou plus récent.</div>'
      : s?.abonne ? `<section class="carte"><h3>Notifications</h3><p>Actives sur ce téléphone.</p><button class="btn second" data-act="rappels-essai">Envoyer un essai</button><button class="btn danger" data-act="rappels-couper">Couper les notifications</button></section>`
        : `<form data-form="serveur" class="carte" novalidate><h3>Notifications</h3>
          <p class="petit">Il te faut ton petit serveur Cloudflare gratuit. <a href="${GUIDE}" target="_blank" rel="noopener">Voir comment le créer</a>.</p>
          <label class="champ">Adresse du serveur<input name="url" type="url" autocomplete="off" autocapitalize="off" placeholder="https://rappels.ton-nom.workers.dev" value="${esc(s?.url || '')}"></label>
          <label class="champ">Ton code personnel<input name="code" type="password" autocomplete="off" value="${esc(s?.code || '')}"></label>
          <button class="btn" ${occupe ? 'disabled' : ''}>Activer les notifications</button></form>`;
    return `${titreFeuille('Rappels', 'Peu nombreux, et seulement ceux que tu choisis.')}
    ${branchement}
    <section class="carte"><h3>Ce que tu veux recevoir</h3><div class="liste">${Object.entries(RAPPELS).map(([k, [t, d]]) => `<div class="ligne article"><span class="texte"><strong>${t}</strong><span class="petit">${d}</span></span><button class="coche" data-act="rappel-type" data-v="${k}" ${pression(r.types.includes(k))} aria-label="${t}">✓</button></div>`).join('')}</div>
      ${r.types.length ? `<p class="petit nb">${auj.length ? `Encore ${auj.length} aujourd’hui, le prochain à ${heure(auj[0].at)}.` : 'Plus rien aujourd’hui.'} ${MAX_PAR_JOUR} par jour au plus.</p>` : ''}</section>
    <section class="carte"><h3>Tes heures</h3><div class="deux">${Object.entries(HEURES_RAPPELS).map(([k, t]) => `<label class="champ">${t}<input type="time" data-chg="rappel-heure" data-v="${k}" value="${r.heures[k]}"></label>`).join('')}</div>
      <p class="petit">Les rappels suivent ton planning et ton agenda. Ouvre l’app au moins une fois par semaine : au-delà, ils s’arrêtent.</p>
      <p class="petit">Le serveur reçoit l’heure et un texte neutre, comme « Tes compléments », jamais tes repas ni ton profil. Un rappel peut arriver avec quelques minutes de décalage.</p></section>`;
  }
  const heure = (at) => new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  async function activer(d) {
    const s = { url: String(d.get('url')).trim().replace(/\/+$/, ''), code: String(d.get('code')).trim(), abonne: false, envoye: '', le: 0, liens: lireServeur()?.liens || {} };
    if (!adresseValide(s.url)) return o.dire('L’adresse doit ressembler à https://rappels.ton-nom.workers.dev');
    if (s.code.length < 16) return o.dire('Le code fait 16 caractères au moins.');
    // iOS n'accepte cette demande que juste après un appui : elle passe avant tout appel réseau.
    const accord = await Notification.requestPermission();
    if (accord !== 'granted') return o.dire('Notifications refusées. Autorise-les dans Réglages, Notifications, Nutrition.');
    occupe = true; o.rendreFeuille();
    try {
      const { cle } = await (await appeler(s, 'GET', '/cle')).json(), sw = await navigator.serviceWorker.ready;
      garderServeur(s);
      const ancien = await sw.pushManager.getSubscription();
      if (ancien) await ancien.unsubscribe();
      await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
      garderServeur({ ...s, abonne: true });
      await envoyer();
      o.dire('Notifications actives');
    } catch (e) {
      // Le serveur reste réglé (il sert aussi aux calendriers) dès lors qu'il a répondu.
      o.dire(e instanceof Error && !(e instanceof DOMException) ? e.message : 'L’abonnement a échoué. Réessaie dans un moment.');
    }
    occupe = false; o.rendre();
  }

  /** Envoie le programme s'il a changé. */
  async function envoyer(options) {
    const s = lireServeur();
    if (!s?.abonne || !possible()) return;
    const abonnement = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!abonnement) { garderServeur({ ...s, abonne: false }); return; }
    const rappels = planRappels(etat()).map(({ at, t, c }) => ({ at, t, c })), marque = JSON.stringify([abonnement.endpoint, rappels]);
    if (marque === s.envoye && Date.now() - s.le < 864e5) return;
    await appeler(s, 'PUT', '/plan', { abonnement: abonnement.toJSON(), rappels }, options);
    garderServeur({ ...lireServeur(), envoye: marque, le: Date.now() });
  }
  /** Sans réseau, on réessaie à la prochaine modification ou ouverture. */
  const synchro = () => { clearTimeout(minuterie); minuterie = setTimeout(() => envoyer().catch(() => {}), 3000); };
  const enPartant = () => { if (minuterie) { clearTimeout(minuterie); minuterie = 0; envoyer({ keepalive: true }).catch(() => {}); } };

  async function couper() {
    const s = lireServeur();
    if (!s) return;
    clearTimeout(minuterie);
    garderServeur({ ...s, abonne: false, envoye: '' });
    const sw = possible() && await navigator.serviceWorker.getRegistration();
    await (await sw?.pushManager?.getSubscription())?.unsubscribe();
    await appeler(s, 'DELETE', '/plan');
  }

  return {
    carte, synchro, enPartant, couper,
    actions: {
      rappels: () => o.ouvrir(feuille),
      'rappel-type': ({ v }) => { const r = etat().rappels; r.types = r.types.includes(v) ? r.types.filter((x) => x !== v) : [...r.types, v]; o.sauver(); o.rendre(); },
      'rappels-essai': async () => {
        try {
          const s = lireServeur(), a = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
          const { statut } = await (await appeler(s, 'POST', '/essai', { abonnement: a?.toJSON() })).json();
          o.dire(statut < 300 ? 'Essai envoyé, il arrive dans quelques secondes' : `Le service de notifications a refusé l’envoi (${statut}).`);
        } catch (e) { o.dire(e.message); }
      },
      'rappels-couper': async () => {
        try { await couper(); o.dire('Notifications coupées'); } catch { o.dire('Notifications coupées sur ce téléphone. Le serveur n’a pas répondu, il s’arrêtera seul.'); }
        o.rendre();
      },
    },
    changements: { 'rappel-heure': (el) => { if (el.value) { etat().rappels.heures[el.dataset.v] = el.value; o.sauver(); } o.rendre(); } },
    formulaires: { serveur: activer },
  };
}
