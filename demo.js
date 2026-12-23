// 체험판 조종석: 가상 학교 자료를 넣고, 방문자 화면과 교직원 화면(iframe)을 메모리 안의 서버에 이어 줍니다.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const PW = 'demo-only-pass', IP = '10.0.0.1', KEY = 'https://push.demo/';
const pad = n => String(n).padStart(2, '0');
const kst = (min = 0) => new Date(Date.now() + 9 * 3600e3 + min * 60e3).toISOString();
const today = () => kst().slice(0, 10);
const day = n => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d; };
const weekday = (n, dir = 1) => { const d = day(n); while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + dir); return d.toISOString().slice(0, 10); };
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

let W, env, sql, jar, store, role, seq = 0;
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
  sql = new SQL.Database(); jar = { visit: {}, staff: {} }; store = { visit: {}, staff: {} }; role = '';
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
  const N = weekday(2); add(N, '14:00', '강사', '진소울', '2205', 'grade3', '생태 수업 협의', { '소속(업체)': '숲놀이연구회', 상태: '대기', 확정일: '', 확정시간: '', 처리일시: '', 처리자: '' });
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
    if (id === 'visitor') banner('visit', n.t, n.b, '방문자 휴대폰', () => openVisit('#mine'));
    else { const m = id.slice(6); if (/^visit-today/.test(n.tag) && m !== role) return; banner('staff', n.t, n.b, who(m), () => { if (/^visit-today/.test(n.tag)) return enter(m, 'home'); light('approve'); enter(m, 'visit'); }); }
  }, 350);
  return { status: 201, text: async () => '' };
}
const timers = {};
function banner(side, t, b, to, fn) {
  const e = $('#note-' + side); e.querySelector('small').textContent = to; e.querySelector('b').textContent = t; e.querySelector('span').textContent = b;
  e.onclick = () => { e.hidden = true; fn(); }; e.hidden = false; clearTimeout(timers[side]); timers[side] = setTimeout(() => e.hidden = true, 20000);
  $('#tab-' + side).classList.add('dot'); if (getComputedStyle($('.tabs')).display === 'none') $('#tab-' + side).classList.remove('dot');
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
addEventListener('message',e=>{if(e.source!==P)return;const m=e.data||{};if(m.t==='res'){const f=wait[m.id];delete wait[m.id];f&&f(m.d)}else if(m.t==='refresh'){try{if(D&&!document.querySelector('#modal.on'))load()}catch(x){}}else if(m.t==='go'){goTo(m.p)}else if(m.t==='fill')fill()});
function goTo(p,k){k=k||0;let ok=false;try{ok=!!D}catch(x){}if(ok){if(page!==p)go(p)}else if(k<60)setTimeout(()=>goTo(p,k+1),80)}
if(C.go)addEventListener('DOMContentLoaded',()=>goTo(C.go));
function press(l,k){k=k||0;if(!l.length)return;let ok=false;try{ok=!!D}catch(x){}const e=ok&&document.querySelector(l[0]);if(e&&e.offsetParent!==null){e.click();setTimeout(()=>press(l.slice(1)),350)}else if(k<60)setTimeout(()=>press(l,k+1),80)}
if(C.press)addEventListener('DOMContentLoaded',()=>setTimeout(()=>press(C.press),300));
function fill(k){k=k||0;let ok=false;try{ok=!!window.__sn&&!!CONF}catch(x){}if(!ok){if(k<60)setTimeout(()=>fill(k+1),80);return}
 const q=s=>document.querySelector(s),set=(s,v)=>{const e=q(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
 const nb=[...document.querySelectorAll('#tkn')][0];if(nb&&!q('#ticket').classList.contains('hide'))nb.click();document.querySelectorAll('.tabs button')[0].click();
 const d=new Date(tm+'T00:00');while(d.getDay()%6===0||HOL.has(d.toLocaleDateString('sv-SE')))d.setDate(d.getDate()+1);pick(d.toLocaleDateString('sv-SE'));
 setType('학부모');set('[name=방문시간]','15:00');set('[name=방문자성명]',C.names[Math.floor(Math.random()*C.names.length)]);set('[name=연락처]','010-0000-'+String(1000+Math.floor(Math.random()*8999)));
 set('[name=학년]','3');set('[name=학생이름]','이봄');q('.agree input[required]').checked=true;setTimeout(()=>{vchk();q('#sub').scrollIntoView({block:'end'});scrollTo(0,document.body.scrollHeight)},60)}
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
  frames[side].srcdoc = html.replace('<head>', () => '<head>' + boot(Object.assign({ side, store: store[side], names: ['이한봄', '정다솜', '송아름', '권마루', '배하랑'] }, cfg)));
}
const openVisit = (hash, fill) => { tab('visit'); $('#note-visit').hidden = true; return show('visit', { path: '/visit', hash, fill, ep: KEY + 'visitor' }); };
async function enter(id, go, press) {
  jar.staff = {}; await must('staff', 'pwLogin', [id, PW, true]); role = id; tab('staff'); $('#note-staff').hidden = true; mark();
  return show('staff', { path: '/staff', go, press, ep: KEY + 'staff-' + id });
}
function mark() { $$('[data-role]').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === role)); $('#who').textContent = role ? who(role) : '로그인 화면'; }
function tab(side) { $('.stage').dataset.on = side; ['visit', 'staff'].forEach(s => $('#tab-' + s).setAttribute('aria-selected', s === side)); $('#tab-' + side).classList.remove('dot'); }

