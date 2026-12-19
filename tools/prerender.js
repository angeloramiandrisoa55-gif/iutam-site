// Pré-rendu : écrit dans le HTML le contenu des listes dynamiques (parcours, démarches,
// débouchés, actualités) pour qu'il s'affiche tout de suite, sans « Chargement… ».
// Le JavaScript (js/vues.js, js/sections.js, js/main.js) remplace ensuite ce contenu par
// la même chose, à jour : le visiteur ne voit aucune différence.
//
// Les zones à remplir sont repérées dans index.html par des commentaires :
//     <!--pre:debouches--> … <!--/pre:debouches-->
//
//   node tools/prerender.js        met à jour index.html (version française)
//   build-mg.js                    appelle inject(html, 'mg') et inject(html, 'en') pour les versions malagasy et anglaise
//
// Source unique : les fichiers de data/ (formations, guides, actualités). Les mises en
// forme ci-dessous reproduisent celles des scripts du site.

'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const readJson = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));

const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safe = u => (/^(https?:\/\/|\/(?!\/))/i.test(u || '') ? u : '');

// ------------------------------------------------------------------ libellés
const TXT = {
  fr: {
    discover: 'Découvrir le parcours', open: 'Ouvrir', delai: 'Délai', bac: 'Bac :', licReq: 'Licence requise :',
    metiers: 'Métiers', objectifs: 'Objectifs de la formation', competences: 'Compétences',
    master: 'Ingéniorat (Master)', licence: 'Licence',
    mentionLic: 'Biologie appliquée', mentionMas: 'Agro-biodiversité et Environnement',
    bacLong: 'Baccalauréat :', diplome: 'Diplôme requis :', duree: 'Durée :',
    more: 'Lire la suite', emptyNews: 'Aucune actualité pour le moment.',
    months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  },
  mg: {
    discover: 'Hijery ny lalam-piofanana', open: 'Sokafy', delai: 'Fotoana ilaina', bac: 'Bakalorea :', licReq: 'Laisansa takiana :',
    metiers: 'Asa', objectifs: "Tanjon'ny fanofanana", competences: 'Fahaizana',
    master: "Injenioran'ny Mastera", licence: 'Laisansa',
    mentionLic: 'Biolojia Ampiharina', mentionMas: 'Agro-biodiversita sy Tontolo iainana',
    bacLong: 'Bakalorea :', diplome: 'Diplaoma takiana :', duree: 'Faharetana :',
    more: 'Hamaky bebe kokoa', emptyNews: "Tsy mbola misy vaovao amin'izao fotoana izao.",
    months: ['Janoary', 'Febroary', 'Martsa', 'Aprily', 'Mey', 'Jona', 'Jolay', 'Aogositra', 'Septambra', 'Oktobra', 'Novambra', 'Desambra']
  },
  en: {
    discover: 'Discover the programme', open: 'Open', delai: 'Timeframe', bac: 'Bac:', licReq: 'Bachelor’s required:',
    metiers: 'Careers', objectifs: 'Programme objectives', competences: 'Skills',
    master: 'Engineering (Master’s)', licence: 'Bachelor’s',
    mentionLic: 'Applied Biology', mentionMas: 'Agro-biodiversity and Environment',
    bacLong: 'Baccalaureate:', diplome: 'Required degree:', duree: 'Duration:',
    more: 'Read more', emptyNews: 'No news at the moment.',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  }
};
const ICONS = { agriculture: '🌾', elevage: '🐄', environnement: '🌿', peche: '🐟', padd: '🥛', pvtdd: '🌴' };
const COLORS = { agriculture: 'p-agri', elevage: 'p-elev', environnement: 'p-env', peche: 'p-peche', padd: 'p-padd', pvtdd: 'p-pvtdd' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// ------------------------------------------------------------- rendu par langue
function make(lang) {
  const T = TXT[lang];
  const MG = lang !== 'fr';
  const SUF = '_' + lang;

  function pick(o, k) {
    if (!o) return '';
    if (typeof o === 'string') return o;
    if (MG && o[k + SUF]) return o[k + SUF];
    if (o[k]) return o[k];
    if (typeof o.fr === 'string') return o.fr;
    if (MG && typeof o[lang] === 'string') return o[lang];
    return '';
  }
  const tx = (o, k) => { const v = pick(o, k); return typeof v === 'string' ? v : ''; };
  const split = nom => { const i = nom.indexOf(' — '); return i < 0 ? { t: nom, s: '' } : { t: nom.slice(0, i), s: nom.slice(i + 3) }; };

  function condition(p) {
    if (p.niveau === 'ingeniorat') {
      const reste = tx(p, 'bac').replace(/^(Licence en |Laisansa amin'ny |Bachelor’s in )/, '');
      return T.licReq + ' ' + reste.replace(/ et équivalents$| ary mitovy aminy$| and equivalents$/, '');
    }
    return T.bac + ' ' + tx(p, 'bac');
  }

  // --- lignes compactes des parcours (js/vues.js)
  function parcours(niv) {
    return (readJson('formations.json').parcours || []).filter(p => p.niveau === niv).map(p => {
      const n = split(tx(p, 'nom'));
      return '<a class="frow ' + (COLORS[p.id] || '') + '" href="#/formation/' + esc(p.id) + '">' +
        '<span class="fi" aria-hidden="true">' + (ICONS[p.id] || '🎓') + '</span> ' +
        '<span class="ft"><b>' + esc(n.t) + '</b> ' +
        (n.s ? '<span class="fs">' + esc(n.s) + '</span>' : '') +
        ' <small>' + esc(condition(p)) + '</small></span> ' +
        '<span class="fgo"><span class="fgo-t">' + esc(T.discover) + '</span><i aria-hidden="true">→</i></span></a>';
    }).join('');
  }

  // --- lignes compactes des démarches (js/vues.js)
  function guides() {
    return (readJson('guides.json').guides || []).map(g => {
      const d = tx(g, 'duree');
      return '<a class="drow" href="#/demarche/' + esc(g.id) + '">' +
        '<span class="fi di" aria-hidden="true">' + esc(g.icone || '📌') + '</span> ' +
        '<span class="ft"><b>' + esc(tx(g, 'titre')) + '</b> ' +
        '<span class="fs">' + esc(tx(g, 'resume')) + '</span> ' +
        (d ? '<span class="dl">' + esc(T.delai) + ' : ' + esc(d) + '</span>' : '') + '</span> ' +
        '<span class="fgo"><span class="fgo-t">' + esc(T.open) + '</span><i aria-hidden="true">→</i></span></a>';
    }).join('');
  }

  // --- débouchés (js/sections.js)
  function debouches() {
    const list = readJson('formations.json').parcours || [];
    if (!list.length) return '';
    return list.map((p, i) => {
      const metiers = (p.debouches || []).map(d => tx(d, 'metier')).join(' · ');
      const metiersLigne = (MG && p['metiers' + SUF] && p['metiers' + SUF].length) ? p['metiers' + SUF].join(' · ') : metiers;
      const debDetail = (p.debouches || []).map(d =>
        '<li class="dm"><b>' + esc(tx(d, 'metier')) + '</b><span class="ds">' + esc(tx(d, 'secteur')) + '</span> ' +
        (tx(d, 'detail') ? '<span class="dd">' + esc(tx(d, 'detail')) + '</span>' : '') + '</li>').join('');
      const liste = (fr, mg) => ((MG && mg && mg.length) ? mg : (fr || [])).map(x => '<li>' + esc(typeof x === 'string' ? x : tx(x, 'fr')) + '</li>').join('');
      const obj = liste(p.objectifs, p['objectifs' + SUF]);
      const comp = liste(p.competences, p['competences' + SUF]);
      const n = split(tx(p, 'nom'));
      const niveau = p.niveau === 'ingeniorat' ? T.master : T.licence;
      const mention = p.niveau === 'ingeniorat' ? T.mentionMas : T.mentionLic;
      return '<details class="db-row" style="--i:' + i + '"><summary>' +
        '<span class="db-num" aria-hidden="true">' + ROMAN[i] + '</span> ' +
        '<span class="db-t"><b>' + esc(n.t) + '</b> ' +
        (n.s ? '<span class="db-lv db-sg">' + esc(n.s) + '</span>' : '') +
        '<span class="db-lv">' + esc((MG && p['mention' + SUF]) || (niveau + ' · ' + mention)) + '</span></span> ' +
        '<span class="db-m">' + esc(metiersLigne) + '</span> ' +
        '<span class="db-d">' + esc(tx(p, 'duree')) + '</span> ' +
        '<span class="db-x" aria-hidden="true">+</span></summary>' +
        '<div class="db-body"><p class="db-cond">' +
        '<span><b>' + esc(p.niveau === 'ingeniorat' ? T.diplome : T.bacLong) + '</b> ' + esc(tx(p, 'bac')) + '</span> ' +
        '<span><b>' + esc(T.duree) + '</b> ' + esc(tx(p, 'duree')) + '</span></p>' +
        '<div class="db-cols">' +
        (obj ? '<div><h5>' + esc(T.objectifs) + '</h5><ul class="dbl">' + obj + '</ul></div>' : '') +
        (comp ? '<div><h5>' + esc(T.competences) + '</h5><ul class="dbl">' + comp + '</ul></div>' : '') +
        (debDetail ? '<div><h5>' + esc(T.metiers) + '</h5><ul class="dbl">' + debDetail + '</ul></div>' : '') +
        '</div>' + (tx(p, 'poursuite') ? '<p class="db-suite">' + esc(tx(p, 'poursuite')) + '</p>' : '') +
        '</div></details>';
    }).join('');
  }

  // --- actualités (js/main.js)
  function actus() {
    const fd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? (+m[3]) + ' ' + T.months[+m[2] - 1] + ' ' + m[1] : ''; };
    const items = (readJson('actualites.json').items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!items.length) return '<p class="empty">' + esc(T.emptyNews) + '</p>';
    return items.map((x, i) => {
      const img = x.image ? (/^https?:/i.test(x.image) ? x.image : String(x.image).replace(/^\//, '')) : '';
      const lk = safe(x.lien);
      return '<article class="card nw" style="--i:' + i + '">' +
        (img ? '<img class="ni" src="' + esc(img) + '" alt="" loading="lazy">' : '') +
        (x.date ? '<span class="nd">' + esc(fd(x.date)) + '</span>' : '') +
        '<h3>' + esc(pick(x, 'titre')) + '</h3><p>' + esc(pick(x, 'resume')) + '</p>' +
        (lk ? '<a class="more" href="' + esc(lk) + '" target="_blank" rel="noopener">' + esc(T.more) + ' →</a>' : '') +
        '</article>';
    }).join('');
  }

  return {
    'fl-licence': () => parcours('licence'),
    'fl-ingeniorat': () => parcours('ingeniorat'),
    guides, debouches, actus
  };
}

// --------------------------------------------------------------------- marqueurs
const NAMES = ['fl-licence', 'fl-ingeniorat', 'guides', 'debouches', 'actus'];
const zone = n => new RegExp('(<!--pre:' + n + '-->)[\\s\\S]*?(<!--/pre:' + n + '-->)', 'g');

/** Remplit toutes les zones repérées par des marqueurs, dans la langue demandée. */
function inject(html, lang) {
  const r = make(lang === 'mg' || lang === 'en' ? lang : 'fr');
  NAMES.forEach(n => { html = html.replace(zone(n), (m, a, b) => a + r[n]() + b); });
  return html;
}

/** Vide les zones (pour que le dictionnaire de traduction et les contrôles les ignorent). */
function strip(html) {
  NAMES.forEach(n => { html = html.replace(zone(n), (m, a, b) => a + b); });
  return html;
}

module.exports = { inject, strip };

if (require.main === module) {
  const file = path.join(root, 'index.html');
  const src = fs.readFileSync(file, 'utf8');
  const out = inject(src, 'fr');
  if (out !== src) { fs.writeFileSync(file, out); console.log('index.html : contenu statique mis à jour.'); }
  else console.log('index.html : contenu statique déjà à jour.');
}
