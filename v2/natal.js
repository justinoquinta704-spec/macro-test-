addEventListener('DOMContentLoaded', () => {
  if (location.pathname.includes('sala')) return; // página do quadro
  const add = css => {
    const e = document.createElement('div');
    e.className = 'natal';
    e.style.cssText = 'position:fixed;pointer-events:none;z-index:9999;' + css;
    return document.body.appendChild(e);
  };
  document.head.insertAdjacentHTML('beforeend', '<style>body{padding-bottom:70px}@media print{.natal{display:none!important}body{padding-bottom:0}}</style>');
  const tree = '<svg xmlns="http://www.w3.org/2000/svg" width="70" height="60"><path d="M35 8L48 26H42L54 42H45L58 54H12L25 42H16L28 26H22Z" fill="#1a7f4b"/><rect x="31" y="54" width="8" height="6" fill="#7a4a21"/><circle cx="35" cy="7" r="4" fill="#f4b400"/><circle cx="30" cy="36" r="3" fill="#d62828"/><circle cx="42" cy="48" r="3" fill="#f4b400"/></svg>';
  add(`left:0;right:0;bottom:0;height:60px;background:url("data:image/svg+xml,${encodeURIComponent(tree)}") repeat-x bottom`);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 40; i++) {
    const s = 4 + (i % 3) * 2;
    const f = add(`top:-12px;left:${(i * 37) % 100}vw;width:${s}px;height:${s}px;border-radius:50%;background:#fff;box-shadow:0 0 4px #4a90e2`);
    f.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(105vh)' }],
      { duration: 10000, delay: -((i * 13) % 40) * 250, iterations: Infinity });
  }
});
