(function () {
  const SITE_KEY = '6Lew5U0uAAAAAD7jKBPlV7uOQT30MaQv33aq9J8c';
  const MODEL = 'gemini-3.5-flash-lite';
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
  let ai = null;

  const box = document.createElement('div');
  box.style.cssText = 'padding:0 12px 40px;max-width:720px;margin:0 auto';
  const css = 'display:block;width:100%;padding:12px;margin:8px 0;border:0;border-radius:10px;font-size:16px;text-align:left;';

  function el(tag, text, style) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (style) e.style.cssText = style;
    return e;
  }

  const start = el('button', "I've finished reviewing", css + 'background:#2563eb;color:#fff;text-align:center');
  const area = el('div');
  box.append(start, area);
  document.body.appendChild(box);

  async function getAIModel() {
    if (ai) return ai;
    const A = await import(SDK + 'firebase-app.js');
    const C = await import(SDK + 'firebase-app-check.js');
    const G = await import(SDK + 'firebase-ai.js');
    const app = A.initializeApp(FIREBASE_CONFIG, 'exercises');
    C.initializeAppCheck(app, {
      provider: new C.ReCaptchaEnterpriseProvider(SITE_KEY),
      isTokenAutoRefreshEnabled: true
    });
    ai = G.getGenerativeModel(G.getAI(app, { backend: new G.GoogleAIBackend() }), {
      model: MODEL,
      generationConfig: { responseMimeType: 'application/json' }
    });
    return ai;
  }

  async function smallImage(src) {
    const im = new Image();
    im.src = src;
    await im.decode();
    const k = Math.min(1, 1100 / im.naturalWidth);
    const c = document.createElement('canvas');
    c.width = im.naturalWidth * k;
    c.height = im.naturalHeight * k;
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return { inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.75).split(',')[1] } };
  }

  start.onclick = async () => {
    if (!CLS || !CLS.hasDoc || imgs.length < CLS.pages) {
      area.textContent = 'Please wait until the lesson has fully loaded.';
      return;
    }
    start.disabled = true;
    area.textContent = 'Creating your exercises…';
    try {
      const model = await getAIModel();
      const pages = await Promise.all(imgs.slice(0, 20).map(p => smallImage(p.img)));
      const prompt = 'You are an English teacher. Using ONLY the lesson in these pages (topic: ' + CLS.title +
        '), write 5 multiple-choice questions in simple English. Each has 4 options and only one correct. ' +
        'The explanation gives the grammar rule and when to use it. Vary the position of the correct answer. ' +
        'Return JSON: {"questions":[{"q":"","options":["","","",""],"answer":0,"explanation":""}]}';
      const res = await model.generateContent([prompt, ...pages]);
      show(JSON.parse(res.response.text()).questions);
    } catch (e) {
      area.textContent = 'Could not create the exercises: ' + e.message;
      start.disabled = false;
    }
  };

  function show(questions) {
    area.textContent = '';
    const chosen = [];
    questions.forEach((item, i) => {
      area.appendChild(el('h3', (i + 1) + '. ' + item.q));
      const buttons = item.options.map((option, j) => {
        const b = el('button', option, css + 'background:#fff;color:#0b2a5b');
        b.onclick = () => {
          chosen[i] = j;
          buttons.forEach(x => x.style.background = '#fff');
          b.style.background = '#bfdbfe';
        };
        area.appendChild(b);
        return b;
      });
      item.buttons = buttons;
      item.note = el('p');
      area.appendChild(item.note);
    });

    const send = el('button', 'Check my answers', css + 'background:#143d78;color:#fff;text-align:center');
    area.appendChild(send);
        const lesson = [document.getElementById('pages'), document.getElementById('pdf')];
    const hideLesson = h => lesson.forEach(x => x.style.display = h ? 'none' : '');
    hideLesson(true);
    window.scrollTo(0, 0);
    send.addEventListener('click', () => {
      if (questions.every((q, i) => chosen[i] !== undefined)) hideLesson(false);
    });
    send.onclick = async () => {
      if (questions.some((q, i) => chosen[i] === undefined)) {
        alert('Please answer all the questions.');
        return;
      }
      send.remove();
      let right = 0;
      questions.forEach((q, i) => {
        if (chosen[i] === q.answer) right++;
        q.buttons.forEach(b => b.disabled = true);
        q.buttons[chosen[i]].style.background = '#fecaca';
        q.buttons[q.answer].style.background = '#bbf7d0';
        q.note.textContent = q.explanation;
      });
      const score = Math.round(right / questions.length * 100);
      const message = score >= 80 ? 'Congratulations! Excellent work.'
        : score >= 50 ? 'Good job! Review your mistakes and try again.'
        : "Don't give up. Read the lesson once more. You can do it!";
      area.appendChild(el('h2', score + '% — ' + message));

      const status = el('p', 'Saving your result…');
      area.appendChild(status);
      try {
        await db.collection('resultadosExercicios').add({
          uid: auth.currentUser.uid,
          name: auth.currentUser.displayName || auth.currentUser.email,
          aulaId: new URLSearchParams(location.search).get('id'),
          title: CLS.title,
          score: score,
          createdAt: Date.now()
        });
        status.textContent = 'Result saved.';
      } catch (e) {
        status.textContent = 'Result not saved: ' + e.code;
      }
      start.textContent = 'New exercises';
      start.disabled = false;
    };
  }
})();
