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
      const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      let month = key(now);
      // Before the last day of the month, show last month's exam if it is still open
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      if (now.getDate() < lastDay) {
        const prev = key(new Date(now.getFullYear(), now.getMonth() - 1, 1));
        const db = F.getFirestore(A.getApp());
        const read = async n => (await F.getDoc(F.doc(db, 'respostasProva', uid + '_' + prev + '_s' + n))).data();
        const s1 = await read(1);
        if (s1 && (!(s1.finishedAt || s1.stopped) || !(await read(2))?.finishedAt)) month = prev;
      }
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
