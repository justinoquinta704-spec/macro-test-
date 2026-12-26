(function () {
  const page = location.pathname.split('/').pop() || 'index.html';
  const tests = location.search.includes('tests=1');
  const preview = location.search.includes('teste2027');
  const big = (page === 'index.html' && !tests) || page === 'home.html';
  const quiet = tests || /^(recibo|sala|certificado|aula)\.html$/.test(page);
  const local = new Date(2027, 0, 1).getTime();
  let offset = preview ? local - 10000 - Date.now() : 0;
  const now = () => Date.now() + offset;
    if (now() >= Date.UTC(2027, 0, 6, 3)) return;

  if (!preview) fetch(location.pathname + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
    .then(r => {
      const d = Date.parse(r.headers.get('date'));
      if (d && Math.abs(d - Date.now()) > 5000) offset = d - Date.now();
    }).catch(() => {});

  const style = document.createElement('style');
  style.textContent = `
  .nybox{margin:12px;padding:20px 10px;border-radius:20px;color:#fff;text-align:center;
    background:linear-gradient(120deg,#050b24,#1b2a7a,#6d1b7b,#0b2a5b);background-size:300% 300%;
    animation:nybg 8s ease infinite;box-shadow:0 0 25px rgba(109,27,123,.6)}
  .nytitle{font-weight:bold;letter-spacing:3px;color:#ffe28a;text-shadow:0 0 12px #facc15}
  .nycards{display:flex;justify-content:center;gap:8px;margin:14px 0}
  .nycard{min-width:62px;padding:10px 4px;border-radius:12px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.35)}
  .nycard b{display:block;font-size:28px;text-shadow:0 0 10px #7dd3fc}
  .nycard span{font-size:11px;opacity:.8}
  .nypop{animation:nypop .5s ease}
  .nyrows{font-size:13px;line-height:1.9;white-space:pre-line}
  .nyveil{position:fixed;left:0;top:0;width:100%;height:100%;z-index:99998;display:flex;align-items:center;justify-content:center;
    background:radial-gradient(circle,rgba(40,20,90,.93),rgba(2,5,20,.96))}
  .nywheel{position:relative;width:88vmin;height:88vmin;animation:nyzoom 1.2s cubic-bezier(.2,1.5,.4,1)}
  .nyring{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:50%;
    background:conic-gradient(#facc15,#ec4899,#8b5cf6,#22d3ee,#22c55e,#facc15);
    animation:nyspin 4s linear infinite;box-shadow:0 0 50px #ec4899}
  .nyin{position:absolute;left:5%;top:5%;width:90%;height:90%;border-radius:50%;background:#070f30;color:#fff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  .nyyear{font-size:23vmin;font-weight:bold;color:#ffe28a;animation:nyglow 1.2s ease-in-out infinite alternate}
  @keyframes nybg{0%,100%{background-position:0 50%}50%{background-position:100% 50%}}
  @keyframes nypop{50%{transform:scale(1.15)}}
  @keyframes nyzoom{from{transform:scale(0) rotate(-180deg)}}
  @keyframes nyspin{to{transform:rotate(360deg)}}
  @keyframes nyglow{from{text-shadow:0 0 8px #facc15;transform:scale(.96)}to{text-shadow:0 0 35px #facc15;transform:scale(1.06)}}
  @media print{.ny{display:none!important}}`;
  document.head.appendChild(style);

  function make(cls, html, tag) {
    const e = document.createElement(tag || 'div');
    e.className = 'ny notranslate ' + cls;
    e.setAttribute('translate', 'no');
    e.innerHTML = html || '';
    return e;
  }

  function parts4(target) {
    const s = Math.max(0, Math.floor((target - now()) / 1000));
    return [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
  }
  function row(flag, target) {
    if (now() >= target) return flag + ': Happy New Year! 🎉';
    const p = parts4(target);
    return flag + ': ' + p[0] + 'd ' + p[1] + 'h ' + p[2] + 'm ' + p[3] + 's';
  }

  let box, nums, rows;
  if (big) {
    box = make('nybox', '<div class="nytitle">✨ COUNTDOWN TO 2027 ✨</div><div class="nycards">' +
      ['DAYS', 'HOURS', 'MIN', 'SEC'].map(n => '<div class="nycard"><b>0</b><span>' + n + '</span></div>').join('') +
      '</div><div class="nyrows"></div>');
    const header = document.querySelector('header');
    if (header) header.after(box); else document.body.prepend(box);
    nums = box.querySelectorAll('.nycard b');
    rows = box.querySelector('.nyrows');
  }

  const canvas = make('', '', 'canvas');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:99999';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  size();
  addEventListener('resize', size);
  let rockets = [], sparks = [];

  function launch() {
    rockets.push({
      x: canvas.width * (0.1 + Math.random() * 0.8), y: canvas.height,
      top: canvas.height * (0.1 + Math.random() * 0.4), hue: Math.random() * 360
    });
  }

  function explode(r) {
    for (let i = 0; i < 70 && sparks.length < 600; i++) {
      const a = Math.random() * Math.PI * 2, v = i % 2 ? 3.5 : 1 + Math.random() * 3;
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 50 + Math.random() * 30, hue: r.hue + (i % 2 ? 0 : 40) });
    }
  }

  function dot(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  (function draw() {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    rockets = rockets.filter(r => {
      r.y -= canvas.height / 70;
      dot(r.x, r.y, 3, 'hsl(' + r.hue + ',100%,60%)');
      if (r.y > r.top) return true;
      explode(r);
      return false;
    });
    sparks = sparks.filter(p => p.life-- > 0);
    sparks.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.06;
      dot(p.x, p.y, 2.4, 'hsla(' + p.hue + ',100%,55%,' + Math.min(1, p.life / 40) + ')');
    });
    requestAnimationFrame(draw);
  })();

  function welcome() {
    try {
      if (!preview && sessionStorage.getItem('ny2027')) return;
      sessionStorage.setItem('ny2027', '1');
    } catch (e) {}
    const veil = make('nyveil', '<div class="nywheel"><div class="nyring"></div><div class="nyin">' +
      '<div style="font-size:8vmin;letter-spacing:4px">WELCOME</div><div class="nyyear">2027</div>' +
      '<div style="font-size:5vmin">The Year of Fluency</div>' +
      '<div style="font-size:3.5vmin;margin-top:14px;opacity:.6">Tap to close</div></div></div>');
    veil.onclick = () => veil.remove();
    document.body.appendChild(veil);
  }

  let started = 0, last = -1;
      function tick() {
    if (now() >= local && now() < local + 86400000 && !started) { started = Date.now(); welcome(); }
    if (!big) return;
    const list = [
      ['🇦🇴 Angola', Date.UTC(2026, 11, 31, 23)],
      ['🇵🇹 Portugal', Date.UTC(2027, 0, 1, 0)],
      ['🇧🇷 Brasil (Brasília)', Date.UTC(2027, 0, 1, 3)]
    ];
    const next = list.find(c => now() < c[1]);
    if (!next) {
      box.innerHTML = '<div class="nytitle" style="font-size:40px">2027</div><div style="font-size:20px">The Year of Fluency</div>';
      return;
    }
    box.querySelector('.nytitle').textContent = '✨ ' + next[0] + ' · COUNTDOWN TO 2027 ✨';
    parts4(next[1]).forEach((v, i) => {
      if (nums[i].textContent === String(v)) return;
      nums[i].textContent = v;
      nums[i].classList.remove('nypop');
      void nums[i].offsetWidth;
      nums[i].classList.add('nypop');
    });
    rows.textContent = list.filter(c => c !== next).map(c => row(c[0], c[1])).join('\n');
  }
  tick();
  setInterval(tick, 1000);

  setInterval(() => {
    if (document.hidden) return;
    const party = started && Date.now() - started < 120000;
    if (!party && quiet) return;
    last++;
    if (party || last % (big ? 4 : 8) === 0) launch();
  }, 350);
})();
(function () {
  const page = location.pathname.split('/').pop() || 'index.html';
  if (location.search.includes('tests=1') || /^(recibo|sala|certificado|aula)\.html$/.test(page)) return;
    if (Date.now() >= Date.UTC(2027, 0, 6, 3)) return;

  const s = document.createElement('style');
  s.textContent = `
  html{background:#050b24!important}
  body{background:transparent!important}
  .nysky{position:fixed;left:0;top:0;width:100%;height:100%;z-index:-1;overflow:hidden;pointer-events:none}
  .nyaurora{position:absolute;left:-50%;top:-50%;width:200%;height:200%;
    background:conic-gradient(#050b24,#1d4ed8,#050b24,#9333ea,#050b24,#db2777,#050b24,#0891b2,#050b24);
    animation:nyturn 18s linear infinite}
  .nystar{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 8px 2px #fde68a;animation:nytwinkle 2s ease-in-out infinite}
  .nybeam{position:absolute;bottom:-10%;width:90px;height:120%;transform-origin:bottom center;
    background:linear-gradient(to top,rgba(255,255,255,.28),transparent);animation:nybeam 6s ease-in-out infinite alternate}
  .nyghost{position:absolute;left:0;width:100%;top:38%;text-align:center;font-size:38vw;font-weight:900;
    color:transparent;-webkit-text-stroke:2px rgba(253,230,138,.35);animation:nyfloat 5s ease-in-out infinite alternate}
  header{background:linear-gradient(90deg,#0b2a5b,#7c3aed,#db2777,#f59e0b,#0891b2,#0b2a5b)!important;
    background-size:400% 100%!important;animation:nyflow 9s linear infinite;box-shadow:0 0 30px rgba(236,72,153,.7)}
  header h1,header p{color:#fff!important;animation:nyshine 2s ease-in-out infinite alternate}
  .card{border:3px solid transparent!important;
    background:linear-gradient(rgba(255,255,255,.93),rgba(255,255,255,.93)) padding-box,
      linear-gradient(90deg,#facc15,#ec4899,#8b5cf6,#22d3ee,#facc15) border-box!important;
    background-size:100% 100%,300% 100%!important;animation:nyborder 4s linear infinite;
    box-shadow:0 0 22px rgba(139,92,246,.55)!important}
  @keyframes nyturn{to{transform:rotate(360deg)}}
  @keyframes nytwinkle{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1.5)}}
  @keyframes nybeam{from{transform:rotate(-35deg)}to{transform:rotate(35deg)}}
  @keyframes nyfloat{from{transform:translateY(-30px) scale(.95)}to{transform:translateY(30px) scale(1.05)}}
  @keyframes nyflow{to{background-position:400% 0}}
  @keyframes nyshine{from{text-shadow:0 0 4px #fff}to{text-shadow:0 0 18px #fde68a,0 0 30px #ec4899}}
  @keyframes nyborder{to{background-position:0 0,300% 0}}
  @media print{.nysky{display:none}html{background:#fff!important}}`;
  document.head.appendChild(s);

  const sky = document.createElement('div');
  sky.className = 'nysky notranslate';
  sky.setAttribute('translate', 'no');
  let html = '<div class="nyaurora"></div><div class="nyghost">2027</div>' +
    '<div class="nybeam" style="left:5%"></div><div class="nybeam" style="right:5%;animation-delay:-3s"></div>';
  for (let i = 0; i < 60; i++) {
    html += '<div class="nystar" style="left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 +
      '%;animation-delay:-' + Math.random() * 2 + 's"></div>';
  }
  sky.innerHTML = html;
  document.body.appendChild(sky);
})();
(function () {
  const preview = location.search.includes('teste2027');
  const meta = new Date(2027, 0, 1).getTime();
  let offset = preview ? meta - 10000 - Date.now() : 0;
  if (Date.now() + offset >= meta) return;
  if (!preview) fetch(location.pathname + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
    .then(r => {
      const d = Date.parse(r.headers.get('date'));
      if (d && Math.abs(d - Date.now()) > 5000) offset = d - Date.now();
    }).catch(() => {});

  const s = document.createElement('style');
  s.textContent = `
  .nyfinal{position:fixed;left:0;top:0;width:100%;height:100%;z-index:99997;display:flex;align-items:center;justify-content:center;
    overflow:hidden;background:radial-gradient(circle,#2a0a4a,#000 75%)}
  .nynum{position:absolute;font-size:55vmin;font-weight:900;color:#fff;text-shadow:0 0 30px #facc15,0 0 80px #ec4899;animation:nyboom .95s ease-out both}
  .nywave{position:absolute;width:40vmin;height:40vmin;border-radius:50%;border:8px solid #22d3ee;box-shadow:0 0 40px #22d3ee;animation:nywave .95s ease-out both}
  .nyshake{animation:nyshake .12s linear infinite}
  .nyflash{position:fixed;left:0;top:0;width:100%;height:100%;z-index:100000;background:#fff;pointer-events:none;animation:nyflash 1.4s ease-out both}
  @keyframes nyboom{0%{transform:scale(3);opacity:0}25%{transform:scale(1);opacity:1}100%{transform:scale(.7);opacity:.2}}
  @keyframes nywave{from{transform:scale(.3);opacity:1}to{transform:scale(3.5);opacity:0}}
  @keyframes nyshake{0%,100%{transform:translate(0,0)}25%{transform:translate(8px,-6px)}75%{transform:translate(-8px,6px)}}
  @keyframes nyflash{from{opacity:1}to{opacity:0}}`;
  document.head.appendChild(s);

  let veil = null, last = 0;
  const timer = setInterval(() => {
    const n = Math.ceil((meta - Date.now() - offset) / 1000);
    if (n > 10 || n === last) return;
    last = n;
    if (n <= 0) {
      clearInterval(timer);
      if (veil) veil.remove();
      const flash = document.createElement('div');
      flash.className = 'nyflash';
      document.body.appendChild(flash);
      setTimeout(() => flash.remove(), 1500);
      return;
    }
    if (!veil) {
      veil = document.createElement('div');
      veil.className = 'nyfinal notranslate';
      veil.setAttribute('translate', 'no');
      document.body.appendChild(veil);
    }
    veil.innerHTML = '<div class="nywave"></div><div class="nynum' + '">' + n + '</div>';
    if (n <= 3) veil.classList.add('nyshake');
  }, 100);
})();
