// Monthly exam sessions with recording
(function () {
  const URL_G = 'https://script.google.com/macros/s/AKfycbwwsHt2GMvZZJptkEubU4gJnBubrDmS3bK7XiFNl_Nj1EnLMPRORz3KKP21zU_HHlh3/exec';
  const S1 = ['experience', 'explain', 'unexpected', 'listen'];
  const SPOKEN = [...S1, 'problem', 'debate'];
  let running = false;

  const el = (tag, text) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    return e;
  };

  async function tools() {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
    const [A, Auth, F] = await Promise.all(['app', 'auth', 'firestore']
      .map(n => import(base + 'firebase-' + n + '.js')));
    const app = A.getApp();
    return { F, db: F.getFirestore(app), user: Auth.getAuth(app).currentUser };
  }

  function screen() {
    let s = document.getElementById('examScreen');
    if (!s) {
      s = el('div');
      s.id = 'examScreen';
      s.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f0f4f9;overflow:auto;padding:16px';
      document.body.append(s);
    }
    s.textContent = '';
    const card = el('div');
    card.className = 'card';
    s.append(card);
    return card;
  }

  function message(text) {
    const card = screen();
    const b = el('button', 'Close');
    b.onclick = () => document.getElementById('examScreen').remove();
    card.append(el('h2', 'Monthly exam'), el('p', text), b);
  }

  async function open() {
    const { F, db, user } = await tools();
    const now = new Date();
    const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const id = user.uid + '_' + month;
    const exam = (await F.getDoc(F.doc(db, 'provas', id))).data();
    const ref = n => F.doc(db, 'respostasProva', id + '_s' + n);
    const one = (await F.getDoc(ref(1))).data();
    let n = 1, data = one;

    if (one && one.finishedAt) {
      n = 2;
      data = (await F.getDoc(ref(2))).data();
      if (data && data.finishedAt) return message('You have completed this exam.');
      if (!data) {
        const day = t => new Date(t).toDateString();
        if (day(one.finishedAt) === day(Date.now()))
          return message('Session 1 is done. Come back tomorrow for Session 2.');
        if (day(one.finishedAt) !== day(Date.now() - 86400000))
          return message('You missed Session 2. Ask your teacher to reopen it.');
      }
    }

    if (!data || !data.startedAt) {
      if (!confirm('Start Session ' + n + ' now? You have 60 minutes.')) return;
      const first = { uid: user.uid, month, session: n, startedAt: Date.now(), answers: {} };
      await F.setDoc(ref(n), first, { merge: true });
      data = { ...first, ...data, startedAt: first.startedAt };
    }
    data.answers = data.answers || {};
    const items = exam.items.filter(it => S1.includes(it.task) === (n === 1));
    run({ F, user, month, n, data, items, ref: ref(n) });
  }

  function run(x) {
    const { F, user, month, n, data, items, ref } = x;
    const end = data.startedAt + 60 * 60000;
    running = true;
    let stopNow = null;

    const finish = async () => {
      try {
        await F.setDoc(ref, { finishedAt: Date.now() }, { merge: true });
        running = false;
        message('Session ' + n + ' finished.' + (n === 1 ? ' Come back tomorrow for Session 2.' : ''));
      } catch (e) {
        setTimeout(finish, 5000);
      }
    };

    const save = async (it, value) => {
      await F.setDoc(ref, { answers: { [it.n]: value } }, { merge: true });
      data.answers[it.n] = value;
    };

    function question() {
      const left = items.filter(it => !data.answers[it.n]);
      if (!left.length || Date.now() >= end) return finish();
      const it = left[0];
      const card = screen();
      const clock = el('p');
      card.append(el('h3', 'Session ' + n + ' · Question ' +
        (items.length - left.length + 1) + ' of ' + items.length), clock, el('p', it.q));

      const timer = setInterval(() => {
        if (!card.isConnected) return clearInterval(timer);
        const s = Math.max(0, Math.round((end - Date.now()) / 1000));
        clock.textContent = 'Time left: ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        if (s) return;
        clearInterval(timer);
        stopNow ? stopNow() : finish();
      }, 500);

      if (it.task === 'listen') {
        let plays = 0;
        const play = el('button', 'Play audio (2 left)');
        play.onclick = () => {
          speechSynthesis.cancel();
          (it.script.match(/[^.!?]+[.!?]*/g) || [it.script]).forEach(part => {
            const u = new SpeechSynthesisUtterance(part);
            u.lang = 'en-GB';
            u.rate = 0.9;
            speechSynthesis.speak(u);
          });
          play.textContent = 'Play audio (' + (2 - ++plays) + ' left)';
          play.disabled = plays === 2;
        };
        card.append(play);
      }

      if (SPOKEN.includes(it.task)) record(card, it);
      else written(card, it);
    }

    function written(card, it) {
      let value = () => '';
      if (it.options && it.options.length) {
        it.options.forEach(o => {
          const label = el('label');
          label.style.display = 'block';
          const r = el('input');
          r.type = 'radio';
          r.name = 'opt';
          r.value = o;
          r.style.width = 'auto';
          label.append(r, ' ' + o);
          card.append(label);
        });
        value = () => (card.querySelector('input:checked') || {}).value || '';
      } else {
        const t = el('textarea');
        t.rows = 8;
        t.style.width = '100%';
        card.append(t);
        value = () => t.value.trim();
      }
      const b = el('button', 'Save and continue');
      const send = async force => {
        const v = value();
        if (!v && !force) return alert('Answer the question first.');
        b.disabled = true;
        try {
          await save(it, { text: v });
          stopNow = null;
          question();
        } catch (e) {
          b.disabled = false;
          b.textContent = 'Not saved. Tap to try again';
        }
      };
      b.onclick = () => send(false);
      stopNow = () => send(true);
      card.append(b);
    }

    function record(card, it) {
      stopNow = null;
      const b = el('button', 'Start recording');
      card.append(b);

      const upload = async blob => {
        b.disabled = true;
        b.textContent = 'Sending your answer…';
        try {
          const audio = await new Promise((ok, no) => {
            const f = new FileReader();
            f.onload = () => ok(f.result.split(',')[1]);
            f.onerror = no;
            f.readAsDataURL(blob);
          });
          const nome = 'prova-' + user.uid + '-' + month + '-s' + n + '-q' + it.n +
            (blob.type.includes('mp4') ? '.m4a' : '.webm');
          const res = await fetch(URL_G, { method: 'POST', body: JSON.stringify({
            token: await user.getIdToken(), audio, tipo: blob.type.split(';')[0], nome }) });
          const j = await res.json();
          if (!j.ok) throw new Error(j.erro);
          await save(it, { audioId: j.id });
          stopNow = null;
          question();
        } catch (e) {
          b.disabled = false;
          b.textContent = 'Not sent. Tap to try again';
          b.onclick = () => upload(blob);
        }
      };

      b.onclick = async () => {
        try {
          speechSynthesis.cancel();
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const type = ['audio/webm;codecs=opus', 'audio/mp4']
            .find(t => MediaRecorder.isTypeSupported(t));
          const rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 16000 });
          const parts = [];
          rec.ondataavailable = e => parts.push(e.data);
          rec.onstop = () => {
            stream.getTracks().forEach(t => t.stop());
            upload(new Blob(parts, { type: rec.mimeType }));
          };
          rec.start(1000);
          b.textContent = '⏺ Recording… Tap to stop and send';
          stopNow = () => { if (rec.state === 'recording') rec.stop(); };
          b.onclick = stopNow;
        } catch (e) {
          alert('Allow the microphone and try again.');
        }
      };
    }

    question();
  }

  addEventListener('beforeunload', e => {
    if (running) { e.preventDefault(); e.returnValue = ''; }
  });

  setInterval(() => {
    const card = document.getElementById('monthlyCard');
    if (!card || document.getElementById('goExam')) return;
    const mic = [...card.querySelectorAll('button')]
      .find(b => b.textContent.startsWith('Microphone allowed'));
    if (!mic) return;
    const go = el('button', 'Open my session');
    go.id = 'goExam';
    go.onclick = () => open().catch(e => message('Error: ' + (e.code || e.message)));
    card.append(go);
  }, 700);
})();
