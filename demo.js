// 체험판 조종석: 가상 학교 자료를 넣고, 방문자 화면과 교직원 화면(iframe)을 메모리 안의 서버에 이어 줍니다.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const PW = 'demo-only-pass', IP = '10.0.0.1', KEY = 'https://push.demo/';
const pad = n => String(n).padStart(2, '0');
const kst = (min = 0) => new Date(Date.now() + 9 * 3600e3 + min * 60e3).toISOString();
const today = () => kst().slice(0, 10);
const day = n => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d; };
const weekday = (n, dir = 1) => { const d = day(n); while ([0, 6].includes(d.getUTCDay()) || /-(12-25|01-01|03-01|05-05|06-06|08-15|10-03|10-09)$/.test(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + dir); return d.toISOString().slice(0, 10); };
// 지금 기준 앞뒤 시각(오늘을 벗어나지 않게)
const clock = min => { const n = kst(), now = +n.slice(11, 13) * 60 + +n.slice(14, 16), t = Math.min(1435, Math.max(1, now + min)); return pad(Math.floor(t / 60)) + ':' + pad(t % 60); };
const slot = min => { const [h, m] = clock(min).split(':').map(Number); return pad(h) + ':' + pad(Math.floor(m / 10) * 10); };

class Head { constructor(o) { this.l = []; if (o) for (const k in o) this.append(k, o[k]); } append(k, v) { this.l.push([k.toLowerCase(), v]); } get(k) { const x = this.l.find(e => e[0] === k.toLowerCase()); return x ? x[1] : null; } }
class Res { constructor(b, o = {}) { this.body = b; this.status = o.status || 200; this.headers = o.headers instanceof Head ? o.headers : new Head(o.headers); } }

const PEOPLE = [
  ['principal', '교장', '한가람', '관리자', { mgr: 1, gate: 1 }], ['vice', '교감', '정똘똘', '관리자', { mgr: 1, gate: 1, admin: 1, today: 1 }],
  ['office', '교무실 행정실무사', '윤슬아', '교무실', { mgr: 1, gate: 1 }], ['subject1', '교무부장', '최누리', '교과', {}],
  ['kinder1', '유치원 담임', '문보미', '병설유치원', { grade: 'K', cls: '1' }],
  ['grade1', '1-1 담임', '강여름', '담임', { grade: '1', cls: '1' }], ['grade2', '2-1 담임', '노을찬', '담임', { grade: '2', cls: '1' }],
  ['grade3', '3-1 담임', '박새롬', '담임', { grade: '3', cls: '1' }], ['grade4', '4-1 담임', '신바다', '담임', { grade: '4', cls: '1' }],
  ['grade5', '5-1 담임', '임가온', '담임', { grade: '5', cls: '1' }], ['grade6', '6-1 담임', '조은솔', '담임', { grade: '6', cls: '1' }],
  ['health', '보건교사', '백다정', '교육지원', {}], ['library', '사서교사', '홍나래', '교육지원', {}],
  ['chief', '행정실장', '유한결', '행정실', { gate: 1, today: 1 }], ['guard1', '안전지킴이 선생님', '', '안전', { gate: 1, today: 1 }]
].map(([id, pos, name, dept, o]) => ({ id, pos, name, dept, ext: '', admin: !!o.admin, mgr: !!o.mgr, gate: !!o.gate, today: !!o.today, co: false, swap: '', grade: o.grade || '', cls: o.cls || '' }));
const who = id => { const m = PEOPLE.find(p => p.id === id); return m ? (m.pos + ' ' + m.name).trim() : ''; };

let W, env, sql, jar, store, role, mine = null, made = 0, cur = '', seq = 0;
const stmt = (q, a = []) => ({
  bind: (...x) => stmt(q, x.map(v => v === undefined ? null : v)),
  run: async () => { sql.run(q, a); return {}; },
  all: async () => { const s = sql.prepare(q), r = []; s.bind(a); while (s.step()) r.push(s.getAsObject()); s.free(); return { results: r }; },
  first: async () => { const s = sql.prepare(q); s.bind(a); const r = s.step() ? s.getAsObject() : null; s.free(); return r; }
});
async function call(side, fn, args) {
  const j = jar[side], h = { cookie: Object.entries(j).map(e => e.join('=')).join('; '), 'cf-connecting-ip': side === 'staff' ? IP : '172.16.' + (++seq >> 8) + '.' + (seq & 255), 'user-agent': 'Windows Chrome/' };
  const r = await W.fetch({ url: 'https://demo.local/api/' + fn, method: 'POST', headers: { get: k => h[k.toLowerCase()] || null }, json: async () => args }, env);
  r.headers.l.filter(x => x[0] === 'set-cookie').forEach(x => { const [k, v] = x[1].split(';')[0].split(/=(.*)/s); if (v) j[k] = v; else delete j[k]; });
  return JSON.parse(r.body);
}
const must = async (...a) => { const r = await call(...a); if (r.error) throw new Error(a[1] + ': ' + r.error); return r.ok; };

async function seed(SQL) {
  sql = new SQL.Database(); mine = null; jar = { visit: {}, staff: {} }; store = { visit: {}, staff: {} }; role = '';
  env = { DB: { prepare: q => stmt(q), batch: async l => { for (const x of l) await x.run(); } } };
  W = window.makeEngine(outside, Res, Head);
  await must('visit', 'visitConf', []);
  const kv = (k, v) => sql.run('INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)', [k, typeof v === 'string' ? v : JSON.stringify(v)]);
  kv('members', PEOPLE); kv('ips', IP); kv('setupdone', '1'); kv('brand', { school: '활초초등학교', short: '활초초' });
  const init = (await stmt("SELECT v FROM kv WHERE k='initpw'").first()).v;
  for (const p of PEOPLE) { await must('staff', 'pwStatus', [p.id]); const t = await must('staff', 'pwLogin', [p.id, init, true]); await must('staff', 'pwSet', [t.token, PW, true]); await must('staff', 'staffPushSub', [{ endpoint: KEY + 'staff-' + p.id }]); jar.staff = {}; }
  kv('loginlog', []);
  const add = (date, time, kind, name, tail, host, why, o = {}) => sql.run('INSERT INTO visits(at,data) VALUES(?,?)', [date + ' 08:10', JSON.stringify(Object.assign({
    구분: kind, 방문자성명: name, 연락처: '010-0000-' + tail, '소속(업체)': '', 차량번호: '', 학년: '', 반: '', 학생이름: '', 방문목적: why, 방문일: date, 방문시간: time, 담당ID: host, 담당교직원: who(host),
    상태: '승인', 확정일: date, 확정시간: time, 처리일시: date + ' 08:20', 처리자: who(host), 등록자: '방문자 본인 신청', 등록방식: '사전 신청' }, o))]);
  const G = who('guard1'), T = today();
  for (const [n, kind, name, tail, host, why, o] of [
    [-6, '강사', '방그레', '1101', 'subject1', '독서 수업', { '소속(업체)': '이야기나눔터' }], [-5, '학부모', '마루한', '1102', 'grade2', '상담', { 학년: '2', 반: '1', 학생이름: '마은별' }],
    [-4, '사업자', '도우람', '1103', 'chief', '정수기 점검', { '소속(업체)': '맑은물관리', 차량번호: '00가 1103' }], [-2, '강사', '오하늘', '1104', 'subject1', '로봇 수업', { '소속(업체)': '상상로봇교실' }]
  ]) add(weekday(n, -1), '10:00', kind, name, tail, host, why, Object.assign({ 입교: '09:52', 입교처리: G, 퇴교: '11:20', 퇴교처리: G }, o));
  add(T, slot(-110), '사업자', '하준서', '2201', 'chief', '소방시설 점검', { '소속(업체)': '든든소방', 차량번호: '00나 2201', 입교: clock(-112), 입교처리: G, 퇴교: clock(-48), 퇴교처리: G });
  add(T, slot(-30), '강사', '오하늘', '1104', 'subject1', '로봇 수업', { '소속(업체)': '상상로봇교실', 입교: clock(-34), 입교처리: G });
  add(T, slot(20), '학부모', '서라온', '2203', 'grade3', '상담', { 학년: '3', 반: '1', 학생이름: '서이든' });
  add(T, slot(50), '학부모', '김다온', '2204', 'grade5', '상담', { 학년: '5', 반: '1', 학생이름: '김새별', 차량번호: '00다 2204' });
  const N = weekday(2); add(N, '14:00', '강사', '진소울', '2205', 'grade3', '생태 수업 협의', { '소속(업체)': '숲놀이연구회' });
  await must('staff', 'pwLogin', ['vice', PW, true]);
  await must('staff', 'sevSave', [[
    { title: '학부모 공개수업', from: T, st: '10:40', et: '11:20', place: '각 교실', target: '전 학년 학부모', n: '약 60명' },
    { title: '학부모회 정기회의', from: day(1).toISOString().slice(0, 10), st: '14:00', et: '15:30', place: '다목적실', target: '학부모회', n: '12' }]]);
  const W4 = [0, 7, 14, 21].map(n => { const d = new Date(weekday(1) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); });
  await must('staff', 'staffRegister', [{ 구분: '강사', 방문자성명: '고운솔', 연락처: '010-0000-2206', '소속(업체)': '방과후 바이올린', 방문목적: '방과후수업', 방문일: W4[0], 방문시간: '14:00' }, W4, '매주']);
  await must('staff', 'visitListSave', [{ name: '학교운영위원회', type: '기타', until: day(365).toISOString().slice(0, 10), ppl: [['나루미', '3301', '00라 3301'], ['도아린', '3302', ''], ['류하늬', '3303', '00마 3303'], ['모해찬', '3304', ''], ['소이랑', '3305', '']].map(([n, t, c]) => ({ n, p: '010-0000-' + t, c })) }]);
  jar.staff = {};
}
// 서버가 바깥으로 보내는 요청: 알림만 화면 위 배너로 바꾸고 나머지는 막습니다.
async function outside(u) {
  u = String(u); if (!u.startsWith(KEY)) throw new Error('체험판은 외부에 연결하지 않아요.');
  setTimeout(async () => {
    const id = u.slice(KEY.length), n = (await call('visit', 'pushNote', [u])).ok; if (!n) return;
    if (id === 'visitor') return banner('visit', n.t, n.b, '학부모 휴대폰에 온 알림', () => step('pass'));
    const m = id.slice(6), day = /^visit-today/.test(n.tag); if (day && m !== role) return;
    banner('staff', n.t, n.b, who(m) + '에게 온 알림', () => { if (!day) return step('approve'); enter(m, 'home'); if (cur === 'morning') done(); });
  }, 350);
  return { status: 201, text: async () => '' };
}
function banner(side, t, b, to, fn) {
  const e = $('#note-' + side); e.querySelector('small').textContent = to; e.querySelector('b').textContent = t; e.querySelector('span').textContent = b;
  e.onclick = () => { e.hidden = true; fn(); }; e.hidden = false;
}

// ---------- 화면(iframe) ----------
const frames = { visit: $('#f-visit'), staff: $('#f-staff') };
const boot = (cfg => `<script>(()=>{const C=${JSON.stringify(cfg).replace(/</g, '\\u003c')},P=parent,wait={};let n=0;
const post=m=>P.postMessage(Object.assign({demo:C.side},m),'*');
const def=(o,k,v)=>{try{Object.defineProperty(o,k,{configurable:true,get:()=>v})}catch(e){}};
const mem=o=>({getItem:k=>k in o?o[k]:null,setItem(k,v){o[k]=String(v);post({t:'store',k,v:String(v)})},removeItem(k){delete o[k]}});
def(window,'localStorage',mem(C.store));def(window,'sessionStorage',mem({}));
window.LOC={origin:'https://visit.example.kr',host:'visit.example.kr',pathname:C.path,search:'',hash:C.hash||'',reload(){post({t:'nav',u:C.path})},get href(){return this.origin+C.path},set href(u){post({t:'nav',u:String(u)})}};
window.fetch=(u,o)=>new Promise(ok=>{const id=++n;wait[id]=ok;post({t:'rpc',id,fn:String(u).replace('/api/',''),args:JSON.parse(o&&o.body||'[]')})}).then(d=>({json:async()=>d}));
const sub={endpoint:C.ep,toJSON:()=>({endpoint:C.ep})},reg={pushManager:{getSubscription:async()=>sub,subscribe:async()=>sub}};
def(navigator,'serviceWorker',{register:async()=>reg,getRegistration:async()=>reg,ready:Promise.resolve(reg),addEventListener(){}});def(navigator,'standalone',true);def(navigator,'userAgent','Mozilla/5.0 (Windows NT 10.0) Chrome');
def(window,'PushManager',function(){});def(window,'Notification',{permission:'granted',requestPermission:async()=>'granted'});
const say=t=>{try{toast(t)}catch(e){}};
window.confirm=()=>true;window.alert=say;window.open=u=>{if(u){post({t:'nav',u:'/guard'});return null}setTimeout(()=>say('체험판에서는 인쇄 창을 열지 않아요.'));return{document:{write(){},close(){}},close(){}}};
const ck=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)say('체험판에서는 파일을 저장하지 않아요. 실제로는 바로 저장돼요.');else ck.call(this)};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&/^\\//.test(a.getAttribute('href'))){e.preventDefault();post({t:'nav',u:a.getAttribute('href')})}},true);
addEventListener('message',e=>{if(e.source!==P)return;const m=e.data||{};if(m.t==='res'){const f=wait[m.id];delete wait[m.id];f&&f(m.d)}else if(m.t==='refresh'){try{if(D&&!document.querySelector('#modal.on'))load()}catch(x){}}else if(m.t==='go'){goTo(m.p)}else if(m.t==='unhint'){H=[];if(m.look)setTimeout(()=>look(m.look),200)}});
function goTo(p,k){k=k||0;let ok=false;try{ok=!!D}catch(x){}if(ok){if(page!==p)go(p)}else if(k<60)setTimeout(()=>goTo(p,k+1),80)}
if(C.go)addEventListener('DOMContentLoaded',()=>goTo(C.go));
function press(l,k){k=k||0;if(!l.length)return;let ok=false;try{ok=!!D}catch(x){}const v=Array.isArray(l[0]),e=ok&&document.querySelector(v?l[0][0]:l[0]);if(e&&e.offsetParent!==null){if(v){e.value=l[0][1];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click();setTimeout(()=>press(l.slice(1)),v?30:350)}else if(k<60)setTimeout(()=>press(l,k+1),80)}
if(C.press)addEventListener('DOMContentLoaded',()=>setTimeout(()=>press(C.press),300));
// 바깥 페이지까지 움직이지 않도록 이 화면 안에서만 스크롤합니다.
function into(t,top){for(let p=t.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){const c=getComputedStyle(p),b=t.getBoundingClientRect(),a=p.getBoundingClientRect();if(p.scrollHeight>p.clientHeight&&/auto|scroll/.test(c.overflowY))p.scrollTop+=b.top-a.top-(p.clientHeight-b.height)/2;if(p.scrollWidth>p.clientWidth&&/auto|scroll/.test(c.overflowX))p.scrollLeft+=b.left-a.left-(p.clientWidth-b.width)/2}
 const b=t.getBoundingClientRect();if(!t.closest('#modal'))scrollBy(0,top?b.top-76:b.top-(innerHeight-b.height)/2)}
function look(s,k){k=k||0;const e=document.querySelector(s);if(e&&e.getClientRects().length)into(e,true);else if(k<60)setTimeout(()=>look(s,k+1),80)}
let H=C.hint||[],seen=null,ring=null,moved=false;for(const k of['wheel','touchmove','keydown'])addEventListener(k,()=>moved=true,{passive:true});
function hint(){if(!document.body)return;const vis=e=>e.getClientRects().length>0,q=s=>[...document.querySelectorAll(s)].find(vis);let t=null;for(const h of H){const a=[].concat(h);if(a[1]&&q(a[1]))continue;t=q(a[0]);if(t)break}
 if(!ring){ring=document.createElement('div');ring.setAttribute('aria-hidden','true');ring.style.cssText='position:fixed;z-index:9999;pointer-events:none;border:4px solid #facc15;border-radius:14px;box-shadow:0 0 0 3px #2b2300,0 0 26px 8px #facc15aa;display:none';ring.innerHTML='<span style="position:absolute;right:0;bottom:calc(100% + 8px);background:#2b2300;color:#fff;font:700 15px/1.3 sans-serif;padding:6px 11px;border-radius:9px;white-space:nowrap">여기를 누르세요</span>';document.body.append(ring)}
 if(!t){ring.style.display='none';return}
 if(seen!==t){seen=t;moved=false}
 if(!moved){const b=t.getBoundingClientRect();if(b.top<60||b.bottom>innerHeight-(t.closest('#modal')||t.id==='sub'?10:80)||b.left<0||b.right>innerWidth)into(t)}
 const b=t.getBoundingClientRect(),x=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);if(!x||!(t===x||t.contains(x))){ring.style.display='none';return}
 ring.style.display='block';ring.style.left=b.left-7+'px';ring.style.top=b.top-7+'px';ring.style.width=b.width+14+'px';ring.style.height=b.height+14+'px';const g=ring.firstChild;g.style.right=b.right<150?'auto':'0';g.style.left=b.right<150?'0':'auto'}
setInterval(hint,150);
if(C.look)addEventListener('DOMContentLoaded',()=>setTimeout(()=>look(C.look),900));
function fill(k){k=k||0;let ok=false;try{ok=!!window.__sn&&!!CONF}catch(x){}if(!ok){if(k<60)setTimeout(()=>fill(k+1),80);return}
 const q=s=>document.querySelector(s),set=(s,v)=>{const e=q(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
 const nb=[...document.querySelectorAll('#tkn')][0];if(nb&&!q('#ticket').classList.contains('hide'))nb.click();document.querySelectorAll('.tabs button')[0].click();
 const d=new Date(tm+'T00:00');while(d.getDay()%6===0||HOL.has(d.toLocaleDateString('sv-SE')))d.setDate(d.getDate()+1);pick(d.toLocaleDateString('sv-SE'));
 setType('학부모');set('[name=방문시간]','15:00');set('[name=방문자성명]',C.names[Math.floor(Math.random()*C.names.length)]);set('[name=연락처]','010-0000-'+String(1000+Math.floor(Math.random()*8999)));
 set('[name=학년]','3');set('[name=학생이름]','이봄');q('.agree input[required]').checked=true;setTimeout(()=>{vchk();scrollTo(0,document.body.scrollHeight)},60)}
if(C.fill)addEventListener('DOMContentLoaded',()=>fill());
})()<\/script>`);
let pages = {};
async function page(path) {
  if (!pages[path]) {
    const get = async p => (await W.fetch({ url: 'https://demo.local' + p, method: 'GET', headers: { get: k => k === 'CF-Connecting-IP' ? IP : null } }, env)).body;
    const b = await get('/logo.webp'); let s = ''; b.forEach(c => s += String.fromCharCode(c)); const logo = 'data:image/png;base64,' + btoa(s);
    pages[path] = (await get(path)).split('/logo.webp').join(logo);
  }
  return pages[path];
}
async function show(side, cfg) {
  const html = await page(cfg.path);
  frames[side].srcdoc = html.replace('<head>', () => '<head>' + boot(Object.assign({ side, store: store[side], names: ['이한봄'] }, cfg)));
}
const openVisit = (hash, o) => { focus('visit'); return show('visit', Object.assign({ path: '/visit', hash, ep: KEY + 'visitor' }, o)); };
async function enter(id, go, o) {
  jar.staff = {}; await must('staff', 'pwLogin', [id, PW, true]); role = id; focus('staff'); $('#who').textContent = who(id) + ' 화면';
  return show('staff', Object.assign({ path: '/staff', go, ep: KEY + 'staff-' + id }, o));
}
// 지금 쓰는 화면만 또렷하게 보여 줍니다.
function focus(side) { $('.stage').dataset.on = side; $('.phone').classList.toggle('off', side !== 'visit'); $('.pad').classList.toggle('off', side !== 'staff'); $('.pad').inert = side !== 'staff' && small(); $('.phone').inert = side !== 'visit' && small(); }
const small = () => matchMedia('(max-width:1000px)').matches;

addEventListener('message', async e => {
  const m = e.data || {}, side = m.demo, f = frames[side]; if (!f || e.source !== f.contentWindow) return;
  if (m.t === 'store') store[side][m.k] = m.v;
  else if (m.t === 'nav') { if (m.u === '/guard') enter('guard1', 'home'); else if (/^\/staff|^\/$/.test(m.u)) enter(role || 'grade3', 'home'); else if (/^\/visit/.test(m.u)) openVisit(); }
  else if (m.t === 'rpc') {
    let d; try { d = await call(side, m.fn, m.args); if (m.fn === 'pwLogin' && d.error) d = await call(side, m.fn, [m.args[0], PW, true]); } catch (x) { d = { error: '체험판에서 처리하지 못했어요.' }; }
    if (m.fn === 'pwLogin' && d.ok && !d.ok.first) return enter(m.args[0]);
    if (m.fn === 'logout') { role = ''; $('#who').textContent = '로그인 화면'; }
    f.contentWindow.postMessage({ t: 'res', id: m.id, d }, '*');
    if (side === 'visit' && m.fn === 'submitVisit' && d.ok) { mine = { n: m.args[0].방문자성명, p: m.args[0].연락처, ok: false }; frames.staff.contentWindow.postMessage({ t: 'refresh' }, '*'); }
    if (m.fn === 'staffDecide' && d.ok && mine && m.args[1] === '승인') mine.ok = true;
    if (cur && STEPS[cur].rpc === m.fn && d.ok && !(m.fn === 'staffDecide' && m.args[1] !== '승인') && !(m.fn === 'visitGate' && m.args[1] !== 'in')) setTimeout(done, 500);
  }
});

// 앞 단계를 건너뛰어도 볼 것이 있도록 신청·승인을 대신 해 둡니다.
async function ensure(ok) {
  if (!mine) {
    const m = { n: ['이한봄', '정다솜', '송아름', '배하랑'][made++ % 4], p: '010-0000-' + (4320 + made) };
    await must('visit', 'submitVisit', [{ 구분: '학부모', 방문자성명: m.n, 연락처: m.p, 학년: '3', 반: '1', 학생이름: '이봄', 방문목적: '상담', 방문일: weekday(2), 방문시간: '15:00', 담당ID: 'grade3' }]);
    store.visit.hw_v = JSON.stringify({ n: m.n, p: m.p.slice(-4), f: m.p.replace(/\D/g, '') }); mine = m;
  }
  if (ok && !mine.ok) {
    jar.staff = {}; await must('staff', 'pwLogin', ['grade3', PW, true]);
    const r = (await must('staff', 'portal', [])).visit.mine.find(x => x.상태 === '대기'); if (r) await must('staff', 'staffDecide', [r.no, '승인', '', '']); mine.ok = true;
  }
}
const REG = '[data-reg]', field = n => '#rg [name="' + n + '"]';
// me: 지금 맡은 사람, say: 할 일, rpc: 이 일이 끝나면 완료, ok: 완료 뒤 안내
const STEPS = {
  apply: { me: '1단계 · 나는 학부모입니다', say: '신청 내용은 채워 두었습니다. 휴대폰 화면의 <em>방문 신청하기</em>를 누르세요.', rpc: 'submitVisit',
    ok: ['신청이 접수됐습니다', '방금 담임 선생님에게 알림이 갔습니다. 이제 담임이 되어 승인해 보세요.'], go: () => openVisit('', { fill: true, hint: ['#sub'] }) },
  approve: { me: '2단계 · 나는 3학년 담임입니다', say: '방금 들어온 신청이 보입니다. <em>승인</em>을 누르세요.', rpc: 'staffDecide',
    ok: ['승인했습니다', '학부모 휴대폰으로 승인 알림이 갔습니다. 학부모에게 무엇이 보이는지 확인해 보세요.'], go: async () => { if (mine && mine.ok) mine = null; await ensure(); return enter('grade3', 'visit', { hint: ['[data-act][data-ok="1"]'] }); } },
  pass: { me: '3단계 · 나는 학부모입니다', say: '방문승인증이 나왔습니다. 학교에 오는 날 교문에서 이 화면을 보여 줍니다. 다 보셨으면 <em>다음</em>을 누르세요.',
    go: async () => { await ensure(true); return openVisit('#mine', { look: '.pass' }); } },
  gate: { me: '4단계 · 나는 안전지킴이입니다', say: '오늘 오기로 한 분이 교문에 도착했습니다. <em>입교</em>를 누르세요.', rpc: 'visitGate',
    ok: ['기본 네 단계를 모두 해 보셨습니다', '들어온 시각과 처리한 사람이 등록대장에 저절로 남습니다. 잘못 눌렀다면 「입교 취소」로 되돌립니다.'], go: () => enter('guard1', 'home', { hint: ['[data-gate$="|in"]'] }) },
  repeat: { me: '더 해 보기 · 나는 교감입니다', say: '방과후 강사를 등록하는 창입니다. <em>매주</em>를 누른 다음 <em>등록</em>을 누르세요.', rpc: 'staffRegister',
    ok: ['4주 치를 한 번에 등록했습니다', '끝나는 날을 학기 말로 바꾸거나 달력에서 안 오는 날만 뺄 수도 있습니다.'],
    go: () => enter('vice', 'home', { press: [REG, [field('방문자성명'), '나래울'], [field('소속(업체)'), '방과후 미술'], [field('방문시간'), '15:00'], '#rgd'], hint: [['[data-xr=w]', '#rdbox [data-xe]'], '#rgok'] }) },
  list: { me: '더 해 보기 · 나는 교감입니다', say: '저장해 둔 학교운영위원회 명단입니다. 못 오는 분은 체크를 빼고 <em>등록</em>을 누르세요.', rpc: 'visitListReg',
    ok: ['위원들을 한꺼번에 등록했습니다', '새 명단은 엑셀이나 한글 표를 복사해 붙여넣으면 만들어집니다.'], go: () => enter('vice', 'home', { press: [REG, '#rm2', [field('방문시간'), '14:30']], hint: ['#rgok'] }) },
  event: { me: '더 해 보기 · 나는 교감입니다', say: '행사 내용을 채워 두었습니다. <em>저장</em>을 누르세요.', rpc: 'sevSave',
    ok: ['학교행사를 등록했습니다', '안전지킴이 화면의 「이번 주 학교행사」에 시간과 예상 인원이 함께 보입니다.'],
    go: () => enter('vice', 'home', { press: ['[data-sevadd]', ['#sevf [name=title]', '작은 음악회'], ['#sevf [name=st]', '15:00'], ['#sevf [name=et]', '16:00'], ['#sevf [name=target]', '학부모'], ['#sevf [name=n]', '40']], hint: ['#sevf button.p'] }) },
  morning: { me: '더 해 보기 · 나는 교감입니다', say: '아침 8시에 이런 알림이 옵니다. 화면 위쪽에 뜬 <em>알림</em>을 누르세요.',
    ok: ['오늘 올 방문자를 확인했습니다', '방문이 없는 날에는 알림이 오지 않습니다.'], go: async () => { await enter('vice', 'home'); await must('staff', 'todayNow', []); } },
  ledger: { me: '더 해 보기 · 나는 교감입니다', say: '방문자 등록대장입니다. 들어오고 나간 시각과 처리한 사람이 한 줄에 남습니다. 천천히 둘러보세요.', go: () => enter('vice', 'visit', { look: '#lf' }) }
};
const ORDER = Object.keys(STEPS), NAME = { apply: '방문 신청', approve: '담임이 되어 승인하기', pass: '승인증 보기', gate: '교문에서 확인하기', repeat: '매주 오는 강사 등록', list: '모임 명단 등록', event: '학교행사 등록', morning: '아침 알림', ledger: '등록대장' };
const finished = new Set();
const after = k => ORDER[ORDER.indexOf(k) + 1];
function paint() {
  $$('.steps [data-step]').forEach(b => { const k = b.dataset.step, d = finished.has(k); b.setAttribute('aria-current', k === cur); b.classList.toggle('done', d); b.firstElementChild.textContent = d ? '✓' : ORDER.indexOf(k) + 1; });
  $$('[data-role]').forEach(b => b.setAttribute('aria-pressed', !cur && b.dataset.role === ($('.stage').dataset.on === 'visit' ? 'visitor' : role)));
  $('#prev').disabled = !cur || cur === 'apply'; $('#next').textContent = !cur ? '1단계부터 따라 하기' : after(cur) ? '다음' : '설치 방법 보기';
}
function tell(me, say) { $('#me').textContent = me; $('#say').innerHTML = say; }
function clear() { $('.guide').hidden = false; $('#ok').hidden = $('#note-visit').hidden = $('#note-staff').hidden = $('#start').hidden = true; }
let busy = false;
async function step(k) {
  if (busy) return; busy = true;
  try {
    clear(); cur = k; tell(STEPS[k].me, STEPS[k].say); paint();
    $('#nav').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    await STEPS[k].go(); if (k === 'pass' || k === 'ledger') finished.add(k);
  } finally { busy = false; }
}
function done() {
  const s = STEPS[cur]; if (!s || !s.ok) return; finished.add(cur); paint();
  Object.values(frames).forEach(f => f.contentWindow.postMessage({ t: 'unhint', look: cur === 'apply' && f === frames.visit ? '#ticket' : '' }, '*'));
  $('#ok b').textContent = s.ok[0]; $('#ok p').textContent = s.ok[1]; $('#oknext').textContent = '다음: ' + NAME[after(cur)]; $('#ok').hidden = false;
}
const next = () => { const k = cur ? after(cur) : 'apply'; if (k) step(k); else $('#how').scrollIntoView({ behavior: 'smooth' }); };
async function roam(id) {
  clear(); cur = ''; tell('자유롭게 둘러보기', id === 'visitor' ? '학부모 휴대폰 화면입니다. 원하는 대로 눌러 보세요.' : who(id) + ' 화면입니다. 원하는 대로 눌러 보세요.');
  if (id === 'visitor') await openVisit(); else await enter(id, 'home'); paint();
  $('#nav').scrollIntoView({ behavior: 'smooth' });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !W) return;
  if (b.dataset.step) step(b.dataset.step); else if (b.dataset.role) roam(b.dataset.role);
  else if (b.id === 'next' || b.id === 'oknext') next(); else if (b.id === 'prev') step(ORDER[ORDER.indexOf(cur) - 1]);
  else if (b.id === 'okstay') $('#ok').hidden = true; else if (b.id === 'reset') start();
});
let SQL;
async function start() {
  $('#load').hidden = false;
  try { SQL = SQL || await initSqlJs(); await seed(SQL); finished.clear(); clear(); cur = ''; await enter('grade3', 'home'); await openVisit(); tell('시작 전', '<em>따라 하기 시작</em>을 누르면 1단계부터 차례로 안내합니다.'); paint(); $('.guide').hidden = true; $('#load').hidden = true; $('#start').hidden = false; }
  catch (x) { console.error(x); $('#load').textContent = '체험 화면을 열지 못했어요. 크롬이나 엣지 최신판에서 다시 열어 주세요.'; }
}
start();
}
