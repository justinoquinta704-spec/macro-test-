// Monthly exam card on the Tests page
const PA_LANG = (() => {
  const en = localStorage.getItem('lang') === 'en';
  return en ? {
    title: 'Monthly exam',
    loading: 'Loading…',
    ready1: 'Your exam is ready: 2 sessions of 1 hour. The Start button is coming soon.',
    notAvail: 'Not available yet.',
    ready2: 'Your exam is ready: 2 sessions of 1 hour, on two days in a row.',
    readyPrefix: 'Your exam is ready',
    start: 'Start',
    rules: [
      'Your voice is recorded during the exam.',
      'You cannot leave a session before you finish.',
      'Your camera checks that you are looking at the screen. Photos are taken only if you look away or seem to copy.',
      'At the third warning, the exam stops.',
      'Session 2 is on the next day.'
    ],
    testMic: 'Test my microphone',
    micOk: 'Microphone allowed ✅',
    micBlocked: 'Microphone blocked. Allow it and tap again'
  } : {
    title: 'Prova mensal',
    loading: 'A carregar…',
    ready1: 'A tua prova está pronta: 2 sessões de 1 hora. O botão Começar vem em breve.',
    notAvail: 'Ainda não está disponível.',
    ready2: 'A tua prova está pronta: 2 sessões de 1 hora, em dois dias seguidos.',
    readyPrefix: 'A tua prova está pronta',
    start: 'Começar',
    rules: [
      'A tua voz é gravada durante a prova.',
      'Não podes sair de uma sessão antes de terminares.',
      'A tua câmara verifica se estás a olhar para o ecrã. As fotos só são tiradas se olhares para o lado ou pareceres copiar.',
      'À terceira advertência, a prova para.',
      'A sessão 2 é no dia seguinte.'
    ],
    testMic: 'Testar o meu microfone',
    micOk: 'Microfone permitido ✅',
    micBlocked: 'Microfone bloqueado. Permite-o e toca outra vez'
  };
})();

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
    card.innerHTML = '<h2>' + PA_LANG.title + '</h2><p>' + PA_LANG.loading + '</p>';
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
        ? PA_LANG.ready1
        : PA_LANG.notAvail;
    } catch (e) {
      text.textContent = PA_LANG.notAvail;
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
  if (!text || !text.textContent.startsWith(PA_LANG.readyPrefix)) return;
  text.textContent = PA_LANG.ready2;

  const start = document.createElement('button');
  start.type = 'button';
  start.textContent = PA_LANG.start;
  card.append(start);

  start.onclick = () => {
    text.textContent = '';
    const rules = document.createElement('ul');
    PA_LANG.rules.forEach(rule => {
      const li = document.createElement('li');
      li.textContent = rule;
      rules.append(li);
    });
    text.after(rules);
    start.textContent = PA_LANG.testMic;
    start.onclick = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());
        start.textContent = PA_LANG.micOk;
        start.disabled = true;
      } catch (e) {
        start.textContent = PA_LANG.micBlocked;
      }
    };
  };
}, 700);
