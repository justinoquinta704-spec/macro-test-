const escHtml = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function performanceChart(tests, exercises, exams = []) {
  const all = [...exercises.map(x => ({ ...x, k: 'e' })), ...exams.map(x => ({ ...x, k: 'm' }))]
    .sort((a, b) => a.when - b.when);
  if (!all.length) return "<p class='muted'>No results yet.</p>";
  const X = i => all.length === 1 ? 170 : 40 + i * 260 / (all.length - 1);
  const Y = p => 180 - p * 1.6;
  const grid = [0, 50, 100].map(v =>
    `<line x1="34" x2="310" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.16)"/>
     <text x="0" y="${Y(v) + 4}" font-size="11" fill="#b9c3da">${v}%</text>`).join('');
  const line = (k, color) => {
    const pts = all.map((r, i) => ({ ...r, x: X(i) })).filter(r => r.k === k);
    if (!pts.length) return '';
    return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts.map(r => r.x + ',' + Y(r.pct)).join(' ')}"/>` +
      pts.map(r => `<circle cx="${r.x}" cy="${Y(r.pct)}" r="4" fill="${color}"/>
        <text x="${r.x}" y="${Y(r.pct) - 8}" font-size="11" text-anchor="middle" fill="${color}">${r.pct}</text>`).join('');
  };
  const avg = a => a.length ? Math.round(a.reduce((s, r) => s + r.pct, 0) / a.length) + '%' : '–';
  return `<svg viewBox="0 0 320 190" style="width:100%">${grid}${line('e', '#f59e0b')}${line('m', '#2fbf71')}</svg>
    <p><b style="color:#f59e0b">● Exercises</b> <span class="muted">average: ${avg(exercises)}</span><br>
    <b style="color:#2fbf71">● Monthly exam</b> <span class="muted">average: ${avg(exams)}</span></p>`;
}

let perfUnsubs = [];
let perfCard = null;
let perfExercises = [];

function stopPerf() {
  perfUnsubs.forEach(u => { try { u(); } catch (e) {} });
  perfUnsubs = [];
}

function ensurePerfCard() {
  if (perfCard && document.body.contains(perfCard)) return perfCard;
  perfCard = document.createElement('div');
  perfCard.className = 'card';
  perfCard.id = 'perfCard';
  perfCard.innerHTML = '<h3>My performance</h3><div id="perfBody"><p class="muted">Loading…</p></div>';
  const certs = document.getElementById('myCerts');
  if (certs && certs.parentElement) certs.parentElement.before(perfCard);
  else {
    const cont = document.querySelector('.container');
    if (cont) cont.appendChild(perfCard);
  }
  return perfCard;
}

function renderPerfChart(examsMap) {
  const body = document.getElementById('perfBody');
  if (!body) return;
  const exams = Object.values(examsMap || {})
    .filter(e => e && e.score !== undefined && !isNaN(Number(e.score)))
    .map(e => ({ when: e.when || 0, pct: Number(e.score) }));
  body.innerHTML = performanceChart([], perfExercises, exams);
}

function ensureTopBox() {
  const who = document.getElementById('who');
  if (!who || !who.parentElement) return null;
  const card = who.parentElement;
  let box = document.getElementById('levelBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'levelBox';
    const msg = document.getElementById('msg');
    if (msg && msg.parentElement === card) card.insertBefore(box, msg);
    else card.appendChild(box);
  }
  return box;
}

function renderTopCard(state) {
  const box = ensureTopBox();
  if (!box) return;

  const m = state.member || {}, a = state.aluno || {};
  const rawLv = m.level || m.nivel || a.level || a.nivel || 'A2';
  const lvLabel = (typeof LEVELS !== 'undefined' && LEVELS[rawLv]) || rawLv;

  const pickNum = (...vals) => {
    for (const v of vals) if (typeof v === 'number' && !isNaN(v)) return v;
    for (const v of vals) if (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v))) return Number(v);
    return null;
  };

  let pct = pickNum(
    m.levelPct, m.levelProgress, m.progress, m.pct, m.percentage, m.completed, m.nivelPct, m.progresso,
    a.levelPct, a.levelProgress, a.progress, a.pct, a.percentage, a.completed, a.nivelPct, a.progresso
  );

  const exams = Object.values(state.exams || {});
  if (pct === null) {
    let fromExam = null;
    exams.forEach(e => {
      const v = pickNum(e.levelPct, e.pct, e.progress, e.percentage, e.completed);
      if (v !== null) fromExam = v;
    });
    if (fromExam !== null) pct = fromExam;
  }
  if (pct === null) {
    const passed = exams.filter(e => Number(e.score) >= 70).length;
    pct = passed * 20;
  }
  pct = Math.max(0, Math.min(100, Math.round(pct)));

  const now = new Date();
  const startM = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const endM = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const monthName = now.toLocaleDateString('en-GB', { month: 'long' });
  const classCount = (state.classes || []).filter(c => {
    const t = Number(c.createdAt || 0);
    return t >= startM && t < endM;
  }).length;

  const r = 36, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  box.innerHTML =
    '<div style="display:flex;align-items:center;gap:18px;margin-top:14px">' +
      '<svg width="92" height="92" viewBox="0 0 92 92" style="flex:none">' +
        '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="8"/>' +
        '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="#e8cd84" stroke-width="8" stroke-linecap="round" ' +
          'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 46 46)"/>' +
        '<text x="46" y="52" text-anchor="middle" fill="#f6f4ee" font-size="18" font-weight="700">' + pct + '%</text>' +
      '</svg>' +
      '<div>' +
        '<div style="font-family:Georgia,\'Noto Serif\',serif;font-size:21px;color:#e8cd84;line-height:1.2">Level ' + escHtml(lvLabel) + '</div>' +
        '<div style="font-size:14px;color:#f6f4ee;margin-top:4px">' + pct + '% completed</div>' +
        '<div style="font-size:14px;color:#b9c3da;margin-top:2px">' + (100 - pct) + '% to finish ' + escHtml(lvLabel) + '</div>' +
      '</div>' +
    '</div>' +
    '<div style="font-size:14px;color:#b9c3da;margin-top:14px">' + classCount + ' class' + (classCount === 1 ? '' : 'es') + ' in ' + escHtml(monthName) + '</div>';
}

