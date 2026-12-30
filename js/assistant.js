// Écran Assistant : prépare une demande que l'utilisateur partage lui-même à son appli d'IA.
import { DONNEES, QUESTIONS, demande, demandePhoto, lireEstimation } from './domaine/assistant.js';
import { cleDate } from './domaine/dates.js';

export function creerAssistant(o) {
  const { esc, pression, titreFeuille } = o;
  const vue = { question: '', choix: ['profil', 'repas', 'sport'] };
  const texte = () => demande(o.etat(), vue.question, vue.choix, cleDate());

  async function copier(t, message) {
    try { await navigator.clipboard.writeText(t); o.dire(message); } catch { o.dire('La copie a échoué. Ouvre « Voir ce qui sera partagé » et copie le texte à la main.'); }
  }

  function ecran() {
    return `<header class="entete"><button class="lien" style="justify-self:start;padding:0" data-act="aller" data-v="accueil">‹ Accueil</button><h1>Assistant</h1><p class="petit">L’app prépare ta question avec tes données. Tu l’envoies à l’appli d’IA de ton choix, comme Claude ou ChatGPT.</p></header>
    <section class="carte"><label class="champ">Ta question<textarea rows="3" maxlength="600" data-chg="as-question" placeholder="Pose ta question">${esc(vue.question)}</textarea></label>
      <div class="puces">${QUESTIONS.map(([q], i) => `<button class="puce longue" style="white-space:normal;text-align:left;flex:0 1 auto;padding:8px 14px" data-act="as-exemple" data-v="${i}">${q}</button>`).join('')}</div></section>
    <section class="carte"><h2>Ce que tu partages</h2><div class="puces">${Object.entries(DONNEES).map(([k, t]) => `<button class="puce" data-act="as-donnee" data-v="${k}" ${pression(vue.choix.includes(k))}>${t}</button>`).join('')}</div>
      <p class="petit">Tes allergies sont toujours indiquées, par sécurité. Une fois partagées, ces données suivent les règles de l’appli choisie.</p>
      <details><summary class="petit">Voir ce qui sera partagé</summary><pre class="apercu" id="apercu">${esc(texte())}</pre></details></section>
    ${navigator.share ? '<button class="btn" data-act="as-partager">Partager à mon appli d’IA</button>' : ''}
    <button class="btn ${navigator.share ? 'second' : ''}" data-act="as-copier">Copier la demande</button>
    <section class="carte"><h2>Photo d’une assiette</h2><p>Obtiens une estimation des aliments et des quantités, à corriger avant de l’enregistrer.</p><button class="btn second" data-act="photo">Analyser une photo</button></section>
    <p class="petit">Une IA peut se tromper. Ses conseils ne remplacent pas un avis médical, et rien ne change dans l’app sans toi.</p>`;
  }

  function photo() {
    const f = () => `${titreFeuille('Analyser une photo', 'Trois étapes, dans ton appli d’IA.')}
    <section class="carte"><h3>1. Copie la demande</h3><button class="btn second" data-act="as-photo-copier">Copier</button></section>
    <section class="carte"><h3>2. Envoie-la avec ta photo</h3><p class="petit">Ouvre ton appli d’IA, ajoute la photo de l’assiette, colle la demande et envoie. Prends la photo de dessus, avec un couvert pour l’échelle.</p></section>
    <form data-form="estimation" class="carte" novalidate><h3>3. Colle la réponse ici</h3><label class="champ">Réponse<textarea name="texte" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label><button class="btn">Lire l’estimation</button></form>
    <p class="petit">L’IA estime les quantités. Les calories et macros sont ensuite calculées par l’app, avec la table Ciqual.</p>`;
    o.ouvrir(f);
  }

  return {
    ecran,
    actions: {
      'as-exemple': ({ v }) => { [vue.question] = QUESTIONS[+v]; vue.choix = [...QUESTIONS[+v][1]]; o.rendre(); },
      'as-donnee': ({ v }) => { vue.choix = vue.choix.includes(v) ? vue.choix.filter((x) => x !== v) : [...vue.choix, v]; o.rendre(); },
      'as-copier': () => (vue.question.trim() ? copier(texte(), 'Copié. Colle-le dans ton appli d’IA.') : o.dire('Écris d’abord ta question.')),
      'as-partager': async () => {
        if (!vue.question.trim()) return o.dire('Écris d’abord ta question.');
        try { await navigator.share({ text: texte() }); } catch (e) { if (e.name !== 'AbortError') o.dire('Le partage a échoué. Utilise « Copier la demande ».'); }
      },
      photo,
      'as-photo-copier': () => copier(demandePhoto(), 'Demande copiée'),
    },
    changements: { 'as-question': (el) => { vue.question = el.value; document.getElementById('apercu').textContent = texte(); } },
    formulaires: {
      estimation: (d) => {
        const r = lireEstimation(d.get('texte'));
        if (!r) return o.dire('Je ne trouve pas l’estimation. Copie toute la réponse, avec les accolades { }.');
        if (!r.items.length && !r.inconnus.length) return o.dire('Aucun aliment dans cette réponse. Essaie avec une photo plus nette.');
        const manque = r.inconnus.length ? ` À ajouter toi-même : ${r.inconnus.map((x) => `${esc(x.nom)} (${x.g} g)`).join(', ')}.` : '';
        o.editer({ nom: r.nom || 'Assiette en photo', items: r.items, mange: true, message: `Estimation d’après ta photo : vérifie les aliments et les quantités avant de valider.${manque}${r.doutes ? ` Doute signalé : ${esc(r.doutes)}` : ''}` });
      },
    },
  };
}
