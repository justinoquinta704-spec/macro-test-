function performanceChart(tests, exercises) {
  const all = [...tests.map(x => ({ ...x, k: 't' })), ...exercises.map(x => ({ ...x, k: 'e' }))]
    .sort((a, b) => a.when - b.when);
  if (!all.length) return "<p class='muted'>No results yet.</p>";
  const X = i => all.length === 1 ? 170 : 40 + i * 260 / (all.length - 1);
  const Y = p => 180 - p * 1.6;
  const grid = [0, 50, 100].map(v =>
    `<line x1="34" x2="310" y1="${Y(v)}" y2="${Y(v)}" stroke="#ccd5e6"/>
     <text x="0" y="${Y(v) + 4}" font-size="11" fill="#5b6785">${v}%</text>`).join('');
  const line = (k, color) => {
    const pts = all.map((r, i) => ({ ...r, x: X(i) })).filter(r => r.k === k);
    return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts.map(r => r.x + ',' + Y(r.pct)).join(' ')}"/>` +
      pts.map(r => `<circle cx="${r.x}" cy="${Y(r.pct)}" r="4" fill="${color}"/>
        <text x="${r.x}" y="${Y(r.pct) - 8}" font-size="11" text-anchor="middle" fill="${color}">${r.pct}</text>`).join('');
  };
  const avg = a => a.length ? Math.round(a.reduce((s, r) => s + r.pct, 0) / a.length) + '%' : '–';
  return `<svg viewBox="0 0 320 190" style="width:100%">${grid}${line('t', '#143d78')}${line('e', '#d97706')}</svg>
    <p><b style="color:#143d78">● Tests</b> average: ${avg(tests)}<br>
    <b style="color:#d97706">● Exercises</b> average: ${avg(exercises)}</p>`;
}

async function renderPerformance(uid) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<h3>My performance</h3><p class="muted">Loading…</p>';
  document.getElementById('myClasses').parentElement.before(card);
  let tests = [], exercises = [], error = '';
  try {
    const [result, hist] = await Promise.all([S.store.getResult(uid), S.store.getMyHistory(uid)]);
    tests = hist.filter(r => r.published === true)
      .map(r => ({ when: r.submittedAt || r.startedAt, pct: r.percentage }));
    if (result) tests.push({ when: result.date, pct: result.percentage });
  } catch (e) { error += 'Could not load tests. '; }
  try {
    const { F, db } = await fb();
    const q = await F.getDocs(F.query(F.collection(db, 'resultadosExercicios'), F.where('uid', '==', uid)));
    exercises = q.docs.map(d => ({ when: d.data().createdAt, pct: d.data().score }));
  } catch (e) { error += 'Could not load exercises.'; }
  card.innerHTML = '<h3>My performance</h3>' + performanceChart(tests, exercises) +
    (error ? `<p class="muted">${error}</p>` : '');
}
