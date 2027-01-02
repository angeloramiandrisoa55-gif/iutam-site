/* Section « Étudier à l'IUTAM » : onglets Formations | Admission | Débouchés.
 *
 * - Les liens du menu et des boutons (#formations, #admission, #debouches, #adm-lic,
 *   #adm-mas, #guides) ouvrent automatiquement le bon onglet, puis le défilement
 *   habituel du site (main.js) amène à l'endroit demandé.
 * - Clavier : flèches gauche/droite, Début, Fin (modèle WAI-ARIA « tabs »).
 * - Sans JavaScript, les trois panneaux restent visibles l'un sous l'autre (voir <noscript>).
 * - window.IUTAM_tabs.reveal(id) : utilisé par les pages dédiées (js/vues.js).
 */
(function () {
  'use strict';

  var MAP = {
    formations: 'formations',
    admission: 'admission', 'adm-lic': 'admission', 'adm-mas': 'admission', guides: 'admission',
    debouches: 'debouches'
  };
  var btns = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
  if (!btns.length) return;

  function panelOf(b) { return document.getElementById(b.getAttribute('aria-controls')); }

  function activate(name, focus) {
    btns.forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      var p = panelOf(b);
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (p) {
        if (on && p.hidden) {
          p.hidden = false;
          p.classList.add('tab-in');                       // petite montée, sans opacité
          setTimeout(function () { p.classList.remove('tab-in'); }, 400);
        } else if (!on) {
          p.hidden = true;
        }
      }
      if (on && focus) b.focus();
    });
  }

  /** Ouvre l'onglet qui contient l'élément d'identifiant « id ». */
  function reveal(id) {
    var tab = MAP[id];
    if (!tab) return false;
    activate(tab);
    return true;
  }

  btns.forEach(function (b, i) {
    b.addEventListener('click', function () { activate(b.getAttribute('data-tab')); });
    b.addEventListener('keydown', function (e) {
      var to = -1;
      if (e.key === 'ArrowRight') to = (i + 1) % btns.length;
      else if (e.key === 'ArrowLeft') to = (i - 1 + btns.length) % btns.length;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = btns.length - 1;
      if (to < 0) return;
      e.preventDefault();
      activate(btns[to].getAttribute('data-tab'), true);
    });
  });

  // Phase de capture : l'onglet doit être ouvert AVANT que le défilement ne se calcule.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    reveal((a.getAttribute('href') || '').slice(1));
  }, true);

  function fromHash() { reveal((location.hash || '').slice(1)); }
  window.addEventListener('hashchange', fromHash);
  fromHash();

  window.IUTAM_tabs = { show: activate, reveal: reveal };
})();
