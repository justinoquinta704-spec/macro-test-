// Exam time + countdown on the home page
(() => {
  const HOURS = ['09:00', '14:00', '18:00', '20:00'];
  const card = document.createElement('div');
  card.className = 'card hide';
  $('hello').closest('.card').after(card);

  let timer, stop;

  auth.onAuthStateChanged(u => {
    clearInterval(timer);
    if (stop) stop();
    card.classList.add('hide');
    if (!u || (u.email || '').toLowerCase() === TEACHER_EMAIL) return;

    const now = new Date();
    let y = now.getFullYear(), m = now.getMonth() + 1;
    if (y < 2027) { y = 2027; m = 1; } // first exam: January 2027
    const month = y + '-' + String(m).padStart(2, '0');
    const last = new Date(y, m, 0);
    const ref = db.collection('horasProva').doc(u.uid + '_' + month);

    stop = ref.onSnapshot(s => {
      clearInterval(timer);
      let shown = '';

      const render = () => {
        const pt = lang === 'pt';
        const day = d => d.toLocaleDateString(pt ? 'pt-PT' : 'en-GB',
          { day: 'numeric', month: 'long' });

        if (shown !== lang) {
          shown = lang;
          card.innerHTML = '<h2></h2><p></p>';
          card.querySelector('h2').textContent = pt ? 'Prova mensal' : 'Monthly exam';
          if (!s.exists) {
            card.querySelector('p').textContent = pt
              ? 'A Sessão 1 é a ' + day(last) + '. Escolhe a tua hora:'
              : 'Session 1 is on ' + day(last) + '. Choose your time:';
            const select = document.createElement('select');
            HOURS.forEach(h => select.add(new Option(h, h)));
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = pt ? 'Confirmar' : 'Confirm';
            button.onclick = () => {
              if (!confirm((pt ? 'Confirmar ' : 'Confirm ') + select.value +
                (pt ? '? Não podes mudar depois.' : '? You cannot change it later.'))) return;
              button.disabled = true;
              ref.set({
                uid: u.uid,
                month,
                hour: select.value,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                startsAt: new Date(y, m - 1, last.getDate(), Number(select.value.slice(0, 2))),
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
              }).catch(dbErr);
            };
            card.append(select, button);
          }
        }

        if (s.exists) {
          const start = s.data().startsAt.toDate();
          const min = Math.max(0, Math.ceil((start - Date.now()) / 60000));
          const left = Math.floor(min / 1440) + (pt ? ' dias ' : ' days ') +
            Math.floor(min % 1440 / 60) + ' h ' + (min % 60) + ' min';
          card.querySelector('p').textContent =
            day(start) + ', ' + s.data().hour + ' · ' +
            (min ? (pt ? 'faltam ' + left : left + ' to go')
                 : (pt ? 'chegou a hora' : 'it is time'));
        }
        card.classList.remove('hide');
      };

      render();
      timer = setInterval(render, 1000);
    }, dbErr);
  });
})();
