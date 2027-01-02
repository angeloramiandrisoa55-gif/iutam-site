/* Économie d'énergie et de fluidité : les animations qui tournent en boucle sont mises en pause
 * tant que leur zone n'est pas à l'écran (photos de la galerie, bannière, flèche, logo d'accueil).
 * Elles reprennent seules au retour. Aucun changement visible pour le visiteur.
 * Un onglet masqué est déjà suspendu par le navigateur.
 */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  var zones = document.querySelectorAll('#stage, .sc, .bridge, .gal, .pub.auto, .stg');
  if (!zones.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('anim-off', !e.isIntersecting); });
  }, { rootMargin: '160px 0px' });
  Array.prototype.forEach.call(zones, function (z) { io.observe(z); });
})();
