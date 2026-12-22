/* 옆으로 읽기 연습장 — 앱 안의 연습용 인터넷에서 새 탭을 열어 확인하는 활동.
   학생이 고르고 적은 것은 이 기기의 브라우저 안에만 저장한다(서버로 보내지 않음). */
(() => {
  const CASES = window.SR_CASES, TOPICS = window.SR_TOPICS, CHECKS = window.SR_CHECKS;
  const PRAC = CASES.filter(c => !c.set);
  const V = { o: ['○', '맞음'], p: ['△', '일부만 맞음'], x: ['×', '맞지 않음'], q: ['?', '아직 모름'] };
  const SAY = { same: '같은 말', diff: '다른 말', none: '그 이야기 없음' };
  const CAN = !/claude/.test(location.hostname); // 미리 보기 주소에서는 인쇄 · 파일 저장이 막혀 단추를 감춘다
  const byId = id => CASES.find(c => c.id === id);
  const topicOf = c => TOPICS.concat(CHECKS).find(t => t.id === c.topic);
  const inSet = s => CASES.filter(c => c.set === s), setDone = s => inSet(s).every(c => runs(c.id).length);
  const noOf = c => CASES.filter(x => x.topic === c.topic).indexOf(c) + 1;

  // ---- 저장
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem('sr:' + k); if (v != null) return JSON.parse(v); } catch (e) {} return k in mem ? mem[k] : d; },
    set(k, v) { mem[k] = v; try { localStorage.setItem('sr:' + k, JSON.stringify(v)); } catch (e) {} },
    clear() { Object.keys(mem).forEach(k => delete mem[k]); try { Object.keys(localStorage).filter(k => k.startsWith('sr:')).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
  };
  const blank = () => ({ first: null, about: false, seen: [], say: {}, help: false, src: null, ev: [], final: null, why: '', done: false });
  const load = id => Object.assign(blank(), store.get('c.' + id, null) || {});
  const runs = id => store.get('r.' + id, []);

  // ---- 만들기 도우미
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    const add = c => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else e.append(c.nodeType ? c : document.createTextNode(String(c))); };
    kids.forEach(add);
    return e;
  }
  const set = (el, ...k) => el.replaceChildren(...k.flat(Infinity).filter(x => x != null && x !== false));
  const p = (cls, t) => h('p', { class: cls, text: t });
  const btn = (cls, t, fn, extra) => h('button', Object.assign({ type: 'button', class: cls, onclick: fn }, extra || {}), t);
  const verdicts = (cur, pick, label, off) => h('div', { class: 'verd', role: 'group', 'aria-label': label },
    Object.entries(V).map(([k, [m, t]]) => btn('v v-' + k, [h('i', { 'aria-hidden': 'true', text: m }), h('span', { text: t })], () => pick(k), { 'aria-pressed': String(cur === k), disabled: off })));
  const vtag = k => k ? h('span', { class: 'vt v-' + k }, h('i', { 'aria-hidden': 'true', text: V[k][0] }), V[k][1]) : h('span', { class: 'vt none', text: '아직' });

  // ---- 틀
  const app = document.getElementById('app');
  const main = h('main', { id: 'main', class: 'wrap' });
  const NAV = [['#start', '연습 문제'], ['#real', '진짜로 해 보기'], ['#log', '내 기록'], ['#guide', '선생님 안내']];
  const nav = h('nav', { class: 'nav', 'aria-label': '화면 고르기' });
  set(app, h('header', { class: 'top' }, h('div', { class: 'wrap' }, h('a', { class: 'brand', href: '#start' }, h('b', { text: '옆으로 읽기 연습장' }), h('span', { text: '새 탭을 열어 다른 곳에서 확인하기' })), nav)), main,
    h('footer', { class: 'foot wrap' }, p('', '화면 속 글은 모두 연습용 화면 · 고르고 적은 것은 이 기기에만 저장됨 · 이름 적지 않기'), p('', '디지털 교육콘텐츠 교사연구협회 뭉클 · 2026 역사 교사학습공동체 자유과제')));
  function render() {
    const hash = location.hash || '#start';
    set(nav, NAV.map(([u, t]) => h('a', { href: u, class: (u === hash || (u === '#start' && byId(hash.slice(1)))) ? 'on' : '', 'aria-current': u === hash ? 'page' : null, text: t })));
    const c = byId(hash.slice(1));
    document.body.className = c ? 'wide' : '';
    set(main, c ? caseView(c) : hash === '#real' ? realView() : hash === '#log' ? logView() : hash === '#guide' ? guideView() : homeView());
    document.title = (c ? c.title + ' · ' : '') + '옆으로 읽기 연습장';
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);

  // ---- 첫 화면
  const STEPS = [['멈추기', '바로 믿지 않고 처음 생각 적기'], ['만든 곳 알아보기', '누가 왜 만든 글인지 보기'], ['다른 곳 견주기', '새 탭을 열어 두 곳 이상 찾기'], ['처음 출처 찾기', '맨 처음 나온 자료 따라가기']];
  function homeView() {
    const next = PRAC.find(c => !runs(c.id).length) || PRAC[0];
    const card = c => { const r = runs(c.id), last = r[r.length - 1], going = !last && load(c.id).first; return h('a', { class: 'ci' + (last ? ' done' : ''), href: '#' + c.id }, h('span', { class: 'n', text: noOf(c) }), h('span', { class: 'ct' }, h('b', { text: c.title }), h('small', { text: (c.set ? '혼자서' : c.hint ? '도움말 보며' : '혼자서') + (last ? (c.set ? ' · 보냄' : ' · 풀었음') : going ? ' · 푸는 중' : '') }))); };
    return [
      h('section', { class: 'hero' }, h('div', { class: 'tx' }, h('h1', null, '한 곳만 보면 속기 쉽다.', h('br'), '옆을 보자!'),
        p('sub', '나는 어린이 역사 신문의 확인 기자. 편집장이 맡긴 글을 신문에 실어도 되는지, 새 탭을 열어 확인하기. 맞는 글도 있고 틀린 글도 있음.'),
        h('a', { class: 'btn', href: '#' + next.id, text: runs(next.id).length ? '첫 문제 다시 풀기' : '「' + next.title + '」부터 풀기' })),
        h('img', { src: 'img/hero.jpg', alt: '노트북 옆으로 떠오른 여러 화면을 바라보는 초등학생 두 명을 그린 그림' })),
      h('ol', { class: 'steps' }, STEPS.map(([t, s]) => h('li', null, h('b', { text: t }), h('span', { text: s })))),
      TOPICS.map(t => h('section', { class: 'topic' }, h('div', { class: 'th' }, h('img', { src: t.img, alt: '' }), h('div', null, h('h2', { text: t.name }), p('', t.desc))),
        h('div', { class: 'cl' }, CASES.filter(c => c.topic === t.id).map(card)))),
      h('section', { class: 'topic chk' }, h('div', { class: 'th' }, h('div', null, h('h2', { text: '확인 문제' }), p('', '연습 앞뒤로 풀어 견주어 보기. 도움말이 없고, 답은 세 문제를 다 보낸 뒤에 나옴'))),
        h('div', { class: 'cks' }, CHECKS.map(k => h('div', null, h('h3', { text: k.name }), p('nt', k.desc), h('div', { class: 'cl one' }, inSet(k.id).map(card))))))];
  }

  // ---- 문제 화면
  const norm = s => (s || '').toLowerCase().replace(/[\s·「」『』“”"'?!.,]/g, '');
  function search(c, q) { const n = norm(q); return n.length < 1 ? [] : c.pages.map((pg, i) => ({ pg, i, s: pg.kw.filter(k => n.includes(norm(k))).length })).filter(x => x.s > 0).sort((a, b) => (b.s > 1) - (a.s > 1) || a.i - b.i); }

  function caseView(c) {
    let st = load(c.id), warned = false;
    const save = () => store.set('c.' + c.id, st);
    let tabs = [{ k: 'start' }], cur = 0;
    const browser = h('section', { class: 'br', 'aria-label': '연습용 인터넷' }), book = h('aside', { class: 'bk', 'aria-label': '기록장' }), result = h('div');
    const name = t => t.k === 'start' ? c.start.site : t.k === 'about' ? '만든 곳: ' + (t.i == null ? c.start.site : c.pages[t.i].site) : t.k === 'page' ? c.pages[t.i].site : '찾기';
    const open = t => {
      const same = tabs.findIndex(x => x.k === t.k && x.i === t.i && t.k !== 'search');
      if (same >= 0) cur = same; else { tabs.splice(cur + 1, 0, t); cur++; }
      if (t.k === 'about' && t.i == null) st.about = true;
      if (t.k === 'page' && !st.seen.includes(t.i)) st.seen.push(t.i);
      save(); draw(); browser.querySelector('.pg').scrollTop = 0;
      if (browser.getBoundingClientRect().top < 0) browser.scrollIntoView({ block: 'start' });
    };
    const locked = () => !st.first;
    const newTab = () => { const i = tabs.findIndex(x => x.k === 'search'); if (i >= 0) { cur = i; draw(); if (browser.getBoundingClientRect().top < 0) browser.scrollIntoView({ block: 'start' }); } else { cur = tabs.length - 1; open({ k: 'search', q: '', res: null }); } };

    function drawBrowser() {
      const t = tabs[cur];
      const strip = h('div', { class: 'tabs', role: 'tablist', 'aria-label': '열린 탭' }, tabs.map((x, i) => h('div', { class: 'tab' + (i === cur ? ' on' : '') },
        h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === cur), onclick: () => { cur = i; draw(); } }, name(x)),
        i > 0 && h('button', { type: 'button', class: 'cx', 'aria-label': name(x) + ' 탭 닫기', onclick: () => { tabs.splice(i, 1); if (cur >= i) cur--; draw(); } }, '×'))),
        h('button', { type: 'button', class: 'plus' + (st.first && !st.seen.length && t.k !== 'search' ? ' glow' : ''), disabled: locked(), onclick: newTab }, h('i', { 'aria-hidden': 'true', text: '+' }), '새 탭'));
      set(browser, strip, h('div', { class: 'pg', role: 'tabpanel', tabindex: '0' }, t.k === 'search' ? searchPane(t) : t.k === 'about' ? aboutPane(t) : pagePane(t)));
      const on = strip.querySelector('.tab.on'); if (on) strip.scrollLeft = Math.max(0, on.offsetLeft - 40);
    }
    function searchPane(t) {
      const inp = h('input', { type: 'text', 'aria-label': '찾을 말', placeholder: '찾을 말 쓰기', maxlength: 60, autocomplete: 'off' }); inp.value = t.q;
      const go = q => { t.q = q; t.im = false; t.res = q.trim() ? search(c, q) : null; draw(); };
      const goIm = () => { t.q = ''; t.im = true; t.res = c.pages.map((pg, i) => ({ pg, i })).filter(x => x.pg.im); draw(); };
      const chips = c.hint || st.help;
      return [h('form', { class: 'sf', onsubmit: e => { e.preventDefault(); go(inp.value); } }, inp, h('button', { type: 'submit', class: 'btn' }, '찾기')),
        !c.set && h('div', { class: 'chips' }, chips ? [h('span', { text: '이렇게 찾아보기' }), c.chips.map(q => btn('chip', q, () => go(q)))] : btn('chip', '막힐 때 도움말 보기', () => { st.help = true; save(); draw(); })),
        c.start.img && c.pages.some(x => x.im) && h('div', { class: 'imq' }, btn('chip', [h('img', { src: c.start.img, alt: '' }), '처음 글의 사진으로 찾기'], goIm, { 'aria-pressed': String(!!t.im) }), t.im && h('span', { class: 'nt', text: '같은 사진이나 닮은 사진이 실린 곳' })),
        t.res && (t.res.length ? h('ul', { class: 'res' }, t.res.map(({ pg, i }) => h('li', null, btn('', [h('span', { class: 'sn', text: pg.site }), h('b', { text: pg.t }), h('span', { class: 'sp', text: pg.body[0] })], () => open({ k: 'page', i })), st.seen.includes(i) && h('em', { text: '열어 봄' }))))
          : p('empty', '찾은 것이 없음. 낱말을 줄이거나 다른 말로 바꾸어 찾기')),
        !t.res && p('empty', '알고 싶은 것을 짧은 낱말로 쓰기')];
    }
    function aboutPane(t) {
      const s = t.i == null ? c.start : c.pages[t.i], a = t.i == null ? c.about : { body: s.about };
      return h('article', { class: 'art ab' }, p('site', a.t || s.site), h('h2', { text: a.t ? '이 답을 만든 것' : '이 글을 만든 곳' }), h('ul', null, a.body.map(x => h('li', { text: x }))));
    }
    function pagePane(t) {
      const s = t.k === 'start' ? c.start : c.pages[t.i];
      const img = s.img && h('figure', null, h('img', { src: s.img, alt: s.alt || '' }), h('figcaption', { text: s.cap || '' }));
      const ab = btn('btn line', s.ai ? 'AI는 어떻게 답할까' : '만든 곳 알아보기', () => open({ k: 'about', i: t.i }), { disabled: locked() });
      if (s.ai) return h('article', { class: 'art chat' }, p('site', s.site + ' · ' + s.by), h('div', { class: 'q' }, p('', s.q)), h('div', { class: 'a' }, h('img', { src: 'img/robot.jpg', alt: '' }), h('div', null, s.body.map(x => p('', x)))), ab, t.k === 'start' && firstAsk());
      return h('article', { class: 'art' }, p('site', [s.site, s.by, s.date].filter(Boolean).join(' · ')), h('h2', { text: s.t }), img, s.body.map(x => p('bd', x)), ab, t.k === 'start' && firstAsk(),
        t.k === 'page' && h('div', { class: 'say' }, h('span', { text: '처음 글과 견주면' }), h('div', { class: 'seg', role: 'group', 'aria-label': '처음 글과 견주면' }, Object.entries(SAY).map(([k, v]) => btn('', v, () => { st.say[t.i] = k; save(); draw(); }, { 'aria-pressed': String(st.say[t.i] === k), disabled: st.done })))));
    }

    // 좁은 화면에서는 기록장이 아래에 있으므로 처음 생각을 글 바로 밑에서도 고르게 한다
    const firstAsk = () => !st.first && h('div', { class: 'fa' }, h('p', { class: 'askbox' }, h('b', { text: '편집장' }), c.ask), h('b', { text: '글만 읽고, 처음 생각 고르기' }), verdicts(null, k => { st.first = k; save(); draw(); }, '처음 생각'));
    function step(n, t, ok, ...kids) { return h('li', { class: 'st' + (ok ? ' ok' : '') }, h('h3', null, h('i', { 'aria-hidden': 'true', text: ok ? '✓' : n }), t), kids); }
    function drawBook() {
      const n = st.seen.length;
      st.ev = st.ev.filter(i => st.seen.includes(i));
      const why = h('textarea', { rows: 3, maxlength: 300, placeholder: '예: 박물관 사진을 보니 지붕이 한 겹이라서', disabled: st.done }); why.value = st.why;
      why.addEventListener('input', () => { st.why = why.value; save(); });
      const finish = () => {
        if (n < 2 && !warned) { warned = true; draw(); return; }
        st.done = true; const r = runs(c.id); r.push({ first: st.first, final: st.final, seen: n, about: st.about, help: st.help, src: st.src, ev: st.ev.slice(), why: st.why }); store.set('r.' + c.id, r); save(); draw();
        result.scrollIntoView({ block: 'start' });
      };
      set(book, h('h2', { text: '기록장' }), h('p', { class: 'askbox' }, h('b', { text: '편집장' }), c.ask), p('cl', '확인할 말'), p('claim', c.claim), h('ol', null,
        step(1, '멈추기', !!st.first, p('nt', st.first ? '처음 생각' : '글만 읽고, 처음 생각 고르기'), verdicts(st.first, k => { st.first = k; save(); draw(); }, '처음 생각', !!st.first && (n > 0 || st.about || st.done))),
        step(2, '만든 곳 알아보기', st.about, p('nt', st.about ? '처음 글을 만든 곳을 봄' : '글 아래 단추 누르기')),
        step(3, '다른 곳 견주기', n >= 2, n ? h('ul', { class: 'seen' }, st.seen.map(i => h('li', null, btn('', c.pages[i].site, () => open({ k: 'page', i })), h('span', { class: st.say[i] ? '' : 'no', text: st.say[i] ? SAY[st.say[i]] : '견주기 전' })))) : p('nt', '새 탭을 열어 두 곳 이상 찾기')),
        step(4, '처음 출처 찾기', st.src != null, n ? h('label', { class: 'sel' }, h('span', { class: 'nt', text: '본 것 가운데 맨 처음 자료에 가장 가까운 것' }), (() => { const s = h('select', { disabled: st.done }, h('option', { value: '', text: '고르기' }), st.seen.map(i => h('option', { value: String(i), text: c.pages[i].site + ' · ' + c.pages[i].t })), h('option', { value: '-1', text: '아직 못 찾음' })); s.value = st.src == null ? '' : String(st.src); s.addEventListener('change', () => { st.src = s.value === '' ? null : +s.value; save(); draw(); }); return s; })()) : p('nt', '다른 곳을 찾은 다음에 고르기'))),
        h('div', { class: 'last' + (n || st.about ? '' : ' off') }, h('h3', { text: '마지막 판단' }), verdicts(st.final, k => { st.final = k; save(); draw(); }, '마지막 판단', st.done || !(n || st.about)),
          n > 0 && h('fieldset', { class: 'ev' }, h('legend', { class: 'nt', text: '근거로 낼 자료(하나 이상)' }), st.seen.map(i => { const b = h('input', { type: 'checkbox', disabled: st.done }); b.checked = st.ev.includes(i); b.addEventListener('change', () => { st.ev = b.checked ? st.ev.concat(i) : st.ev.filter(x => x !== i); save(); draw(); }); return h('label', null, b, h('span', { text: c.pages[i].site + ' · ' + c.pages[i].t })); })),
          h('label', { class: 'why' }, h('span', { class: 'nt', text: '자료에서 찾은 것과 까닭' }), why),
          warned && !st.done && n < 2 && p('warn', '다른 곳을 ' + n + '곳만 봄. 한 곳 더 찾아보거나, 그대로 마치려면 한 번 더 누르기'),
          !st.done && btn('btn', '편집장에게 보내기', finish, { disabled: !st.final || (n > 0 && !st.ev.length) })));
    }
    function drawResult() {
      if (!st.done) return set(result);
      if (c.set && !setDone(c.set)) {
        const rest = inSet(c.set).filter(x => !runs(x.id).length);
        return set(result, h('section', { class: 'rs' }, h('div', { class: 'rh wait' }, h('h2', { text: '편집장에게 보냄' }), p('', '답과 까닭은 ' + topicOf(c).name + ' 세 문제를 다 보낸 뒤에 나옴. 남은 문제 ' + rest.length + '개')), h('div', { class: 'rb' }, h('a', { class: 'btn', href: '#' + rest[0].id, text: '다음 문제 · ' + rest[0].title }))));
      }
      const right = st.final === c.ans, og = c.pages.findIndex(x => x.role === 'origin');
      const list = c.set ? inSet(c.set) : PRAC, nx = list[list.indexOf(c) + 1];
      const srcMsg = og < 0 ? '이 문제에는 맨 처음 자료가 따로 없음. 그 일을 잘 아는 곳을 여럿 보는 것이 중요' : st.src === og ? '맨 처음 자료에 가장 가까운 것을 찾음: ' + c.pages[og].site : (st.seen.includes(og) ? '처음 자료에 가장 가까운 것은 ' : '아직 열어 보지 않은 자료가 있음. 처음 자료에 가장 가까운 것은 ') + c.pages[og].site;
      const weak = st.ev.filter(k => !c.pages[k].real && !c.pages[k].ok && !/도서관/.test(c.pages[k].site)), evMsg = !st.ev.length ? '근거로 낸 자료가 없음' : weak.length ? '근거로 낸 자료 가운데 다시 볼 것: ' + weak.map(k => c.pages[k].site).join(', ') + ' (무엇을 보고 썼는지 알 수 없음)' : '근거로 낸 자료: ' + st.ev.map(k => c.pages[k].site).join(', ');
      set(result, h('section', { class: 'rs' }, h('div', { class: 'rh ' + (right ? 'good' : 'more') }, h('h2', { text: right ? '근거와 맞는 판단' : '한 번 더 살펴보기' }),
        h('div', { class: 'flow' }, h('span', null, '처음 생각 ', vtag(st.first)), h('span', null, '마지막 판단 ', vtag(st.final)), h('span', null, '자료로 보면 ', vtag(c.ans))),
        !right && c.near && c.near[st.final] && p('', c.near[st.final])),
        h('div', { class: 'rg' }, h('div', null, h('h3', { text: '왜 그럴까' }), h('ul', { class: 'wl' }, c.why.map(x => h('li', { text: x }))), p('lesson', c.lesson), c.behind && p('behind', c.behind)),
          h('div', null, h('h3', { text: '내가 읽은 길' }), h('ul', { class: 'wl' }, h('li', { text: '본 곳 ' + st.seen.length + ' / ' + c.pages.length }), h('li', { text: st.about ? '처음 글을 만든 곳을 확인함' : '처음 글을 만든 곳은 보지 않음' }), h('li', { text: evMsg }), h('li', { text: srcMsg })))),
        h('h3', { text: '이 문제에 나온 자료' }),
        h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, ['자료', '무엇인가', '처음 글과', '내가 고른 것'].map(x => h('th', { text: x })))), h('tbody', null, c.pages.map((pg, k) => h('tr', null, h('td', { 'data-l': '자료' }, h('b', { text: pg.site }), h('br'), pg.t), h('td', { 'data-l': '무엇인가' }, pg.real ? ['실제 자료를 짧게 옮긴 것', pg.url && [h('br'), h('a', { href: pg.url, target: '_blank', rel: 'noopener', text: '원래 자료 열기' })], pg.src && [h('br'), h('small', { text: pg.src })]] : pg.copy ? '연습용으로 꾸민 글 · 처음 글을 옮긴 것' : pg.ok ? '연습용으로 꾸민 기록 찾기 화면' : '연습용으로 꾸민 글'), h('td', { 'data-l': '처음 글과', text: SAY[pg.say] }), h('td', { 'data-l': '내가 고른 것', text: !st.seen.includes(k) ? '열지 않음' : st.say[k] ? SAY[st.say[k]] + (st.say[k] === pg.say ? ' ✓' : '') : '견주지 않음' })))))),
        p('nt', '처음 글은 연구회가 연습용으로 꾸민 것' + (c.id === 'a1' ? '이나, AI의 답은 2023년에 실제로 알려진 것을 줄여 옮김' : '') + (c.pages.some(x => x.real) ? ' · 실제 자료는 2026년 12월에 확인' : '')),
        h('div', { class: 'rb' }, !c.set && btn('btn line', '처음부터 다시', () => { st = blank(); save(); tabs = [{ k: 'start' }]; cur = 0; warned = false; draw(); window.scrollTo(0, 0); }), nx ? h('a', { class: 'btn', href: '#' + nx.id, text: '다음 문제 · ' + nx.title }) : h('a', { class: 'btn', href: c.set ? '#log' : '#real', text: c.set ? '내 기록 보기' : '진짜로 해 보기' }))));
    }
    function draw() { drawBrowser(); drawBook(); drawResult(); }
    draw();
    return [h('div', { class: 'chd' }, h('a', { href: '#start', text: '← 문제 고르기' }), h('h1', { text: c.title }), h('span', { class: 'lv', text: topicOf(c).name + ' ' + noOf(c) + ' · ' + (c.hint ? '도움말 보며' : '혼자서') })), c.set && !st.done && p('nt ckn', '확인 문제. 새 탭을 열어 스스로 찾을 말을 정하기'), h('div', { class: 'play' }, browser, book), result];
  }

  // ---- 진짜로 해 보기
  function realView() {
    const d = store.get('real', {}), put = (k, v) => { d[k] = v; store.set('real', d); };
    const f = (k, label, ph, rows) => { const e = rows ? h('textarea', { rows, placeholder: ph || '', maxlength: 400 }) : h('input', { type: 'text', placeholder: ph || '', maxlength: 120 }); e.value = d[k] || ''; e.addEventListener('input', () => put(k, e.value)); return h('label', { class: 'fd' }, h('span', { text: label }), e); };
    const vd = (k, label) => { const w = h('div', { class: 'fd' }); const dr = () => set(w, h('span', { text: label }), verdicts(d[k], x => { put(k, x); dr(); }, label)); dr(); return w; };
    const q = f('q', '찾을 말', '짧은 낱말로 쓰기');
    const go = (t, base) => { const a = h('a', { class: 'btn line', target: '_blank', rel: 'noopener', text: t }), up = () => { a.href = base + encodeURIComponent((d.q || '').trim()); }; up(); q.querySelector('input').addEventListener('input', up); a.addEventListener('click', e => { if (!(d.q || '').trim()) { e.preventDefault(); q.querySelector('input').focus(); } }); return a; };
    return [h('div', { class: 'pg-h' }, h('h1', { text: '진짜로 해 보기' }), p('', '요즘 보거나 들은 이야기 하나를 골라 진짜 인터넷에서 옆으로 읽기. 선생님이나 어른과 함께 하기')),
      h('section', { class: 'sheet' }, h('h2', { text: '1 멈추기' }), f('what', '따져 볼 이야기', '예: 영상에서 본 가야 이야기'), f('where', '본 곳', '예: 짧은 영상, 친구 말, AI 답변'), vd('first', '처음 생각')),
      h('section', { class: 'sheet' }, h('h2', { text: '2 만든 곳 알아보기' }), f('who', '누가 왜 만들었나', '모르면 ‘모름’')),
      h('section', { class: 'sheet' }, h('h2', { text: '3 다른 곳 견주기' }), q, h('div', { class: 'rb' }, go('네이버에서 찾기', 'https://search.naver.com/search.naver?query='), go('구글에서 찾기', 'https://www.google.com/search?q=')),
        p('nt', '이름, 전화번호, 학교 이름은 쓰지 않기 · 맨 위에 나온 글이 늘 맞는 것은 아님 · AI가 간추린 답도 다시 확인하기 · 사진이나 영상 장면은 ‘사진으로 찾기’로 처음 올라온 곳 찾기'), h('div', { class: 'two' }, f('s1', '찾은 곳 1', '누리집 이름'), f('t1', '하는 말', '')), h('div', { class: 'two' }, f('s2', '찾은 곳 2', '누리집 이름'), f('t2', '하는 말', ''))),
      h('section', { class: 'sheet' }, h('h2', { text: '4 처음 출처 찾기' }), f('org', '맨 처음 자료', '못 찾았으면 ‘못 찾음’')),
      h('section', { class: 'sheet' }, h('h2', { text: '마지막 판단' }), vd('last', '이제 어떻게 보나'), f('why', '그렇게 본 까닭', '', 3), f('tell', '알리기', '누구에게 어떻게 알릴까. 예: 친구에게 내가 찾은 자료를 보여 주기', 2), h('div', { class: 'rb' }, CAN && btn('btn', '인쇄하기', () => window.print()), btn('btn line', '새로 쓰기', e => arm(e.currentTarget, '한 번 더 누르면 지워짐', () => { store.set('real', {}); render(); }))))];
  }
  function arm(b, t, fn) { if (b.dataset.on) return fn(); const o = b.textContent; b.dataset.on = 1; b.textContent = t; setTimeout(() => { delete b.dataset.on; b.textContent = o; }, 4000); }

  // ---- 내 기록
  function logView() {
    const ck = CHECKS.map(k => { const L = inSet(k.id).map(c => ({ c, a: runs(c.id)[0] })).filter(x => x.a); return { k, L, full: L.length === inSet(k.id).length }; });
    const rows = PRAC.map(c => ({ c, r: runs(c.id) })).filter(x => x.r.length);
    const R = rows.map(x => ({ c: x.c, a: x.r[0], n: x.r.length }));
    const cnt = (k, w) => { const s = R.filter(x => x.c.ans === k); return s.length ? s.filter(x => x.a[w] === k).length + ' / ' + s.length : '–'; };
    const team = h('input', { type: 'text', maxlength: 20, placeholder: '모둠 이름(이름 쓰지 않기)', 'aria-label': '모둠 이름' }); team.value = store.get('team', ''); team.addEventListener('input', () => store.set('team', team.value));
    const csv = () => {
      const q = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
      const L = [['모둠', '주제', '문제', '도움말 보며/혼자서', '처음 생각', '마지막 판단', '자료로 보면', '본 곳 수', '만든 곳 확인', '막힐 때 도움말', '근거로 낸 자료', '까닭', '푼 횟수']].concat(R.concat(...ck.filter(x => x.full).map(x => x.L.map(y => ({ c: y.c, a: y.a, n: runs(y.c.id).length })))).map(({ c, a, n }) => [team.value, topicOf(c).name, c.title, c.hint ? '도움말 보며' : '혼자서', V[a.first][1], V[a.final][1], V[c.ans][1], a.seen, a.about ? '예' : '아니요', a.help ? '예' : '아니요', (a.ev || []).map(k => c.pages[k].site).join(' / '), a.why, n]));
      const u = URL.createObjectURL(new Blob(['\ufeff' + L.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); const a = h('a', { href: u, download: 'side-reading-log.csv' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    };
    return [h('div', { class: 'pg-h' }, h('h1', { text: '내 기록' }), p('', '문제마다 처음 풀었을 때의 기록을 보여 줌')),
      ck.some(x => x.full) && h('div', { class: 'tw' }, h('table', { class: 'sum ck' }, h('thead', null, h('tr', null, ['확인 문제', ...ck.map(x => x.k.name)].map(x => h('th', { text: x })))), h('tbody', null, [
        ['근거와 맞게 판단한 것', x => x.L.filter(y => y.a.final === y.c.ans).length + ' / ' + x.L.length], ['한 문제에서 본 곳', x => (x.L.reduce((s, y) => s + y.a.seen, 0) / x.L.length).toFixed(1) + '곳'], ['만든 곳을 확인한 문제', x => x.L.filter(y => y.a.about).length + ' / ' + x.L.length], ['까닭을 쓴 문제', x => x.L.filter(y => (y.a.why || '').trim().length > 4).length + ' / ' + x.L.length]
      ].map(([t, fn]) => h('tr', null, h('td', { text: t }), ck.map(x => h('td', { text: x.full ? fn(x) : '–' }))))))),
      !R.length && !ck.some(x => x.full) ? h('div', { class: 'sheet' }, p('', '아직 푼 문제가 없음'), h('a', { class: 'btn', href: '#start', text: '문제 고르기' })) : [
        h('div', { class: 'tw' }, h('table', { class: 'sum' }, h('thead', null, h('tr', null, ['가려낸 것', '처음 생각', '옆으로 읽은 뒤'].map(x => h('th', { text: x })))), h('tbody', null, [['o', '맞는 말을 맞다고 함'], ['p', '맞는 부분과 틀린 부분을 나눔'], ['x', '맞지 않는 말을 가려냄'], ['q', '아직 모르는 것을 모른다고 함']].map(([k, t]) => h('tr', null, h('td', { text: t }), h('td', { text: cnt(k, 'first') }), h('td', { text: cnt(k, 'final') })))))),
        p('nt', '모두 의심하면 첫 줄이 줄고, 모두 믿으면 셋째 줄이 줄어듦. 네 줄이 함께 늘어야 잘 가려내는 것'),
        h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, ['문제', '처음 생각', '마지막 판단', '본 곳', '만든 곳'].map(x => h('th', { text: x })))), h('tbody', null, R.map(({ c, a }) => h('tr', null, h('td', { 'data-l': '문제' }, h('a', { href: '#' + c.id, text: c.title })), h('td', { 'data-l': '처음 생각' }, vtag(a.first)), h('td', { 'data-l': '마지막 판단' }, vtag(a.final), a.final === c.ans ? ' ✓' : ''), h('td', { 'data-l': '본 곳', text: a.seen + '곳' }), h('td', { 'data-l': '만든 곳', text: a.about ? '확인함' : '보지 않음' })))))),
        h('div', { class: 'sheet row' }, team, CAN && btn('btn line', '인쇄하기', () => window.print()), CAN && btn('btn line', '표 파일로 저장', csv), btn('btn line', '모두 지우기', e => arm(e.currentTarget, '한 번 더 누르면 지워짐', () => { store.clear(); render(); })))]];
  }

  // ---- 선생님 안내
  const MAILMAP = [
    ['대상', '15세 학생의 평가(PISA)', '초등 5~6학년의 수업과 연습'],
    ['역할', '신문사 기자. 관리자가 뉴스 확인을 맡김(47쪽)', '어린이 역사 신문의 확인 기자. 편집장이 글을 맡김'],
    ['환경', '모의 인터넷에서 새 탭을 열고 검색(48~50쪽)', '앱 안의 연습용 인터넷. 진짜 검색으로 이어 가기'],
    ['만든 곳', '글쓴이와 출처의 신뢰도를 더 찾아볼 수 있게 함(50쪽)', '글마다 만든 곳 알아보기'],
    ['판단', '정확함 · 일부 정확함 · 부정확함(48쪽)', '맞음 · 일부만 맞음 · 맞지 않음에 ‘아직 모름’을 더함. 처음 자료를 찾지 못한 역사 문제가 있기 때문'],
    ['근거', '참고한 자료의 주소와 찾은 정보를 함께 냄(48쪽)', '근거로 낼 자료를 고르고 찾은 것과 까닭을 씀'],
    ['소재', '국제 뉴스(세계경제포럼과 옷)', '김해의 유적과 옛 기록, 우리나라 역사 상식, AI 답변, 사진과 영상, 과학, 건강과 음식, 광고와 후기'],
    ['도움', '도움말이 적을수록 어려움(45쪽)', '도움말 보며 → 혼자서 → 진짜로 해 보기'],
    ['마친 뒤', '답을 냄(51쪽)', '원래 자료 주소와 까닭, 내가 읽은 길을 보여 줌']
  ];
  const KMAP = [
    ['B1 정보 탐색 · 수집: 알맞은 검색어로 찾기', '새 탭에서 찾을 말을 정해 검색. 혼자서 푸는 문제에는 검색어 도움말이 없음'],
    ['B2-1 출처 · 만든 사람 · 만든 때로 믿을 만한지 판단', '만든 곳 알아보기. 「불타는 숭례문」의 날짜, 「키가 크는 젤리」의 후기 쓴 사람'],
    ['B2-2 여러 관점과 치우침 살피기', '다른 곳 견주기. 「부서지지 않는 필통」처럼 한쪽 말만 모인 글, 「명성황후의 사진」처럼 의견이 갈리는 글'],
    ['B2-3 AI가 준 정보의 오류 · 빠진 것 알아보기', 'AI 답변 문제 네 개와 「연자루의 진짜 모습」'],
    ['B2-4 기준을 세워 AI 결과가 맞는지 평가', '맞음 · 일부만 맞음 · 맞지 않음 · 아직 모름 가운데 고르고 근거로 낼 자료와 까닭 쓰기'],
    ['C3 출처를 밝혀 투명하게 만들기', '확인하지 못한 책은 출처로 쓰지 않기(AI 답변 4), 진짜로 해 보기의 ‘알리기’']
  ];
  function guideView() {
    const sec = (t, ...k) => h('section', { class: 'sheet' }, h('h2', { text: t }), k), ul = a => h('ul', { class: 'wl' }, a.map(x => h('li', { text: x })));
    return [h('div', { class: 'pg-h' }, h('h1', { text: '선생님 안내' })),
      sec('무엇을 연습하나', ul(['수평적 읽기(lateral reading): 읽던 글을 벗어나 새 탭을 열고, 다른 자료로 그 글의 출처와 내용을 확인하는 방법', '국내 연구에서 쓴 예: 정현선(2020)은 와인버그(Wineburg) 연구를 소개하며 ‘수평적 읽기(lateral reading)’라고 옮김(25쪽). 수평 · 평행 · 측면 읽기처럼 다르게 옮긴 글도 있음', '학생에게는 ‘옆으로 읽기’로 소개. 연구회가 붙인 쉬운 이름', '만든 곳 알아보기(2걸음)가 수평적 읽기의 중심. 다른 곳 견주기(3걸음)에는 여러 자료의 내용을 비교하는 상호 비교(corroboration)가 함께 들어 있음'])),
      sec('수업에서 쓰는 순서(40분 예시)', ul(['5분: 확인 기자 역할 알려 주기. 「연자루의 진짜 모습」을 교사가 화면으로 시범. 생각을 소리 내어 말하며 새 탭 열기', '15분: ‘도움말 보며’ 문제를 모둠이 두 개', '15분: ‘혼자서’ 문제를 하나씩. 다른 주제에서 골라도 됨. 처음 생각과 마지막 판단이 달라진 까닭 나누기', '5분: 내 기록에서 표 보기. 맞는 말까지 의심하지 않았는지 살피기', '시간은 수업해 보기 전 어림. 반에 맞게 조절'])),
      sec('살펴볼 점', ul(['연습 문제 ' + PRAC.length + '개 가운데 ' + Object.entries(V).map(([k, v]) => v[1] + ' ' + PRAC.filter(c => c.ans === k).length).join(', ') + '. 무조건 의심하면 틀리게 만듦', '「특허 받은 음료」는 맞는 정보로 잘못 알게 하는 글, 「불타는 숭례문」은 진짜 영상에 새 날짜를 붙인 글, 「부서지지 않는 필통」은 모두 한 회사에서 나온 글', '검색 결과 맨 위에는 일부러 옮겨 적은 글이나 근거 없는 글을 둠', '맞힌 개수보다 몇 곳을 보고 어떤 까닭을 댔는지 보기', '한 번의 수업으로 효과가 오래간다고 보기 어렵다는 연구가 있음. 며칠 뒤 다시 하고 진짜 검색으로 이어 가기', '이 앱의 기록은 수업용. 검증된 검사 도구가 아님'])),
      sec('확인 문제 쓰는 법', ul(['처음 확인 세 문제는 연습 전에, 나중 확인 세 문제는 연습 뒤에(할 수 있으면 며칠 뒤에) 혼자 풀기', '두 묶음의 문제가 서로 다름. 맞지 않음 · 맞음 · 일부만 맞음이 하나씩. 학생에게는 미리 알려 주지 않기', '맞힌 개수, 본 곳의 수, 만든 곳을 확인했는지, 까닭을 썼는지를 나란히 보여 줌', '연구회가 만든 문제이고 두 묶음의 어려운 정도가 같은지 검증하지 않음. 점수 차이를 수업 효과라고 단정하지 않기'])),
      sec('우리나라 초등 기준과 견주기', p('', '한국교육학술정보원 연구자료 「초·중학생 AI·디지털 리터러시 수준 측정을 위한 프레임워크 개발」(김한성·장윤재·김보아, 2026)의 하위 역량과 견줌. 연구자 의견이고 기관의 공식 기준은 아님. 이 자료에 ‘수평적 읽기’라는 말은 나오지 않으며, 짝지은 것은 연구회의 해석'),
        h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, ['프레임워크의 역량', '이 연습장의 활동'].map(x => h('th', { text: x })))), h('tbody', null, KMAP.map(r => h('tr', null, h('td', { 'data-l': '역량' }, h('b', { text: r[0] })), h('td', { 'data-l': '활동', text: r[1] }))))))),
      sec('PISA 2029 MAIL 초안과 견주기', p('', 'OECD가 2026년에 낸 미디어·인공지능 리터러시(MAIL) 평가틀 초안의 예시 과제(47~51쪽)를 참고해 초등 역사 수업에 맞게 재구성함. 초안이라 바뀔 수 있고, 이 앱은 OECD가 만들거나 인정한 것이 아님'),
        h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, ['견줄 점', 'MAIL 초안', '이 연습장'].map(x => h('th', { text: x })))), h('tbody', null, MAILMAP.map(r => h('tr', null, h('td', { 'data-l': '견줄 점' }, h('b', { text: r[0] })), h('td', { 'data-l': 'MAIL 초안', text: r[1] }), h('td', { 'data-l': '이 연습장', text: r[2] }))))))),
      h('details', { class: 'sheet' }, h('summary', { text: '문제별 답 보기' }), h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, ['문제', '따져 볼 말', '자료로 보면', '배울 점'].map(x => h('th', { text: x })))), h('tbody', null, CASES.map(c => h('tr', null, h('td', { 'data-l': '문제', text: c.title }), h('td', { 'data-l': '따져 볼 말', text: c.claim }), h('td', { 'data-l': '자료로 보면' }, vtag(c.ans)), h('td', { 'data-l': '배울 점', text: c.lesson }))))))),
      sec('바탕이 된 연구와 자료', ul(['OECD (2026). Navigating an evolving digital world: First draft of the PISA 2029 Media and Artificial Intelligence Literacy (MAIL) assessment framework. 31, 43, 47~51쪽', 'OECD / European Union (2026). Empowering learners for the age of AI: An AI literacy framework for primary and secondary education. 29쪽(AI가 만든 역사 사건 해석을 1·2차 자료로 확인하는 수업 예)', 'Wineburg, S., & McGrew, S. (2019). Lateral reading and the nature of expertise. Teachers College Record, 121(11), 1–40.', '정현선 (2020). 인공지능 시대의 미디어 리터러시의 오래된 과제와 새로운 과제. 새국어교육, 125, 7–37쪽(수평적 읽기 25, 28쪽)', '김한성 · 장윤재 · 김보아 (2026). 초·중학생 AI·디지털 리터러시 수준 측정을 위한 프레임워크 개발. 한국교육학술정보원 연구자료 RM 2026-5. 38, 42쪽', 'Caulfield, M.의 SIFT(멈추기 · 출처 조사 · 더 나은 자료 찾기 · 처음 맥락 따라가기)', '연자루 사진: 국립중앙박물관 소장 유리건판 000345, 공공누리 제1유형 / 분산성 사진: 문화재청, 공공누리 제1유형', '문제에 나온 실제 자료의 주소는 문제를 마친 뒤 표에 나옴. 2026년 12월에 확인', '그림: ChatGPT로 그림(연자루 그림, 옛 책상, 만리장성, 문어, 낙타, 북극곰, 당근, 감자, 젤리, 상어, 분홍 호수, 로봇, 첫 화면)']))];
  }

  // 시험용(자동 점검에서만 씀)
  window.SR = { search, byId };
  render();
})();
