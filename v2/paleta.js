/* paleta.js: paleta flutuante do quadro */
(function () {
  const el = id => document.getElementById(id);
  const tools = el('tools'), stage = el('stage');
  if (!tools || !stage) return;

  document.head.insertAdjacentHTML('beforeend', `<style>
  #palBtn{position:absolute;right:14px;bottom:14px;z-index:8;width:58px;height:58px;border:0;border-radius:50%;background:#e8cd84;font-size:24px;box-shadow:0 6px 18px #0006}
  #pal{position:absolute;left:10px;right:10px;bottom:10px;z-index:9;max-height:calc(100% - 70px);overflow-y:auto;background:rgba(15,30,61,.96);border:1px solid #e8cd8455;border-radius:28px;padding:14px;transform-origin:bottom right;transform:scale(.1);opacity:0;visibility:hidden;transition:.25s}
  #pal.open{transform:scale(1);opacity:1;visibility:visible}
  #palTop{display:flex;gap:8px;margin-bottom:10px}
  #palTop button{border:0;border-radius:12px;padding:8px 14px;font-size:14px;font-weight:700;background:#243049;color:#fff}
  #palTop #palX{margin-left:auto;background:#e8cd84;color:#0f1e3d}
  #pal #tools{position:static;flex-wrap:wrap;overflow:visible;background:none;padding:0}
  #pal #fmtBar{position:static;flex-wrap:wrap;overflow:visible;background:none;padding:0;margin-top:10px}
  #pal #fmtBar button[data-a^="c"],#pal #fmtBar .sep{display:none}
  </style>`);

  stage.insertAdjacentHTML('beforeend',
    '<button id="palBtn">✏️</button><div id="pal"><div id="palTop">' +
    '<button id="zOut">Zoom −</button><button id="zIn">Zoom +</button><button id="palX">✕</button></div></div>');
  const pal = el('pal'), btn = el('palBtn');
  pal.appendChild(tools);
  if (el('fmtBar')) pal.appendChild(el('fmtBar'));

  const show = open => { pal.classList.toggle('open', open); btn.classList.toggle('hide', open); };
  btn.onclick = () => show(true);
  el('palX').onclick = () => show(false);

  /* o teclado não fecha e os toques voltam a funcionar */
  pal.addEventListener('mousedown', e => e.preventDefault());
  ['touchstart', 'pointerdown'].forEach(ev => pal.addEventListener(ev, e => e.stopPropagation(), true));

  /* cor no texto selecionado */
  el('cols').addEventListener('click', e => {
    const i = [...el('cols').children].indexOf(e.target);
    const a = kb.selectionStart, b = kb.selectionEnd;
    if (i < 0 || !editing || !editing.cs || a === b) return;
    e.stopPropagation();
    for (let k = a; k < b; k++)
      editing.cs[k] = { ...(editing.cs[k] || { b: 0, i: 0, u: 0, h: 0, z: 1 }), c: i ? COLORS[i] : 0 };
    draw(); syncText();
  }, true);

  /* zoom: o aluno mantém o seu até voltar ao normal */
  let own = false;
  const follow = applyView;
  applyView = v => { if (!own) follow(v); };
  const pinchStart = startPinch;
  startPinch = () => { if (!isT) own = true; pinchStart(); };
  function zoom(f) {
    view.s = clamp(view.s * f, 1, MAX_ZOOM);
    if (view.s === 1) { view.tx = 0; view.ty = 0; }
    own = !isT && view.s > 1;
    clampView(); draw(); pushView(true);
  }
  el('zIn').onclick = () => zoom(1.3);
  el('zOut').onclick = () => zoom(1 / 1.3);
  el('exitBtn').addEventListener('click', () => { own = false; show(false); });
    /* mesmo estilo das outras páginas */
  document.head.insertAdjacentHTML('beforeend', `<style>
  .fab,#topic{background:rgba(15,30,61,.92)!important;border:1px solid #e8cd8466!important;color:#e8cd84!important}
  #pal #tools button.on,#pal #fmtBar button.on{background:#e8cd84;color:#0f1e3d}
    #drawer{background:#0f1e3d!important;color:#f6f4ee!important;z-index:45!important}
  #drawer h3{color:#e8cd84!important}
  #drawer .note{color:#b9c3da}
  #drawer .item{background:rgba(255,255,255,.08)}
  #drawer .p{background:#e8cd84;color:#0f1e3d;font-weight:700}
  #drawer .s{background:rgba(255,255,255,.12);color:#f6f4ee}
  </style>`);

  /* fundo à volta do quadro */
  const fill = ctx.fillRect.bind(ctx);
  ctx.fillRect = (x, y, w, h) => {
    if (ctx.fillStyle === '#d9dfeb') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1c3a75'); g.addColorStop(0.5, '#0a1428'); g.addColorStop(1, '#4a3c18');
      ctx.fillStyle = g;
    }
    fill(x, y, w, h);
  };
  draw();
})();
