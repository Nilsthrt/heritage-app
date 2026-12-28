(() => {
  // Animation d'ouverture HÉRITAGE v8 : sobre et premium. Le H blanc se révèle dans la lumière, le trait tricolore se trace dessous. ~2,5 s.
  const KEY = 'heritage-intro-vue';
  try { if (sessionStorage.getItem(KEY)) return; sessionStorage.setItem(KEY, '1'); } catch (e) {}
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = `
.hi{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at 50% 44%,#0d1a4a 0%,#070f33 50%,#02040f 100%);animation:hi-out .5s ease-in 2.2s forwards}
.hi::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,rgba(255,255,255,.12),transparent 46%);opacity:0;animation:hi-glow 1.8s ease-out .2s forwards}
.hi-card{position:relative;display:flex;flex-direction:column;align-items:center}
.hi-mono{font:400 clamp(200px,62vw,300px)/.9 "Bodoni 72","Didot","Bodoni Moda","Playfair Display",Georgia,serif;color:transparent;background:linear-gradient(105deg,#ffffff 0%,#ffffff 100%) 100% 0/300% 100%;-webkit-background-clip:text;background-clip:text;opacity:0;transform:scale(1.05);-webkit-mask:linear-gradient(100deg,#000 38%,transparent 62%) 100% 0/280% 100% no-repeat;mask:linear-gradient(100deg,#000 38%,transparent 62%) 100% 0/280% 100% no-repeat;animation:hi-reveal 1.2s cubic-bezier(.4,0,.2,1) .25s forwards}
.hi-flag{width:min(46vw,190px);height:3px;margin-top:12px;display:flex;transform:scaleX(0);animation:hi-line .7s cubic-bezier(.3,.7,.2,1) 1.35s forwards}
.hi-flag i{flex:1}.hi-flag i:nth-child(1){background:#2f63d6}.hi-flag i:nth-child(2){background:#f7f5ef}.hi-flag i:nth-child(3){background:#ed2939}
@keyframes hi-reveal{0%{opacity:0;transform:scale(1.05);-webkit-mask-position:100% 0;mask-position:100% 0}30%{opacity:1}100%{opacity:1;transform:none;-webkit-mask-position:0% 0;mask-position:0% 0}}
@keyframes hi-sheen{to{background-position:0% 0}}
@keyframes hi-glow{to{opacity:1}}
@keyframes hi-line{to{transform:scaleX(1)}}
@keyframes hi-out{to{opacity:0;visibility:hidden}}
.hi.calm{animation:hi-out .4s ease-in 1.4s forwards}
.hi.calm *,.hi.calm::before{animation-duration:.01s!important;animation-delay:0s!important}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const root = document.createElement('div'); root.className = 'hi' + (reduced ? ' calm' : '');
  root.innerHTML = '<div class="hi-card"><div class="hi-mono">H</div><div class="hi-flag"><i></i><i></i><i></i></div></div>';
  document.documentElement.append(root);
  const done = () => { root.remove(); style.remove(); };
  root.addEventListener('click', done);
  setTimeout(done, reduced ? 1800 : 2750);
})();
