(function () {
  const page = location.pathname.split('/').pop() || 'index.html';
  const tests = location.search.includes('tests=1');
  const preview = location.search.includes('teste2027');
  const big = (page === 'index.html' && !tests) || page === 'home.html';
  const quiet = tests || /^(recibo|sala|certificado|aula)\.html$/.test(page);
  const local = new Date(2027, 0, 1).getTime();
  let offset = preview ? local - 10000 - Date.now() : 0;
  const now = () => Date.now() + offset;
  if (now() >= new Date(2027, 0, 2).getTime()) return;

  if (!preview) fetch(location.pathname + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
    .then(r => {
      const d = Date.parse(r.headers.get('date'));
      if (d && Math.abs(d - Date.now()) > 5000) offset = d - Date.now();
    }).catch(() => {});

  function make(tag, css) {
    const e = document.createElement(tag);
    e.className = 'ny notranslate';
    e.setAttribute('translate', 'no');
    e.style.cssText = css || '';
    return e;
  }
  const print = document.createElement('style');
  print.textContent = '@media print{.ny{display:none!important}}';
  document.head.appendChild(print);

  function left(target) {
    let s = Math.floor((target - now()) / 1000);
    if (s <= 0) return 'Happy New Year! 🎉';
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600),
      m = Math.floor(s % 3600 / 60);
    return d + 'd ' + h + 'h ' + m + 'm ' + (s % 60) + 's';
  }

  let box, main, others;
  if (big) {
    box = make('div', 'margin:12px;padding:16px;border-radius:14px;background:#0b2a5b;color:#fff;text-align:center');
    const title = make('div');
    title.textContent = 'Countdown to 2027';
    main = make('div', 'font-size:26px;font-weight:bold;margin:8px 0');
    others = make('div', 'font-size:13px;line-height:1.8;white-space:pre-line');
    box.append(title, main, others);
    const header = document.querySelector('header');
    if (header) header.after(box); else document.body.prepend(box);
  }

  const canvas = make('canvas', 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:99999');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  size();
  addEventListener('resize', size);
  let parts = [];

  function burst() {
    const x = Math.random() * canvas.width, y = Math.random() * canvas.height * 0.5;
    const color = 'hsl(' + Math.random() * 360 + ',90%,55%)';
    for (let i = 0; i < 40; i++) {
      const a = Math.PI * 2 * i / 40, v = 1 + Math.random() * 2.5;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60, color });
    }
  }

  (function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter(p => p.life-- > 0);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.03;
      ctx.globalAlpha = p.life / 60;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(draw);
  })();

  function welcome() {
    try {
      if (!preview && sessionStorage.getItem('ny2027')) return;
      sessionStorage.setItem('ny2027', '1');
    } catch (e) {}
    const veil = make('div', 'position:fixed;left:0;top:0;width:100%;height:100%;background:rgba(5,15,40,.85);display:flex;align-items:center;justify-content:center;z-index:99998');
    const circle = make('div', 'width:85vmin;height:85vmin;border-radius:50%;background:#0b2a5b;border:6px solid #facc15;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center');
    circle.innerHTML = '<div style="font-size:8vmin">WELCOME</div><div style="font-size:20vmin;font-weight:bold">2027</div><div style="font-size:5vmin">The Year of Fluency</div><div style="font-size:4vmin;margin-top:12px">Tap to close</div>';
    veil.appendChild(circle);
    veil.onclick = () => veil.remove();
    document.body.appendChild(veil);
  }

  let ticks = 0, shown = false;
  function tick() {
    ticks++;
    const midnight = now() >= local;
    if (midnight && !shown) { shown = true; welcome(); }
    if (big) {
      main.textContent = left(local);
      others.textContent = '🇦🇴 Angola: ' + left(Date.UTC(2026, 11, 31, 23)) +
        '\n🇵🇹 Portugal: ' + left(Date.UTC(2027, 0, 1, 0)) +
        '\n🇧🇷 Brasil (Brasília): ' + left(Date.UTC(2027, 0, 1, 3));
    }
    if (midnight || (!quiet && ticks % 5 === 0)) burst();
  }
  tick();
  setInterval(tick, 1000);
})();
