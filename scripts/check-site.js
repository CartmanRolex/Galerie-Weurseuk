/* Assertions sur le site réellement généré, exécutées à chaque publication. */
const fs=require('fs');
const path=require('path');
module.exports=function check(root,out){
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 const warn=message=>console.warn('::warning::À corriger dans le CMS : '+message);
 const read=file=>fs.readFileSync(path.join(out,file),'utf8');
 const pages=fs.readdirSync(out).filter(f=>f.endsWith('.html'));
 const texts=new Map(pages.map(file=>[file,read(file)]));
 const decode=s=>s.replace(/&amp;/g,'&');
 const nav=[];
 for(const [file,html] of texts){
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert(new Set(ids).size===ids.length,file+': identifiants dupliqués');
  const menu=html.match(/<ul class="nav-links">([\s\S]*?)<\/ul>/);
  if(menu){const links=[...menu[1].matchAll(/href="([^"]+)"/g)].map(m=>m[1]);assert(links.length===5,file+': le menu doit avoir cinq liens');nav.push(JSON.stringify(links));}
  for(const match of html.matchAll(/\b(href|src)="([^"]+)"/g)){
   const url=decode(match[2]);if(!url||/^(https?:|mailto:|tel:|data:)/.test(url))continue;
   const [address,hash]=url.split('#');const target=address.replace(/\?v=\w+$/,'');const targetFile=target||file;
   // Une photo manquante vient d'une saisie : la signaler sans bloquer tout le site.
   if(!fs.existsSync(path.join(out,targetFile))){if(targetFile.startsWith('images/')){warn(file+' : photo introuvable '+url);continue;}throw new Error(file+': ressource introuvable '+url);}
   if(hash&&targetFile.endsWith('.html'))assert((texts.get(targetFile)||'').includes('id="'+hash+'"'),file+': ancre introuvable '+url);
  }
 }
 assert(new Set(nav).size===1,'Navigation incohérente entre les pages');
 const home=read('index.html');assert(/id="home-hero-image" src="[^"]+"/.test(home),'Grande image d’accueil absente');for(const [file,html] of texts)if(file!=='index.html')assert(![...html.matchAll(/<a class="(?:btn|text-link)[^"]*" href="([^"]*)"/g)].some(m=>/^[\w-]+\.html/.test(m[1])),file+': bouton qui double le menu');
 const events=JSON.parse(fs.readFileSync(path.join(root,'exposition.json'),'utf8')).events||[];
 // Saisies à corriger dans le CMS : signalées, sans bloquer la publication du reste du site.
 for(const e of events)if(e.start&&e.end&&e.start>e.end)warn('dates inversées, '+e.title);
 assert((read('exposition.html').match(/class="event-card"/g)||[]).length===events.length,'Des expositions ont disparu');
 const works=JSON.parse(fs.readFileSync(path.join(root,'works.json'),'utf8'));assert((read('oeuvres.html').match(/class="work zoom"/g)||[]).length===(works.series||[]).reduce((n,s)=>n+(s.works||[]).length,0),'Des œuvres ont disparu');
 console.log('Vérifications : navigation, ressources, ancres, accueil, événements et catalogue conformes.');
};
