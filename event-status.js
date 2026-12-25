/* Les dates restent lisibles sans JavaScript ; le statut se met à jour à chaque visite. */
(function(){
 function update(){const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Dakar'}).format(new Date());document.querySelectorAll('.event-card[data-start][data-end]').forEach(card=>{const label=card.querySelector('.event-status');if(!label)return;label.textContent=card.dataset.start>today?card.dataset.upcoming:card.dataset.end<today?'':card.dataset.current;label.hidden=!label.textContent;const practical=card.querySelector('.event-practical');if(practical)practical.open=!label.hidden;});}
 update();document.addEventListener('works:rendered',update);
})();
