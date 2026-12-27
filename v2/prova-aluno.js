// Monthly exam card on the Tests page
(function () {
  let lastUid = '';

  async function show(uid) {
    let card = document.getElementById('monthlyCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'monthlyCard';
      card.className = 'card';
      document.getElementById('view-student').prepend(card);
    }
    card.innerHTML = '<h2>Monthly exam</h2><p>Loading…</p>';
    const text = card.querySelector('p');
    try {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
      const [A, F] = await Promise.all([
        import(base + 'firebase-app.js'),
        import(base + 'firebase-firestore.js')
      ]);
      const now = new Date();
      const month = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0');
      const snap = await F.getDoc(
        F.doc(F.getFirestore(A.getApp()), 'provas', uid + '_' + month));
      text.textContent = snap.exists() && snap.data().status === 'approved'
        ? 'Your exam is ready: 2 sessions of 1 hour. The Start button is coming soon.'
        : 'Not available yet.';
    } catch (e) {
      text.textContent = 'Not available yet.';
      console.warn(e.code || e.message);
    }
  }

  setInterval(() => {
    if (typeof S === 'undefined') return;
    const uid = S.session && S.session.role === 'student' ? S.session.uid : '';
    if (uid && uid !== lastUid) show(uid);
    lastUid = uid;
    const card = document.getElementById('monthlyCard');
    if (card) card.classList.toggle('hidden', !!S.active);
  }, 500);
})();
// Start button, rules and microphone test
setInterval(() => {
  const card = document.getElementById('monthlyCard');
  if (!card || card.querySelector('button')) return;
  const text = card.querySelector('p');
  if (!text || !text.textContent.startsWith('Your exam is ready')) return;
  text.textContent = 'Your exam is ready: 2 sessions of 1 hour, on two days in a row.';

  const start = document.createElement('button');
  start.type = 'button';
  start.textContent = 'Start';
  card.append(start);

  start.onclick = () => {
    text.textContent = '';
    const rules = document.createElement('ul');
    [
      'Your voice is recorded during the exam.',
      'You cannot leave a session before you finish.',
      'Your camera checks that you are looking at the screen. Photos are taken only if you look away or seem to copy.',
      'At the third warning, the exam stops.',
      'Session 2 is on the next day.'
    ].forEach(rule => {
      const li = document.createElement('li');
      li.textContent = rule;
      rules.append(li);
    });
    text.after(rules);
    start.textContent = 'Test my microphone';
    start.onclick = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());
        start.textContent = 'Microphone allowed ✅';
        start.disabled = true;
      } catch (e) {
        start.textContent = 'Microphone blocked. Allow it and tap again';
      }
    };
  };
}, 700);
// Exam time choice (once per month)
(function () {
  const HOURS = ['09:00', '14:00', '18:00', '20:00'];
  let lastUid = '';

  async function setup(uid, box) {
    try {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
      const [A, F] = await Promise.all([
        import(base + 'firebase-app.js'),
        import(base + 'firebase-firestore.js')
      ]);
      const now = new Date();
      let y = now.getFullYear(), m = now.getMonth() + 1;
      if (y < 2027) { y = 2027; m = 1; } // first exam: January 2027
      const month = y + '-' + String(m).padStart(2, '0');
      const ref = F.doc(F.getFirestore(A.getApp()), 'horasProva', uid + '_' + month);
      if ((await F.getDoc(ref)).exists()) return;

      const last = new Date(y, m, 0); // last day of the month
      const day = last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
      box.innerHTML = '<h2>Exam time</h2><p></p><select></select> <button type="button">Confirm</button>';
      const text = box.querySelector('p');
      const select = box.querySelector('select');
      const button = box.querySelector('button');
      text.textContent = 'Session 1 is on ' + day + '. Choose your time:';
      HOURS.forEach(h => select.add(new Option(h, h)));

      button.onclick = async () => {
        if (!confirm('Confirm ' + select.value + '? You cannot change it later.')) return;
        button.disabled = true;
        try {
          const hour = Number(select.value.slice(0, 2));
          await F.setDoc(ref, {
            uid,
            month,
            hour: select.value,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            startsAt: new Date(y, m - 1, last.getDate(), hour),
            createdAt: F.serverTimestamp()
          });
          delete box.dataset.ready;
          box.classList.add('hidden');
        } catch (e) {
          button.disabled = false;
          text.textContent = 'Could not save. Try again.';
          console.warn(e.code || e.message);
        }
      };
      box.dataset.ready = '1';
    } catch (e) {
      console.warn(e.code || e.message);
    }
  }

  setInterval(() => {
    if (typeof S === 'undefined') return;
    const uid = S.session && S.session.role === 'student' ? S.session.uid : '';
    const monthly = document.getElementById('monthlyCard');
    let box = document.getElementById('examTimeCard');
    if (uid !== lastUid) {
      if (box) box.remove();
      box = null;
      if (!uid) lastUid = '';
    }
    if (uid && monthly && !box) {
      lastUid = uid;
      box = document.createElement('div');
      box.id = 'examTimeCard';
      box.className = 'card hidden';
      monthly.after(box);
      setup(uid, box);
    }
    if (box) box.classList.toggle('hidden', !box.dataset.ready || !!S.active);
  }, 500);
})();
