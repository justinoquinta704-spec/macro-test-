// Monthly exam card on the home page
(() => {
  const HOURS = ['09:00', '14:00', '18:00', '20:00'];

  const style = document.createElement('style');
  style.textContent = `
  .hp{background:#f6f4ee;color:#0f1e3d;border-radius:24px;padding:18px;margin:16px 0}
  .hp *{box-sizing:border-box}
  .hp-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .hp h2{margin:0!important;color:#0f1e3d!important;font-family:Georgia,serif;font-size:24px}
  .hp-day{color:#56607a;font-size:14px}
  .hp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
  .hp-box{background:#0f1e3d;color:#fff;border-radius:14px;padding:10px 0;text-align:center;font-size:12px}
  .hp-box b{display:block;font:30px Georgia,serif;color:#fff!important}
  .hp-box:last-child,.hp-box:last-child b{color:#e8cd84!important}
  .hp-label{margin:16px 0 8px;font-size:15px}
  .hp button{margin:0!important;width:100%!important;min-width:0;padding:12px 0!important;border:1px solid #0f1e3d!important;border-radius:14px!important;background:transparent!important;color:#0f1e3d!important;font-weight:700;box-shadow:none!important}
  .hp button:active{background:#e8cd84!important}`;
  document.head.append(style);

  const card = document.createElement('div');
  card.className = 'hp';
  card.style.display = 'none';
  const hello = $('hello').parentElement;
  (hello.nextElementSibling || hello).after(card);

  let timer, stop;

  auth.onAuthStateChanged(u => {
    clearInterval(timer);
    if (stop) stop();
    card.style.display = 'none';
    if (!u || (u.email || '').toLowerCase() === TEACHER_EMAIL) return;

    const now = new Date();
    let y = now.getFullYear(), m = now.getMonth() + 1;
    if (y < 2027) { y = 2027; m = 1; } // first exam: January 2027
    const month = y + '-' + String(m).padStart(2, '0');
    const last = new Date(y, m, 0);
    const ref = db.collection('horasProva').doc(u.uid + '_' + month);

    stop = ref.onSnapshot(s => {
      clearInterval(timer);
      const data = s.exists ? s.data() : null;
      const target = data ? data.startsAt.toDate() : last;
      let shown = '';

      const render = () => {
        const pt = lang === 'pt';
        if (shown !== lang) {
          shown = lang;
          const names = pt ? ['dias', 'horas', 'min', 'seg'] : ['days', 'hours', 'min', 'sec'];
          const day = target.toLocaleDateString(pt ? 'pt-PT' : 'en-GB',
            { day: 'numeric', month: 'long' });
          card.innerHTML =
            '<div class="hp-top"><h2>' + (pt ? 'Prova mensal' : 'Monthly exam') + '</h2><span class="hp-day">' +
            day + (data ? ' · ' + data.hour : '') + '</span></div>' +
            '<div class="hp-grid">' +
            names.map(n => '<div class="hp-box"><b></b>' + n + '</div>').join('') +
            '</div>';

          if (!data) {
            const label = document.createElement('div');
            label.className = 'hp-label';
            label.textContent = pt ? 'Escolhe a tua hora' : 'Choose your time';
            const row = document.createElement('div');
            row.className = 'hp-grid';
            row.style.marginTop = '0';
            HOURS.forEach(h => {
              const button = document.createElement('button');
              button.type = 'button';
              button.textContent = h;
              button.onclick = () => {
                if (!confirm((pt ? 'Confirmar ' : 'Confirm ') + h +
                  (pt ? '? Não podes mudar depois.' : '? You cannot change it later.'))) return;
                ref.set({
                  uid: u.uid,
                  month,
                  hour: h,
                  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  startsAt: new Date(y, m - 1, last.getDate(), Number(h.slice(0, 2))),
                  createdAt: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(dbErr);
              };
              row.append(button);
            });
            card.append(label, row);
          }
        }

        const sec = Math.max(0, Math.floor((target - Date.now()) / 1000));
        const values = [Math.floor(sec / 86400), Math.floor(sec % 86400 / 3600),
          Math.floor(sec % 3600 / 60), sec % 60];
        card.querySelectorAll('.hp-box b').forEach((b, i) => {
          b.textContent = i ? String(values[i]).padStart(2, '0') : values[i];
        });
        card.style.display = '';
      };

      render();
      timer = setInterval(render, 1000);
    }, dbErr);
  });
})();
