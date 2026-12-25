/* Menu replié derrière un bouton sur petit écran (voir .nav-toggle dans style.css). */
(function () {
  var nav = document.querySelector('.nav');
  var button = nav && nav.querySelector('.nav-toggle');
  if (!button) return;
  function set(open) {
    nav.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  }
  button.addEventListener('click', function () { set(!nav.classList.contains('open')); });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); button.focus(); }
  });
  // Retour arrière : la page revient de la mémoire du navigateur, menu refermé.
  window.addEventListener('pageshow', function () { set(false); });
})();
