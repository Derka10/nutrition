// Lecture des codes EAN-13, UPC-A et EAN-8 dans une image en niveaux de gris.
// Safari sur iPhone n'a pas de lecteur intégré : celui-ci tient sans bibliothèque externe.

// Largeurs (en modules) des 4 barres de chaque chiffre, codage L. Le codage G est son miroir.
const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((s) => [...s].map(Number));
const G = L.map((p) => [...p].reverse());
// Premier chiffre d'un EAN-13, donné par l'alternance L/G des six suivants.
const PARITES = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** Vérifie la clé de contrôle d'un code à 8, 12 ou 13 chiffres. */
export function codeValide(code) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false;
  const c = [...code].map(Number), cle = c.pop();
  const s = c.reverse().reduce((t, x, i) => t + x * (i % 2 ? 1 : 3), 0);
  return (10 - s % 10) % 10 === cle;
}
/** UPC-A (12 chiffres) ramené à son équivalent EAN-13. */
export const normaliser = (code) => (code.length === 12 ? `0${code}` : code);

/**
 * Largeurs des bandes claires et sombres, bords estimés entre deux pixels.
 * Seuil : milieu entre le plus clair et le plus sombre alentour. Une moyenne serait
 * tirée vers le blanc par les marges du code et fausserait les premières barres.
 */
function bandes(ligne, blocs) {
  const n = ligne.length, taille = n / blocs, min = Array(blocs).fill(Infinity), max = Array(blocs).fill(-Infinity);
  for (let i = 0; i < n; i++) {
    const b = Math.min(blocs - 1, Math.floor(i / taille));
    if (ligne[i] < min[b]) min[b] = ligne[i];
    if (ligne[i] > max[b]) max[b] = ligne[i];
  }
  const milieu = min.map((_, b) => (Math.min(...min.slice(Math.max(0, b - 1), b + 2)) + Math.max(...max.slice(Math.max(0, b - 1), b + 2))) / 2);
  // Interpolation entre les centres des blocs, pour suivre une ombre sans à-coup.
  const ecart = (i) => {
    const x = Math.min(blocs - 1, Math.max(0, i / taille - 0.5)), b = Math.floor(x), k = x - b;
    return ligne[i] - (milieu[b] * (1 - k) + milieu[Math.min(blocs - 1, b + 1)] * k);
  };
  const bords = [];
  let avant = ecart(0), sombre = avant < 0;
  const premierSombre = sombre;
  for (let i = 1; i < n; i++) {
    const e = ecart(i);
    if ((e < 0) !== sombre) {
      bords.push(i - 1 + avant / (avant - e || 1));
      sombre = !sombre;
    }
    avant = e;
  }
  const largeurs = [];
  for (let i = 1; i < bords.length; i++) largeurs.push(bords[i] - bords[i - 1]);
  return { largeurs, premier: premierSombre ? 1 : 0 }; // indice de la première bande sombre
}

function chiffre(w, i, table) {
  const total = w[i] + w[i + 1] + w[i + 2] + w[i + 3];
  let mieux = null, second = 9;
  table.forEach(([motifs, nom]) => motifs.forEach((p, valeur) => {
    let e = 0;
    for (let k = 0; k < 4; k++) e += Math.abs(w[i + k] * 7 / total - p[k]);
    if (!mieux || e < mieux.e) { second = mieux ? mieux.e : 9; mieux = { e, valeur, nom }; } else if (e < second) second = e;
  }));
  // Refus si l'écart est grand ou si deux chiffres se ressemblent trop.
  return mieux.e < 1.5 && second - mieux.e > 0.15 ? mieux : null;
}

