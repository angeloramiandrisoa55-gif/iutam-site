// Génère les versions traduites du site à partir de index.html (version française, source unique) :
//   mg/index.html  (malagasy)  avec le dictionnaire tools/mg.json
//   en/index.html  (anglais)   avec le dictionnaire tools/en.json
// Chaque dictionnaire est de la forme { "texte français exact": "traduction" }.
// Usage : node tools/build-mg.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const prerender = require('./prerender');
let source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 0. Contenu statique (parcours, démarches, débouchés, actualités) : index.html est mis à jour
//    depuis data/ ; les zones sont vidées pour la traduction, puis remplies dans chaque langue.
{ const fresh = prerender.inject(source, 'fr'); if (fresh !== source) fs.writeFileSync(path.join(root, 'index.html'), fresh); source = fresh; }
const stripped = prerender.strip(source);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Sélecteur de langue : le lien de la langue courante est mis en évidence. Il est remplacé
// AVANT la traduction du texte : il ne doit jamais passer par le dictionnaire.
const LANGS = {
  fr: { label: 'Langue',   name: 'Français' },
  mg: { label: 'Fiteny',   name: 'Malagasy' },
  en: { label: 'Language', name: 'English' }
};
function switcher(cur, nav) {
  const pre = cur === 'fr' ? '' : '../';
  const href = l => l === cur ? (cur === 'fr' ? './' : './') : (l === 'fr' ? pre || './' : pre + l + '/');
  const items = ['fr', 'mg', 'en'].map(l =>
    `<a class="lg${l === cur ? ' on' : ''}" href="${href(l)}" hreflang="${l}" lang="${l}" title="${LANGS[l].name}"${l === cur ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('');
  return `<div class="langs${nav ? ' langs-nav' : ''}" role="group" aria-label="${LANGS[cur].label}">${items}</div>`;
}
const LANG_BLOCK = /<div class="langs[^"]*"[\s\S]*?<\/div>/g;

function build(lang, dictFile, extra) {
  let html = stripped;
  html = html.replace(LANG_BLOCK, m => m.includes('langs-nav') ? '<!--LANGS-NAV-->' : '<!--LANGS-->');   // posé après la traduction (le dictionnaire contient « MG »)
  const dict = JSON.parse(fs.readFileSync(path.join(__dirname, dictFile), 'utf8'));
  const keys = Object.keys(dict).sort((a, b) => b.length - a.length);   // les phrases longues d'abord
  const used = new Set();
  html = html.replace(new RegExp(keys.map(esc).join('|'), 'g'), m => { used.add(m); return dict[m]; });
  html = html.replace('<!--LANGS-->', switcher(lang, false)).replace('<!--LANGS-NAV-->', switcher(lang, true));
  html = prerender.inject(html, lang);   // contenu statique issu des champs « _mg » / « _en » de data/
  html = extra(html);
  html = html
    .replace('<html lang="fr">', `<html lang="${lang}" data-root="../">`)
    .replace('content="fr_MG"', `content="${lang === 'en' ? 'en_US' : 'mg_MG'}"`)
    .replace('<link rel="canonical" href="https://iutam.univ.mg/">', `<link rel="canonical" href="https://iutam.univ.mg/${lang}/">`)
    .replace('<meta property="og:url" content="https://iutam.univ.mg/">', `<meta property="og:url" content="https://iutam.univ.mg/${lang}/">`)
    .replace(/(src|href)="(css|js|images|favicon|data|mentions-legales)/g, '$1="../$2')
    // chemins d'images utilisés dans des styles en ligne (fonds des bandeaux)
    .replace(/(url\(\s*["']?)images\//g, '$1../images/');
  fs.mkdirSync(path.join(root, lang), { recursive: true });
  fs.writeFileSync(path.join(root, lang, 'index.html'), html);
  const unused = keys.filter(k => !used.has(k));
  console.log(`${lang}/index.html généré : ${used.size}/${keys.length} traductions appliquées.`);
  if (unused.length) { console.warn(`⚠ Entrées de ${dictFile} absentes de index.html (texte modifié ?) :`); unused.forEach(k => console.warn(' - ' + k)); }
}

// ------------------------------------------------------------------ malagasy
// Barre de navigation : libellés COURTS (les intitulés officiels sont trop longs : la barre
// débordait). Ne touche ni mg.json ni les titres de sections. [libellé court, infobulle]
const NAV_MG = {
  '#about':      ['Momba ny IUTAM',  ''],
  '#vie':        ['Fiainana',        "Fiainan'ny mpianatra"],
  '#formations': ['Lalam-piofanana', ''],
  '#debouches':  ["Fahafahana arak'asa", ''],
  '#admission':  ['Fepetra fidirana', ''],
  '#frais':      ['Saram-pianarana', 'Saram-pisoratana anarana sy saram-pianarana'],
  '#actus':      ['Vaovao',          ''],
  '#contact':    ['Fifandraisana',   '']
};
const CTA_MG = 'Hisoratra anarana';
build('mg', 'mg.json', html => {
  html = html.replace(/<nav id="nav"[\s\S]*?<\/nav>/, nav => nav.replace(
    /<a href="(#[a-z]+)">[^<]*<\/a>/g,
    (m, h) => NAV_MG[h] ? `<a href="${h}"${NAV_MG[h][1] ? ` title="${NAV_MG[h][1]}"` : ''}>${NAV_MG[h][0]}</a>` : m
  ));
  html = html.replace(/(<a class="cta (?:hd|nav)-cta"[^>]*>)[^<]*(<\/a>)/g, `$1${CTA_MG}$2`);
  // Cartes de chiffres : intitulés abrégés pour que les 4 cartes gardent la même hauteur.
  return html.replace(/<div class="stats rv">[\s\S]*?\n  <\/div>/, bloc => bloc
    .replace("Diplaoma Injeniora amin'ny ambaratonga Mastera", 'Injeniora (Mastera)')
    .replace("Hetsika aseho ao amin'ny toerana fampirantiana", 'Hetsika aseho'));
});

// ------------------------------------------------------------------ anglais
// « S'inscrire » veut dire « s'abonner » dans la lettre d'information et « candidater » dans
// l'en-tête : le bouton d'en-tête est donc remplacé après la traduction.
const CTA_EN = 'Apply now';
build('en', 'en.json', html =>
  html.replace(/(<a class="cta (?:hd|nav)-cta"[^>]*>)[^<]*(<\/a>)/g, `$1${CTA_EN}$2`));
