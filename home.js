(function () {
  if (!document.getElementById('home-hero')) return;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  fetch('homepage.json', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('homepage.json: HTTP ' + r.status);
    return r.json();
  }).then(function (page) {
    var image = document.getElementById('home-hero-image');
    if (page.hero_image) image.src = page.hero_image;
    image.alt = page.hero_alt || '';
    document.getElementById('home-title').innerHTML = esc(page.title) +
      (page.title_emphasis ? '<br/><em>' + esc(page.title_emphasis) + '</em>' : '');
    [['home-eyebrow', 'eyebrow'], ['home-intro', 'intro'], ['home-primary', 'primary_label'],
      ['home-meeting-title', 'meeting_title'], ['home-meeting-text', 'meeting_text']].forEach(function (item) {
      document.getElementById(item[0]).textContent = page[item[1]] || '';
    });
    document.getElementById('home-primary').hidden = !page.primary_label;
  }).catch(function (err) {
    if (window.console) console.error('Accueil:', err);
  });
})();
