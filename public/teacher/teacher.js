/* 선생님 화면: 가입 · 로그인 · 반 만들기 · 수업 짜기 */
(() => {
  const { h, set } = App;
  const main = document.getElementById('main'), who = document.getElementById('who');
  // 과제별 활동 목록. limit = 한 차시에서 고른 활동에 쓰는 시간(분) 기준 — 지정과제는 도입 · 정리도 활동 목록에 들어 있어 40분
  const SETS = { literacy: { acts: window.LIT_ACTS, lessons: window.LIT_LESSONS, limit: 30, name: '자유과제' }, yeohang: { acts: window.YEO_ACTS, lessons: window.YEO_LESSONS, limit: 40, name: '지정과제' } };
  const oldYeohang = c => c.course === 'yeohang' && !c.plan.acts.some(a => /^y[1-6]-/.test(a)); // 활동 고르기 전에 만든 지정과제 반 = 모든 활동
  const planIds = c => new Set(oldYeohang(c) ? SETS.yeohang.acts.map(a => a.id) : c.plan.acts);
  const inp = (label, o = {}) => { const i = h('input', { type: o.type || 'text', maxlength: o.max || 40, placeholder: o.ph || '', autocomplete: o.auto || 'off', autocapitalize: 'off', spellcheck: 'false' }); if (o.value) i.value = o.value; const f = h('label', { class: 'f' }, h('span', { text: label }), i, o.help && h('small', { text: o.help })); f.input = i; return f; };
  const msgBox = () => { const p = h('p', { class: 'msg', role: 'status', hidden: true }); p.say = (t, ok) => { p.hidden = !t; p.textContent = t || ''; p.className = 'msg' + (ok ? ' ok' : ''); }; return p; };
  const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } finally { btn.disabled = false; } };
  const twice = (text, fn) => { let armed = false; const b = h('button', { type: 'button', class: 'btn ghost sm', text, onclick: () => { if (!armed) { armed = true; b.textContent = '한 번 더 누르면 ' + text; setTimeout(() => { armed = false; b.textContent = text; }, 4000); } else fn(b); } }); return b; };
  const studentUrl = c => location.origin + '/' + c.course + '/?c=' + c.code;
  const liveActs = c => SETS[c.course].acts.filter(a => a.live && c.plan.acts.includes(a.id));
  let me = null;

  // ---------- 가입 · 로그인
  function authView(cfg) {
    set(who);
    let tab = 'login';
    const box = h('div');
    const draw = () => {
      const msg = msgBox();
      const id = inp('아이디', { ph: '영문 소문자 · 숫자 4~20자', max: 20, auto: 'username' });
      const pw = inp('비밀번호', { type: 'password', max: 72, auto: tab === 'login' ? 'current-password' : 'new-password', help: tab === 'join' ? '8자 이상 · 다른 곳에서 쓰는 비밀번호는 쓰지 않기' : null });
      const pw2 = inp('비밀번호 한 번 더', { type: 'password', max: 72, auto: 'new-password' });
      const name = inp('표시 이름', { ph: '예: 명덕초 5학년 3반 담임', max: 20, help: '관리자에게 보이는 이름' });
      const code = inp('가입 코드', { max: 40, help: '연구회에서 받은 코드' });
      const go = h('button', { type: 'submit', class: 'btn', text: tab === 'login' ? '로그인' : '가입하기' });
      const form = h('form', { class: 'block narrow', onsubmit: e => { e.preventDefault(); busy(go, async () => {
        try {
          if (tab === 'join') {
            if (pw.input.value !== pw2.input.value) return msg.say('비밀번호 두 칸이 서로 다릅니다.');
            await Api.post('/teacher/signup', { loginId: id.input.value, password: pw.input.value, name: name.input.value, code: code.input.value });
          } else await Api.post('/teacher/login', { loginId: id.input.value, password: pw.input.value });
          boot();
        } catch (err) { msg.say(err.message); }
      }); } },
        h('div', { class: 'tabs', role: 'group', 'aria-label': '로그인 또는 가입' }, [['login', '로그인'], ['join', '처음 가입']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(tab === k), text: t, onclick: () => { tab = k; draw(); } }))),
        tab === 'join' && !cfg.signupOpen ? h('p', { class: 'msg', text: '지금은 가입을 받지 않습니다. 관리자에게 문의해 주세요.' }) : null,
        id, tab === 'join' ? name : null, pw, tab === 'join' ? [pw2, code] : null, msg, h('div', { class: 'rowbtn' }, go));
      set(box, form);
    };
    draw();
    set(main, h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: '선생님만 쓰는 화면' }), h('h2', { text: '로그인' })), box,
      h('p', { class: 'note', style: 'margin-top:12px', text: '학생은 로그인하지 않음 · 선생님이 알려 준 반 주소나 반 코드로 들어감' }));
  }

  // ---------- 비밀번호 바꾸기
  function pwForm(forced) {
    const msg = msgBox(), old = inp(forced ? '받은 임시 비밀번호' : '지금 비밀번호', { type: 'password', max: 72, auto: 'current-password' }), pw = inp('새 비밀번호', { type: 'password', max: 72, auto: 'new-password', help: '8자 이상' }), pw2 = inp('새 비밀번호 한 번 더', { type: 'password', max: 72, auto: 'new-password' });
    const go = h('button', { type: 'submit', class: 'btn', text: '비밀번호 바꾸기' });
    return h('form', { class: 'block narrow', onsubmit: e => { e.preventDefault(); busy(go, async () => {
      if (pw.input.value !== pw2.input.value) return msg.say('새 비밀번호 두 칸이 서로 다릅니다.');
      try { await Api.post('/teacher/password', { old: old.input.value, password: pw.input.value }); if (forced) boot(); else { msg.say('바꿨습니다.', true); old.input.value = pw.input.value = pw2.input.value = ''; } } catch (err) { msg.say(err.message); }
    }); } }, h('header', null, h('h3', { text: forced ? '새 비밀번호 정하기' : '비밀번호 바꾸기' })), forced && h('p', { class: 'note', text: '관리자가 비밀번호를 초기화했음 · 새 비밀번호를 정해야 이어서 쓸 수 있음' }), old, pw, pw2, msg, h('div', { class: 'rowbtn' }, go));
  }

  // ---------- 수업 짜기
  const sumOf = (course, ids, l) => SETS[course].acts.filter(a => a.l === l && ids.has(a.id)).reduce((s, a) => s + a.min, 0);
  function editor(cls, done) {
    let course = cls ? cls.course : 'literacy';
    let picked;
    const fresh = () => { picked = new Set(cls ? planIds(cls) : []); SETS[course].acts.filter(a => a.core).forEach(a => picked.add(a.id)); };
    fresh();
    const title = inp('반 이름', { ph: '예: 5학년 3반', max: 30, value: cls ? cls.title : '', help: '학생 화면 위쪽에 보임 · 학생 이름은 적지 않기' });
    const msg = msgBox(), body = h('div', { class: 'plan' });
    const draw = () => { const { acts: ACTS, lessons: LESSONS, limit: LIMIT } = SETS[course]; const nCore = ACTS.filter(a => a.core).length;
      hint.textContent = '뼈대 ' + nCore + '개는 늘 들어감 · 선택 ' + (ACTS.length - nCore) + '개에서 골라 차시를 채움 · 함께 하는 활동은 반 코드로 들어온 기기끼리 보고, 올린 것은 지울 때까지 남음 · 시간은 시범 수업 전 추정' + (course === 'yeohang' ? ' · 지정과제는 사료가 차시 사이에 이어져 뺄 수 있는 것이 도입 · 정리 위주임' : '');
      set(body, LESSONS.map(L => {
      const total = sumOf(course, picked, L.id);
      return [h('div', { class: 'lessonhead' }, h('span', { text: L.id + '차시 · ' + L.han + ' ' + L.name }), h('span', { class: 'total' + (total > LIMIT ? ' over' : ''), text: '고른 활동 ' + total + '분 / 기준 ' + LIMIT + '분' + (total > LIMIT ? ' · 넘침' : '') })),
        ACTS.filter(a => a.l === L.id).map(a => {
          const c = h('input', { type: 'checkbox' }); c.checked = picked.has(a.id); c.disabled = !!(a.core || a.soon);
          c.addEventListener('change', () => { c.checked ? picked.add(a.id) : picked.delete(a.id); draw(); });
          const lack = picked.has(a.id) ? (a.needs || []).filter(n => !picked.has(n)).map(n => ACTS.find(x => x.id === n).t) : [];
          return h('label', { class: (a.core ? 'core' : '') + (a.soon ? ' off' : '') }, c,
            h('span', null, a.t, h('small', { class: a.live ? 'together' : '', text: a.core ? '뼈대 · 빼지 못함' : a.soon ? '준비 중' : a.live ? '선택 · 함께 하는 활동(올린 것이 반에 쌓임)' : '선택' }), lack.length ? h('small', { class: 'warn', text: '먼저 필요한 활동: ' + lack.join(' · ') }) : null),
            h('span', { class: 'min', text: '약 ' + a.min + '분' }));
        })];
    })); };
    const hint = h('p', { class: 'note' });
    draw();
    const save = h('button', { type: 'button', class: 'btn', text: cls ? '고친 구성 저장' : '반 만들기', onclick: () => busy(save, async () => {
      const plan = { acts: SETS[course].acts.filter(a => picked.has(a.id) && !a.soon).map(a => a.id) };
      try { if (cls) await Api.put('/teacher/classes/' + cls.code, { title: title.input.value, plan }); else await Api.post('/teacher/classes', { title: title.input.value, course, plan }); done(); } catch (err) { msg.say(err.message); }
    }) });
    const COURSES = [['literacy', '자유과제 · 역사 콘텐츠 따져 보기'], ['yeohang', '지정과제 · 여항인의 발자국']];
    const pick = h('div', { class: 'tabs', role: 'group', 'aria-label': '과제 고르기' });
    const drawPick = () => set(pick, COURSES.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(course === k), text: t, onclick: () => { course = k; fresh(); drawPick(); draw(); } })));
    drawPick();
    return h('section', { class: 'block' }, h('header', null, h('p', { class: 'eyebrow', text: cls ? COURSES.find(x => x[0] === course)[1] : '과제를 고르고 반 이름 적기' }), h('h3', { text: cls ? cls.title + ' · 수업 구성 고치기' : '새 반 만들기' })),
      cls ? null : pick,
      hint, title, body, msg,
      h('div', { class: 'rowbtn' }, save, h('button', { type: 'button', class: 'btn ghost', text: '그만두기', onclick: done })));
  }

  // ---------- 함께 하는 활동 살피기(숨기기 · 지우기)
  const tryJson = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };
  const liveText = it => it.kind === 'text' ? it.body : it.kind === 'choice' ? ((((SETS.literacy.acts.find(x => x.id === it.act) || {}).opts || [])[Number(it.body)]) || (Number(it.body) + 1) + '번') + ' 고름' : it.kind === 'score' ? it.body + '점'
    : it.kind === 'log' ? tryJson(it.body, []).map(x => x.w).join(' · ') : (d => [d.t].concat((d.parts || []).map(p => p.k + ': ' + p.v)).join(' / '))(tryJson(it.body, {}));
  function livePanel(c) {
    const out = h('div', { style: 'display:flex;flex-direction:column;gap:12px' }), msg = msgBox();
    const acts = liveActs(c);
    const act = async body => { try { draw(await Api.post('/teacher/live/' + c.code, body)); msg.say(''); } catch (e) { msg.say(e.message); } };
    const draw = d => set(out, acts.map(a => {
      const items = d.items.filter(it => it.act === a.id);
      return h('div', { class: 'card' }, h('p', { class: 'k', text: a.l + '차시 · ' + a.t + ' · ' + items.length + '건' }),
        items.length ? h('div', { class: 'wall' }, items.map(it => h('div', { class: 'post' + (it.hidden ? ' hid' : '') }, h('b', { text: it.team + (it.hidden ? ' · 숨김' : '') }), h('p', { text: liveText(it) }),
          h('div', { class: 'rowbtn' }, h('button', { type: 'button', class: 'btn ghost sm', text: it.hidden ? '다시 보이기' : '숨기기', onclick: () => act({ action: it.hidden ? 'show' : 'hide', id: it.id }) }),
            h('button', { type: 'button', class: 'btn ghost sm', text: '지우기', onclick: () => act({ action: 'delete', id: it.id }) }))))) : h('p', { class: 'note', text: '올라온 것이 없음' }),
        items.length ? h('div', { class: 'rowbtn' }, twice('이 활동 모두 지우기', () => act({ action: 'clear', act: a.id }))) : null);
    }));
    const panel = h('div', { style: 'display:flex;flex-direction:column;gap:12px' },
      h('p', { class: 'note', text: '반 코드로 들어온 기기가 올린 것 · 4초마다 새로 받음 · 숨긴 것은 학생 화면에서 사라짐 · 지울 때까지 서버에 남음 · 반을 삭제하면 함께 지워짐' }), msg,
      acts.length ? out : h('p', { class: 'note', text: '이 반은 함께 하는 활동을 고르지 않음 · ‘구성 고치기’에서 고를 수 있음' }),
      acts.length ? h('div', { class: 'rowbtn' }, twice('이 반에 올라온 것 모두 지우기', () => act({ action: 'clear' }))) : null);
    if (acts.length) {
      const load = async () => { if (!panel.isConnected) return clearInterval(timer); if (document.hidden) return; try { draw(await Api.get('/teacher/live/' + c.code)); } catch (e) { msg.say(e.message); } };
      const timer = setInterval(load, 4000); setTimeout(load, 60);
    }
    return panel;
  }

  // ---------- 내 반
  async function dash() {
    set(who, h('span', { text: me.name + ' (' + me.loginId + ')' }), h('button', { type: 'button', class: 'btn ghost sm', text: '로그아웃', onclick: async () => { try { await Api.post('/logout', { kind: 'teacher' }); } catch (e) {} boot(); } }));
    if (me.mustChange) return set(main, h('div', { class: 'lead' }, h('h2', { text: '비밀번호를 새로 정해 주세요' })), pwForm(true));
    let classes = [];
    try { classes = (await Api.get('/teacher/classes')).classes; } catch (err) { return set(main, h('p', { class: 'msg', style: 'margin-top:24px', text: err.message })); }
    const area = h('div'), listEl = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
    const openEditor = cls => { set(area, editor(cls, dash)); area.scrollIntoView({ behavior: 'smooth' }); };
    const row = c => {
      const ids = planIds(c), mins = SETS[c.course].lessons.map(L => sumOf(c.course, ids, L.id)), u = studentUrl(c), more = h('div');
      const showQr = () => { const svg = App.share.qr(u); if (svg.setAttribute) svg.setAttribute('aria-label', c.title + ' 반으로 들어가는 QR 코드'); set(more, h('div', { class: 'qr' }, svg, h('div', { style: 'flex:1 1 240px;display:flex;flex-direction:column;gap:8px' }, h('p', { class: 'url', text: u }),
        h('div', { class: 'rowbtn' }, h('button', { type: 'button', class: 'btn sm', text: '주소 복사', onclick: e => { const b = e.currentTarget; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = '복사됨'; }, () => { b.textContent = '길게 눌러 복사'; }); } }), h('a', { class: 'btn ghost sm', href: u, target: '_blank', rel: 'noopener', text: '학생 화면 열어 보기' }))))); };
      return h('div', { class: 'block', style: 'margin-top:0' }, h('div', { class: 'classrow' }, h('span', { class: 'code', text: c.code }),
        h('span', null, h('b', { text: c.title + (c.closed ? ' · 닫힘' : '') }), h('span', { class: 'note', style: 'display:block', text: SETS[c.course].name + ' · 활동 ' + ids.size + '개 · 차시별 ' + mins.join(' · ') + '분' })),
        h('div', { class: 'rowbtn' }, h('button', { type: 'button', class: 'btn sm', text: '주소 · QR', onclick: showQr }), h('button', { type: 'button', class: 'btn ghost sm', text: '함께 활동 보기', onclick: () => set(more, livePanel(c)) }), h('button', { type: 'button', class: 'btn ghost sm', text: '구성 고치기', onclick: () => openEditor(c) }),
          h('button', { type: 'button', class: 'btn ghost sm', text: c.closed ? '다시 열기' : '닫기', onclick: async () => { try { await Api.put('/teacher/classes/' + c.code, { closed: !c.closed }); dash(); } catch (err) { alertMsg.say(err.message); } } }),
          twice('삭제', async () => { try { await Api.del('/teacher/classes/' + c.code); dash(); } catch (err) { alertMsg.say(err.message); } }))), more);
    };
    const alertMsg = msgBox();
    set(listEl, classes.length ? classes.map(row) : h('p', { class: 'note', text: '아직 만든 반이 없음' }));
    set(main, h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: '내 반 ' + classes.length + '개' }), h('h2', { text: '수업 짜기' })),
      h('p', { class: 'note', text: '반을 만들면 여섯 글자 반 코드가 생김 · 학생은 반 주소(QR)나 첫 화면의 반 코드 칸으로 들어옴 · 닫은 반은 학생 화면에 ‘닫힘’ 표시' }),
      alertMsg, listEl, h('div', { class: 'rowbtn', style: 'margin-top:16px' }, h('button', { type: 'button', class: 'btn', text: '새 반 만들기', onclick: () => openEditor(null) })), area,
      h('details', { class: 'fold', style: 'margin-top:24px' }, h('summary', { text: '비밀번호 바꾸기' }), pwForm(false)));
  }

  async function boot() {
    let cfg;
    try { cfg = await Api.get('/config'); me = (await Api.get('/me')).teacher; }
    catch (err) { return set(main, h('p', { class: 'msg', style: 'margin-top:24px', text: '서버에 닿지 못했습니다 · ' + err.message })); }
    me ? dash() : authView(cfg);
  }
  boot();
})();
