(() => {
const area = document.getElementById('questionsArea');
const submit = document.getElementById('submitBtn');
if (!area || !submit) return;

document.head.insertAdjacentHTML('beforeend', `<style>
#testArea.card{background:transparent;color:#f6f4ee;padding:0}
#testArea h2,#testArea h3{color:#f6f4ee}
#timerBar{background:#0f1e3d;color:#e8cd84;border-radius:16px;padding:12px 16px}
#umaBar{height:8px;border-radius:8px;background:#ffffff24;margin:12px 0}
#umaBar i{display:block;height:8px;border-radius:8px;background:#e8cd84}
#questionsArea>*{background:transparent;border:0;color:#f6f4ee;font-size:17px}
#questionsArea label{display:flex;align-items:center;gap:10px;min-height:60px;padding:0 16px;margin:0 0 10px;border-radius:16px;border:1px solid #ffffff2e;background:#ffffff12;color:#f6f4ee}
#questionsArea label:has(input:checked){background:#e8cd84;color:#0f1e3d;font-weight:700}
#umaNav{display:flex;gap:10px;margin:16px 0}
#umaNav button{flex:1;height:54px;margin:0;border-radius:14px;border:1px solid #ffffff4d;background:transparent;color:#fff}
#umaNav button+button{flex:2;border:0;background:#e8cd84;color:#0f1e3d;font-weight:700}
#umaNav button:disabled{opacity:.4}
#submitBtn{width:100%;background:#e8cd84;color:#0f1e3d;font-weight:700}
</style>`);

const bar = document.createElement('div');
bar.id = 'umaBar';
bar.innerHTML = '<i></i>';
area.before(bar);
const nav = document.createElement('div');
nav.id = 'umaNav';
nav.innerHTML = '<button type="button">Back</button><button type="button">Next</button>';
area.after(nav);
const [back, next] = nav.children;
let i = 0;

function show() {
  const q = [...area.children];
  if (!q.length) { i = 0; return; }
  i = Math.max(0, Math.min(i, q.length - 1));
  q.forEach((el, n) => el.style.display = n === i ? '' : 'none');
  bar.firstChild.style.width = ((i + 1) / q.length * 100) + '%';
  const last = i === q.length - 1;
  back.disabled = i === 0;
  next.style.display = last ? 'none' : '';
  submit.style.display = last ? '' : 'none';
}
back.onclick = () => { i--; show(); };
next.onclick = () => { i++; show(); };
new MutationObserver(show).observe(area, { childList: true });
show();
})();
