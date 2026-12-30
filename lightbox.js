(function () {
  var items = [];
  var lastFocus = null;
  var index = -1;

  var box = document.createElement('div');
  box.className = 'lb';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Œuvre agrandie');
  box.innerHTML =
    '<button class="lb-close" type="button" aria-label="Fermer">&times;</button>' +
    '<button class="lb-nav lb-prev" type="button" aria-label="Œuvre précédente">&#8249;</button>' +
    '<button class="lb-nav lb-next" type="button" aria-label="Œuvre suivante">&#8250;</button>' +
    '<div class="lb-inner">' +
      '<div class="lb-figure"><img class="lb-img" src="" alt=""/></div>' +
      '<div class="lb-info">' +
        '<p class="lb-artist"></p>' +
        '<h2 class="lb-title"></h2>' +
        '<p class="lb-meta"></p>' +
        '<p class="lb-desc"></p>' +
        '<a class="btn lb-ask" target="_blank" rel="noopener" hidden></a>' +
      '</div>' +
    '</div>';
  document.body.appendChild(box);

  var imgEl = box.querySelector('.lb-img');
  var titleEl = box.querySelector('.lb-title');
  var artistEl = box.querySelector('.lb-artist');
  var metaEl = box.querySelector('.lb-meta');
  var descEl = box.querySelector('.lb-desc');
  var closeBtn = box.querySelector('.lb-close');
  var prevBtn = box.querySelector('.lb-prev');
  var nextBtn = box.querySelector('.lb-next');
  var askLink = box.querySelector('.lb-ask');

  // The gallery's WhatsApp number comes from the footer link, which every
  // page carries both in the CMS preview and in the built site.
  function whatsappNumber() {
    var link = document.querySelector('.foot [data-site-whatsapp]');
    var m = link && /wa\.me\/(\d+)/.exec(link.getAttribute('href') || '');
    return m ? m[1] : '';
  }

  function show(i) {
    index = (i + items.length) % items.length;
    var el = items[index];
    var src = el.querySelector('img');
    imgEl.src = src.getAttribute('src');
    imgEl.alt = src.getAttribute('alt') || '';
    titleEl.textContent = el.dataset.title || '';
    artistEl.textContent = el.dataset.artist || '';
    metaEl.textContent = el.dataset.meta || '';
    descEl.textContent = el.dataset.desc || '';
    var number = whatsappNumber();
    var words = (el.closest('.serie') || el).dataset;
    askLink.textContent = words.ask || '';
    askLink.hidden = !number || !words.ask;
    if (number) {
      var work = '« ' + (el.dataset.title || '') + ' »' + (el.dataset.artist ? ' de ' + el.dataset.artist : '');
      askLink.href = 'https://wa.me/' + number + '?text=' +
        encodeURIComponent((words.askBefore || '') + ' ' + work + '. ' + (words.askAfter || ''));
    }
  }

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  // La toile glisse de `from` à `to`. Navigateur ancien ou animations
  // réduites : le changement est immédiat.
  function morph(from, to, change) {
    if (!document.startViewTransition || calm.matches) { change(); return; }
    if (from) from.style.viewTransitionName = 'toile';
    var moving = document.startViewTransition(function () {
      if (from) from.style.viewTransitionName = '';
      change();
      var target = to();
      if (target) target.style.viewTransitionName = 'toile';
      if (target !== imgEl) return;
      // Attendre la grande image, sans jamais bloquer la page.
      return Promise.race([
        imgEl.decode().catch(function () {}),
        new Promise(function (done) { setTimeout(done, 400); })
      ]);
    });
    function clean() {
      imgEl.style.viewTransitionName = '';
      items.forEach(function (el) { el.querySelector('img').style.viewTransitionName = ''; });
    }
    moving.ready.catch(function () {});
    moving.finished.then(clean, clean);
  }

  function open(i) {
    lastFocus = document.activeElement;
    morph(items[i].querySelector('img'), function () { return imgEl; }, function () {
      show(i);
      box.classList.add('on');
      document.body.classList.add('lb-locked');
      closeBtn.focus();
    });
  }

  function close() {
    if (!box.classList.contains('on')) return;
    var thumb = items[index].querySelector('img');
    morph(imgEl, function () { return onScreen(thumb) ? thumb : null; }, function () {
      box.classList.remove('on');
      document.body.classList.remove('lb-locked');
      imgEl.src = '';
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    });
  }

  function step(by) {
    show(index + by);
    if (calm.matches || !imgEl.animate) return;
    imgEl.animate([{ opacity: 0, transform: 'translateX(' + by * 24 + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }

  function bind() {
    items = Array.prototype.slice.call(document.querySelectorAll('.work.zoom'));
    items.forEach(function (el) {
      if (el.dataset.lbBound) return;
      el.dataset.lbBound = '1';
      el.addEventListener('click', function () { open(items.indexOf(el)); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(items.indexOf(el)); }
      });
    });
  }

  bind();
  document.addEventListener('works:rendered', bind);

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', function () { step(-1); });
  nextBtn.addEventListener('click', function () { step(1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });

  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Tab') {
      var f = [closeBtn, prevBtn, nextBtn].concat(askLink.hidden ? [] : [askLink]);
      var at = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
})();
