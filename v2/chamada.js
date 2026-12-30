/* School of Communicators: painel de chamadas recolhido num botão de canto + botão do altifalante.
   Carregar em sala.html depois dos outros scripts. */
(function () {
  const bar = document.getElementById('callbar');
  const stage = document.getElementById('stage');
  const rau = document.getElementById('rau');
  const fbBtn = document.getElementById('fbBtn');

  const css = document.createElement('style');
  css.textContent =
    '#callbar.mini{display:none!important}' +
    '#callbar{top:108px;left:10px;transform:none;max-width:calc(100% - 20px)}' +
    '#callFab{position:absolute;top:56px;left:10px;z-index:6;width:44px;height:44px;border:0;border-radius:12px;background:#12805c;color:#fff;font-size:22px}';
  document.head.appendChild(css);

  const fab = document.createElement('button');
  fab.id = 'callFab';
  fab.className = 'hide';
  fab.textContent = '☰';
  fab.setAttribute('aria-label', 'Chamada');
  stage.appendChild(fab);
  fab.onclick = () => bar.classList.toggle('mini');

  const spk = document.createElement('button');
  spk.style.cssText = 'background:#334155;color:#fff';
  spk.textContent = 'Altifalante';
  bar.insertBefore(spk, document.getElementById('endBtn'));

  let inCall = false;
  new MutationObserver(() => {
    const active = !bar.classList.contains('hide');
    if (active && !inCall) { inCall = true; bar.classList.add('mini'); }
    if (!active && inCall) { inCall = false; speakerOn = false; spk.textContent = 'Altifalante'; }
    fab.classList.toggle('hide', !active);
  }).observe(bar, { attributes: true, attributeFilter: ['class'] });

  /* Abrir o painel automaticamente se a chamada falhar, para mostrar o botão alternativo. */
  new MutationObserver(() => {
    if (!fbBtn.classList.contains('hide')) bar.classList.remove('mini');
  }).observe(fbBtn, { attributes: true, attributeFilter: ['class'] });

  let speakerOn = false;
  spk.onclick = async () => {
    try {
      if (!rau.setSinkId) throw new Error('não suportado');
      const outs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput');
      const loud = outs.find(d => /speaker|alto/i.test(d.label));
      if (!loud) throw new Error('nenhum altifalante encontrado');
      const id = speakerOn ? '' : loud.deviceId;
      await rau.setSinkId(id);
      if (gcall && gcall.ac.setSinkId) await gcall.ac.setSinkId(id);
      speakerOn = !speakerOn;
      spk.textContent = speakerOn ? 'Desligar altifalante' : 'Altifalante';
    } catch (e) {
      toast('Este telemóvel não permite alterar o altifalante através da aplicação.');
    }
  };
})();
