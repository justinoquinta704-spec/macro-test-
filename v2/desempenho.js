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
    return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts.map(r => r.x + ',' + Y(r.pct)).join(' ')}"/>` +
      pts.map(r => `<circle cx="${r.x}" cy="${Y(r.pct)}" r="4" fill="${color}"/>
        <text x="${r.x}" y="${Y(r.pct) - 8}" font-size="11" text-anchor="middle" fill="${color}">${r.pct}</text>`).join('');
  };
  const avg = a => a.length ? Math.round(a.reduce((s, r) => s + r.pct, 0) / a.length) + '%' : '–';
  return `<svg viewBox="0 0 320 190" style="width:100%">${grid}${line('e', '#f59e0b')}${line('m', '#2fbf71')}</svg>
    <p><b style="color:#f59e0b">● Exercises</b> average: ${avg(exercises)}<br>
    <b style="color:#2fbf71">● Monthly exam</b> average: ${avg(exams)}</p>`;
}

async function renderTopLevel(uid, db, F, exams) {
  const who = document.getElementById('who');
  if (!who || !who.parentElement) return;
  const card = who.parentElement;
  let old = document.getElementById('levelBox');
  if (old) old.remove();

  let level = 'A2';
  let pct = null;

  try {
    const mSnap = await F.getDoc(F.doc(db, 'members', uid)).catch(() => null);
    if (mSnap && mSnap.exists && mSnap.exists()) {
      const m = mSnap.data();
      level = m.level || m.nivel || level;
      if (typeof m.levelPct === 'number') pct = m.levelPct;
      else if (typeof m.levelProgress === 'number') pct = m.levelProgress;
      else if (typeof m.progress === 'number') pct = m.progress;
      else if (typeof m.pct === 'number') pct = m.pct;
    }
  } catch (e) {}

  try {
    const aSnap = await F.getDoc(F.doc(db, 'alunos', uid)).catch(() => null);
    if (aSnap && aSnap.exists && aSnap.exists()) {
      const a = aSnap.data();
      level = a.level || a.nivel || level;
      if (pct === null) {
        if (typeof a.levelPct === 'number') pct = a.levelPct;
        else if (typeof a.levelProgress === 'number') pct = a.levelProgress;
        else if (typeof a.progress === 'number') pct = a.progress;
        else if (typeof a.pct === 'number') pct = a.pct;
      }
    }
  } catch (e) {}

  if (pct === null) {
    const passed = (exams || []).filter(e => e.pct >= 70).length;
    pct = Math.min(100, passed * 20);
  }
  pct = Math.max(0, Math.min(100, Math.round(pct)));

  const now = new Date();
  const startM = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const endM = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const monthName = now.toLocaleDateString('en-GB', { month: 'long' });
  let classCount = 0;

  try {
    const [s1, s2] = await Promise.all([
      F.getDocs(F.query(F.collection(db, 'aulas'), F.where('uid', '==', uid))),
      F.getDocs(F.query(F.collection(db, 'aulas'), F.where('uid', '==', 'all')))
    ]);
    let s3 = { docs: [] };
    try {
      s3 = await F.getDocs(F.query(F.collection(db, 'aulas'), F.where('uids', 'array-contains', uid)));
    } catch (e) {}
    const map = new Map();
    [...s1.docs, ...s2.docs, ...s3.docs].forEach(d => map.set(d.id, d.data()));
    map.forEach(c => {
      const t = c.createdAt || 0;
      if (t >= startM && t < endM) classCount++;
    });
  } catch (e) {}

  const r = 36, c = 2 * Math.PI * r;
  const off = c * (1 - pct / 100);

  const box = document.createElement('div');
  box.id = 'levelBox';
  box.innerHTML =
    '<div style="display:flex;align-items:center;gap:18px;margin-top:14px">' +
      '<svg width="92" height="92" viewBox="0 0 92 92" style="flex:none">' +
        '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="8"/>' +
        '<circle cx="46" cy="46" r="' + r + '" fill="none" stroke="#e8cd84" stroke-width="8" stroke-linecap="round" ' +
          'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 46 46)"/>' +
        '<text x="46" y="52" text-anchor="middle" fill="#f6f4ee" font-size="18" font-weight="700">' + pct + '%</text>' +
      '</svg>' +
      '<div>' +
        '<div style="font-family:Georgia,\'Noto Serif\',serif;font-size:21px;color:#e8cd84;line-height:1.2">Level ' + esc(level) + '</div>' +
        '<div style="font-size:14px;color:#f6f4ee;margin-top:4px">' + pct + '% completed</div>' +
        '<div style="font-size:14px;color:#b9c3da;margin-top:2px">' + (100 - pct) + '% to finish ' + esc(level) + '</div>' +
      '</div>' +
    '</div>' +
    '<div style="font-size:14px;color:#b9c3da;margin-top:14px">' + classCount + ' class' + (classCount === 1 ? '' : 'es') + ' in ' + monthName + '</div>';

  const msg = document.getElementById('msg');
  if (msg && msg.parentElement === card) card.insertBefore(box, msg);
  else card.appendChild(box);
}

async function renderPerformance(uid) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<h3>My performance</h3><p class="muted">Loading…</p>';
  const refEl = document.getElementById('myClasses') || document.getElementById('myCerts');
  if (refEl && refEl.parentElement) refEl.parentElement.before(card);
  else {
    const cont = document.querySelector('.container');
    if (cont) cont.appendChild(card);
  }
  let exercises = [], exams = [], error = '';
  try {
    const { F, db } = await fb();
    const q = await F.getDocs(F.query(F.collection(db, 'resultadosExercicios'), F.where('uid', '==', uid)));
    exercises = q.docs.map(d => ({ when: d.data().createdAt, pct: d.data().score }));
  } catch (e) { error += 'Could not load exercises. '; }
  try {
    const { F, db } = await fb();
    const now = new Date();
    const months = [...Array(12)].map((_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1));
    const docs = await Promise.all(months.map(d =>
      F.getDoc(F.doc(db, 'notasProva', uid + '_' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')))
        .catch(() => null)));
    docs.forEach((s, i) => {
      if (s && s.exists()) exams.push({
        when: new Date(months[i].getFullYear(), months[i].getMonth() + 1, 0).getTime(),
        pct: Number(s.data().score)
      });
    });
    await renderTopLevel(uid, db, F, exams);
  } catch (e) { error += 'Could not load monthly exams.'; }
  card.innerHTML = '<h3>My performance</h3>' + performanceChart([], exercises, exams) +
    (error ? `<p class="muted">${error}</p>` : '');
}
