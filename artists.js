(function(){
 const list=document.getElementById('artists'),detail=document.getElementById('artist');if(!list&&!detail)return;
 fetch('artists.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(artistsData=>{
  const render=GalleryContent({artistsData});
  for(const [id,field] of [['artists-title','page_title'],['artists-intro','page_intro']]){const el=document.getElementById(id);if(el)el.textContent=artistsData[field]||'';}
  if(list)list.innerHTML=render.renderArtistsList();
  if(detail)detail.innerHTML=render.renderArtistDetail((artistsData.artists||[])[render.artistSlugs().indexOf(detail.dataset.slug)]);
  document.dispatchEvent(new CustomEvent('works:rendered'));
 }).catch(error=>{(detail||list).innerHTML='<p>Les artistes ne peuvent pas être chargés. Veuillez réessayer.</p>';console.error(error);});
})();
