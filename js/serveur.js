// Lien avec le petit serveur de rappels (facultatif). Ces réglages contiennent un code secret :
// ils restent à part des données, pour ne jamais partir dans une sauvegarde exportée.
const CLE = 'nutrition.serveur';
export const adresseValide = (u) => /^https:\/\/[\w-]+(\.[\w-]+)*\.workers\.dev$/.test(u);

export function lireServeur() {
  try {
    const s = JSON.parse(localStorage.getItem(CLE));
    if (s && adresseValide(s.url) && typeof s.code === 'string') return { url: s.url, code: s.code, abonne: !!s.abonne, envoye: s.envoye || '', le: s.le || 0, liens: s.liens || {} };
  } catch { /* réglages illisibles : comme s'il n'y en avait pas */ }
  return null;
}
export const garderServeur = (s) => (s ? localStorage.setItem(CLE, JSON.stringify(s)) : localStorage.removeItem(CLE));

/** Appelle le serveur. Lève une erreur dont `message` est affichable. */
export async function appeler(s, methode, chemin, corps, options = {}) {
  let r;
  try {
    r = await fetch(s.url + chemin, { method: methode, headers: { Authorization: `Bearer ${s.code}`, ...(corps && { 'Content-Type': 'application/json' }) }, ...(corps && { body: JSON.stringify(corps) }), ...options });
  } catch { throw new Error('Le serveur ne répond pas. Vérifie ta connexion et son adresse.'); }
  if (r.ok) return r;
  throw new Error(r.status === 401 ? 'Le code ne correspond pas à celui du serveur.' : r.status === 502 ? 'Ce calendrier ne s’ouvre pas. Vérifie le lien.' : `Le serveur a répondu par une erreur (${r.status}).`);
}
