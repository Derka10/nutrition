// Graphiques à une seule série, en SVG. La valeur touchée s'écrit au-dessus du graphique.
const L = 340, H = 168, G = 42, D = 12, HAUT = 10, BAS = 24;

/** Plafond rond, divisible par deux, pour des graduations nettes. */
export function plafond(x) {
  if (!(x > 0)) return 2;
  const p = 10 ** Math.floor(Math.log10(x));
  const m = (p === 1 ? [2, 4, 6, 8, 10] : [1, 2, 3, 4, 5, 6, 8, 10]).find((k) => k * p >= x) * p;
  return x <= 2 ? 2 : m;
}
const nb = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const grille = (bas, haut, y) => [bas, (bas + haut) / 2, haut].map((v) => `<line class="grille" x1="${G}" x2="${L - D}" y1="${y(v)}" y2="${y(v)}"/><text x="${G - 7}" y="${y(v) + 4}" text-anchor="end">${nb(v)}</text>`).join('');
const tableau = (points, titre) => `<details><summary class="petit">Voir les chiffres</summary><table class="nb"><thead><tr><th scope="col">Date</th><th scope="col">${titre}</th></tr></thead><tbody>${points.map((p) => `<tr><td>${p.nom}</td><td>${p.texte}</td></tr>`).join('')}</tbody></table></details>`;
const cadre = (points, titre, dedans, choisi) => `<figure class="graphe"><p class="lecture nb" aria-live="polite">${points[choisi].nom} : <b>${points[choisi].texte}</b></p>
  <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${titre}. Les chiffres sont dans le tableau qui suit.">${dedans}</svg>${tableau(points, titre)}</figure>`;
const cible = (p, i, x, l, choisi) => `<rect class="cible" data-point data-nom="${p.nom}" data-texte="${p.texte}" data-i="${i}" x="${x}" y="0" width="${l}" height="${H}" ${i === choisi ? 'data-choisi' : ''}/>`;

/** points : [{ v, nom, texte, court }] */
export function colonnes(points, titre) {
  const haut = plafond(Math.max(...points.map((p) => p.v))), y = (v) => H - BAS - v / haut * (H - BAS - HAUT);
  const pas = (L - G - D) / points.length, larg = Math.min(24, pas - 8), choisi = points.length - 1;
  const barres = points.map((p, i) => {
    const x = G + pas * i + (pas - larg) / 2, h = y(0) - y(p.v), r = Math.min(4, h);
    return `${cible(p, i, G + pas * i, pas, choisi)}${p.v ? `<path class="marque" d="M${x} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${larg - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ''}${(points.length - 1 - i) % 2 ? '' : `<text x="${G + pas * (i + 0.5)}" y="${H - 6}" text-anchor="middle">${p.court}</text>`}`;
  }).join('');
  return cadre(points, titre, grille(0, haut, y) + barres, choisi);
}

/** points : [{ x, v, nom, texte, court }], x croissant. L'axe ne part pas forcément de zéro : c'est une évolution. */
export function courbe(points, titre) {
  const vs = points.map((p) => p.v), mi = Math.min(...vs), ma = Math.max(...vs);
  const pasY = plafond(Math.max((ma - mi) * 1.2, ma * 0.1)) / 2;
  const bas = Math.max(0, Math.floor(mi / pasY) * pasY), haut = bas + 2 * pasY * Math.ceil((ma - bas) / (2 * pasY) || 1);
  const x0 = points[0].x, x1 = points.at(-1).x, choisi = points.length - 1;
  const x = (p) => (x1 === x0 ? (G + L - D) / 2 : G + 8 + (p.x - x0) / (x1 - x0) * (L - G - D - 16)), y = (v) => H - BAS - (v - bas) / (haut - bas) * (H - BAS - HAUT);
  const cibles = points.map((p, i) => {
    const g = i ? (x(points[i - 1]) + x(p)) / 2 : G, d = i < choisi ? (x(points[i + 1]) + x(p)) / 2 : L - D;
    return `${cible(p, i, g, d - g, choisi)}<circle class="point" cx="${x(p)}" cy="${y(p.v)}" r="${points.length > 25 && i < choisi ? 2.5 : 4.5}"/>`;
  }).join('');
  const dates = points.length > 1 && x1 !== x0 ? `<text x="${G}" y="${H - 6}">${points[0].court}</text><text x="${L - D}" y="${H - 6}" text-anchor="end">${points.at(-1).court}</text>` : `<text x="${x(points[0])}" y="${H - 6}" text-anchor="middle">${points[0].court}</text>`;
  return cadre(points, titre, `${grille(bas, haut, y)}<polyline class="trace" points="${points.map((p) => `${x(p).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>${cibles}${dates}`, choisi);
}

/** Barres horizontales nommées : [{ nom, v, texte }] */
export function barres(lignes) {
  const m = Math.max(...lignes.map((l) => l.v), 1);
  return `<ul class="barres nb">${lignes.map((l) => `<li><span>${l.nom}</span><span class="piste"><i style="width:${l.v / m * 100}%"></i></span><b>${l.texte}</b></li>`).join('')}</ul>`;
}

/** Toucher ou survoler un point l'affiche au-dessus du graphique. */
function lire(e) {
  const c = e.target.closest?.('[data-point]');
  if (!c) return;
  const f = c.closest('.graphe'), p = f.querySelector('.lecture');
  f.querySelector('[data-choisi]')?.removeAttribute('data-choisi');
  c.setAttribute('data-choisi', '');
  p.textContent = `${c.dataset.nom} : `;
  p.append(Object.assign(document.createElement('b'), { textContent: c.dataset.texte }));
}
document.addEventListener('pointerover', lire);
document.addEventListener('click', lire);
