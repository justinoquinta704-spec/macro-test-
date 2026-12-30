// Monthly exam sessions with recording and attention warnings
(function () {
  const URL_G = 'https://script.google.com/macros/s/AKfycbwwsHt2GMvZZJptkEubU4gJnBubrDmS3bK7XiFNl_Nj1EnLMPRORz3KKP21zU_HHlh3/exec';
  const S1 = ['experience', 'explain', 'unexpected', 'listen'];
  const SPOKEN = [...S1, 'problem', 'debate'];
  const MAX_WARN = 3;
  const MAX_WARN = 3;

  const EN = localStorage.getItem('lang') === 'en';
  const L = EN ? {
    stopped: 'Your exam was stopped after 3 attention warnings. Your answers were sent. Talk to your teacher to explain what happened.',
    title: 'Monthly exam',
    close: 'Close',
    completed: 'You have completed this exam.',
    s1Done: 'Session 1 is done. Come back tomorrow for Session 2.',
    missedS2: 'You missed Session 2. Ask your teacher to reopen it.',
    confirmStart: n => 'Start Session ' + n + ' now? You have 60 minutes. ',
    confirmCont: n => 'Continue Session ' + n + '? ',
    rules: 'Your camera checks if you are looking at the screen. ' +
      'If you look away for 8 seconds you get a warning and a photo is taken and sent to your teacher. ' +
      'The third warning stops the exam.',
    noCamera: 'The camera check could not start. Allow the camera and try again.',
    finished: n => 'Session ' + n + ' finished.' + (n === 1 ? ' Come back tomorrow for Session 2.' : ''),
    warnLast: 'Third warning. The exam is stopping.',
    warnN: n => 'Warning ' + n + ' of 3: look at the screen.',
    heading: (s, qn, tot) => 'Session ' + s + ' · Question ' + qn + ' of ' + tot,
    timeLeft: 'Time left: ',
    playAudio: k => 'Play audio (' + k + ' left)',
    saveCont: 'Save and continue',
    answerFirst: 'Answer the question first.',
    notSaved: 'Not saved. Tap to try again',
    startRec: 'Start recording',
    sending: 'Sending your answer…',
    notSent: e => 'Not sent: ' + e + '. Tap to try again',
    recording: '⏺ Recording… Tap to stop and send',
    allowMic: 'Allow the microphone and try again.',
    error: e => 'Error: ' + e,
    opening: 'Opening session…',
    openSession: 'Open my session',
    micOkPrefix: 'Microphone allowed'
  } : {
    stopped: 'A tua prova foi parada após 3 advertências de atenção. As tuas respostas foram enviadas. Fala com o teu professor para explicar o que aconteceu.',
    title: 'Prova mensal',
    close: 'Fechar',
    completed: 'Já concluíste esta prova.',
    s1Done: 'A sessão 1 está feita. Volta amanhã para a sessão 2.',
    missedS2: 'Falhaste a sessão 2. Pede ao teu professor para a reabrir.',
    confirmStart: n => 'Começar a sessão ' + n + ' agora? Tens 60 minutos. ',
    confirmCont: n => 'Continuar a sessão ' + n + '? ',
    rules: 'A tua câmara verifica se estás a olhar para o ecrã. ' +
      'Se olhares para o lado durante 8 segundos recebes uma advertência e é tirada uma foto enviada ao teu professor. ' +
      'À terceira advertência a prova para.',
    noCamera: 'Não foi possível iniciar a verificação da câmara. Permite o acesso à câmara e tenta outra vez.',
    finished: n => 'Sessão ' + n + ' terminada.' + (n === 1 ? ' Volta amanhã para a sessão 2.' : ''),
    warnLast: 'Terceira advertência. A prova está a parar.',
    warnN: n => 'Advertência ' + n + ' de 3: olha para o ecrã.',
    heading: (s, qn, tot) => 'Sessão ' + s + ' · Pergunta ' + qn + ' de ' + tot,
    timeLeft: 'Tempo restante: ',
    playAudio: k => 'Ouvir áudio (faltam ' + k + ')',
    saveCont: 'Guardar e continuar',
    answerFirst: 'Responde primeiro à pergunta.',
    notSaved: 'Não foi guardado. Toca para tentar outra vez',
    startRec: 'Começar a gravar',
    sending: 'A enviar a tua resposta…',
    notSent: e => 'Não enviado: ' + e + '. Toca para tentar outra vez',
    recording: '⏺ A gravar… Toca para parar e enviar',
    allowMic: 'Permite o acesso ao microfone e tenta outra vez.',
    error: e => 'Erro: ' + e,
    opening: 'A abrir a sessão…',
    openSession: 'Abrir a minha sessão',
    micOkPrefix: 'Microfone permitido'
  };

  let running = false;
  let onWarn = null;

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

  function loadAttention() {
    if (window.ProvaAtencao) return Promise.resolve();
    return new Promise((ok, no) => {
      const s = el('script');
      s.src = 'prova-atencao.js';
      s.onload = ok;
      s.onerror = () => {
        s.remove();
        no(new Error('Attention check did not load'));
      };
      document.body.append(s);
    });
  }

  function banner(text) {
    const d = el('div', text);
    d.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:100000;background:#b91c1c;color:#fff;padding:14px;border-radius:12px;font-weight:700';
    document.body.append(d);
    setTimeout(() => d.remove(), 6000);
  }

  function screen() {
    let s = document.getElementById('examScreen');

    if (!s) {
      s = el('div');
      s.id = 'examScreen';
      s.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 10% 10%,#18366b 0%,transparent 38%),radial-gradient(circle at 90% 90%,#59451b 0%,transparent 35%),#081226;color:#f6f4ee;overflow:auto;padding:24px 18px 110px;box-sizing:border-box';
      document.body.append(s);
    }

    s.textContent = '';

    const card = el('div');
    card.className = 'card';
    card.style.cssText = 'max-width:680px;margin:12px auto;background:rgba(255,255,255,.07);color:#f6f4ee;border:1px solid rgba(255,255,255,.18);border-radius:22px;padding:24px 20px;box-shadow:0 20px 60px #0005;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-sizing:border-box';

    s.append(card);
    return card;
  }

  function message(text) {
    running = false;
    onWarn = null;

    if (window.ProvaAtencao) window.ProvaAtencao.stop();

    const card = screen();
    const b = el('button', L.close);

    b.style.cssText = 'width:100%;padding:16px;background:#e8cd84;color:#0f1e3d;border:0;border-radius:14px;font-size:16px;font-weight:700;margin-top:20px';

    b.onclick = () => document.getElementById('examScreen').remove();

    card.append(el('h2', L.title), el('p', text), b);
  }

  async function open() {
    const { F, db, user } = await tools();
    const now = new Date();

    const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');

    let month = key(now);

    // Before the last day of the month, finish last month's exam if it is still open
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    if (now.getDate() < lastDay) {
      const prev = key(new Date(now.getFullYear(), now.getMonth() - 1, 1));

      const read = async n =>
        (await F.getDoc(F.doc(db, 'respostasProva', user.uid + '_' + prev + '_s' + n))).data();

      const s1 = await read(1);

      if (s1 && (!(s1.finishedAt || s1.stopped) || !(await read(2))?.finishedAt)) {
        month = prev;
      }
    }

    const id = user.uid + '_' + month;
    const exam = (await F.getDoc(F.doc(db, 'provas', id))).data();
    const ref = n => F.doc(db, 'respostasProva', id + '_s' + n);

    const one = (await F.getDoc(ref(1))).data();

    let n = 1;
    let data = one;

    if (one && one.stopped) return message(L.stopped);

    if (one && one.finishedAt) {
      n = 2;
      data = (await F.getDoc(ref(2))).data();

      if (data && data.stopped) return message(L.stopped);
      if (data && data.finishedAt) return message(L.completed);

      if (!data) {
        const day = t => new Date(t).toDateString();

        if (day(one.finishedAt) === day(Date.now())) {
          return message(L.s1Done);
        }

        if (day(one.finishedAt) !== day(Date.now() - 86400000)) {
          return message(L.missedS2);
        }
      }
    }

    const fresh = !data || !data.startedAt;

    if (!confirm((fresh ? L.confirmStart(n) : L.confirmCont(n)) + L.rules)) return;

    // The camera starts first, so a camera problem does not use exam time
    try {
      await loadAttention();
      await window.ProvaAtencao.start(info => onWarn && onWarn(info));
    } catch (e) {
      return message(L.noCamera);
    }

    if (fresh) {
      const first = {
        uid: user.uid,
        month,
        session: n,
        startedAt: Date.now()
      };

      if (!data || !data.answers) first.answers = {};

      await F.setDoc(ref(n), first, { merge: true });

      data = { ...first, ...data, startedAt: first.startedAt };
    }

    data.answers = data.answers || {};

    const items = exam.items.filter(it => S1.includes(it.task) === (n === 1));

    run({ F, user, month, n, data, items, ref: ref(n) });
  }

  async function send64(user, blob, nome) {
    const data = await new Promise((ok, no) => {
      const f = new FileReader();
      f.onload = () => ok(f.result.split(',')[1]);
      f.onerror = no;
      f.readAsDataURL(blob);
    });

    const res = await fetch(URL_G, {
      method: 'POST',
      body: JSON.stringify({
        token: await user.getIdToken(),
        audio: data,
        tipo: blob.type.split(';')[0],
        nome
      })
    });

    const j = await res.json();

    if (!j.ok) throw new Error(j.erro);

    return j.id;
  }

  function run(x) {
    const { F, user, month, n, data, items, ref } = x;

    const end = data.startedAt + 60 * 60000;

    running = true;

    let stopNow = null;
    let count = data.warnings || 0;

    const finish = async () => {
      try {
        await F.setDoc(ref, { finishedAt: Date.now() }, { merge: true });

        message(L.finished(n));
      } catch (e) {
        setTimeout(finish, 5000);
      }
    };

    const save = async (it, value) => {
      await F.setDoc(ref, {
        answers: { [it.n]: value }
      }, { merge: true });

      data.answers[it.n] = value;
    };

    const keep = patch => F.setDoc(ref, patch, { merge: true })
      .catch(() => setTimeout(() => keep(patch), 5000));

    onWarn = async info => {
      count++;

      const number = count;
      const last = number >= MAX_WARN;

      const patch = {
        warnings: number,
        warningTimes: { [number]: info.time }
      };

      if (last) {
        patch.stopped = true;
        data.stopped = true;
      }

      keep(patch);

      banner(last ? L.warnLast : L.warnN(number));

      if (last) {
        window.ProvaAtencao.stop();

        // Send what is already done, including a recording in progress
        if (stopNow) stopNow();
        else question();
      }

      if (info.photo) {
        try {
          const blob = await (await fetch(info.photo)).blob();

          const photoId = await send64(user, blob,
            'prova-' + user.uid + '-' + month + '-s' + n + '-warning' + number + '.jpg');

          keep({ photos: { [number]: photoId } });
        } catch (e) {
          console.warn('Photo not sent', e);
        }
      }
    };

    function question() {
      if (data.stopped) return message(L.stopped);

      const left = items.filter(it => !data.answers[it.n]);

      if (!left.length || Date.now() >= end) return finish();

      const it = left[0];

      stopNow = null;

      const card = screen();

      const questionNumber = items.length - left.length + 1;

      const heading = el('h3', L.heading(n, questionNumber, items.length));

      heading.style.cssText = 'font-family:Georgia,serif;font-size:21px;font-weight:400;color:#e8cd84;margin:8px 0 18px';

      const clock = el('p');

      clock.style.cssText = 'color:#e8cd84;font-size:18px;font-weight:700;margin:12px 0';

      const progress = el('div');

      progress.style.cssText = 'height:6px;background:rgba(255,255,255,.12);border-radius:20px;overflow:hidden;margin:16px 0 24px';

      const fill = el('div');

      fill.style.cssText = 'height:100%;width:' +
        (questionNumber / items.length * 100) +
        '%;background:#e8cd84;border-radius:20px';

      progress.append(fill);

      const questionText = el('p', it.q);

      questionText.style.cssText = 'font-size:18px;line-height:1.6;color:#f6f4ee;margin:20px 0';

      card.append(heading, clock, progress, questionText);

      const timer = setInterval(() => {
        if (!card.isConnected) return clearInterval(timer);

        const s = Math.max(0, Math.round((end - Date.now()) / 1000));

        clock.textContent = L.timeLeft +
          Math.floor(s / 60) + ':' +
          String(s % 60).padStart(2, '0');

        if (s) return;

        clearInterval(timer);

        stopNow ? stopNow() : finish();
      }, 500);

      if (it.task === 'listen') {
        let plays = 0;

        const play = el('button', L.playAudio(2));

        play.style.cssText = 'width:100%;padding:16px;background:rgba(255,255,255,.12);color:#e8cd84;border:1px solid #e8cd8455;border-radius:14px;font-size:16px;font-weight:600;margin:12px 0;cursor:pointer';

        play.onclick = () => {
          speechSynthesis.cancel();

          (it.script.match(/[^.!?]+[.!?]*/g) || [it.script]).forEach(part => {
            const u = new SpeechSynthesisUtterance(part);
            u.lang = 'en-GB';
            u.rate = 0.9;
            speechSynthesis.speak(u);
          });

          play.textContent = L.playAudio(2 - ++plays);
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

          label.style.cssText = 'display:flex;align-items:center;gap:14px;padding:16px;margin:12px 0;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.18);border-radius:16px;color:#f6f4ee;font-size:16px;line-height:1.5;cursor:pointer';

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

        t.style.cssText = 'width:100%;padding:16px;background:rgba(255,255,255,.07);color:#f6f4ee;border:1px solid rgba(255,255,255,.18);border-radius:16px;font-size:16px;line-height:1.6;box-sizing:border-box;outline:none';

        t.rows = 8;

        card.append(t);

        value = () => t.value.trim();
      }

      const b = el('button', L.saveCont);

      b.style.cssText = 'display:block;width:100%;padding:17px;background:#e8cd84;color:#0f1e3d;border:0;border-radius:14px;font-size:16px;font-weight:700;margin:22px 0;cursor:pointer';

      const send = async force => {
        const v = value();

        if (!v && !force) return alert(L.answerFirst);

        b.disabled = true;

        try {
          await save(it, { text: v });
          stopNow = null;
          question();
        } catch (e) {
          b.disabled = false;
          b.textContent = L.notSaved;
        }
      };

      b.onclick = () => send(false);

      stopNow = () => send(true);

      card.append(b);
    }

    function record(card, it) {
      const b = el('button', L.startRec);

      b.style.cssText = 'display:block;width:100%;padding:20px;background:#e8cd84;color:#0f1e3d;border:0;border-radius:16px;font-size:18px;font-weight:700;cursor:pointer;margin:20px 0';

      card.append(b);

      const upload = async blob => {
        b.disabled = true;
        b.textContent = L.sending;

        try {
          const audioId = await send64(user, blob,
            'prova-' + user.uid + '-' + month + '-s' + n + '-q' + it.n +
            (blob.type.includes('mp4') ? '.m4a' : '.webm'));

          await save(it, { audioId });

          stopNow = null;
          question();
        } catch (e) {
          b.disabled = false;
          b.textContent = L.notSent(e.code || e.message);
          b.onclick = () => upload(blob);
        }
      };

      b.onclick = async () => {
        try {
          speechSynthesis.cancel();

          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

          if (data.stopped) {
            return stream.getTracks().forEach(t => t.stop());
          }

          const type = ['audio/webm;codecs=opus', 'audio/mp4']
            .find(t => MediaRecorder.isTypeSupported(t));

          const rec = new MediaRecorder(stream, {
            mimeType: type,
            audioBitsPerSecond: 16000
          });

          const parts = [];

          rec.ondataavailable = e => parts.push(e.data);

          rec.onstop = () => {
            stream.getTracks().forEach(t => t.stop());
            upload(new Blob(parts, { type: rec.mimeType }));
          };

          rec.start(1000);

          b.textContent = L.recording;

          stopNow = () => {
            if (rec.state === 'recording') rec.stop();
          };

          b.onclick = stopNow;
        } catch (e) {
          alert(L.allowMic);
        }
      };
    }

    question();
  }

  addEventListener('beforeunload', e => {
    if (running) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  setInterval(() => {
    const card = document.getElementById('monthlyCard');

    if (!card || document.getElementById('goExam')) return;

    const mic = [...card.querySelectorAll('button')]
      .find(b => b.textContent.startsWith(L.micOkPrefix));

    if (!mic) return;

    const go = el('button', L.openSession);

    go.id = 'goExam';

    go.type = 'button';

    go.style.cssText = 'display:block;width:100%;padding:18px;margin:16px 0 4px;background:#e8cd84;color:#0f1e3d;border:0;border-radius:16px;font-size:17px;font-weight:700;cursor:pointer;box-shadow:0 8px 24px #0003';

    go.onclick = () => {
      go.disabled = true;
      go.textContent = L.opening;

      open()
        .catch(e => message(L.error(e.code || e.message)))
        .finally(() => {
          if (go.isConnected) {
            go.disabled = false;
            go.textContent = L.openSession;
          }
        });
    };

    card.append(go);
  }, 700);
})();
