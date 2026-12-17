/* 관리자 설정: 구글 로그인(서버에 정해 둔 메일 하나만) · 가입 코드 · 교사 계정 · 반 */
(() => {
  const { h, set } = App;
  const main = document.getElementById('main'), who = document.getElementById('who');
  const msgBox = () => { const p = h('p', { class: 'msg', role: 'status', hidden: true }); p.say = (t, ok) => { p.hidden = !t; p.textContent = t || ''; p.className = 'msg' + (ok ? ' ok' : ''); }; return p; };
  const twice = (text, fn) => { let armed = false; const b = h('button', { type: 'button', class: 'btn ghost sm', text, onclick: () => { if (!armed) { armed = true; b.textContent = '한 번 더 누르면 ' + text; setTimeout(() => { armed = false; b.textContent = text; }, 4000); } else fn(); } }); return b; };
  const day = t => new Date(t * 1000).toLocaleDateString('ko-KR');

  function loginView(cfg) {
    set(who);
    const msg = msgBox(), btn = h('div');
    set(main, h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: '관리자만 쓰는 화면' }), h('h2', { text: '구글 계정으로 로그인' })),
      h('section', { class: 'block narrow' }, h('p', { class: 'note', text: '서버에 정해 둔 관리자 계정 하나만 들어올 수 있음 · 다른 구글 계정은 거절됨' }), btn, msg));
    if (!cfg.googleClientId) return msg.say('구글 로그인 설정(GOOGLE_CLIENT_ID)이 아직 없습니다.');
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => {
      google.accounts.id.initialize({ client_id: cfg.googleClientId, ux_mode: 'popup', callback: async r => { try { await Api.post('/admin/login', { credential: r.credential }); boot(); } catch (err) { msg.say(err.message); } } });
      google.accounts.id.renderButton(btn, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'ko' });
    };
    s.onerror = () => msg.say('구글 로그인 창을 불러오지 못했습니다.');
    document.head.append(s);
  }

  async function panel() {
    set(who, h('span', { text: '관리자' }), h('button', { type: 'button', class: 'btn ghost sm', text: '로그아웃', onclick: async () => { try { await Api.post('/logout', { kind: 'admin' }); } catch (e) {} boot(); } }));
    let d;
    try { d = await Api.get('/admin/overview'); } catch (err) { return set(main, h('p', { class: 'msg', style: 'margin-top:24px', text: err.message })); }
    const msg = msgBox();
    const act = async (path, body, okText) => { try { const r = await Api.post(path, body); await panel(); return r; } catch (err) { msg.say(err.message); } };
    const codeIn = h('input', { type: 'text', maxlength: 40, autocomplete: 'off' }); codeIn.value = d.signupCode;
    const temp = h('p', { class: 'msg ok', hidden: true });
    const tRow = t => h('tr', null, h('td', { text: t.login_id }), h('td', { text: t.name }), h('td', { text: (t.status === 'active' ? '사용 중' : '멈춤') + (t.must_change ? ' · 임시 비밀번호' : '') }), h('td', { text: t.classes + '개' }), h('td', { text: day(t.created_at) }),
      h('td', null, h('div', { class: 'rowbtn' },
        h('button', { type: 'button', class: 'btn ghost sm', text: t.status === 'active' ? '멈추기' : '다시 쓰게 하기', onclick: () => act('/admin/teachers/' + t.id, { action: t.status === 'active' ? 'block' : 'unblock' }) }),
        twice('비밀번호 초기화', async () => { try { const r = await Api.post('/admin/teachers/' + t.id, { action: 'reset' }); temp.hidden = false; temp.textContent = t.login_id + ' 임시 비밀번호: ' + r.tempPassword + ' · 이 화면을 벗어나면 다시 볼 수 없음 · 본인에게 직접 전하기'; } catch (err) { msg.say(err.message); } }),
        twice('삭제', () => act('/admin/teachers/' + t.id, { action: 'delete' })))));
    const cRow = c => h('tr', null, h('td', { text: c.code }), h('td', { text: c.title }), h('td', { text: c.login_id || '-' }), h('td', { text: c.closed ? '닫힘' : '열림' }), h('td', { text: day(c.created_at) }),
      h('td', null, twice('삭제', async () => { try { await Api.del('/admin/classes/' + c.code); panel(); } catch (err) { msg.say(err.message); } })));
    const tbl = (head, rows, empty) => rows.length ? h('div', { class: 'scroll' }, h('table', { class: 't' }, h('thead', null, h('tr', null, head.map(t => h('th', { text: t })))), h('tbody', null, rows))) : h('p', { class: 'note', text: empty });
    set(main, h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: '교사 ' + d.teachers.length + '명 · 반 ' + d.classes.length + '개' }), h('h2', { text: '관리자 설정' })), msg,
      h('section', { class: 'block' }, h('header', null, h('h3', { text: '가입 코드' })), h('p', { class: 'note', text: '이 코드를 아는 사람만 교사로 가입할 수 있음 · 비우면 가입을 받지 않음 · 새 나갔다고 생각되면 바꾸기' }),
        h('div', { class: 'rowbtn' }, h('label', { class: 'f', style: 'flex:1 1 240px' }, h('span', { text: '지금 가입 코드' }), codeIn), h('button', { type: 'button', class: 'btn', text: '저장', onclick: async () => { try { await Api.post('/admin/settings', { signupCode: codeIn.value }); msg.say('가입 코드를 저장했습니다.', true); } catch (err) { msg.say(err.message); } } }))),
      h('section', { class: 'block' }, h('header', null, h('h3', { text: '교사 계정' })), temp, tbl(['아이디', '표시 이름', '상태', '반', '가입한 날', ''], d.teachers.map(tRow), '아직 가입한 교사가 없음')),
      h('section', { class: 'block' }, h('header', null, h('h3', { text: '반' })), tbl(['반 코드', '반 이름', '만든 교사', '상태', '만든 날', ''], d.classes.map(cRow), '아직 만든 반이 없음')));
  }

  async function boot() {
    let cfg, me;
    try { cfg = await Api.get('/config'); me = await Api.get('/me'); }
    catch (err) { return set(main, h('p', { class: 'msg', style: 'margin-top:24px', text: '서버에 닿지 못했습니다 · ' + err.message })); }
    me.admin ? panel() : loginView(cfg);
  }
  boot();
})();
