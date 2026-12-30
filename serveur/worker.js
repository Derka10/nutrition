// Petit serveur de rappels pour Cloudflare Workers (offre gratuite).
// À coller tel quel dans l'éditeur en ligne. Mode d'emploi : serveur/LISEZMOI.md
//
// Liaisons attendues : KV « RAPPELS », secret « CODE » (ton code personnel, 16 caractères au moins).
// Déclencheur : cron */5 * * * *
// Il ne garde que l'adresse de notification du téléphone et les rappels à venir (heure et texte neutre).
const SITE = 'https://derka10.github.io';
const SERVICES = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'];
const MINUTE = 6e4;

const octets = (t) => new TextEncoder().encode(t);
const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const coller = (...l) => { const r = new Uint8Array(l.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };

// ---------- Chiffrement d'une notification (RFC 8291, aes128gcm) ----------
async function deriver(sel, secret, info, taille) {
  const cle = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, cle, taille * 8));
}
async function chiffrer(texte, { p256dh, auth }, essai = null) {
  const EC = { name: 'ECDH', namedCurve: 'P-256' };
  const paire = essai?.paire || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const sel = essai?.sel || crypto.getRandomValues(new Uint8Array(16));
  const recepteur = deB64(p256dh), emetteur = new Uint8Array(await crypto.subtle.exportKey('raw', paire.publicKey));
  const commun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', recepteur, EC, false, []) }, paire.privateKey, 256));
  const ikm = await deriver(deB64(auth), commun, coller(octets('WebPush: info\0'), recepteur, emetteur), 32);
  const cle = await deriver(sel, ikm, octets('Content-Encoding: aes128gcm\0'), 16), nonce = await deriver(sel, ikm, octets('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cle, 'AES-GCM', false, ['encrypt']);
  const corps = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, coller(octets(texte), new Uint8Array([2]))));
  return coller(sel, new Uint8Array([0, 0, 16, 0, emetteur.length]), emetteur, corps);
}

// ---------- Signature du serveur (VAPID) ----------
async function cles(env) {
  let c = await env.RAPPELS.get('vapid', 'json');
  if (!c) {
    const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    c = { pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), jwk: await crypto.subtle.exportKey('jwk', p.privateKey) };
    await env.RAPPELS.put('vapid', JSON.stringify(c));
  }
  return c;
}
async function jeton(adresse, c, maintenant) {
  const partie = (o) => b64(octets(JSON.stringify(o)));
  const t = `${partie({ typ: 'JWT', alg: 'ES256' })}.${partie({ aud: new URL(adresse).origin, exp: Math.floor(maintenant / 1000) + 43200, sub: `${SITE}/nutrition/` })}`;
  const cle = await crypto.subtle.importKey('jwk', c.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, octets(t)))}`;
}
async function envoyer(env, abonnement, message, maintenant) {
  const c = await cles(env);
  const r = await fetch(abonnement.endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${await jeton(abonnement.endpoint, c, maintenant)}, k=${c.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'normal' },
    body: await chiffrer(JSON.stringify(message), abonnement.keys),
  });
  return r.status;
}

// ---------- Contrôles ----------
async function autorise(req, env) {
  if (!env.CODE || env.CODE.length < 16) return false;
  const h = async (t) => b64(await crypto.subtle.digest('SHA-256', octets(t)));
  return await h(req.headers.get('Authorization') || '') === await h(`Bearer ${env.CODE}`);
}
function lireAbonnement(a) {
  try {
    const u = new URL(a.endpoint);
    if (u.protocol !== 'https:' || u.port || !SERVICES.includes(u.hostname) || deB64(a.keys.p256dh).length !== 65 || deB64(a.keys.auth).length !== 16) return null;
    return { endpoint: u.href, keys: { p256dh: a.keys.p256dh, auth: a.keys.auth } };
  } catch { return null; }
}
const lireRappels = (l) => (Array.isArray(l) ? l : []).slice(0, 200).filter((r) => Number.isFinite(r?.at) && typeof r.t === 'string' && typeof r.c === 'string')
  .map((r) => ({ at: r.at, t: r.t.slice(0, 80), c: r.c.slice(0, 160) }));

async function repondre(req, env) {
  const chemin = `${req.method} ${new URL(req.url).pathname}`, json = (o, status = 200) => Response.json(o, { status });
  if (!(await autorise(req, env))) return json({ erreur: 'code' }, 401);
  if (chemin === 'GET /cle') return json({ cle: (await cles(env)).pub });
  if (chemin === 'DELETE /plan') { await env.RAPPELS.delete('plan'); return json({ ok: true }); }
  if (!['PUT /plan', 'POST /essai', 'POST /agenda'].includes(chemin)) return json({ erreur: 'adresse' }, 404);
  let corps;
  try { corps = await req.json(); } catch { return json({ erreur: 'format' }, 400); }
  if (chemin === 'POST /agenda') {
    // Le téléphone ne peut pas lire un calendrier d'un autre site : le serveur le transmet sans le garder.
    let u;
    try { u = new URL(String(corps.url).replace(/^webcal:/i, 'https:')); } catch { return json({ erreur: 'adresse' }, 400); }
    if (u.protocol !== 'https:') return json({ erreur: 'adresse' }, 400);
    const r = await fetch(u.href, { headers: { Accept: 'text/calendar' } }).catch(() => null);
    return r?.ok ? new Response(r.body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }) : json({ erreur: 'calendrier' }, 502);
  }
  const abonnement = lireAbonnement(corps.abonnement);
  if (!abonnement) return json({ erreur: 'abonnement' }, 400);
  if (chemin === 'POST /essai') return json({ statut: await envoyer(env, abonnement, { t: 'Ça marche', c: 'Tes rappels arriveront ici.' }, Date.now()) });
  const rappels = lireRappels(corps.rappels);
  await env.RAPPELS.put('plan', JSON.stringify({ abonnement, rappels }), { expirationTtl: 30 * 86400 });
  return json({ ok: true, n: rappels.length });
}

/** Envoie les rappels arrivés à l'heure depuis le dernier passage. Après une panne, rien de plus vieux que 30 minutes. */
async function passer(env, maintenant = Date.now()) {
  const plan = await env.RAPPELS.get('plan', 'json');
  if (!plan) return 0;
  const depuis = Math.max(await env.RAPPELS.get('dernier', 'json') || 0, maintenant - 30 * MINUTE);
  const dus = plan.rappels.filter((r) => r.at > depuis && r.at <= maintenant).slice(0, 5);
  if (!dus.length) return 0;
  // Noté avant l'envoi : mieux vaut un rappel manqué que répété.
  await env.RAPPELS.put('dernier', JSON.stringify(maintenant));
  for (const { t, c } of dus) {
    const statut = await envoyer(env, plan.abonnement, { t, c }, maintenant);
    if (statut === 404 || statut === 410) { await env.RAPPELS.delete('plan'); break; } // notifications coupées sur le téléphone
    if (statut >= 400) console.error(`Envoi refusé : ${statut}`);
  }
  return dus.length;
}

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const r = await repondre(req, env).catch((e) => { console.error(e.message); return Response.json({ erreur: 'serveur' }, { status: 500 }); });
    for (const [k, v] of Object.entries(cors)) r.headers.set(k, v);
    return r;
  },
  async scheduled(evenement, env, ctx) { ctx.waitUntil(passer(env, evenement.scheduledTime)); },
};
