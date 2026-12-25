#!/usr/bin/env node
/* Génère le site publié à partir des contenus enregistrés par le CMS. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const tel = (value) => String(value || '').replace(/[^0-9+]/g, '');

const site = readJson('site.json');
const home = readJson('homepage.json');
const gallery = readJson('gallery.json');
const worksData = readJson('works.json');
const artistsData = readJson('artists.json');
const atelier = readJson('atelier.json');
const customisation = readJson('customisation.json');
const exposition = readJson('exposition.json');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.readdirSync(root).forEach((entry) => {
  if (['.git', 'dist', 'node_modules', 'CLAUDE.md'].includes(entry)) return;
  fs.cpSync(path.join(root, entry), path.join(out, entry), { recursive: true });
});

function replaceInner(html, id, content) {
  return html.replace(new RegExp('(<[^>]+id="' + id + '"[^>]*>)[\\s\\S]*?(</[^>]+>)'), (_, opening, closing) => opening + content + closing);
}
function replaceMount(html, id, content) {
  const pattern = new RegExp('(<div\\b(?=[^>]*\\bid="' + id + '")[^>]*>)[\\s\\S]*?</div>');
  if (!pattern.test(html)) throw new Error('Conteneur introuvable : ' + id);
  return html.replace(pattern, (_, opening) => opening + content + '</div>');
}
function removeDataScripts(html) {
  return html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').replace(/\s*<script src="(?:site|home|gallery|works|artists|editorial-page)\.js"><\/script>/g, '');
}
function decorateShell(html) {
  const words = String(site.name || '').trim().split(/\s+/);
  const finalWord = words.pop() || '';
  const brand = esc(words.join(' ')) + (words.length ? ' ' : '') + '<span>' + esc(finalWord) + '</span>';
  const place = [site.name, site.location].filter(Boolean).join(' · ');
  const menu = site.menu || {};
  const labels = { 'oeuvres.html': menu.works, 'artistes.html': menu.artists, 'exposition.html': menu.exhibitions, 'customisation.html': menu.custom, 'galerie.html': menu.gallery };
  const whatsapp = String(site.whatsapp || '').replace(/\D/g, '');
  // Une coordonnée vide disparaît du pied de page.
  return html
    .replace(/<a class="brand" href="index\.html">[\s\S]*?<\/a>/g, () => '<a class="brand" href="index.html">' + brand + '</a>')
    .replace(/(<ul class="nav-links">)([\s\S]*?)(<\/ul>)/, (_, open, links, close) => open + links.replace(/(<a href="([^"]+)"[^>]*>)([^<]*)/g, (all, tag, href, text) => tag + (labels[href] ? esc(labels[href]) : text)) + close)
    .replace(/<span data-site-location>[\s\S]*?<\/span>/g, () => '<span data-site-location>' + esc(place) + '</span>')
    .replace(/<a data-site-phone href="[^"]*">[\s\S]*?<\/a>/g, () => site.phone ? '<a data-site-phone href="tel:' + esc(tel(site.phone)) + '">' + esc(site.phone) + '</a>' : '')
    .replace(/<a data-site-whatsapp href="[^"]*">[\s\S]*?<\/a>/g, () => whatsapp ? '<a data-site-whatsapp href="https://wa.me/' + whatsapp + '">' + esc(site.whatsapp_label || 'WhatsApp') + '</a>' : '')
    .replace(/<a class="foot-mail" data-site-email href="[^"]*">[\s\S]*?<\/a>/g, () => site.email ? '<a class="foot-mail" data-site-email href="mailto:' + esc(site.email) + '">' + esc(site.email) + '</a>' : '');
}
// Numéro de version tiré du contenu : un visiteur ne garde jamais un ancien style
// ou un ancien script avec une page neuve.
const version = (name) => require('crypto').createHash('sha1').update(fs.readFileSync(path.join(root, name))).digest('hex').slice(0, 8);
const versioned = (html) => html.replace(/(<(?:script src|link rel="stylesheet" href)=")([\w-]+\.(?:js|css))"/g, (_, tag, name) => tag + name + '?v=' + version(name) + '"');
// Empreinte de tout le site, comparée par fraicheur.js à celle de la page affichée.
const build = fs.readdirSync(root).filter((name) => /\.(html|js|css|json)$/.test(name)).concat('scripts/build-site.js').sort()
  .reduce((hash, name) => hash.update(name).update(fs.readFileSync(path.join(root, name))), require('crypto').createHash('sha1')).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(out, 'version.txt'), build);
// Titre de l'onglet et texte montré par Google : repris du titre et de
// l'introduction de la page, donc modifiables dans le CMS sans champ de plus.
function write(name, html, title, intro) {
  const head = html.replace('<html lang="fr">', '<html lang="fr" data-build="' + build + '">')
    .replace(/<title>[\s\S]*?<\/title>/, () => '<title>' + esc(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, () => '<meta name="description" content="' + esc(intro || title) + '"/>');
  fs.writeFileSync(path.join(out, name), versioned(removeDataScripts(decorateShell(head))));
}
const tab = (title) => [title, site.name].filter(Boolean).join(' · ');
function source(name) { return fs.readFileSync(path.join(root, name), 'utf8'); }

const { renderWorks, renderGallery, renderEditorial, renderArtistsList, renderArtistDetail, artistSlugs } = require('../render-content.js')({site, gallery, worksData, artistsData, atelier});

let index = source('index.html');
index = index.replace(/<img id="home-hero-image"[^>]*>/, () => '<img id="home-hero-image" src="' + esc(home.hero_image) + '" alt="' + esc(home.hero_alt || '') + '"/>');
index = replaceInner(index, 'home-eyebrow', esc(home.eyebrow));
index = index.replace(/(<h1 id="home-title">)[\s\S]*?(<\/h1>)/, (_, opening, closing) => opening + esc(home.title) + (home.title_emphasis ? '<br/><em>' + esc(home.title_emphasis) + '</em>' : '') + closing);
index = replaceInner(index, 'home-intro', esc(home.intro));
index = replaceInner(index, 'home-meeting-title', esc(home.meeting_title));
index = replaceInner(index, 'home-meeting-text', esc(home.meeting_text));
index = index.replace(/<a class="btn" id="home-primary"[^>]*>[\s\S]*?<\/a>/, () => '<a class="btn" id="home-primary" href="oeuvres.html"' + (home.primary_label ? '' : ' hidden') + '>' + esc(home.primary_label) + '</a>');
write('index.html', index, [site.name, home.eyebrow].filter(Boolean).join(' · '), home.intro);

let works = source('oeuvres.html');
works = replaceInner(works, 'works-title', esc(worksData.page_title));
works = replaceInner(works, 'works-intro', esc(worksData.page_intro));
works = replaceMount(works, 'works', renderWorks());
write('oeuvres.html', works, tab(worksData.page_title), worksData.page_intro);

let artistsPage = source('artistes.html');
artistsPage = replaceInner(artistsPage, 'artists-title', esc(artistsData.page_title));
artistsPage = replaceInner(artistsPage, 'artists-intro', esc(artistsData.page_intro));
artistsPage = replaceMount(artistsPage, 'artists', renderArtistsList());
write('artistes.html', artistsPage, tab(artistsData.page_title), artistsData.page_intro);

// Une page par artiste, à partir du même gabarit : ajouter un artiste dans le CMS suffit.
const artistShell = source('nalla-thioye.html');
const slugs = artistSlugs();
(artistsData.artists || []).forEach((artist, index) => {
  write(slugs[index] + '.html', replaceMount(artistShell, 'artist', renderArtistDetail(artist))
    .replace('data-slug="nalla-thioye"', 'data-slug="' + slugs[index] + '"'), tab(artist.name), artist.intro);
});
// Ancienne adresse gardée si le nom change : elle renvoie à la page Artistes.
if (!slugs.includes('nalla-thioye')) fs.writeFileSync(path.join(out, 'nalla-thioye.html'), source('nalla.html'));

let galleryPage = source('galerie.html');
galleryPage = galleryPage.replace(/<main id="gallery-page"><\/main>/, '<main id="gallery-page">' + renderGallery() + '</main>');
write('galerie.html', galleryPage, tab(gallery.title), gallery.intro);

let customisationPage = source('customisation.html');
customisationPage = replaceMount(customisationPage, 'editorial-page', renderEditorial(customisation));
write('customisation.html', customisationPage, tab(customisation.title), customisation.intro);
let expositionPage = source('exposition.html');
expositionPage = replaceMount(expositionPage, 'editorial-page', renderEditorial(exposition));
write('exposition.html', expositionPage, tab(exposition.title), exposition.intro);

require('./check-site.js')(root, out);
console.log('Site statique généré dans dist/.');
