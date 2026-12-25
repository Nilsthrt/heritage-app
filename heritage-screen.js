/* iPhone, app installée : la zone affichable est parfois plus courte que l'écran
   (il manque la hauteur de la barre d'état en bas). On l'étire alors jusqu'au bord. */
(()=>{
 if(window.navigator.standalone!==true)return;
 const root=document.documentElement,probe=document.createElement('div');
 probe.style.cssText='position:fixed;visibility:hidden;height:env(safe-area-inset-top)';
 document.body.append(probe);
 const fit=()=>{
  const portrait=window.matchMedia('(orientation: portrait)').matches;
  const top=probe.offsetHeight,missing=window.screen.height-window.innerHeight;
  const stretch=portrait&&top>0&&missing>0&&missing<=top+1;
  root.classList.toggle('screen-stretch',stretch);
  if(stretch)root.style.setProperty('--screen-height',window.screen.height+'px');
 };
 fit();addEventListener('resize',fit);addEventListener('orientationchange',fit);addEventListener('pageshow',fit);
})();