async function renderPerformance(uid) {
  stopPerf();
  ensurePerfCard();
  const body = document.getElementById('perfBody');
  if (body) body.innerHTML = '<p class="muted">Loading…</p>';

  const topState = { member: {}, aluno: {}, exams: {}, classes: [], sources: { mine: [], all: [], grp: [] } };

  const mergeClasses = () => {
    const map = new Map();
    ['mine', 'all', 'grp'].forEach(k => (topState.sources[k] || []).forEach(c => map.set(c.id, c)));
    topState.classes = [...map.values()];
  };

  const update = () => {
    renderTopCard(topState);
    renderPerfChart(topState.exams);
  };

  try {
    const { F, db } = await fb();
    const onSnap = (ref, cb) => {
      if (typeof F.onSnapshot === 'function') {
        const un = F.onSnapshot(ref, cb, () => {});
        perfUnsubs.push(un);
        return;
      }
      // fallback caso onSnapshot não exista
      const run = async () => {
        try {
          if (ref && ref.id && ref.path && ref.path.split('/').length % 2 === 0) {
            const s = await F.getDoc(ref);
            cb({ exists: () => s.exists(), data: () => s.data(), docs: s.docs });
          } else {
            const q = await F.getDocs(ref);
            cb(q);
          }
        } catch (e) {}
      };
      run();
      const iv = setInterval(run, 15000);
      perfUnsubs.push(() => clearInterval(iv));
    };

    // 1) Perfil do aluno (nível / progresso inicial)
    onSnap(F.doc(db, 'members', uid), snap => {
      topState.member = (snap && snap.exists && snap.exists()) ? snap.data() : {};
      update();
    });
    onSnap(F.doc(db, 'alunos', uid), snap => {
      topState.aluno = (snap && snap.exists && snap.exists()) ? snap.data() : {};
      update();
    });

    // 2) Provas mensais (últimos 12 meses) em tempo real
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const docId = uid + '_' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const when = new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime();
      onSnap(F.doc(db, 'notasProva', docId), snap => {
        if (snap && snap.exists && snap.exists()) topState.exams[docId] = { when, ...snap.data() };
        else delete topState.exams[docId];
        update();
      });
    }

    // 3) Aulas do aluno (para contar as do mês atual)
    onSnap(F.query(F.collection(db, 'aulas'), F.where('uid', '==', uid)), snap => {
      topState.sources.mine = snap.docs.map(x => ({ id: x.id, ...x.data() }));
      mergeClasses(); update();
    });
    onSnap(F.query(F.collection(db, 'aulas'), F.where('uid', '==', 'all')), snap => {
      topState.sources.all = snap.docs.map(x => ({ id: x.id, ...x.data() }));
      mergeClasses(); update();
    });
    try {
      onSnap(F.query(F.collection(db, 'aulas'), F.where('uids', 'array-contains', uid)), snap => {
        topState.sources.grp = snap.docs.map(x => ({ id: x.id, ...x.data() }));
        mergeClasses(); update();
      });
    } catch (e) {}

    // 4) Exercícios (para o gráfico My performance)
    onSnap(F.query(F.collection(db, 'resultadosExercicios'), F.where('uid', '==', uid)), snap => {
      perfExercises = snap.docs.map(d => ({ when: d.data().createdAt || 0, pct: Number(d.data().score) || 0 }));
      renderPerfChart(topState.exams);
    });

    update();
  } catch (e) {
    if (body) body.innerHTML = '<p class="muted">Could not load performance.</p>';
  }
}
