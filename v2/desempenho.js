const escHtml = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

const D_LANG = (() => {
  const en = localStorage.getItem('lang') === 'en';
  return en ? {
    locale: 'en-GB',
    title: 'My performance',
    loading: 'Loading…',
    noResults: 'No results yet.',
    exercises: 'Exercises',
    monthly: 'Monthly exam',
    avg: 'average:',
    level: 'Level',
    done: '% done',
    toGo: '% to go',
    classesLabel: n => n === 1 ? '1 class' : n + ' classes',
    inMonth: ' in ',
    cannot: 'Could not load performance.'
  } : {
    locale: 'pt-PT',
    title: 'O meu desempenho',
    loading: 'A carregar…',
    noResults: 'Ainda sem resultados.',
    exercises: 'Exercícios',
    monthly: 'Prova mensal',
    avg: 'média:',
    level: 'Nível',
    done: '% concluído',
    toGo: '% para terminar',
    classesLabel: n => n === 1 ? '1 aula' : n + ' aulas',
    inMonth: ' em ',
    cannot: 'Não foi possível carregar o desempenho.'
  };
})();

const FLUENCY_LEVELS = [
  { n: 'A1', meses: 5, w: 18 },
  { n: 'A2', meses: 4, w: 17 },
  { n: 'B1', meses: 9, w: 33 },
  { n: 'B2', meses: 9, w: 32 }
];

function calcFluency(m) {
  let acc = 0, pct = 0;
  const seg = FLUENCY_LEVELS.map(L => {
    const d = Math.min(Math.max(m - acc, 0), L.meses);
    acc += L.meses;
    pct += L.w * d / L.meses;
    return { n: L.n, meses: L.meses, w: L.w, d, f: d / L.meses };
  });
  return { seg, pct: Math.round(pct) };
}

/* ===== CORES DO GRÁFICO ===== */
const PERF_COLORS = {
  e: '#f59e0b', /* Exercícios — dourado/laranja */
  m: '#38bdf8'  /* Prova mensal — azul */
};

function performanceChart(tests, exercises = [], exams = []) {
  const ex = (exercises || []).filter(r => r && isFinite(r.pct));
  const mx = (exams || []).filter(r => r && isFinite(r.pct));

  const all = [...ex.map(x => ({ ...x, k: 'e' })), ...mx.map(x => ({ ...x, k: 'm' }))]
    .sort((a, b) => (a.when || 0) - (b.when || 0));

  if (!all.length) return "<p class='muted'>" + D_LANG.noResults + "</p>";

  const W = 340, H = 215;
  const left = 44, right = 326, top = 24, bottom = 168;

  const Y = p => bottom - (Math.max(0, Math.min(100, p)) / 100) * (bottom - top);
  const X = i => all.length === 1 ? (left + right) / 2 : left + i * (right - left) / (all.length - 1);

  const grid = [0, 50, 100].map(v =>
    `<line x1="${left}" x2="${right}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.16)"/>` +
    `<text x="${left - 8}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="#b9c3da">${v}%</text>`
  ).join('');

  const xlabels = all.map((r, i) => {
    if (!r.when) return '';
    const d = new Date(r.when);
    if (isNaN(d)) return '';
    const lbl = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    return `<text x="${X(i)}" y="${bottom + 17}" font-size="10" text-anchor="middle" fill="#9fb0c8">${lbl}</text>`;
  }).join('');

  const series = (k, color) => {
    const pts = all.map((r, i) => ({ ...r, x: X(i) })).filter(r => r.k === k);
    if (!pts.length) return '';
    const line = pts.length > 1
      ? `<polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(r => r.x + ',' + Y(r.pct)).join(' ')}"/>`
      : '';
    const dots = pts.map(r =>
      `<circle cx="${r.x}" cy="${Y(r.pct)}" r="4.5" fill="${color}" stroke="#0b162a" stroke-width="1.5"/>` +
      `<text x="${r.x}" y="${Y(r.pct) - 9}" font-size="11" font-weight="700" text-anchor="middle" fill="${color}">${r.pct}</text>`
    ).join('');
    return line + dots;
  };

  const avg = a => a.length ? Math.round(a.reduce((s, r) => s + r.pct, 0) / a.length) + '%' : '–';

  return `
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${grid}${xlabels}${series('e', PERF_COLORS.e)}${series('m', PERF_COLORS.m)}</svg>
  <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${PERF_COLORS.e};box-shadow:0 0 0 3px rgba(245,158,11,.2)"></span>
      <b style="color:${PERF_COLORS.e} !important">${D_LANG.exercises}</b>
      <span class="muted" style="color:#b9c3da !important">${D_LANG.avg} ${avg(ex)}</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${PERF_COLORS.m};box-shadow:0 0 0 3px rgba(56,189,248,.2)"></span>
      <b style="color:${PERF_COLORS.m} !important">${D_LANG.monthly}</b>
      <span class="muted" style="color:#b9c3da !important">${D_LANG.avg} ${avg(mx)}</span>
    </div>
  </div>`;
}

