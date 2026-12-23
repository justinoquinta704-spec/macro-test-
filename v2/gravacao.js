(function () {
const URL_G = 'https://script.google.com/macros/s/AKfycbwwsHt2GMvZZJptkEubU4gJnBubrDmS3bK7XiFNl_Nj1EnLMPRORz3KKP21zU_HHlh3/exec';
let rec = null, ac, dest, nodes = new Map(), pending = 0, warned = false;

const peers = () => gcall ? [...gcall.peers.values()].map(p => p.pc) : (pc ? [pc] : []);
const live = () => gcall ? [...gcall.peers.values()].some(p => p.connected) : !!(pc && connected);

function add(t) {
  if (!t || nodes.has(t.id)) return;
  const n = ac.createMediaStreamSource(new MediaStream([t]));
  n.connect(dest); nodes.set(t.id, n);
}

function start() {
  ac = actx || new AudioContext(); ac.resume();
  dest = ac.createMediaStreamDestination(); nodes = new Map();
  const info = { t: Date.now() };
  info.rid = gcall ? Promise.resolve(gcall.rid)
    : callRef.get().then(s => s.data().roomId);
  const type = ['audio/webm;codecs=opus', 'audio/mp4']
    .find(x => MediaRecorder.isTypeSupported(x));
  const r = new MediaRecorder(dest.stream, { mimeType: type, audioBitsPerSecond: 16000 });
  const parts = [];
  r.ondataavailable = e => parts.push(e.data);
  r.onstop = () => save(new Blob(parts, { type: r.mimeType }), info);
  r.start(1000); rec = r;
  toast('Recording started.');
}

const b64 = blob => new Promise((ok, no) => {
  const f = new FileReader();
  f.onload = () => ok(f.result.split(',')[1]);
  f.onerror = no; f.readAsDataURL(blob);
});

async function upload(blob, nome) {
  const res = await fetch(URL_G, { method: 'POST', body: JSON.stringify({
    token: await user.getIdToken(), audio: await b64(blob),
    tipo: blob.type.split(';')[0], nome }) });
  const j = await res.json();
  if (!j.ok) throw new Error(j.erro);
  return j.id;
}

async function save(blob, info) {
  pending++;
  const ext = blob.type.includes('mp4') ? '.m4a' : '.webm';
  const nome = 'aula-' + info.t + ext;
  let id = null;
  toast('Uploading recording. Keep this page open.');
  for (let i = 0; i < 3 && !id; i++) {
    try { id = await upload(blob, nome); }
    catch (e) { await new Promise(r => setTimeout(r, 5000)); }
  }
  try {
    if (!id) throw new Error('upload');
    const rid = await info.rid;
    const r = (await roomsCol().doc(rid).get()).data();
    const target = r.group ? { uid: 'group', uids: r.members || [] } : { uid: r.dm };
    await db.collection('aulas').add({
      title: (r.topic || 'Class') + ' (audio)', ...target, roomId: rid,
      studentName: r.name || '', hasDoc: false, pages: 0, ratio: 1.4,
      createdAt: info.t, audioId: id });
    toast('Recording saved.');
  } catch (e) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    a.textContent = 'Upload failed. Tap to download the recording';
    a.style.cssText = 'position:fixed;left:10px;right:10px;bottom:80px;z-index:70;background:#b42318;color:#fff;padding:14px;border-radius:12px;text-align:center';
    a.onclick = () => setTimeout(() => a.remove(), 1000);
    document.body.appendChild(a);
  }
  pending--;
}

setInterval(() => {
  if (!user) return;
  if (!isT) {
    if (live() && !warned) toast('This call is being recorded.');
    warned = live(); return;
  }
  if (live() && !rec) start();
  if (rec && (pc || gcall)) {
    if (localStream) localStream.getAudioTracks().forEach(add);
    peers().forEach(p => p.getReceivers().forEach(x => add(x.track)));
  } else if (rec) { rec.stop(); rec = null; }
}, 1000);

addEventListener('beforeunload', e => {
  if (rec || pending) { e.preventDefault(); e.returnValue = ''; }
});
})();
