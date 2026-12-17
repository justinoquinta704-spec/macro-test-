
/*
 * track.js
 * School of Communicators
 * Student activity tracking system
 *
 * Features:
 * - Records student visits
 * - Tracks active time
 * - Tracks lesson reading time
 * - Identifies lessons accessed
 * - Displays Activity button for teacher
 */

(function () {
  'use strict';

  const TEACHER_EMAIL = 'justinoquinta704@gmail.com';

  // Firebase validation
  if (
    typeof firebase === 'undefined' ||
    !firebase.apps ||
    !firebase.apps.length
  ) {
    console.error('Firebase has not been initialized.');
    return;
  }

  const auth = firebase.auth();
  const db = firebase.firestore();
  const FieldValue = firebase.firestore.FieldValue;

  const activityCollection = db.collection('atividade');

  const now = () => Date.now();

  const getDay = timestamp => {
    const date = new Date(timestamp);

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  };

  const isTeacher = user =>
    (user.email || '').toLowerCase() ===
    TEACHER_EMAIL.toLowerCase();

  let lastActivity = now();
  let currentUser = null;
  let sessionId = null;
  let readingId = null;
  let sessionTimer = null;
  let readingTimer = null;

  const SESSION_INTERVAL = 30000;
  const READING_INTERVAL = 15000;
  const INACTIVITY_LIMIT = 90000;
  const SESSION_TIMEOUT = 1800000;

  // Detect user activity
  [
    'pointerdown',
    'touchstart',
    'scroll',
    'keydown',
    'mousemove'
  ].forEach(event => {
    window.addEventListener(event, () => {
      lastActivity = now();
    }, { passive: true, capture: true });
  });

  const isActive = () =>
    document.visibilityState === 'visible' &&
    now() - lastActivity < INACTIVITY_LIMIT;

  // Teacher Activity button
  function showTeacherButton() {
    if (!/home\.html$/.test(location.pathname)) return;
    if (document.getElementById('actBtn')) return;

    const button = document.createElement('a');

    button.id = 'actBtn';
    button.href = 'atividade.html';
    button.textContent = 'Activity';

    button.style.cssText = `
      position:fixed;
      right:14px;
      bottom:14px;
      z-index:9999;
      background:#143d78;
      color:#fff;
      text-decoration:none;
      border-radius:999px;
      padding:12px 18px;
      font:600 15px system-ui,sans-serif;
      box-shadow:0 2px 10px #0004;
    `;

    document.body.appendChild(button);
  }

  // Create or recover student session
  async function createSession(user) {
    const timestamp = now();

    try {
      let storedSession = null;
      let storedTime = 0;

      try {
        storedSession = sessionStorage.getItem('sid');
        storedTime = Number(sessionStorage.getItem('sidt'));
      } catch (error) {}

      if (
        storedSession &&
        timestamp - storedTime < SESSION_TIMEOUT &&
        timestamp >= storedTime
      ) {
        sessionId = storedSession;
      } else {
        sessionId =
          's_' + user.uid + '_' + timestamp.toString(36);
      }

      await activityCollection.doc(sessionId).set({
        uid: user.uid,
        kind: 'session',
        start: timestamp,
        last: timestamp,
        secs: 0,
        day: getDay(timestamp)
      }, { merge: true });

      try {
        sessionStorage.setItem('sid', sessionId);
        sessionStorage.setItem('sidt', String(timestamp));
      } catch (error) {}

      startSessionTracking();

    } catch (error) {
      console.error('Session creation failed:', error);
    }
  }

  // Track active session time
  function startSessionTracking() {
    if (sessionTimer) clearInterval(sessionTimer);

    sessionTimer = setInterval(async () => {
      if (!isActive() || !sessionId) return;

      const timestamp = now();

      try {
        await activityCollection.doc(sessionId).set({
          last: timestamp,
          secs: FieldValue.increment(30)
        }, { merge: true });

        try {
          sessionStorage.setItem('sidt', String(timestamp));
        } catch (error) {}

      } catch (error) {
        console.error('Session tracking failed:', error);
      }

    }, SESSION_INTERVAL);
  }

  // Track lesson reading
  function startReadingTracking(user) {
    if (!/aula\.html$/.test(location.pathname)) return;

    const params = new URLSearchParams(location.search);
    const classId = params.get('id');

    if (!classId) {
      console.warn('Lesson ID not found.');
      return;
    }

    const timestamp = now();

    readingId =
      'r_' + user.uid + '_' + timestamp.toString(36);

    setTimeout(async () => {
      if (!currentUser || currentUser.uid !== user.uid) return;

      const titleElement = document.getElementById('title');

      try {
        await activityCollection.doc(readingId).set({
          uid: user.uid,
          kind: 'read',
          classId: classId,
          title: titleElement
            ? titleElement.textContent.trim()
            : '',
          start: timestamp,
          last: now(),
          secs: 0,
          day: getDay(timestamp)
        });

        startReadingTimer();

      } catch (error) {
        console.error('Reading registration failed:', error);
      }

    }, 6000);
  }

  function startReadingTimer() {
    if (readingTimer) clearInterval(readingTimer);

    readingTimer = setInterval(async () => {
      if (!isActive() || !readingId) return;

      try {
        await activityCollection.doc(readingId).set({
          last: now(),
          secs: FieldValue.increment(15)
        }, { merge: true });

      } catch (error) {
        console.error('Reading tracking failed:', error);
      }

    }, READING_INTERVAL);
  }

  // Authentication listener
  auth.onAuthStateChanged(async user => {

    // Stop previous tracking
    if (sessionTimer) clearInterval(sessionTimer);
    if (readingTimer) clearInterval(readingTimer);

    sessionTimer = null;
    readingTimer = null;
    sessionId = null;
    readingId = null;
    currentUser = user;

    if (!user) return;

    if (isTeacher(user)) {
      showTeacherButton();
      return;
    }

    await createSession(user);
    startReadingTracking(user);

  });

})();
