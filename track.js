/* track.js: records student visits and reading time. Teacher: shows an Activity button on the home page. */
(function () {
  const TEACHER = 'justinoquinta704@gmail.com';
  const auth = firebase.auth(), db = firebase.firestore();
  const col = () => db.collection('atividade');
  const inc = n => firebase.firestore.FieldValue.increment(n);
  const day = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  let lastAct = Date.now();
  ['pointerdown', 'touchstart', 'scroll', 'keydown'].forEach(e => window.addEventListener(e, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  const active = () => document.visibilityState === 'visible' && Date.now() - lastAct < 90000;

  auth.onAuthStateChanged(u => {
    if (!u) return;
    if ((u.email || '').toLowerCase() === TEACHER) {
      if (/home\.html$/.test(location.pathname) && !document.getElementById('actBtn')) {
        const a = document.createElement('a');
        a.id = 'actBtn'; a.href = 'atividade.html'; a.textContent = 'Activity';
        a.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:60;background:#143d78;color:#fff;text-decoration:none;border-radius:999px;padding:12px 18px;font:600 15px system-ui,sans-serif;box-shadow:0 2px 10px #0004';
        document.body.appendChild(a);
      }
      return;
    }
    const t = Date.now(); let sid = null;
    try { const s = sessionStorage.getItem('sid'), l = +sessionStorage.getItem('sidt'); if (s && t - l < 1800000) sid = s; } catch (e) {}
    if (!sid) {
      sid = 's_' + u.uid + '_' + t.toString(36);
      col().doc(sid).set({ uid: u.uid, kind: 'session', start: t, last: t, secs: 0, day: day(t) }).catch(() => {});
    }
    try { sessionStorage.setItem('sid', sid); sessionStorage.setItem('sidt', String(t)); } catch (e) {}
    setInterval(() => {
      if (!active()) return;
      try { sessionStorage.setItem('sidt', String(Date.now())); } catch (e) {}
      col().doc(sid).set({ last: Date.now(), secs: inc(30) }, { merge: true }).catch(() => {});
    }, 30000);

    if (/aula\.html$/.test(location.pathname)) {
      const cid = new URLSearchParams(location.search).get('id');
      if (!cid) return;
      const rid = 'r_' + u.uid + '_' + t.toString(36);
      setTimeout(() => {
        const el = document.getElementById('title');
        col().doc(rid).set({ uid: u.uid, kind: 'read', classId: cid, title: el ? el.textContent.trim() : '', start: t, last: Date.now(), secs: 0, day: day(t) }).catch(() => {});
        setInterval(() => { if (active()) col().doc(rid).set({ last: Date.now(), secs: inc(15) }, { merge: true }).catch(() => {}); }, 15000);
      }, 6000);
    }
  });
})();