function essayer(brut, d, moitie) {
  const nb = 3 + moitie * 4 + 5 + moitie * 4 + 3, modules = 11 + moitie * 14;
  if (d + nb > brut.length) return null;
  let total = 0;
  for (let i = 0; i < nb; i++) total += brut[d + i];
  const m = total / modules, centre = 3 + moitie * 4;
  const gardes = [0, 1, 2, centre, centre + 1, centre + 2, centre + 3, centre + 4, nb - 3, nb - 2, nb - 1];
  let sombre = 0, clair = 0, ns = 0, nc = 0;
  for (const g of gardes) {
    const x = brut[d + g];
    if (x < m * 0.35 || x > m * 1.8) return null;
    if (g % 2) { clair += x; nc++; } else { sombre += x; ns++; }
  }
  // L'encre qui bave ou le flou élargit les barres sombres : on corrige avec les repères.
  const biais = (sombre / ns - clair / nc) / 2, w = new Array(nb);
  for (let i = 0; i < nb; i++) w[i] = Math.max(brut[d + i] + (i % 2 ? biais : -biais), m * 0.1);

  let code = '', parite = '';
  for (let k = 0; k < moitie; k++) {
    const c = chiffre(w, 3 + k * 4, moitie === 6 ? [[L, 'L'], [G, 'G']] : [[L, 'L']]);
    if (!c) return null;
    code += c.valeur; parite += c.nom;
  }
  for (let k = 0; k < moitie; k++) {
    const c = chiffre(w, centre + 5 + k * 4, [[L, 'L']]);
    if (!c) return null;
    code += c.valeur;
  }
  if (moitie === 6) {
    const p = PARITES.indexOf(parite);
    if (p < 0) return null;
    code = p + code;
  }
  return codeValide(code) ? code : null;
}

/** Adoucit le grain de l'image, qui coupe parfois une bande en deux. */
const lisser = (l) => l.map((x, i) => (x * 2 + (l[i - 1] ?? x) + (l[i + 1] ?? x)) / 4);

/** Cherche un code sur une ligne de pixels, brute puis de plus en plus lissée. */
export function lireLigne(ligne) {
  const douce = lisser(ligne);
  return chercher(ligne) || chercher(douce) || chercher(lisser(lisser(douce)));
}

function chercher(ligne) {
  for (const blocs of [6, 14]) {
    const { largeurs, premier } = bandes(ligne, blocs);
    // Les largeurs commencent après le premier bord : la bande suivante est de couleur opposée.
    const debut = premier ? 1 : 0, envers = [...largeurs].reverse();
    const debutEnvers = (largeurs.length - 1 - debut) % 2;
    for (const [w, d0] of [[largeurs, debut], [envers, Math.abs(debutEnvers)]]) {
      for (const moitie of [6, 4]) for (let d = d0; d < w.length; d += 2) {
        const code = essayer(w, d, moitie);
        if (code) return code;
      }
    }
  }
  return null;
}

/**
 * Cherche un code dans une image RGBA. Renvoie le code lu sur le plus de lignes,
 * ou null si moins de `minimum` lignes sont d'accord.
 */
export function lireImage({ data, width, height }, { lignes = 14, minimum = 2, vertical = false } = {}) {
  const votes = new Map();
  const lire = (longueur, largeur, pixel) => {
    const ligne = new Float32Array(longueur);
    for (let k = 1; k <= lignes; k++) {
      const y = Math.min(largeur - 2, Math.max(1, Math.round(largeur * k / (lignes + 1))));
      for (let x = 0; x < longueur; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) { const p = pixel(x, y + dy); s += data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11; }
        ligne[x] = s / 3;
      }
      const code = lireLigne(ligne);
      if (code) votes.set(code, (votes.get(code) || 0) + 1);
    }
  };
  lire(width, height, (x, y) => (y * width + x) * 4);
  if (vertical) lire(height, width, (x, y) => (x * width + y) * 4);
  const [mieux] = [...votes].sort((a, b) => b[1] - a[1]);
  // Un EAN-8 est court, donc plus facile à lire par erreur : on exige une ligne de plus.
  return mieux && mieux[1] >= minimum + (mieux[0].length === 8 ? 1 : 0) ? mieux[0] : null;
}
