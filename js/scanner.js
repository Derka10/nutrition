// Caméra et photo : donne des images au lecteur de codes-barres.
import { lireImage } from './domaine/codebarres.js';

/** Lance la caméra dans `video` et appelle `trouve(code)` une fois. Renvoie une fonction d'arrêt. */
export async function demarrerScan(video, trouve) {
  const flux = await navigator.mediaDevices.getUserMedia({
    audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });
  let actif = true, minuterie, dernier = null;
  const arreter = () => { actif = false; clearTimeout(minuterie); flux.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
  try {
    video.srcObject = flux;
    await video.play();
  } catch (e) { arreter(); throw e; }
  flux.getVideoTracks()[0].applyConstraints?.({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});

  const toile = document.createElement('canvas'), ctx = toile.getContext('2d', { willReadFrequently: true });
  const regarder = () => {
    if (!actif) return;
    const { videoWidth: l, videoHeight: h } = video;
    if (l && h) {
      // Bande centrale, celle du cadre affiché.
      const sl = l * 0.9, sh = Math.min(h * 0.4, sl * 0.5);
      toile.width = Math.min(1000, Math.round(sl)); toile.height = Math.round(toile.width * sh / sl);
      ctx.drawImage(video, (l - sl) / 2, (h - sh) / 2, sl, sh, 0, 0, toile.width, toile.height);
      const code = lireImage(ctx.getImageData(0, 0, toile.width, toile.height));
      // Deux images de suite doivent donner le même code.
      if (code && code === dernier) { arreter(); trouve(code); return; }
      dernier = code || dernier;
    }
    minuterie = setTimeout(regarder, 90);
  };
  regarder();
  return arreter;
}

/** Cherche un code dans une photo, à plusieurs tailles et dans les deux sens. */
export async function scannerPhoto(fichier) {
  const image = await createImageBitmap(fichier);
  const toile = document.createElement('canvas'), ctx = toile.getContext('2d', { willReadFrequently: true });
  for (const cote of [1000, 1800, 600]) {
    const k = Math.min(1, cote / Math.max(image.width, image.height));
    toile.width = Math.round(image.width * k); toile.height = Math.round(image.height * k);
    ctx.drawImage(image, 0, 0, toile.width, toile.height);
    const code = lireImage(ctx.getImageData(0, 0, toile.width, toile.height), { lignes: 60, minimum: 2, vertical: true });
    if (code) return code;
  }
  return null;
}
