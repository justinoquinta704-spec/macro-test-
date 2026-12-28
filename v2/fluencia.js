(() => {
  // nome, meses mínimos, largura na barra, cor
  const L = [['A1',5,18,'#E24B4A'], ['A2',4,17,'#EF9F27'],
             ['B1',9,33,'#378ADD'], ['B2',9,32,'#639922']];

  const calc = m => {
    let acc = 0, pct = 0;
    const seg = L.map(([n, meses, w, c]) => {
      const d = Math.min(Math.max(m - acc, 0), meses);
      acc += meses;
      pct += w * d / meses;
      return { n, meses, w, c, d, f: d / meses };
    });
    return { seg, pct: Math.round(pct) };
  };

  const card = document.createElement('div');
  card.className = 'card hide';
  $('hello').parentElement.after(card);

  let mine = 0, teacher = false, data = {}, alunos = [];

  function bar() {
    const { seg, pct } = calc(mine);
    const pt = lang === 'pt';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:baseline">' +
      '<h2>Fluency in progress</h2><b style="font-size:24px;color:#143d78">' + pct + '%</b></div>' +
      '<div style="display:flex;gap:2px;height:16px;border-radius:8px;overflow:hidden">' +
      seg.map(s => '<div style="width:' + s.w + '%;background:linear-gradient(90deg,' +
        s.c + ' ' + s.f * 100 + '%,#e3e8f2 ' + s.f * 100 + '%)"></div>').join('') +
      '</div><div style="display:flex;gap:2px;margin-top:6px;font-size:13px;text-align:center">' +
      seg.map(s => '<div style="width:' + s.w + '%">' + s.n + (s.f === 1 ? ' ✓' : '') + '</div>').join('') +
      '</div><div class="meta" style="justify-content:space-between;margin-top:4px">' +
      '<span>' + (pt ? 'Início' : 'Start') + '</span><span>' + (pt ? 'Fluência' : 'Fluency') + '</span></div>' +
      '<div class="note" style="margin-top:8px">' +
      (pt ? 'Falta ' + (100 - pct) + '%' : (100 - pct) + '% to go') + '</div>';
  }

  const label = m => {
    if (m >= 27) return 'B2 ✓ (100%)';
    const s = calc(m).seg.find(x => x.d < x.meses);
    return s.n + ' · ' + s.d + '/' + s.meses + ' (' + calc(m).pct + '%)';
  };

  function list() {
    card.innerHTML = '<h2>Fluency: student levels</h2>';
    alunos.forEach(a => {
      const row = document.createElement('div');
      row.className = 'stu';
      const name = document.createElement('span');
      name.textContent = a.name;
      const sel = document.createElement('select');
      sel.style.cssText = 'flex:1;margin:0';
      for (let i = 0; i <= 27; i++) sel.add(new Option(label(i), i));
      sel.value = data[a.id] || 0;
      sel.onchange = () => db.collection('fluencia').doc(a.id)
        .set({ meses: +sel.value, t: Date.now() }).catch(dbErr);
      row.append(name, sel);
      card.appendChild(row);
    });
  }

  auth.onAuthStateChanged(u => {
    if (!u) return;
    teacher = (u.email || '').toLowerCase() === TEACHER_EMAIL;
    card.classList.remove('hide');

        if (!teacher) {
      let base = 0, provas = 0;
      const show = () => { mine = base + provas; bar(); };
      db.collection('fluencia').doc(u.uid).onSnapshot(s => {
        base = (s.exists && s.data().meses) || 0;
        show();
      }, dbErr);

      const col = db.collection('notasProva');
      col.where('uid', '==', u.uid).get()
        .then(s => s.docs)
        .catch(() => {
          const gets = [], now = new Date();
          for (let d = new Date(2026, 11, 1); d <= now; d.setMonth(d.getMonth() + 1)) {
            const mes = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
            gets.push(col.doc(u.uid + '_' + mes).get());
          }
          return Promise.all(gets);
        })
        .then(docs => {
          provas = docs.filter(d => d.exists && d.data().passed === true).length;
          show();
        })
        .catch(dbErr);
      return;
        }

    db.collection('alunos').onSnapshot(s => {
      alunos = s.docs.map(d => ({ id: d.id, name: d.data().name || d.data().email || '' }))
        .sort((a, b) => a.name.localeCompare(b.name));
      list();
    }, dbErr);
    db.collection('fluencia').onSnapshot(s => {
      data = {};
      s.forEach(d => data[d.id] = d.data().meses);
      list();
    }, dbErr);
  });

  $('lang').addEventListener('click', () => { if (!teacher) bar(); });
    function bar() {
    const { seg, pct } = calc(mine);
    const pt = lang === 'pt';
    const now = seg.find(s => s.f < 1);
    const done = seg.filter(s => s.f === 1).map(s => s.n + ' ✓').join(' · ');
    card.style.cssText = 'background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:none!important;padding:14px';
    card.innerHTML =
      '<style>@keyframes fRing{from{stroke-dashoffset:100}}</style>' +
      '<div style="display:flex;gap:16px;align-items:center">' +
      '<svg viewBox="0 0 120 120" style="width:45%;max-width:170px;flex-shrink:0">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff22" stroke-width="10"/>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#e8cd84" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - pct) + '" transform="rotate(-90 60 60)" style="animation:fRing 2s ease-out"/>' +
      '<text x="60" y="64" text-anchor="middle" fill="#fff" font-size="30" font-family="Georgia">' + pct + '%</text>' +
      '<text x="60" y="82" text-anchor="middle" fill="#b9c3da" font-size="10">' + pct + (pt ? ' de 100' : ' of 100') + '</text></svg>' +
      '<div style="color:#b9c3da;font-size:14px;line-height:1.8">' +
      '<b style="color:#fff!important;font-size:17px">' + (pt ? 'A tua fluência' : 'Your fluency') + '</b><br>' +
      (done ? done + '<br>' : '') +
      (now ? '<b style="color:#e8cd84!important">' + (pt ? 'Agora: ' : 'Now: ') + now.n + '</b><br>' : '') +
      (pt ? 'Faltam ' + (100 - pct) + ' pontos' : (100 - pct) + ' points to go') +
      '</div></div>';
  }
})();