let perfUnsubs = [];
let perfCard = null;
let perfExercises = [];
let topState = { base: 0, exams: {}, classes: { mine: [], all: [], grp: [] } };

function stopPerf() {
  perfUnsubs.forEach(u => { try { u(); } catch (e) {} });
  perfUnsubs = [];
}
function existsOf(s) { return !!(s && (typeof s.exists === 'function' ? s.exists() : s.exists)); }
function listen(F, refOrQuery, cb) {
  if (!F || typeof F.onSnapshot !== 'function') return;
  try {
    const un = F.onSnapshot(refOrQuery, snap => { try { cb(snap); } catch (e) {} }, () => {});
    if (typeof un === 'function') perfUnsubs.push(un);
    else if (un && typeof un.unsubscribe === 'function') perfUnsubs.push(() => un.unsubscribe());
  } catch (e) {}
}

function ensurePerfCard() {
  if (perfCard && document.body.contains(perfCard)) return perfCard;
  perfCard = document.createElement('div');
  perfCard.className = 'card';
  perfCard.id = 'perfCard';
  perfCard.innerHTML = '<h3>' + D_LANG.title + '</h3><div id="perfBody"><p class="muted">' + D_LANG.loading + '</p></div>';
  const certs = document.getElementById('myCerts');
  if (certs && certs.parentElement) certs.parentElement.before(perfCard);
  else {
    const cont = document.querySelector('.container');
    if (cont) cont.appendChild(perfCard);
  }
  return perfCard;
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

function countClassesMonth() {
  const map = new Map();
  ['mine', 'all', 'grp'].forEach(k => (topState.classes[k] || []).forEach(c => map.set(c.id, c)));
  const now = new Date();
  const startM = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const endM = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  let n = 0;
  map.forEach(c => { const t = Number(c.createdAt || 0); if (t >= startM && t < endM) n++; });
  return n;
}

function renderTopCard() {
  const box = ensureTopBox();
  if (!box) return;

  const examsArr = Object.values(topState.exams || {});
  const provas = examsArr.filter(e =>
    e && (e.passed === true || (e.passed === undefined && e.score !== undefined && Number(e.score) >= 70))
  ).length;

  const mine = Number(topState.base || 0) + provas;
  const { seg } = calcFluency(mine);

  const cur = seg.find(s => s.f < 1);
  const level = cur ? cur.n : 'B2';

  const curDone = cur ? cur.d : 0;
  const curTotal = cur ? cur.meses : 0;
  const curLeft = curTotal - curDone;
  const curPct = cur ? Math.round(cur.f * 100) : 100;

  const monthName = new Date().toLocaleDateString(D_LANG.locale, { month: 'long' });
  const classes = countClassesMonth();
  const r = 36, c = 2 * Math.PI * r, off = c * (1 - curPct / 100);

  box.innerHTML =
    '<div style="display:flex;align-items:center;gap:18px;margin-top:14px">' +
      '<svg width="92" height="92" viewBox="0 0 92 92" style="flex:none">' +
        '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="8"/>' +
        '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="#e8cd84" stroke-width="8" stroke-linecap="round" ' +
          'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 46 46)"/>' +
        '<text x="46" y="52" text-anchor="middle" fill="#f6f4ee" font-size="18" font-weight="700">' + curPct + '%</text>' +
      '</svg>' +
      '<div>' +
        '<div style="font-family:Georgia,\'Noto Serif\',serif;font-size:21px;color:#e8cd84">' + D_LANG.level + ' ' + escHtml(level) + '</div>' +
        '<div style="font-size:14px;color:#b9c3da;margin-top:4px">' + curPct + D_LANG.done + ' · ' + (100 - curPct) + D_LANG.toGo + '</div>' +
      '</div>' +
    '</div>' +
    '<div style="font-size:14px;color:#b9c3da;margin-top:10px">' + D_LANG.classesLabel(classes) + D_LANG.inMonth + escHtml(monthName) + '</div>';
}

function renderPerfChart() {
  const body = document.getElementById('perfBody');
  if (!body) return;
  const exams = Object.values(topState.exams || {})
    .filter(e => e && e.score !== undefined && !isNaN(Number(e.score)))
    .map(e => ({ when: e.when || 0, pct: Number(e.score) }));
  body.innerHTML = performanceChart([], perfExercises, exams);
}

function parseExamWhen(id, x) {
  if (x && x.when) return x.when;
  const m = String(id || '').match(/_(\d{4})-(\d{2})$/);
  if (m) return new Date(+m[1], +m[2], 0).getTime();
  return (x && x.createdAt) || 0;
}

async function renderPerformance(uid) {
  stopPerf();
  ensurePerfCard();
  topState = { base: 0, exams: {}, classes: { mine: [], all: [], grp: [] } };
  perfExercises = [];
  const body = document.getElementById('perfBody');
  if (body) body.innerHTML = '<p class="muted">' + D_LANG.loading + '</p>';

  try {
    const { F, db } = await fb();

    listen(F, F.doc(db, 'fluencia', uid), snap => {
      topState.base = (existsOf(snap) && snap.data().meses) || 0;
      renderTopCard();
    });

    try {
      const q = F.query(F.collection(db, 'notasProva'), F.where('uid', '==', uid));
      listen(F, q, snap => {
        (snap.docs || []).forEach(d => {
          const x = d.data() || {};
          topState.exams[d.id] = { id: d.id, when: parseExamWhen(d.id, x), ...x };
        });
        renderTopCard();
        renderPerfChart();
      });
    } catch (e) {}

    const start = new Date(2026, 11, 1);
    const end = new Date();
    end.setMonth(end.getMonth() + 1, 1);
    for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
      const mes = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const docId = uid + '_' + mes;
      const when = new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime();
      listen(F, F.doc(db, 'notasProva', docId), snap => {
        if (existsOf(snap)) {
          const x = snap.data() || {};
          topState.exams[docId] = { id: docId, when: parseExamWhen(docId, x) || when, ...x };
        } else {
          delete topState.exams[docId];
        }
        renderTopCard();
        renderPerfChart();
      });
    }

    const setClasses = (key, docs) => {
      topState.classes[key] = (docs || []).map(d => ({ id: d.id, ...(d.data() || {}) }));
      renderTopCard();
    };
    listen(F, F.query(F.collection(db, 'aulas'), F.where('uid', '==', uid)), s => setClasses('mine', s.docs));
    listen(F, F.query(F.collection(db, 'aulas'), F.where('uid', '==', 'all')), s => setClasses('all', s.docs));
    try {
      listen(F, F.query(F.collection(db, 'aulas'), F.where('uids', 'array-contains', uid)), s => setClasses('grp', s.docs));
    } catch (e) {}

    listen(F, F.query(F.collection(db, 'resultadosExercicios'), F.where('uid', '==', uid)), snap => {
      perfExercises = (snap.docs || []).map(d => {
        const x = d.data() || {};
        return { when: x.createdAt || 0, pct: Number(x.score) || 0 };
      });
      renderPerfChart();
    });

    renderTopCard();
    renderPerfChart();
  } catch (e) {
    if (body) body.innerHTML = '<p class="muted">' + D_LANG.cannot + '</p>';
  }
}
