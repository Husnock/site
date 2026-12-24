// mobiel menu
(function(){
  const knop = document.querySelector('.nav-toggle');
  const menu = document.getElementById('hoofdmenu');
  if(!knop || !menu) return;
  function zet(open){
    menu.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', open);
    knop.setAttribute('aria-label', open ? knop.dataset.sluit : knop.dataset.open);
  }
  knop.addEventListener('click', ()=>zet(!menu.classList.contains('open')));
  menu.addEventListener('click', e=>{ if(e.target.closest('a')) zet(false); });
  document.addEventListener('click', e=>{ if(!e.target.closest('header')) zet(false); });
  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape' && menu.classList.contains('open')){ zet(false); knop.focus(); }
  });
  window.matchMedia('(min-width:981px)').addEventListener('change', ()=>zet(false));
})();
