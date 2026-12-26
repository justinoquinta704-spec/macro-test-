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
