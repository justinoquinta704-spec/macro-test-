(() => {
const css = `
body{background:#081226;color:#f6f4ee;font-family:system-ui,sans-serif;padding-bottom:calc(92px + env(safe-area-inset-bottom))}
body::before,body::after{content:"";position:fixed;z-index:-1;width:260px;height:260px;border-radius:50%;filter:blur(70px);pointer-events:none;animation:vDrift 14s ease-in-out infinite alternate}
body::before{background:#1f4fa8;left:-80px;top:80px}
body::after{background:#8a6a1c;right:-90px;bottom:120px;animation-delay:-6s}
@keyframes vDrift{to{transform:translate(70px,100px) scale(1.3)}}

header{background:transparent!important;border:0!important;box-shadow:none!important;text-align:left!important;max-width:720px;margin:auto;padding:18px 20px 4px!important}
header h1{font-size:0!important;margin:0;text-shadow:none!important}
header h1::after{content:"SCHOOL OF COMMUNICATORS";white-space:nowrap;font-size:11px;letter-spacing:3px;font-weight:400;color:#e8cd84}
header p,#homeLink{display:none!important}

.card{background:#f6f4ee;color:#0f1e3d;border-radius:24px;padding:18px;animation:vUp .8s backwards}
@keyframes vUp{from{opacity:0;transform:translateY(30px)}}
h2,h3,.hello{font-family:Georgia,serif;font-weight:400}
h2,h3{color:#f6f4ee}
.card h2,.card h3,.hello{color:#0f1e3d}
.hello{font-size:27px}

#vBrand{max-width:720px;margin:auto;padding:18px 20px 4px;font-size:11px;letter-spacing:3px;color:#e8cd84}

button.p{background:#0f1e3d;border-radius:12px}
a.btn{background:#e8cd84;color:#0f1e3d;font-weight:700;border-radius:12px}
.btns a[href^="index.html"],.btns a[href="perfil.html"],.btns a[href="sala.html"]{display:none}

footer{color:#b9c3da!important}

/* MONTHLY EXAM - DARK GLASS CARD */
#monthlyCard{
  background:rgba(255,255,255,.075)!important;
  color:#f6f4ee!important;
  border:1px solid rgba(255,255,255,.18)!important;
  border-radius:24px!important;
  padding:24px 20px!important;
  margin:18px 0 22px!important;
  box-shadow:0 20px 60px #0005,inset 0 1px 0 rgba(255,255,255,.08)!important;
  backdrop-filter:blur(18px)!important;
  -webkit-backdrop-filter:blur(18px)!important;
  animation:vUp .8s backwards;
}

#monthlyCard h2{
  color:#e8cd84!important;
  font-family:Georgia,serif!important;
  font-size:29px!important;
  font-weight:400!important;
  margin:0 0 22px!important;
}

#monthlyCard p{
  color:#f6f4ee!important;
  font-size:17px!important;
  line-height:1.65!important;
  margin:12px 0 20px!important;
}

#monthlyCard button{
  display:block;
  width:100%;
  min-height:58px;
  padding:16px 20px!important;
  margin:16px 0 0!important;
  background:#e8cd84!important;
  color:#0f1e3d!important;
  border:0!important;
  border-radius:14px!important;
  font-size:17px!important;
  font-weight:700!important;
  box-shadow:0 5px 18px #0002!important;
  cursor:pointer;
  transition:transform .2s,opacity .2s;
}

#monthlyCard button:active{
  transform:scale(.98);
}

#monthlyCard button:disabled{
  opacity:.65;
  cursor:not-allowed;
}

#monthlyCard ul{
  color:#f6f4ee!important;
  padding-left:22px;
  line-height:1.7;
}

#monthlyCard li{
  margin-bottom:12px;
}

/* REMOVE OLD STUDENT RESULT AND LOGOUT */
#studentResult{
  display:none!important;
}

#view-student > button[data-action="logout"]{
  display:none!important;
}

/* BOTTOM NAVIGATION */
#vNav{
  position:fixed;
  left:0;
  right:0;
  bottom:0;
  z-index:90;
  display:grid;
  grid-template-columns:repeat(4,1fr);
  align-items:center;
  background:#0f1e3d;
  border-top:1px solid #e8cd8455;
  padding:10px 6px calc(12px + env(safe-area-inset-bottom));
}

#vNav a{
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  justify-self:center;
  gap:4px;
  min-width:56px;
  height:56px;
  padding:0 6px;
  border-radius:19px;
  color:#e8cd84;
  text-decoration:none;
  font-size:12px;
}

#vNav a.on{
  background:#e8cd84;
  color:#0f1e3d;
  font-weight:700;
  animation:vFloat 3s ease-in-out infinite alternate;
}

@keyframes vFloat{
  to{transform:translateY(-5px)}
}

@media(prefers-reduced-motion:reduce){
  body::before,body::after,.card,#vNav a{
    animation:none!important
  }
}
`;

document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');

if(!document.querySelector('header')){
  document.body.insertAdjacentHTML(
    'afterbegin',
    '<div id="vBrand">SCHOOL OF COMMUNICATORS</div>'
  );
}

const icon = d =>
'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';

const nav = document.createElement('nav');
nav.id='vNav';
nav.className='notranslate';
nav.setAttribute('translate','no');
document.body.appendChild(nav);

const page=location.pathname.split('/').pop();

const current=[
  'index.html',
  'prova.html',
  'resultados.html'
].includes(page)?1:
page==='sala.html'?2:
page==='perfil.html'?3:0;

/* Nomes do menu: usa a tradução da página; se faltar,
   usa o último nome traduzido ou o português */
const PT={home:'Início',tests:'Testes',classroom:'Sala',profile:'Perfil'};

function label(k){
  const v=typeof t==='function'?t(k):null;
  if(v&&v!==k){
    try{localStorage.setItem('vNav_'+k,v)}catch(e){}
    return v;
  }
  try{return localStorage.getItem('vNav_'+k)||PT[k]}catch(e){return PT[k]}
}

function draw(){
  nav.innerHTML=
    '<a href="home.html">'+
    icon('M3 11 12 3l9 8M5 9.5V21h14V9.5M8.5 11.5h7v5H12l-2.5 2v-2h-1z')+
    label('home')+
    '</a>'+

    '<a href="index.html?tests=1">'+
    icon('M8 4H5v17h14V4h-3M8 2.5h8V6H8zM8.5 13.5l2.5 2.5 4.5-5')+
    label('tests')+
    '</a>'+

    '<a href="sala.html">'+
    icon('M3 4h18v12H3zM12 16v4M7 21h10M9.5 13c0-3 5-3 5 0')+
    label('classroom')+
    '</a>'+

    '<a href="perfil.html">'+
    icon('M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4 21c0-4.5 4-6.5 8-6.5s8 2 8 6.5')+
    label('profile')+
    '</a>';

  nav.children[current].classList.add('on');
}

draw();

document.getElementById('lang')?.addEventListener('click',draw);

const f=document.querySelector('footer');

if(f){
  f.innerHTML=
    '© '+new Date().getFullYear()+
    ' School of Communicators · '+
    '<a href="about.html" style="color:#e8cd84">About</a>';
}

nav.setAttribute('translate','no');

document.head.insertAdjacentHTML('beforeend','<style>'+
'@media(min-width:900px){'+
'#vNav{left:50%;right:auto;transform:translateX(-50%);width:720px;border-radius:24px 24px 0 0}'+
'body:has(#myCerts) #vNav{width:min(1100px,96vw)}'+
'.container:has(#myCerts){display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start;max-width:1100px!important;margin:auto}'+
'#perfBody svg{max-width:520px;display:block;margin:auto}'+
'}</style>');
if(page==='home.html'){
  const hideOut=()=>{
    const h=document.getElementById('hello');
    if(!h||h.textContent.includes('justinoquinta704'))return;
    document.querySelectorAll('button,a').forEach(b=>{
      if(/^(sair|log ?out)$/i.test(b.textContent.trim()))
        b.style.setProperty('display','none','important');
    });
  };
  hideOut();
  new MutationObserver(hideOut).observe(document.body,{childList:true,subtree:true,characterData:true});
}
})();
