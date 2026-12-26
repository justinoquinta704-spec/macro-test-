/* prova-atencao.js: attention warnings during the monthly exam.
   8 seconds in a row looking away = 1 warning. The 3rd warning stops the exam.
   Use: await ProvaAtencao.start(onWarning, onStop);  ProvaAtencao.stop(); */
(function () {
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  const YAW = 30, PITCH = 32, GAZE = 0.55;
  const AWAY_MS = 8000, MAX = 3;

  let lm = null, stream = null, video = null, timer = 0;
  let backSince = 0, awaySince = 0, counted = false, warnings = 0, warnCb = null, stopCb = null;

  async function load() {
    if (lm) return;
    const mod = await import(MP + '/vision_bundle.mjs');
    const fs = await mod.FilesetResolver.forVisionTasks(MP + '/wasm');
    const make = d => mod.FaceLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numFaces: 1,
      outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true
    });
    try { lm = await make('GPU'); } catch (e) { lm = await make('CPU'); }
  }

  function looking(res) {
    if (!res || !res.faceLandmarks || !res.faceLandmarks.length) return false;
    const bs = {};
    ((res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories) || [])
      .forEach(c => { bs[c.categoryName] = c.score; });
    const m = res.facialTransformationMatrixes && res.facialTransformationMatrixes[0] && res.facialTransformationMatrixes[0].data;
    if (m) {
      const x = m[8], y = m[9], z = m[10];
      const yaw = Math.atan2(Math.abs(x), Math.abs(z)) * 180 / Math.PI;
      const pitch = Math.atan2(Math.abs(y), Math.hypot(x, z)) * 180 / Math.PI;
      if (yaw > YAW || pitch > PITCH) return false;
    }
    const g = n => bs[n] || 0;
    const right = (g('eyeLookInLeft') + g('eyeLookOutRight')) / 2;
    const left = (g('eyeLookOutLeft') + g('eyeLookInRight')) / 2;
    const up = (g('eyeLookUpLeft') + g('eyeLookUpRight')) / 2;
    const blink = (g('eyeBlinkLeft') + g('eyeBlinkRight')) / 2;
    return !(Math.max(left, right) > GAZE || up > 0.6 || blink > 0.7);
  }

  function photo() {
    try {
      const c = document.createElement('canvas');
      c.width = video.videoWidth; c.height = video.videoHeight;
      c.getContext('2d').drawImage(video, 0, 0);
      return c.toDataURL('image/jpeg', 0.6);
    } catch (e) { return null; }
  }

  function warn() {
    counted = true;
    warnings++;
    const info = { number: warnings, time: Date.now(), photo: photo() };
    if (warnings >= MAX) {
      const done = stopCb;
      if (warnCb) warnCb(info);
      stop();
      if (done) done(info);
    } else if (warnCb) warnCb(info);
  }

  function check(isLooking) {
    const now = Date.now();
    if (isLooking) {
      // Only 1 full second looking back resets the clock
      if (!backSince) backSince = now;
      if (now - backSince >= 1000) { awaySince = 0; counted = false; }
      return;
    }
    backSince = 0;
    if (!awaySince) awaySince = now;
    if (!counted && Date.now() - awaySince >= AWAY_MS) warn();
  }

  function tick() {
    if (!video || video.readyState < 2) return;
    if (document.hidden) { check(false); return; }
    let res;
    try { res = lm.detectForVideo(video, performance.now()); } catch (e) { return; }
    check(looking(res));
  }

  // Leaving the app also counts, even if the phone paused the timer
  document.addEventListener('visibilitychange', () => {
    if (!timer) return;
    if (document.hidden) { if (!awaySince) awaySince = Date.now(); }
    else { check(false); backSince = 0; }
  });

  async function start(onWarning, onStop) {
    stop();
    warnings = 0; warnCb = onWarning; stopCb = onStop;
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false
    });
    try {
      video = document.createElement('video');
      video.muted = true;
      video.setAttribute('playsinline', '');
      video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
      document.body.appendChild(video);
      video.srcObject = stream;
      await video.play();
      await load();
    } catch (e) { stop(); throw e; }
    timer = setInterval(tick, 250);
  }

  function stop() {
    clearInterval(timer); timer = 0;
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (video) { video.remove(); video = null; }
    backSince = 0; awaySince = 0; counted = false;
  }

  window.ProvaAtencao = { start: start, stop: stop };
})();
