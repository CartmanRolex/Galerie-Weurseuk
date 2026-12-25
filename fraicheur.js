/* Le navigateur garde chaque page dix minutes. Si le site a été republié entre
   temps, recharger la page une fois pour montrer la version en ligne. */
(function () {
  var build = document.documentElement.getAttribute('data-build');
  if (!build || !window.fetch) return;
  fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
    return r.ok ? r.text() : build;
  }).then(function (latest) {
    if (latest.trim() === build) return;
    return fetch(location.pathname, { cache: 'reload' }).then(function (r) { return r.text(); }).then(function (html) {
      // Recharger seulement si la nouvelle page est bien arrivée : jamais de boucle.
      if (html.indexOf('data-build="' + latest.trim() + '"') > -1) location.reload();
    });
  }).catch(function () {});
})();
