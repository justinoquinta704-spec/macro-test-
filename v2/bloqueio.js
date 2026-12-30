(function () {
  const PASS = 70, GRACE = 2 * 60 * 60 * 1000;
  const PT = localStorage.getItem('lang') !== 'en';
  const L = PT ? {
    locked: '🔒 Sala bloqueada',
    studyA: 'Estuda <b>',
    studyB: '</b> e acerta pelo menos 70% nos exercícios para abrir a sala.',
    btn: 'Estudar a aula',
    first: 'Estuda a tua última aula primeiro.',
    unlock: 'Desbloquear',
    ok: 'Desbloqueado: ',
    fail: 'Não foi possível desbloquear: '
  } : {
    locked: '🔒 Classroom locked',
    studyA: 'Study <b>',
    studyB: '</b> and score at least 70% in the exercises to open the classroom.',
    btn: 'Study the lesson',
    first: 'Study your last lesson first.',
    unlock: 'Unlock',
    ok: 'Unlocked: ',
    fail: 'Could not unlock: '
  };

  async function pendingLesson() {
    const aulas = db.collection('aulas');
    const [a, g] = await Promise.all([
      aulas.where('uid', '==', user.uid).get(),
      aulas.where('uids', 'array-contains', user.uid).get()
    ]);
    const last = [...a.docs, ...g.docs].map(d => ({ id: d.id, ...d.data() }))
      .filter(c => c.hasDoc && Date.now() - c.createdAt > GRACE)
      .sort((x, y) => y.createdAt - x.createdAt)[0];
    if (!last) return null;
    try {
      const r = await roomsCol().doc('dm_' + user.uid).get();
      if (r.exists && r.data().unlockAt > last.createdAt) return null;
    } catch (e) {}
    const res = await db.collection('resultadosExercicios').where('uid', '==', user.uid).get();
    const passed = res.docs.some(d => d.data().aulaId === last.id && d.data().score >= PASS);
    return passed ? null : last;
  }

  async function isLocked() {
    if (isT) return false;
    try {
      const l = await pendingLesson();
      let card = $('lockCard');
      if (!l) { if (card) card.remove(); return false; }
      if (!card) {
        card = document.createElement('div');
        card.id = 'lockCard';
        card.className = 'card';
        document.querySelector('#lobby .wrap').prepend(card);
      }
      card.innerHTML = '<h2>' + L.locked + '</h2><p>' + L.studyA + esc(l.title) +
        L.studyB + '</p>' +
        '<a class="p" style="display:inline-block;text-decoration:none" href="aula.html?id=' +
        encodeURIComponent(l.id) + '">' + L.btn + '</a>';
      return true;
    } catch (e) { console.warn(e); return false; }
  }

  const enter0 = enterRoom;
  enterRoom = async function (id) {
    if (!pc && await isLocked()) { toast(L.first); return; }
    return enter0(id);
  };
  const call0 = startCall;
  startCall = async function (...args) {
    if (await isLocked()) { toast(L.first); return; }
    return call0(...args);
  };

  const rows0 = studentRows;
  studentRows = function (el, close) {
    rows0(el, close);
    const list = [...students].sort((a, b) => isOnline(b) - isOnline(a));
    el.querySelectorAll('.item').forEach((row, i) => {
      const st = list[i];
      const b = document.createElement('button');
      b.className = 's';
      b.style.marginLeft = '6px';
      b.textContent = L.unlock;
      b.onclick = async () => {
        try {
          await ensureDm(st.uid, st.name);
          await roomsCol().doc('dm_' + st.uid).update({ unlockAt: Date.now() });
          toast(L.ok + (st.name || st.email));
        } catch (e) { toast(L.fail + (e.code || e.message)); }
      };
      row.lastChild.appendChild(b);
    });
  };

  auth.onAuthStateChanged(u => { if (u) setTimeout(isLocked, 800); });
})();
