/* Rendu unique pour le build statique et les aperçus du CMS. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.GalleryContent=factory;})(typeof globalThis!=='undefined'?globalThis:this,function(context){
const {site={},gallery={},worksData={},artistsData={},atelier={}}=context||{};
const esc = value => String(value == null ? '' : value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const rich = value => esc(value).replace(/&lt;(\/?)(em|strong)&gt;/g,'<$1$2>');
const slugify = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const tel = value => String(value || '').replace(/[^0-9+]/g,'');
// Une adresse saisie sans « https:// » (www.exemple.com/…) est complétée.
const fullUrl = value => {const url=String(value || '').trim();return /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(url)&&!/^[\w-]+\.html/.test(url)?'https://'+url:url;};
// Un lieu écrit à la place du lien de la carte devient une recherche Google Maps.
const mapUrl = value => {const url=fullUrl(value);return esc(/^https?:/i.test(url)?url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(url));};
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value||''))&&!isNaN(new Date(value+'T12:00:00Z'));

function formatDate(value) {return new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z')).replace(/^1 /,'1er ');}
// Vernissage, horaires et adresse : repliés une fois l'exposition passée.
function eventPractical(event,open,labels) {
 const facts=[[labels.opening,event.opening],[labels.hours,event.hours],[labels.address,event.address]].filter(fact=>fact[1]);
 const map=event.map_url?'<a class="text-link" href="'+mapUrl(event.map_url)+'">'+esc(labels.map)+'</a>':'';
 if(!facts.length&&!map)return '';
 return '<details class="event-practical"'+(open?' open':'')+'><summary>'+esc(labels.practical)+'</summary><dl class="event-facts">'+facts.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>'+map+'</details>';
}
const countWorks = (n,labels) => n+' '+esc(n>1?labels.many:labels.one);
const eventYear = event => String(event.year || event.end || event.start || '').slice(0,4);
const shortDate = value => new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z')).replace(/^1 /,'1er ');
const eventDates = ({start,end}) => start&&end ? 'Du '+(start.slice(0,4)===end.slice(0,4)?shortDate(start):formatDate(start))+' au '+formatDate(end) : start ? 'À partir du '+formatDate(start) : end ? 'Jusqu’au '+formatDate(end) : '';
// Une seule liste, par année décroissante. Dans une année, les événements datés
// d'abord (le plus récent en tête), puis les autres dans l'ordre de saisie.
function renderEvents(page) {
 const labels=page.labels||{};
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Dakar'}).format(new Date());
 const years=new Map();
 (page.events||[]).map(e=>({...e,start:validDate(e.start)?e.start:'',end:validDate(e.end)?e.end:''})).sort((a,b)=>eventYear(b).localeCompare(eventYear(a)) || String(b.end||'').localeCompare(String(a.end||''))).forEach(event=>{
  const year=eventYear(event);if(!years.has(year))years.set(year,[]);years.get(year).push(event);
 });
 const card=event=>{
  const dated=event.start&&event.end, state=!dated||event.end<today?'':esc(event.start>today?labels.upcoming:labels.current);
  const participants=(event.artists||[]).filter(Boolean);
  return '<article class="event-card"'+(dated?' data-start="'+esc(event.start)+'" data-end="'+esc(event.end)+'" data-upcoming="'+esc(labels.upcoming)+'" data-current="'+esc(labels.current)+'"':'')+'>'+
  (dated?'<p class="event-status"'+(state?'':' hidden')+'>'+state+'</p>':'')+'<h3>'+esc(event.title).replace(/ (?=[:;!?])/g,'\u00a0')+'</h3>'+
  (event.location?'<p class="event-location">'+esc(event.location)+'</p>':'')+
  (eventDates(event)?'<p class="event-dates">'+eventDates(event)+'</p>':'')+
  (event.date_note?'<p class="event-note">'+esc(event.date_note)+'</p>':'')+
  (event.description?'<p class="prose">'+esc(event.description)+'</p>':'')+
  (participants.length?'<p class="event-artists">'+esc(labels.with)+' '+participants.map(esc).join(', ')+'</p>':'')+
  eventPractical(event,Boolean(state),labels)+'</article>';
 };
 const list=[...years].map(([year,events])=>'<div class="event-year rv"><h2>'+esc(year)+'</h2><div>'+events.map(card).join('')+'</div></div>').join('');
 return '<section class="page-head"><div class="wrap"><h1>'+esc(page.title)+'</h1><p class="lead">'+esc(page.intro)+'</p></div></section><section class="section"><div class="wrap">'+list+'</div></section>';
}
function workDetails(work) {
  return [work.medium, work.dimensions, work.year, work.price, work.availability].filter(Boolean);
}
function renderWorks() {
  const labels = worksData.labels || {};
  // Deux séries du même nom, ou un nom déjà pris dans la page : adresse numérotée.
  const taken = new Set(['works', 'works-title', 'works-intro']);
  const anchor = (name) => {
    const base = slugify(name) || 'serie';
    let id = base;
    for (let n = 2; taken.has(id); n += 1) id = base + '-' + n;
    taken.add(id);
    return id;
  };
  return (worksData.series || []).map((series) => {
    const works = series.works || [];
    if (!works.length) return '';
    const media = [...new Set(works.map((work) => String(work.medium || '').split(' sur ')[0].trim()).filter(Boolean))].join(', ');
    const cards = works.map((work) => {
      const details = workDetails(work);
      return '<figure class="work zoom" tabindex="0" role="button" data-title="' + esc(work.title) +
        '" data-artist="' + esc(work.artist) + '" data-meta="' + esc(details.join(' · ')) +
        '" data-desc="' + esc(work.description) + '"><div class="work-img"><img loading="lazy" src="' +
        esc(work.image) + '" alt="' + esc(work.title) + (work.alt ? ' — ' + esc(work.alt) : '') +
        '"/></div><figcaption class="work-txt"><h3>' + esc(work.title) + '</h3><p class="meta">' +
        esc([work.artist, work.medium, work.dimensions, work.year].filter(Boolean).join(' · ')) + '</p>' +
        (work.price || work.availability ? '<p class="meta price">' + esc([work.price, work.availability].filter(Boolean).join(' · ')) + '</p>' : '') + '</figcaption></figure>';
    }).join('');
    return '<div class="serie rv" id="' + esc(anchor(series.name)) + '" data-ask="' + esc(labels.ask) + '" data-ask-before="' + esc(labels.ask_before) + '" data-ask-after="' + esc(labels.ask_after) + '"><div class="serie-bar"><h2>' +
      esc(series.name) + '</h2><span class="count">' + countWorks(works.length, labels) +
      (media ? ', ' + esc(media.toLowerCase()) : '') + '</span></div>' + (series.description ? '<details class="series-story"><summary>' + esc(labels.about) + '</summary><p class="prose series-description">' + esc(series.description) + '</p></details>' : '') + '<div class="grid' +
      (works.length === 2 ? ' pair' : '') + '">' + cards + '</div></div>';
  }).join('');
}
function renderGallery() {
 const labels=gallery.labels||{};
 const sections=(gallery.sections || []).map(section => '<article class="gallery-block rv"><h2>'+esc(section.title)+'</h2><p class="prose">'+esc(section.text)+'</p>'+'</article>').join('');
 const workshop=(atelier.sections || []).map(section => '<article class="content-block'+(section.image?' has-image':'')+'"><div class="content-copy rv"><h3>'+esc(section.title)+'</h3><p>'+esc(section.text)+'</p></div>'+(section.image?'<figure class="content-visual rv"><img loading="lazy" src="'+esc(section.image)+'" alt="'+esc(section.image_alt || section.title)+'"/>'+(section.caption?'<figcaption>'+esc(section.caption)+'</figcaption>':'')+'</figure>':'')+'</article>').join('');
 return '<section class="page-head"><div class="wrap"><h1>'+esc(gallery.title)+'</h1><p class="lead">'+esc(gallery.intro)+'</p></div></section><section class="section"><div class="wrap gallery-blocks">'+sections+'</div></section>'+
 '<section class="section" id="atelier"><div class="wrap"><div class="section-head"><h2>'+esc(atelier.title)+'</h2><p class="lead">'+esc(atelier.intro)+'</p></div><div class="content-blocks">'+workshop+'</div></div></section>'+
 '<section class="section contact" id="visiter"><div class="wrap contact-grid"><div class="contact-intro"><h2>'+esc(gallery.contact_title)+'</h2><p>'+esc([site.location,site.country].filter(Boolean).join(' — '))+'</p><p class="prose">'+esc(gallery.contact_text)+'</p></div><div class="lines">'+
 (site.whatsapp?'<div><span class="line-label">'+esc(labels.whatsapp)+'</span><a class="line" href="https://wa.me/'+esc(String(site.whatsapp).replace(/\D/g,''))+'">'+esc(gallery.whatsapp_label || 'WhatsApp')+'</a></div>':'')+
 (site.phone?'<div><span class="line-label">'+esc(labels.phone)+'</span><a class="line" href="tel:'+esc(tel(site.phone))+'">'+esc(site.phone)+'</a></div>':'')+
 (site.email?'<div><span class="line-label">'+esc(labels.email)+'</span><a class="line" href="mailto:'+esc(site.email)+'">'+esc(site.email)+'</a></div>':'')+'</div></div></section>';
}
function renderEditorial(page) {
  if (page.events) return renderEvents(page);
  const sections = (page.sections || []).map((section, index) => {
    const visual = section.image ? '<figure class="content-visual rv"><img loading="lazy" src="' + esc(section.image) +
      '" alt="' + esc(section.image_alt || section.title) + '"/>' + (section.caption ? '<figcaption>' + esc(section.caption) + '</figcaption>' : '') + '</figure>' : '';
    return '<article class="content-block' + (section.image ? ' has-image' : '') + '"><div class="content-copy rv"><h2>' + esc(section.title) +
      '</h2>' + (section.text ? '<p>' + esc(section.text) + '</p>' : '') +
      (index === 0 && page.cta_label && /^(https?:|mailto:|tel:)/i.test(fullUrl(page.cta_url)) ? '<div class="cta-row"><a class="btn" href="' + esc(fullUrl(page.cta_url)) + '">' + esc(page.cta_label) + '</a></div>' : '') + '</div>' + visual + '</article>';
  }).join('');
  const galleryItems = (page.gallery || []).filter((item) => item.image).map((item) => '<figure class="work rv"><div class="work-img"><img loading="lazy" src="' +
    esc(item.image) + '" alt="' + esc(item.alt || item.caption || '') + '"/></div>' + (item.caption ? '<figcaption>' + esc(item.caption) + '</figcaption>' : '') + '</figure>').join('');
  const galleryHtml = galleryItems ? '<div class="editorial-gallery">'+(page.gallery_title ? '<h2>'+esc(page.gallery_title)+'</h2>' : '')+'<div class="grid">' + galleryItems + '</div></div>' : '';
  return '<section class="page-head"><div class="wrap">' + '<h1>' + esc(page.title) + '</h1>' + (page.intro ? '<p class="lead">' + esc(page.intro) + '</p>' : '') +
    '</div></section><section class="section"><div class="wrap"><div class="content-blocks">' + sections + '</div>' + galleryHtml + '</div></section>';
}
function renderProfile(artist, named) {
  return '<div class="bio-grid rv">' + (artist.portrait ? '<figure class="portrait"><img src="' + esc(artist.portrait) +
    '" alt="' + esc(artist.portrait_alt || artist.name) + '"/>' + (artist.portrait_credit ? '<figcaption>' + esc(artist.portrait_credit) + '</figcaption>' : '') + '</figure>' : '') +
    '<div class="bio-text">' + (named ? '<h2>' + esc(artist.name) + '</h2>' : '') + (artist.role ? '<p class="eyebrow">' + esc(artist.role) + '</p>' : '') +
    (named && artist.intro ? '<p class="prose">' + rich(artist.intro) + '</p>' : '') +
    (artist.statement ? (artist.statement_title ? '<h3>' + esc(artist.statement_title) + '</h3>' : '') + '<p class="prose">' + rich(artist.statement) + '</p>' : '') + '</div></div>';
}
// Adresse de chaque artiste, dans l'ordre de la liste. Un nom vide, en double ou
// déjà pris par une page du site reçoit un numéro au lieu de bloquer le site.
function artistSlugs() {
  const taken = new Set(['index', 'oeuvres', 'artistes', 'nalla', 'exposition', 'customisation', 'galerie', 'atelier']);
  return (artistsData.artists || []).map((artist) => {
    const base = slugify(artist.name) || 'artiste';
    let slug = base;
    for (let n = 2; taken.has(slug); n += 1) slug = base + '-' + n;
    taken.add(slug);
    return slug;
  });
}
// Page Artistes. Un seul artiste : sa présentation directement. À partir de
// deux : des vignettes vers la page de chacun, créée par le build.
function renderArtistsList() {
  const artists = artistsData.artists || [], slugs = artistSlugs();
  if (artists.length === 1) return renderProfile(artists[0], true);
  return '<div class="grid rv">' + artists.map((artist, index) => '<a class="work" href="' + slugs[index] + '.html">' +
    (artist.portrait ? '<div class="work-img"><img loading="lazy" src="' + esc(artist.portrait) + '" alt="' + esc(artist.portrait_alt || artist.name) + '"/></div>' : '') +
    '<div class="work-txt"><h3>' + esc(artist.name) + '</h3><p class="meta">' + esc(artist.discipline || artist.role) + '</p></div></a>').join('') + '</div>';
}
function renderArtistDetail(artist) {
  if (!artist) return '<div class="wrap"><p class="prose">Cet artiste est introuvable.</p></div>';
  return '<section class="page-head"><div class="wrap"><h1>' + esc(artist.name) + '</h1>' + (artist.intro ? '<p class="lead">' + rich(artist.intro) + '</p>' : '') +
    '</div></section><section class="section"><div class="wrap">' + renderProfile(artist, false) + '</div></section>';
}

return {renderWorks,renderGallery,renderEditorial,renderArtistsList,renderArtistDetail,artistSlugs};
});
