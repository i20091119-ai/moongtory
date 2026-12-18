/* 두 앱이 함께 쓰는 부품. 저장은 이 기기의 브라우저 안에만 한다(서버로 보내지 않음). */
const App = (() => {
  let NS = 'app', CFG = null;
  const mem = {};
  let savedEl = null, savedTimer = 0;
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(NS + ':' + k); if (v != null) return JSON.parse(v); } catch (e) {}
      return (k in mem) ? mem[k] : d;
    },
    set(k, v) {
      mem[k] = v;
      try { localStorage.setItem(NS + ':' + k, JSON.stringify(v)); } catch (e) {}
      if (savedEl) { savedEl.classList.add('on'); clearTimeout(savedTimer); savedTimer = setTimeout(() => savedEl.classList.remove('on'), 1200); }
    },
    clear() {
      Object.keys(mem).forEach(k => delete mem[k]);
      try { Object.keys(localStorage).filter(k => k.startsWith(NS + ':')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    }
  };

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    const add = c => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else e.append(c.nodeType ? c : document.createTextNode(String(c))); };
    kids.forEach(add);
    return e;
  }

  const set = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));

  // ---- 보여 주는 부품
  // 블록 머리 그림: 갈래 이름(낱말 · 도입 · 활동 · 사료 · 함께 · 정리 · 마무리)에 따라 고른다
  const ICONS = [[/낱말/, 'term'], [/함께|토의/, 'people'], [/마무리|약속|돌아보기/, 'seal'], [/정리/, 'knot'], [/사료|사례/, 'scroll'], [/도입/, 'gate'], [/활동/, 'find']];
  const iconOf = t => { const m = ICONS.find(x => x[0].test(t || '')); return m ? m[1] : 'steps'; };
  const base = (document.currentScript && document.currentScript.src || '').replace(/core\.js.*$/, '');
  const block = (eyebrow, title, ...kids) => h('section', { class: 'block' }, h('header', null, h('span', { class: 'bi', 'aria-hidden': 'true', style: '--ic:url(' + base + 'img/ic_' + iconOf(eyebrow) + '.png)' }), eyebrow && h('p', { class: 'eyebrow', text: eyebrow }), h('h3', { text: title })), kids);
  // 활동 갈래 표시(뼈대 · 선택 · 함께 · 시간 · 이 활동만 열기)
  const meta = a => h('p', { class: 'meta noprint' }, h('span', { class: 'chip' + (a.core ? ' core' : ''), text: a.core ? '뼈대 활동' : '선택 활동' }), a.live && h('span', { class: 'chip live', text: '함께' }), h('span', { class: 'chip', text: '약 ' + a.min + '분' }), h('a', { href: '#/a/' + a.id, text: '이 활동만 열기' }));
  const note = t => h('p', { class: 'note', text: t });
  const ask = t => h('p', { class: 'ask', text: t });
  const cards = list => h('div', { class: 'cards' }, list.map(c => h('div', { class: 'card' + (c.hot ? ' hot' : '') },
    c.k && h('p', { class: 'k', text: c.k }), c.big && h('p', { class: 'big', text: c.big }), c.h && h('p', { class: 'h', text: c.h }), c.s && h('p', { class: 's', text: c.s }))));
  const guide = t => h('details', { class: 'guide' }, h('summary', { text: '선생님 안내' }), [].concat(t).map(x => h('p', { text: x })));
  const fold = (title, ...kids) => h('details', { class: 'fold' }, h('summary', { text: title }), kids);
  const fig = (src, alt, cap, map) => h('figure', { class: 'fig' + (map ? ' map' : '') }, h('img', { src, alt, loading: 'lazy' }), cap && h('figcaption', { text: cap }));
  const art = (src, alt, tall) => h('figure', { class: 'art' + (tall ? ' tall' : '') }, h('img', { src, alt, loading: 'lazy' }), h('figcaption', { text: '상상해서 그린 그림(ChatGPT)' }));
  const list = items => h('ul', { class: 'list' }, items.map(t => h('li', { text: t })));
  const table = (head, rows) => h('div', { class: 'scroll' }, h('table', { class: 't' }, h('thead', null, h('tr', null, head.map(t => h('th', { text: t })))), h('tbody', null, rows.map(r => h('tr', null, r.map(t => h('td', { text: t })))))));
  const two = (a, b) => h('div', { class: 'two' }, a, b);

  // 눌러서 뜻 보기
  function reveal(items, gz) {
    return h('div', { class: 'rev' }, items.map(it => {
      const b = h('button', { type: 'button', class: gz ? 'gz' : '', 'aria-expanded': 'false', onclick: () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true') },
        h('b', { text: it.q }), h('span', { text: it.a }));
      return b;
    }));
  }

  // ---- 적는 부품(적는 즉시 저장)
  function field(key, label, o = {}) {
    const inp = o.rows === 0 ? h('input', { type: 'text', placeholder: o.ph || '', maxlength: o.max || 200 }) : h('textarea', { rows: o.rows || 2, placeholder: o.ph || '', maxlength: o.max || 600 });
    inp.value = store.get(key, '');
    inp.addEventListener('input', () => { store.set(key, inp.value); o.on && o.on(inp.value); });
    return h('label', { class: 'f' }, h('span', { text: label }), o.help && h('small', { text: o.help }), inp);
  }
  function choice(key, label, options, o = {}) {
    let cur = store.get(key, null);
    const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': label });
    const draw = () => { set(wrap, ...options.map((t, i) => h('button', { type: 'button', 'aria-pressed': String(cur === i), text: t, onclick: () => { cur = (cur === i ? null : i); store.set(key, cur); draw(); o.on && o.on(cur); } }))); };
    draw();
    return h('div', { class: 'f' }, label && h('span', { text: label }), wrap);
  }
  function checks(key, items) {
    const cur = store.get(key, {});
    return h('div', { class: 'chk' }, items.map((t, i) => {
      const c = h('input', { type: 'checkbox' }); c.checked = !!cur[i];
      c.addEventListener('change', () => { cur[i] = c.checked; store.set(key, cur); });
      return h('label', null, c, h('span', { text: t }));
    }));
  }
  // 갈래 나누기: items [{id,t,a,why}] a=정답 갈래 번호(없으면 열린 질문)
  function sorter(key, items, buckets, o = {}) {
    const cur = store.get(key, {});
    let checked = false;
    const wrap = h('div', { class: 'sort' });
    const hasAns = items.some(it => it.a != null);
    const draw = () => {
      set(wrap, ...items.map(it => {
        const sel = cur[it.id];
        const st = checked && it.a != null && sel != null ? (sel === it.a ? ' right' : ' wrong') : '';
        return h('div', { class: 'it' + st }, h('b', { text: it.t }),
          h('div', { class: 'seg' }, buckets.map((b, i) => h('button', { type: 'button', 'aria-pressed': String(sel === i), text: b, onclick: () => { cur[it.id] = i; store.set(key, cur); draw(); } }))),
          st && h('p', { class: 'res', text: sel === it.a ? '맞음' + (it.why ? ' · ' + it.why : '') : '다시 생각해 보기' + (o.hint ? ' · ' + o.hint : '') }));
      }), hasAns && h('div', { class: 'rowbtn noprint' },
        h('button', { type: 'button', class: 'btn sm', text: checked ? '표시 숨기기' : '확인하기', onclick: () => { checked = !checked; draw(); } }),
        h('span', { class: 'note', text: Object.keys(cur).length + ' / ' + items.length + ' 고름' })));
    };
    draw();
    return wrap;
  }
  // 줄을 늘릴 수 있는 표: cols [{k,label,options?,ph?}]
  function rows(key, cols, o = {}) {
    let data = store.get(key, null);
    if (!Array.isArray(data) || !data.length) data = Array.from({ length: o.min || 3 }, () => ({}));
    const save = () => { store.set(key, data); o.on && o.on(data); };
    const body = h('tbody');
    const draw = () => {
      set(body, ...data.map((r, ri) => h('tr', null, cols.map(c => {
        let inp;
        if (c.options) { inp = h('select', { 'aria-label': c.label }, h('option', { value: '', text: '고르기' }), c.options.map(t => h('option', { value: t, text: t }))); inp.value = r[c.k] || ''; inp.addEventListener('change', () => { r[c.k] = inp.value; save(); }); }
        else { inp = h('input', { type: 'text', 'aria-label': c.label, placeholder: c.ph || '', maxlength: 120 }); inp.value = r[c.k] || ''; inp.addEventListener('input', () => { r[c.k] = inp.value; save(); }); }
        return h('td', { 'data-l': c.label }, inp);
      }), h('td', { class: 'x' }, h('button', { type: 'button', 'aria-label': '이 줄 지우기', text: '×', onclick: () => { data.splice(ri, 1); if (!data.length) data.push({}); save(); draw(); } })))));
    };
    draw();
    return h('div', { class: 'rows' }, h('table', null, h('thead', null, h('tr', null, cols.map(c => h('th', { text: c.label })), h('th'))), body),
      h('div', { class: 'rowbtn noprint' }, h('button', { type: 'button', class: 'btn ghost sm', text: '+ 줄 더하기', onclick: () => { if (data.length < (o.max || 12)) { data.push({}); save(); draw(); } } })));
  }
  const filled = (key, cols) => (store.get(key, []) || []).filter(r => r && cols.some(c => (r[c] || '').trim()));

  // 시 한 편: {title,author,han[],um[],tr[],notes[],img}
  function poem(p, o = {}) {
    const state = { um: !!o.um, tr: !!o.tr };
    const body = h('div', { class: 'body' });
    const draw = () => {
      set(body, 
        h('div', null, p.han.map((l, i) => [h('p', { class: 'han', lang: 'zh-Hant', text: l }), state.um && p.um && p.um[i] && h('p', { class: 'um', text: p.um[i] })])),
        h('div', { class: 'seg noprint' },
          p.um && p.um.length ? h('button', { type: 'button', 'aria-pressed': String(state.um), text: '읽는 소리', onclick: () => { state.um = !state.um; draw(); } }) : null,
          h('button', { type: 'button', 'aria-pressed': String(state.tr), text: '풀이', onclick: () => { state.tr = !state.tr; draw(); } })),
        state.tr && h('p', { class: 'tr' }, p.tr.map(l => h('span', { text: l }))),
        state.tr && p.notes && p.notes.length ? list(p.notes) : null,
        state.tr && h('p', { class: 'src', text: o.src || '풀이: 이성혜 박사 자문 자료' }));
    };
    draw();
    return h('div', { class: 'poem' + (p.img ? '' : ' noimg') }, body, p.img && fig(p.img, p.alt || (p.title + ' 장면을 그린 상상화'), '상상해서 그린 그림(ChatGPT) · 사료 아님'));
  }
  // 번호로 넘겨 보기
  function pager(key, n, render, o = {}) {
    let cur = Math.min(store.get(key, 0) || 0, n - 1);
    const nav = h('div', { class: 'pager noprint', role: 'group', 'aria-label': o.label || '번호 고르기' }), view = h('div');
    const draw = () => {
      set(nav, ...Array.from({ length: n }, (_, i) => h('button', { type: 'button', 'aria-pressed': String(i === cur), class: o.done && o.done(i) ? 'done' : '', text: (o.names ? o.names[i] : i + 1), onclick: () => { cur = i; store.set(key, cur); draw(); } })));
      set(view, render(cur));
    };
    draw();
    return h('div', { style: 'display:flex;flex-direction:column;gap:14px' }, nav, view);
  }

  // ---- 주소에 글 담기(서버 없이 다른 기기에서 열기)
  const share = {
    url(obj) { return location.href.split('#')[0] + '#v=' + LZString.compressToEncodedURIComponent(JSON.stringify(obj)); },
    read(hash) { try { return JSON.parse(LZString.decompressFromEncodedURIComponent(hash.slice(3))); } catch (e) { return null; } },
    bytes(u) { return new TextEncoder().encode(u).length; },
    qr(u) { try { const q = qrcode(0, 'L'); q.addData(u); q.make(); const d = h('div'); d.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); d.firstChild.setAttribute('role', 'img'); d.firstChild.setAttribute('aria-label', '이 글을 여는 QR 코드'); return d.firstChild; } catch (e) { return h('p', { class: 'note', text: '글이 너무 길어 QR 코드를 만들 수 없음 · 글을 줄이기' }); } }
  };
  // 글 카드: {t:제목, by:모둠, parts:[{k,v}], meta}
  const paper = d => h('article', { class: 'paper' }, h('h4', { text: d.t || '제목 없음' }),
    (d.parts || []).filter(p => (p.v || '').trim()).map(p => h('div', { class: 'part' }, h('b', { text: p.k }), h('p', { text: p.v }))),
    h('p', { class: 'meta', text: [d.by && ('쓴 모둠: ' + d.by), d.meta].filter(Boolean).join(' · ') }));
  function sharePanel(getObj) {
    const out = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
    const make = () => {
      const u = share.url(getObj()), n = share.bytes(u);
      const fit = n <= 132 ? '작은 태그(NTAG213)에도 들어감' : n <= 492 ? '중간 태그(NTAG215)부터 들어감' : n <= 854 ? '큰 태그(NTAG216)에만 들어감' : '태그에 담기 어려움 · QR 코드 쓰기 또는 글 줄이기';
      set(out, 
        h('p', { class: 'meter ' + (n <= 854 ? 'ok' : 'warn'), text: '주소 길이 ' + n + '자 · ' + fit }),
        h('div', { class: 'qr' }, share.qr(u), h('div', { style: 'flex:1 1 240px;display:flex;flex-direction:column;gap:8px' },
          h('p', { class: 'url', text: u }),
          h('div', { class: 'rowbtn noprint' },
            h('button', { type: 'button', class: 'btn sm', text: '주소 복사', onclick: e => { const b = e.currentTarget; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = '복사됨'; }, () => { b.textContent = '길게 눌러 복사'; }); } }),
            h('a', { class: 'btn ghost sm', href: u, target: '_blank', rel: 'noopener', text: '열어 보기' })))),
        note('글이 주소 안에 들어 있음(서버에 저장하지 않음). 태그 용량은 대략의 값 · 태그에 쓰기는 선생님 휴대전화의 태그 쓰기 앱으로.'));
    };
    return h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, h('div', { class: 'rowbtn noprint' }, h('button', { type: 'button', class: 'btn', text: '주소와 QR 코드 만들기', onclick: make })), out);
  }

  // ---- 화면 틀
  function render(keep) {
    const main = document.getElementById('main'), nav = document.getElementById('nav');
    const hash = location.hash || '#/';
    let nodes, on = null;
    if (CFG.record) { // 서버에 올린 글 카드 하나(짧은 주소로 들어옴)
      const d = CFG.record.doc;
      nodes = d ? [h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: CFG.title + ' · 기록 보기' }), h('h2', { text: d.t || '기록' })), paper({ t: d.t, by: CFG.record.team, parts: d.parts, meta: d.meta }), note(CFG.viewNote || ''), h('p', { class: 'note' }, h('a', { href: location.pathname, text: CFG.title + ' 처음으로' }))]
        : [h('div', { class: 'lead' }, h('h2', { text: '찾을 수 없는 기록' })), note('선생님이 내렸거나 주소가 잘못됨'), h('p', { class: 'note' }, h('a', { href: location.pathname, text: CFG.title + ' 처음으로' }))];
    } else if (hash.startsWith('#v=')) {
      const d = share.read(hash);
      nodes = d ? [h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: CFG.title + ' · 기록 보기' }), h('h2', { text: d.t || '기록' })), paper(d), note(CFG.viewNote || '')] : [h('div', { class: 'lead' }, h('h2', { text: '주소가 잘려서 글을 열 수 없음' })), note('주소 전체를 다시 복사해서 열기.')];
    } else {
      const L = CFG.lessons.find(l => hash === '#/' + l.id);
      if (L) {
        on = L.id;
        nodes = [h('div', { class: 'lead' + (L.img ? ' pic' : '') + (L.flip ? ' flip' : '') }, L.img && h('picture', null, L.th && L.th !== L.img && h('source', { media: '(max-width:720px)', srcset: L.th }), h('img', { class: 'bg', src: L.img, alt: '', style: L.pos ? 'object-position:' + L.pos : null })), h('div', { class: 'tx' }, h('p', { class: 'eyebrow', text: L.id + '차시 · ' + L.han + ' ' + L.name }), h('h2', { text: L.title }), h('p', { class: 'goal', text: L.goal }), L.img && h('p', { class: 'cap', text: '상상해서 그린 그림(ChatGPT)' }))), ...L.render().filter(Boolean)];
      } else if (hash.startsWith('#/a/') && CFG.single && (nodes = CFG.single(hash.slice(4)))) { /* 활동 하나만 */ }
      else nodes = CFG.home();
    }
    set(nav, ...CFG.lessons.map(l => h('a', { href: '#/' + l.id, class: on === l.id ? 'on' : '', 'aria-current': on === l.id ? 'page' : null }, h('i', { text: l.han }), l.id + '차시 ' + l.name)));
    let armed = false;
    const reset = h('button', { type: 'button', class: 'btn ghost sm', text: '적은 것 모두 지우기', onclick: () => { if (!armed) { armed = true; reset.textContent = '한 번 더 누르면 지워짐'; setTimeout(() => { armed = false; reset.textContent = '적은 것 모두 지우기'; }, 4000); } else { store.clear(); armed = false; render(true); } } });
    set(main, ...nodes, h('div', { class: 'orn', 'aria-hidden': 'true' }), h('div', { class: 'foot' }, h('span', { text: (CFG.footNote || '적은 내용은 이 기기에만 저장됨') + ' · 이름과 얼굴 사진은 적지 않기 · 그림은 상상해서 그린 것(ChatGPT)' }),
      h('div', { class: 'rowbtn' }, h('button', { type: 'button', class: 'btn ghost sm', text: '인쇄 · PDF 저장', onclick: () => window.print() }), reset)));
    const cur = nav.querySelector('.on'); if (!keep && cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2);
    if (!keep) window.scrollTo(0, 0);
    document.title = (on ? on + '차시 · ' : '') + CFG.title;
  }
  function start(cfg) {
    CFG = cfg; NS = cfg.ns; document.body.dataset.app = cfg.ns;
    set(document.body, 
      h('header', { class: 'top' }, h('div', { class: 'wrap' }, h('a', { class: 'brand', href: '#/' }, h('b', { text: cfg.title }), h('span', { text: cfg.sub })), cfg.badge && h('span', { class: 'badge', text: cfg.badge }), (savedEl = h('span', { class: 'saved', role: 'status', text: '저장됨' }))),
        h('nav', { class: 'nav', id: 'nav', 'aria-label': '차시' })),
      h('main', { class: 'wrap', id: 'main' }));
    window.addEventListener('hashchange', () => render());
    render();
  }
  const home = (o) => () => [
    h('div', { class: 'hero' + (o.side === 'right' ? ' right' : '') }, h('img', { src: o.img, alt: o.alt, style: o.pos ? 'object-position:' + o.pos : null }),
      h('div', { class: 'panel' }, h('p', { class: 'eyebrow', text: o.eyebrow }), h('h1', { text: CFG.title }), h('p', { class: 'sub', text: o.sub }), o.cap && h('p', { class: 'cap', text: o.cap }), h('a', { class: 'btn go', href: '#/' + CFG.lessons[0].id, text: CFG.lessons[0].id + '차시부터 시작 →' }))),
    h('div', { class: 'steps', style: '--cols:' + (CFG.lessons.length === 5 ? 5 : 3) }, CFG.lessons.map(l => h('a', { class: 'step' + (l.img ? '' : ' plain'), href: '#/' + l.id },
      l.img && h('img', { class: 'th', src: l.th || l.img, alt: '', loading: 'lazy', style: l.pos && (l.th || l.img) === l.img ? 'object-position:' + l.pos : null }), h('span', { class: 'gz', text: l.han }),
      h('span', { class: 'tx' }, h('small', { text: l.id + '차시' }), h('b', { text: l.name }), h('span', { text: l.title }))))),
    o.extra || null];

  return { start, home, store, h, set, meta, art, block, note, ask, cards, guide, fold, fig, list, table, two, reveal, field, choice, checks, sorter, rows, filled, poem, pager, share, paper, sharePanel, rerender: () => render(true) };
})();