addEventListener('message', async e => {
  const m = e.data || {}, side = m.demo, f = frames[side]; if (!f || e.source !== f.contentWindow) return;
  if (m.t === 'store') store[side][m.k] = m.v;
  else if (m.t === 'nav') { if (m.u === '/guard') step('gate'); else if (/^\/staff|^\/$/.test(m.u)) enter(role || 'grade3', 'home'); else if (/^\/visit/.test(m.u)) openVisit(); }
  else if (m.t === 'rpc') {
    let d; try { d = await call(side, m.fn, m.args); if (m.fn === 'pwLogin' && d.error) d = await call(side, m.fn, [m.args[0], PW, true]); } catch (x) { d = { error: '체험판에서 처리하지 못했어요.' }; }
    if (m.fn === 'pwLogin' && d.ok && !d.ok.first) return enter(m.args[0]);
    if (m.fn === 'logout') { role = ''; mark(); }
    f.contentWindow.postMessage({ t: 'res', id: m.id, d }, '*');
    if (side === 'visit' && m.fn === 'submitVisit' && d.ok) frames.staff.contentWindow.postMessage({ t: 'refresh' }, '*');
  }
});

const STEPS = {
  apply: ['학부모가 휴대폰으로 신청합니다. 예시가 채워져 있으니 맨 아래 「방문 신청하기」를 누르세요. 담임에게 알림이 바로 갑니다.', () => openVisit('', true)],
  approve: ['담임 화면입니다. 노란 줄이 승인을 기다리는 신청이에요. 「승인」을 누르면 방문자 휴대폰으로 알림이 갑니다.', () => enter('grade3', 'visit')],
  gate: ['안전지킴이 화면입니다. 오늘 올 분의 「입교」를 눌러 보세요. 잘못 눌렀다면 「입교 취소」로 되돌리고, 그 기록도 남습니다.', () => enter('guard1', 'home')],
  event: ['교감 화면입니다. 손님이 많은 날은 「학교행사 등록」 한 번으로 지킴이 화면에 행사와 예상 인원이 뜹니다.', () => enter('vice', 'home')],
  repeat: ['교감 화면의 등록 창입니다. 달력에서 오는 날을 여러 개 누르거나 「매주」를 누르면 방과후강사처럼 되풀이해 오는 분을 한 번에 등록합니다.', () => enter('vice', 'home', ['[data-reg]', '#rgd'])],
  list: ['명단으로 등록하는 창입니다. 저장해 둔 학교운영위원회 명단에서 못 오는 분만 체크를 빼고 날짜와 시간, 목적을 정해 등록합니다.', () => enter('vice', 'home', ['[data-reg]', '#rm2'])],
  morning: ['평일 아침 8시에 가는 알림입니다. 화면 위쪽에 뜬 알림을 누르면 오늘 방문 예정자가 열립니다.', async () => { await enter('vice', 'home'); await must('staff', 'todayNow', []); }],
  ledger: ['등록대장입니다. 누가 언제 들어오고 나갔는지, 누가 처리했는지 기간별로 찾아봅니다.', () => enter('vice', 'visit')]
};
function light(k) { $$('.steps [data-step]').forEach(b => b.setAttribute('aria-current', b.dataset.step === k)); $('#say').textContent = STEPS[k][0]; }
async function step(k, scroll) {
  light(k);
  if (scroll) $('#demo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  await STEPS[k][1]();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-step],[data-role],[data-tab],#reset'); if (!b || !W) return;
  if (b.dataset.step) step(b.dataset.step, !b.closest('.steps')); else if (b.dataset.role) enter(b.dataset.role, 'home'); else if (b.dataset.tab) tab(b.dataset.tab); else start();
});
let SQL;
async function start() {
  $('#load').hidden = false;
  try { SQL = SQL || await initSqlJs(); await seed(SQL); await enter('guard1', 'home'); await step('apply'); $('#load').hidden = true; }
  catch (x) { console.error(x); $('#load').textContent = '체험 화면을 열지 못했어요. 크롬이나 엣지 최신판에서 다시 열어 주세요.'; }
}
start();
}
