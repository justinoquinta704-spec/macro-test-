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
  .nybox{margin:12px 0 0;padding:10px;border-radius:14px;border:1px solid #e8cd85;background:rgba(75,30,90,.75);color:#fff;text-align:center}
  .nybox small{display:block;font-size:11px;letter-spacing:2px;color:#e8cd85;text-transform:uppercase}
  .nybox b{display:block;margin-top:4px;font:26px Georgia,serif}
  .nyveil{position:fixed;left:0;top:0;width:100%;height:100%;z-index:99998;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(5,11,36,.96);color:#fff;text-align:center}
  .nyyear{font-size:23vmin;font-weight:bold;color:#ffe28a}
  @media print{.ny{display:none!important}}`;
  document.head.appendChild(style);

  function make(cls, html, tag) {
    const e = document.createElement(tag || 'div');
    e.className = 'ny notranslate ' + cls;
    e.setAttribute('translate', 'no');
    e.innerHTML = html || '';
    return e;
  }

  let box;
  if (big) {
    box = make('nybox', '<small></small><b></b>');
    const grp = document.getElementById('grp');
    const header = document.querySelector('header');
    if (grp) grp.after(box);
    else if (header) header.after(box);
    else document.body.prepend(box);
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
    const veil = make('nyveil', '<div style="font-size:8vmin;letter-spacing:4px">WELCOME</div>' +
      '<div class="nyyear">2027</div><div style="font-size:5vmin">The Year of Fluency</div>' +
      '<div style="font-size:3.5vmin;margin-top:14px;opacity:.6">Tap to close</div>');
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
      ['🇧🇷 Brasil', Date.UTC(2027, 0, 1, 3)]
    ];
    const title = box.querySelector('small');
    const time = box.querySelector('b');
    if (list.every(c => now() >= c[1])) {
      title.textContent = '2027';
      time.textContent = 'The Year of Fluency';
      return;
    }
    const c = list[Math.floor(now() / 30000) % list.length];
    const s = Math.max(0, Math.floor((c[1] - now()) / 1000));
    title.textContent = c[0] + ' · Countdown to 2027';
    time.textContent = s === 0 ? 'Happy New Year! 🎉' :
      Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h ' +
      Math.floor(s % 3600 / 60) + 'm ' + (s % 60) + 's';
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
  const preview = location.search.includes('teste2027');
  const meta = new Date(2027, 0, 1).getTime();
  const offset = preview ? meta - 10000 - Date.now() : 0;
  if (Date.now() + offset >= meta) return;
  let veil = null, last = 0;
  const timer = setInterval(() => {
    const n = Math.ceil((meta - Date.now() - offset) / 1000);
    if (n > 10 || n === last) return;
    last = n;
    if (n <= 0) {
      clearInterval(timer);
      if (veil) veil.remove();
      return;
    }
    if (!veil) {
      veil = document.createElement('div');
      veil.className = 'nyveil notranslate';
      veil.setAttribute('translate', 'no');
      document.body.appendChild(veil);
    }
        veil.innerHTML = '<div class="nyyear">' + n + '</div>';
  }, 100);
})();
