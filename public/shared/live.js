/* 함께 하는 활동: 질문 벽 · 주고받기 · 손들기 · 콘텐츠 지도 · 대결 · 전시관 · 기록관.
   올린 것은 반 안에 쌓이고, 선생님이 지울 때까지 남는다. 사람 이름 대신 모둠 이름만 쓴다. */
const Live = (() => {
  const { h, set, note, store, field, paper, share } = App;
  // 기기 표시: 내 글을 가려내는 데만 쓰는 무작위 글자. 사람을 알아볼 수 있는 정보가 아니다.
  const fresh = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  let who = '';
  try { who = localStorage.getItem('moong.who') || ''; if (!/^[a-f0-9]{24}$/.test(who)) { who = fresh(); localStorage.setItem('moong.who', who); } } catch (e) { who = fresh(); }
  const path = (code, act, id) => '/live/' + code + '/' + act + (id ? '/' + id : '');
  const get = (code, act) => Api.get(path(code, act) + '?w=' + who);
  const send = (code, act, body, team) => Api.post(path(code, act), { who, team: (team === undefined ? store.get('team', '') || '' : team || '').trim(), body });
  const drop = (code, act, id) => Api.del(path(code, act, id) + '?w=' + who);

  // 화면에 보이는 동안만 4초마다 새로 받는다. 화면에서 사라지면 멈춘다.
  function watch(el, load) {
    let busy = false, seen = false, idle = 0;
    const tick = async () => {
      if (!el.isConnected) { if (seen || ++idle > 5) clearInterval(timer); return; }
      const first = !seen; seen = true;
      if (document.hidden || busy) return;
      const r = el.getBoundingClientRect();
      if (!first && (r.bottom < -300 || r.top > innerHeight + 300)) return; // 처음 한 번은 어디에 있든 받는다
      busy = true; try { await load(); } catch (e) {} busy = false;
    };
    const timer = setInterval(tick, 4000);
    setTimeout(tick, 60);
  }
  const teamField = () => field('team', '모둠 이름', { rows: 0, max: 12, ph: '예: 3모둠', help: '사람 이름은 적지 않기' });
  const rule = () => note('우리 반만 봄 · 선생님이 지울 때까지 남음 · 선생님이 숨기거나 지울 수 있음');
  const status = () => h('p', { class: 'note', role: 'status' });
  const bars = (labels, counts) => { const top = Math.max(1, ...counts); return h('div', { class: 'bars' }, labels.map((k, i) => h('div', { class: 'bar' }, h('span', { text: k }), h('i', { style: 'width:' + Math.round(counts[i] / top * 100) + '%' }), h('b', { text: counts[i] + '' })))); };

  // 글 올리기(질문 벽 · 주고받기). stems를 주면 말머리를 골라 붙인다.
  function wall(code, act, o = {}) {
    const list = h('div', { class: 'wall', 'aria-live': 'polite' }), msg = status();
    const inp = h('input', { type: 'text', maxlength: 100, placeholder: o.ph || '한 줄로 쓰기' });
    let stem = '';
    const stems = o.stems ? h('div', { class: 'seg', role: 'group', 'aria-label': '말머리 고르기' }) : null;
    const drawStems = () => stems && set(stems, o.stems.map(s => h('button', { type: 'button', 'aria-pressed': String(stem === s), text: s, onclick: () => { stem = stem === s ? '' : s; drawStems(); } })));
    drawStems();
    const draw = d => set(list, d.items.length ? d.items.map(it => h('div', { class: 'post' + (it.mine ? ' mine' : '') }, h('b', { text: it.team + (it.mine ? ' · 내 글' : '') }), h('p', { text: it.body }),
      it.mine && h('button', { type: 'button', class: 'del', 'aria-label': '내 글 지우기', text: '×', onclick: async () => { try { draw(await drop(code, act, it.id)); } catch (e) { msg.textContent = e.message; } } }))) : note('아직 올라온 글이 없음'));
    const go = h('button', { type: 'submit', class: 'btn', text: '올리기' });
    const form = h('form', { class: 'rowbtn', onsubmit: async e => {
      e.preventDefault();
      const text = ((stem ? stem + ' ' : '') + inp.value).trim();
      if (!(store.get('team', '') || '').trim()) { msg.textContent = '모둠 이름을 먼저 적기'; return; }
      if (!text) return;
      go.disabled = true;
      try { draw(await send(code, act, text)); inp.value = ''; msg.textContent = ''; } catch (err) { msg.textContent = err.message; }
      go.disabled = false;
    } }, h('label', { class: 'f', style: 'flex:1 1 260px' }, h('span', { text: o.label || '올릴 글' }), inp), go);
    const box = h('div', { class: 'live' }, teamField(), stems, form, msg, list, rule());
    watch(box, async () => draw(await get(code, act)));
    return box;
  }

  // 손들기: 기기마다 하나만 고르고, 반 전체 수를 본다.
  function vote(code, act, labels) {
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': '하나 고르기' }), out = h('div', { 'aria-live': 'polite' }), msg = status();
    const draw = d => {
      set(seg, labels.map((t, i) => h('button', { type: 'button', 'aria-pressed': String(d.mine === i), text: t, onclick: async () => { try { draw(await send(code, act, i)); msg.textContent = ''; } catch (e) { msg.textContent = e.message; } } })));
      set(out, bars(labels, d.counts), note('고른 기기 ' + d.total + '대'));
    };
    draw({ counts: labels.map(() => 0), total: 0, mine: null });
    const box = h('div', { class: 'live' }, seg, msg, out, rule());
    watch(box, async () => draw(await get(code, act)));
    return box;
  }

  // 콘텐츠 지도: 기기마다 본 것과 갈래를 보내 반 전체로 모은다. 다시 보내면 그 기기 것만 새 것으로 바뀐다.
  function tally(code, act, labels, getRows) {
    const out = h('div', { 'aria-live': 'polite' }), msg = status();
    const draw = d => set(out, bars(labels, d.sum), note('보낸 기기 ' + d.devices + '대' + (d.mine ? ' · 내 것 보냄' : '')),
      d.items && d.items.length ? h('details', { class: 'fold' }, h('summary', { text: '우리 반이 본 것 ' + d.items.length + '개' }), labels.map((k, i) => { const ws = d.items.filter(it => it.k === i); return ws.length ? [h('p', { class: 'eyebrow', text: k + ' · ' + ws.length }), h('ul', { class: 'list' }, ws.map(it => h('li', { text: it.w })))] : null; })) : null);
    draw({ sum: labels.map(() => 0), devices: 0, items: [] });
    const go = h('button', { type: 'button', class: 'btn', text: '내 일지 보내기', onclick: async () => { const rows = getRows(); if (!rows.length) { msg.textContent = '보낼 것이 없음 · 콘텐츠 일지에 본 것과 갈래를 먼저 쓰기'; return; } try { draw(await send(code, act, rows)); msg.textContent = '보냄 · 다시 누르면 새 것으로 바뀜'; } catch (e) { msg.textContent = e.message; } } });
    const box = h('div', { class: 'live' }, h('div', { class: 'rowbtn' }, go), msg, out, rule());
    watch(box, async () => draw(await get(code, act)));
    return box;
  }

  // 대결: 문제를 다 풀면 점수를 보내고, 모둠별 점수를 함께 본다. 빠르기는 재지 않는다.
  function duel(code, act, qs) {
    const stage = h('div'), board = h('div', { 'aria-live': 'polite' }), msg = status();
    let i = 0, picks = [];
    const drawBoard = d => set(board, h('p', { class: 'eyebrow', text: '우리 반 점수' }), d.items.length ? h('div', { class: 'wall' }, d.items.map((it, n) => h('div', { class: 'rank' + (it.mine ? ' mine' : '') }, h('i', { text: (n + 1) + '' }), h('b', { text: it.team + (it.mine ? ' · 우리' : '') }), h('span', { text: it.score + ' / ' + d.max })))) : note('아직 보낸 모둠이 없음'));
    const play = () => {
      if (i >= qs.length) {
        const score = picks.filter((p, n) => p === qs[n].a).length, wrong = qs.map((q, n) => ({ q, p: picks[n] })).filter(x => x.p !== x.q.a);
        return set(stage, h('p', { class: 'ask', text: qs.length + '문제 가운데 ' + score + '문제 맞힘' }),
          wrong.length ? [h('p', { class: 'eyebrow', text: '다시 볼 문제' }), h('ul', { class: 'list' }, wrong.map(x => h('li', { text: x.q.q + ' → ' + x.q.c[x.q.a] + (x.q.why ? ' (' + x.q.why + ')' : '') })))] : null,
          h('div', { class: 'rowbtn' }, h('button', { type: 'button', class: 'btn', text: '점수 보내기', onclick: async () => { if (!(store.get('team', '') || '').trim()) { msg.textContent = '모둠 이름을 먼저 적기'; return; } try { drawBoard(await send(code, act, score)); msg.textContent = '보냄'; } catch (e) { msg.textContent = e.message; } } }),
            h('button', { type: 'button', class: 'btn ghost', text: '처음부터 다시', onclick: () => { i = 0; picks = []; play(); } })));
      }
      const q = qs[i];
      set(stage, h('p', { class: 'eyebrow', text: (i + 1) + ' / ' + qs.length }), h('p', { style: 'font-weight:700;font-size:19px', text: q.q }),
        h('div', { class: 'seg', role: 'group', 'aria-label': '답 고르기' }, q.c.map((t, n) => h('button', { type: 'button', text: t, onclick: () => { picks[i] = n; i++; play(); } }))));
    };
    play();
    const box = h('div', { class: 'live' }, teamField(), stage, msg, board, rule());
    watch(box, async () => drawBoard(await get(code, act)));
    return box;
  }
  // 전시관 · 기록관: 글 카드를 올려 반 전체가 읽는다. link를 주면 내 글의 짧은 주소와 QR 코드를 보여 준다(태그에 넣는 주소).
  function gallery(code, act, getObj, o = {}) {
    const list = h('div', { style: 'display:flex;flex-direction:column;gap:12px', 'aria-live': 'polite' }), msg = status();
    const linkBox = token => { const u = o.link(token), n = share.bytes(u); return h('div', { class: 'qr' }, share.qr(u), h('div', { style: 'flex:1 1 240px;display:flex;flex-direction:column;gap:8px' },
      h('p', { class: 'meter ok', text: '주소 길이 ' + n + '자 · ' + (n <= 132 ? '작은 태그(NTAG213)에도 들어감' : '중간 태그(NTAG215)부터 들어감') }), h('p', { class: 'url', text: u }),
      h('div', { class: 'rowbtn noprint' }, h('button', { type: 'button', class: 'btn sm', text: '주소 복사', onclick: e => { const b = e.currentTarget; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = '복사됨'; }, () => { b.textContent = '길게 눌러 복사'; }); } }),
        h('a', { class: 'btn ghost sm', href: u, target: '_blank', rel: 'noopener', text: '열어 보기' })))); };
    const draw = d => set(list, h('p', { class: 'eyebrow', text: (o.title || '우리 반이 올린 것') + ' ' + d.items.length + '개' }), d.items.length ? d.items.map(it => h('div', { class: 'post' + (it.mine ? ' mine' : '') },
      paper({ t: it.doc.t, by: it.team, parts: it.doc.parts, meta: it.doc.meta }), it.mine && o.link ? linkBox(it.token) : null,
      it.mine ? h('button', { type: 'button', class: 'del', 'aria-label': '내가 올린 것 내리기', text: '×', onclick: async () => { try { draw(await drop(code, act, it.id)); } catch (e) { msg.textContent = e.message; } } }) : null)) : note('아직 올라온 것이 없음'));
    const go = h('button', { type: 'button', class: 'btn', text: o.label || '올리기', onclick: async () => {
      const d = getObj();
      if (!(d.by || '').trim()) { msg.textContent = '모둠 이름을 먼저 적기'; return; }
      go.disabled = true;
      try { draw(await send(code, act, { t: d.t, parts: d.parts, meta: d.meta }, d.by)); msg.textContent = '올림 · 고친 뒤 다시 누르면 같은 주소에 새 내용이 들어감'; } catch (e) { msg.textContent = e.message; }
      go.disabled = false;
    } });
    const box = h('div', { class: 'live' }, h('div', { class: 'rowbtn noprint' }, go), msg, list, note((o.open ? '올린 글은 주소(태그 · QR)를 가진 사람 누구나 읽음' : '우리 반만 봄') + ' · 선생님이 지울 때까지 남음 · 사람 이름은 적지 않기'));
    watch(box, async () => draw(await get(code, act)));
    return box;
  }
  return { wall, vote, tally, duel, gallery };
})();
