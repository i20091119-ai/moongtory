/* 자유과제 '역사 콘텐츠 따져 보기' — 활동 42개 가운데 선생님이 고른 것만 보여 준다.
   주소에 ?c=반코드 가 있으면 그 반의 수업 구성을 서버에서 받아 오고, 없으면 모든 활동을 보여 준다. */
(async () => {
  const { h, set, block, note, ask, cards, guide, fold, fig, list, table, two, field, choice, checks, sorter, rows, filled, paper, sharePanel, store } = App;
  const ACTS = window.LIT_ACTS, LESSONS = window.LIT_LESSONS;
  const KINDS = ['책 · 교과서', '검색 · 백과', '영상', 'AI 답변 · 그림'];
  const WIKI = '출처: 한국학중앙연구원 문화유산 해설 위키(2026. 12. 확인)';
  const col = (...k) => h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, k);
  const big = t => h('p', { style: 'font-family:var(--serif);font-weight:700;font-size:24px;line-height:1.6;text-align:center', text: t });

  // ---- 반 구성 받아 오기
  const code = (new URLSearchParams(location.search).get('c') || '').toUpperCase();
  let cls = null, clsError = '';
  if (/^[A-Z0-9]{6}$/.test(code)) {
    try { cls = await Api.get('/class/' + code); } catch (e) { clsError = e.message; }
    if (cls && cls.course !== 'literacy') { cls = null; clsError = '이 반 코드는 다른 과제의 것입니다.'; }
  }
  const chosen = new Set(cls ? cls.plan.acts : ACTS.filter(a => !a.soon).map(a => a.id));
  ACTS.filter(a => a.core).forEach(a => chosen.add(a.id));
  const on = id => chosen.has(id);

  const R = {};
  // 함께 하는 활동은 반 코드로 들어왔을 때만 열린다
  const together = make => (cls ? (cls.closed ? note('선생님이 닫은 반 · 함께 하는 활동은 멈춤') : make(cls.code)) : note('반 코드로 들어와야 함께 할 수 있음 · 선생님 화면에서 반을 만들면 반 주소가 생김'));
  // ---------- 1차시
  R['l1-term'] = () => block('낱말 풀이', '콘텐츠 · 출처 · 생성형 AI',
    cards([{ k: '콘텐츠', h: '보고 듣고 읽는 것', s: '영상 · 글 · 그림 · AI 답변' }, { k: '출처', h: '처음 나온 곳', s: '누가 · 언제 만들었나' }, { k: '생성형 AI', h: '지어서 답하는 프로그램', s: '물으면 글 · 그림을 만들어 줌', hot: 1 }]),
    ask('역사 이야기를 만나는 곳 · 책만이 아님'));
  // 옆으로 읽기 연습장(따로 만든 앱) 열기
  const PRAC = '../sideread/index.html';
  const golink = (hash, t) => h('div', { class: 'rowbtn noprint' }, h('a', { class: 'btn', href: PRAC + hash, target: '_blank', rel: 'noopener', text: t }));
  R['l1-pair'] = () => {
    const box = h('div');
    const open = () => { store.set('l1.pair.open', 1); draw(); };
    const draw = () => set(box, store.get('l1.pair.open', 0) ? [
      two(fig('img/yeonjaru.jpg', '해 질 녘 바위 언덕 위에 두 겹 지붕을 올린 누각을 그린 그림', '가 · AI가 그린 그림(ChatGPT, 2026)'),
        fig('img/real_yeonjaru.jpg', '평평한 땅에 굵은 기둥을 세우고 한 겹 지붕을 올린 연자루를 찍은 옛 흑백 사진', '나 · 헐리기 전에 찍은 사진 · 국립중앙박물관 유리건판 000345, 공공누리 제1유형')),
      field('l1.pair.diff', '그림과 사진에서 다른 점', { rows: 2, ph: '예: 지붕, 땅의 모양' }),
      ask('그럴듯한 그림 · 진짜 모습과 다름')
    ] : [fig('img/yeonjaru.jpg', '해 질 녘 바위 언덕 위에 두 겹 지붕을 올린 누각을 그린 그림', '‘연자루의 옛 모습’이라고 소개된 그림'),
      h('div', { class: 'rowbtn noprint' }, h('button', { type: 'button', class: 'btn', text: '옛 사진과 견주기', onclick: open }))]);
    draw();
    return block('활동', '연자루는 정말 이렇게 생겼을까',
      choice('l1.pair', '이 그림이 옛날 김해에 있던 누각 ‘연자루’의 모습이라면 믿을까', ['믿음', '반쯤 믿음', '안 믿음', '모르겠음']), box,
      guide(['먼저 그림만 보고 얼마나 믿는지 고르게 한 다음 사진을 엽니다. 그림은 선생님들이 인공지능에게 그리게 한 것입니다.', '연구회는 처음에 “헐리기 전 모습을 알려 주는 자료가 없다”고 수업 자료에 적었습니다. 다른 곳에서 다시 찾아보다가 국립중앙박물관의 유리건판 사진을 확인하고 고쳤습니다. 선생님들도 한 곳만 보고 판단해 틀렸다는 것을 그대로 말해 줍니다.', '사진을 찍은 해는 박물관 누리집에 적혀 있지 않습니다.']));
  };
  let drawTally = () => {};
  R['l1-log'] = () => block('활동', '콘텐츠 일지',
    note('일주일 동안 본 역사 콘텐츠 적기 · 만든 사람을 모르면 ‘모름’ · 만화 · 게임 · 드라마도 됨'),
    rows('l1.log', [{ k: 'what', label: '본 것', ph: '예: 가야 무덤 이야기' }, { k: 'where', label: '본 곳(갈래)', options: KINDS }, { k: 'by', label: '만든 사람', ph: '모르면 모름' }, { k: 'trust', label: '믿는 정도', options: ['○ 믿음', '△ 반쯤', '× 안 믿음', '? 모르겠음'] }], { min: 4, on: () => drawTally() }),
    guide('정답이 있는 활동이 아니므로 솔직하게 적도록 합니다. 일지를 일주일 전에 미리 나눠 주었다면 옮겨 적고, 아니면 떠올려서 씁니다. 관련 성취기준 [6국06-04].'));
  R['l1-tally'] = () => {
    const box = h('div');
    drawTally = () => {
      const d = filled('l1.log', ['what', 'where', 'by']), n = d.length || 1;
      const unknown = d.filter(r => !(r.by || '').trim() || /모름|몰라|모르/.test(r.by)).length;
      set(box, h('div', { class: 'bars' }, KINDS.map(k => { const c = d.filter(r => r.where === k).length; return h('div', { class: 'bar' }, h('span', { text: k }), h('i', { style: 'width:' + Math.round(c / n * 100) + '%' }), h('b', { text: c + '개' })); })),
        ask('적은 것 ' + d.length + '개 · 만든 사람을 모르는 것 ' + unknown + '개'));
    };
    drawTally();
    return block('활동', '네 갈래로 나누기', box, note('어느 갈래가 좋고 나쁜지는 따지지 않음 · 책에도 틀린 내용이, 영상에도 좋은 내용이 있을 수 있음'));
  };
  R['l1-team'] = () => block('함께', '우리 반 콘텐츠 지도', note('내 콘텐츠 일지에서 본 것과 갈래를 보내 반 전체로 모으기 · 만든 사람과 믿는 정도는 보내지 않음'),
    together(code => Live.tally(code, 'l1-team', KINDS, () => filled('l1.log', ['what']).filter(r => (r.what || '').trim() && KINDS.includes(r.where)).slice(0, 15).map(r => ({ w: r.what.trim().slice(0, 40), k: KINDS.indexOf(r.where) })))),
    ask('우리 반은 역사 이야기를 어디에서 가장 많이 만날까'));
  R['l1-wall'] = () => block('함께', '질문 벽', note('궁금한 점을 한 줄로 올리고 다른 모둠의 질문 읽기'),
    together(code => Live.wall(code, 'l1-wall', { label: '궁금한 점', ph: '예: 만든 사람을 모르는 영상은 믿어도 될까' })));
  R['l1-q'] = () => block('활동', '궁금한 점', big('만든 사람을 모르는 이야기 · 믿어도 될까'), field('l1.q', '내 생각과 궁금한 점', { rows: 3 }), note('다음 시간 · 출처 캐기와 옆으로 읽기'));

  // ---------- 2차시
  R['l2-term'] = () => block('낱말 풀이', '사료 · 2차 자료 · AI가 만든 것',
    cards([{ k: '사료', h: '그때 사람이 남긴 것', s: '시 · 편지 · 문서 · 물건' }, { k: '2차 자료', h: '사료를 보고 쓴 것', s: '교과서 · 해설 · 백과' }, { k: 'AI가 만든 것', h: '프로그램이 지은 것', s: '사료 아님 · 확인 필요', hot: 1 }]),
    ask('먼저 물을 것 · 이것은 셋 중 무엇인가'));
  const FOUR = [['who', '누가 만들었나'], ['when', '언제 만들었나'], ['base', '무엇을 보고 만들었나'], ['why', '왜 만들었나']];
  const fourCount = () => FOUR.filter(([k]) => { const v = (store.get('l2.c.' + k, '') || '').trim(); return v && !/^(모름|몰라|모르겠|알 수 없)/.test(v); }).length;
  R['l2-four'] = () => {
    const res = h('div');
    const draw = () => { const name = (store.get('l2.c.name', '') || '').trim(), n = fourCount(); set(res, name ? ask('네 질문 가운데 ' + n + '개에 답함 · ' + (n === 4 ? '다음 걸음 · 다른 자료와 견주기' : '답하지 못한 질문이 있음 · 믿기 전에 멈춤')) : note('따져 볼 자료 이름을 적으면 결과가 보임')); };
    draw();
    return block('활동', '출처 캐기 네 질문',
      cards([{ big: '1', h: '누가', s: '만든 사람' }, { big: '2', h: '언제', s: '만든 때' }, { big: '3', h: '무엇을 보고', s: '근거' }, { big: '4', h: '왜', s: '만든 까닭' }]),
      field('l2.c.name', '따져 볼 자료', { rows: 0, ph: '1차시 일지에서 하나 고르기', on: draw }),
      h('div', { class: 'grid2' }, FOUR.map(([k, label]) => field('l2.c.' + k, label, { rows: 0, ph: '모르면 모름', on: draw }))), res);
  };
  R['l2-photo'] = () => block('활동', '사진과 그림',
    two(fig('img/real_suro.jpg', '잔디밭 너머 둥근 봉분과 비석, 돌 조각상이 보이는 수로왕릉 사진', '가 · 실제 사진 · Kwj2772, 위키미디어 공용, CC BY-SA 3.0 (2008)'),
      fig('img/yeonjaru.jpg', '해 질 녘 성곽 옆 이층 누각과 버들, 제비, 성안의 집들을 그린 상상화', '나 · 상상해서 그린 그림 · ChatGPT (2026) · 사료 아님')),
    choice('l2.photo', '네 질문에 답할 수 있는 쪽은', ['가 · 수로왕릉 사진', '나 · 연자루 그림', '둘 다', '둘 다 아님']),
    field('l2.photowhy', '그림 ‘나’를 보고 “연자루는 지붕이 두 겹이었다”고 말해도 될까', { ph: '까닭과 함께' }),
    guide('사진은 누가 언제 찍었는지 적혀 있고 2008년의 실제 모습을 보여 줍니다. 그림은 선생님들이 인공지능에게 장면을 말로 설명해 그리게 한 것입니다. 헐리기 전에 찍은 사진(국립중앙박물관 유리건판)을 보면 지붕은 한 겹이고 평평한 땅에 서 있습니다. 그림의 두 겹 지붕과 바위 언덕은 인공지능이 채워 넣은 것입니다.'));
  const KIND4 = ['사료', '2차 자료', '지금 모습의 기록', '사료 아님'];
  R['l2-kind'] = () => block('활동', '갈래표',
    sorter('l2.kind', [
      { id: 'a', t: '강담운 「연자루」 시', a: 0, why: '강담운 · 조선 후기' }, { id: 'b', t: '문화유산 해설 · 백과사전', a: 1, why: '연구 기관 · 요즘' },
      { id: 'c', t: '수로왕릉 사진', a: 2, why: '찍은 사람 · 2008년' }, { id: 'e', t: '헐리기 전 연자루 사진', a: 0, why: '유리건판 사진 · 헐리기 전' }, { id: 'd', t: 'AI가 그린 연자루', a: 3, why: 'ChatGPT · 2026년' }], KIND4, { hint: '누가 · 언제 만들었나' }),
    ask('갈래를 알면 · 어디까지 믿을지 정할 수 있음'));
  const FOURSTEP = [['① 멈추기', '바로 믿지 않고 처음 생각 적기', '이 곳을 알고 있나?'], ['② 만든 곳 알아보기', '새 탭에 만든 곳 이름 검색', '누가 왜 만든 곳인가?'], ['③ 다른 곳 견주기', '같은 내용을 두 곳 이상에서', '다른 곳도 같은 말을 하나?'], ['④ 처음 출처 찾기', '근거로 든 자료 따라가기', '맨 처음 자료는 무엇인가?']];
  R['l2-side'] = () => block('옆으로 읽기', '새 탭을 열어 확인',
    cards([{ k: '한 곳만 읽기', h: '한 페이지를 위에서 아래로', s: '그 페이지가 하는 말만 보게 됨' }, { k: '옆으로 읽기', h: '새 탭을 열어 다른 곳에서', s: '누가 만든 곳인지 · 다른 곳은 뭐라는지', hot: 1 }]),
    table(['걸음', '할 일', '스스로 묻는 말'], FOURSTEP),
    note('선생님 화면으로 함께 보기 · 연습장 첫 문제 「연자루의 진짜 모습」'), golink('#h1', '연습장 열기'),
    field('l2.side.who', '② 그림을 올린 곳은 어떤 곳이었나', { rows: 0 }),
    field('l2.side.first', '④ 맨 처음 자료에 가장 가까운 것은 무엇이었나', { rows: 0 }),
    choice('l2.side.key', '그 페이지만 꼼꼼히 다시 읽었다면 틀린 것을 알 수 있었을까', ['알 수 있음', '알 수 없음', '모르겠음']),
    ask('한 페이지 안에서 판단하지 않기'),
    note('교사용 이름은 수평적 읽기(lateral reading) · 근거: Wineburg · McGrew(2019), 정현선(2020), Caulfield의 SIFT를 초등용으로 풀어 씀'),
    guide(['사실을 확인하는 전문가(팩트체커)가 쓰는 방법입니다. 선생님이 생각을 소리 내어 말하며 시범을 보입니다. 보기: “그림이 멋지네. 그런데 이 블로그는 누가 만들었지? 새 탭을 열어 보자.”', '한 페이지를 꼼꼼히 읽는 것이 나쁘다는 뜻은 아닙니다. 먼저 믿을 만한 곳인지 밖에서 확인하고, 그다음에 꼼꼼히 읽습니다.', '학생 기기가 없으면 선생님 화면을 보며 함께 적습니다.']));
  R['l2-mine'] = () => {
    const mine = filled('l1.log', ['what']);
    return block('활동', '내 일지 갈래 넣기',
      mine.length ? note('1차시 일지에 적은 것: ' + mine.map(r => r.what).join(' · ')) : note('1차시 콘텐츠 일지를 쓰지 않았으면 떠오르는 것을 적기'),
      rows('l2.mine', [{ k: 'what', label: '내 일지에서 고른 것' }, { k: 'by', label: '누가 · 언제' }, { k: 'kind', label: '갈래', options: KIND4.concat('모르겠음') }], { min: 2 }));
  };
  R['l2-card'] = () => {
    const box = h('div');
    const draw = () => set(box, paper({ t: (store.get('l2.c.name', '') || '').trim() || '따져 볼 자료', by: store.get('l2.team', ''), parts: FOUR.map(([k, label]) => ({ k: label, v: store.get('l2.c.' + k, '') || '모름' })), meta: '네 질문 가운데 ' + fourCount() + '개에 답함' }));
    draw();
    return block('활동', '출처 카드', note('‘출처 캐기 네 질문’에 적은 답이 카드로 모임 · 아래 ‘인쇄 · PDF 저장’으로 뽑기'),
      field('l2.team', '모둠 이름', { rows: 0, help: '사람 이름은 적지 않기', on: draw }), box,
      h('div', { class: 'rowbtn noprint' }, h('button', { type: 'button', class: 'btn ghost sm', text: '카드 새로 고침', onclick: draw })));
  };

  // ---------- 3차시
  R['l3-term'] = () => block('낱말 풀이', 'AI 환각',
    cards([{ k: '뜻', h: '그럴듯하지만 틀린 답', s: '없는 책 · 사람 · 연도' }, { k: '까닭', h: '그럴듯한 문장을 만듦', s: '사실을 찾아 주는 것이 아님' }, { k: '할 일', h: '다른 자료로 확인', s: '사료 · 해설과 견주기', hot: 1 }]),
    note('AI 답변 문제는 연습장에도 있음'));
  R['l3-prac'] = () => block('연습', '연습장에서 옆으로 읽기',
    cards([{ big: '1', h: '둘이서 두 문제', s: '‘도움말 보며’ 가운데 고르기' }, { big: '2', h: '혼자서 한 문제', s: '‘혼자서’ 가운데 고르기' }, { big: '3', h: '근거 내기', s: '자료를 고르고 까닭 쓰기', hot: 1 }]),
    golink('#start', '옆으로 읽기 연습장 열기'),
    note('맞는 글도 있고 틀린 글도 있음 · ‘아직 모름’도 답 · 이름 적지 않기'),
    checks('l3.prac', ['처음 생각을 먼저 골랐음', '만든 곳을 알아보았음', '두 곳 이상 열어 견주었음', '근거로 낼 자료와 까닭을 썼음']),
    ask('맞힌 개수보다 · 몇 곳을 보고 어떤 까닭을 댔나'),
    guide(['주제는 우리 고장 역사, 우리나라 역사 상식, AI 답변, 사진과 영상, 과학 상식, 건강과 음식, 광고와 후기 일곱 가지입니다. 첫 문제는 2차시에 시범으로 보았으므로 다른 문제를 고르게 합니다.', '인터넷이 되지 않으면 묶음 파일의 오프라인판을 씁니다. 기기가 모자라면 모둠이 한 대로 역할을 나눕니다(읽는 사람, 새 탭 여는 사람, 적는 사람, 까닭 말하는 사람).', '수업 앞뒤를 견주려면 연습장의 ‘처음 확인’을 1차시 전에, ‘나중 확인’을 5차시 뒤에 풀게 합니다. 검증된 검사는 아닙니다.']));
  R['l3-share'] = () => block('나누기', '달라진 생각 나누기',
    field('l3.share.t', '생각이 달라진 문제', { rows: 0, ph: '없으면 가장 헷갈린 문제' }),
    choice('l3.share.a', '처음 생각', ['맞음', '일부만 맞음', '맞지 않음', '아직 모름']), choice('l3.share.b', '마지막 판단', ['맞음', '일부만 맞음', '맞지 않음', '아직 모름']),
    field('l3.share.why', '무엇을 보고 바뀌었나', { rows: 2, ph: '어느 곳의 어떤 자료' }),
    ask('맞는 말까지 의심하지는 않았나'),
    guide('맞는 글을 맞다고 한 학생도 칭찬합니다. 무조건 의심하는 것이 목표가 아닙니다. 옮겨 적은 글이 여러 개여도 한 곳과 같다는 점을 짚습니다.'));
  R['l3-c1'] = () => block('사례 1', '연자루는 언제 헐렸을까',
    cards([{ k: '해설 가', big: '1932년', s: '「김해객사 후원지」 해설' }, { k: '해설 나', big: '1938년', s: '「연자루가 있었던 곳」 해설', hot: 1 }]),
    note(WIKI + ' · 같은 곳에 실린 두 해설'),
    choice('l3.c1', '두 해설을 보고 알 수 있는 것', ['가가 맞음', '나가 맞음', '둘 다 맞을 수는 없음 · 아직 모름']),
    field('l3.c1how', '어느 쪽이 맞는지 알려면 무엇을 찾아봐야 할까', { ph: '예: 그때 신문 · 절의 기록' }),
    guide('선생님들도 어느 쪽이 맞는지 확정하지 못해 수업 자료에는 ‘일제 강점기에 헐렸다’고만 적었습니다. 사람이 쓴 해설에도 서로 다른 내용이 있다는 점을 짚습니다. 해설 내용은 바뀔 수 있으므로 수업 전에 다시 확인합니다.'));
  R['l3-vote'] = () => block('함께', '사례 1 · 우리 반 생각', note('두 해설(1932년 · 1938년)을 보고 하나 고르기 · 다시 누르면 바뀜'),
    together(code => Live.vote(code, 'l3-vote', meta('l3-vote').opts)),
    ask('많이 고른 쪽이 맞는 것은 아님 · 근거로 정함'));
  R['l3-c2'] = () => block('사례 2', '분산성은 언제 쌓았을까',
    two(fig('img/real_bunsan.jpg', '산등성이를 따라 돌로 쌓은 분산성 성벽 사진', '실제 사진 · 문화재청, 공공누리 제1유형'),
      col(sorter('l3.c2', [
        { id: 'a', t: '가야 때 쌓았다고 전해짐', a: 0 }, { id: 'b', t: '삼국 시대에 쌓음', a: 0 }, { id: 'c', t: '고려 우왕 때 박위가 쌓음', a: 1, why: '지금 성의 바탕' }, { id: 'd', t: '1871년에 다시 쌓음', a: 1, why: '지금 성벽' }],
        ['처음 쌓은 때', '다시 쌓은 때'], { hint: '‘처음’인가 ‘지금 성벽’인가' }))),
    note('출처: 한국학중앙연구원 문화유산 해설 위키 · 한국민족문화대백과사전'),
    field('l3.c2q', '답이 하나로 모이게 질문을 고쳐 쓰기', { ph: '예: 분산성을 처음 쌓은 때는 언제인가요' }), ask('처음 쌓은 때 · 다시 쌓은 때가 섞임'));
  R['l3-side'] = () => block('옆으로 읽기', '진짜 새 탭을 열어 확인',
    table(['걸음', '할 일', '스스로 묻는 말'], FOURSTEP),
    choice('l3.side.case', '따져 볼 것', ['사례 1 연자루는 언제 헐렸을까', '사례 2 분산성은 언제 쌓았을까']),
    field('l3.side.who', '② 만든 곳 알아보기 · 검색한 말과 어떤 곳인지', { ph: '예: 한국학중앙연구원 — 어떤 곳인가' }),
    field('l3.side.other', '③ 다른 곳 견주기 · 찾은 곳 두 곳과 말하는 내용', { rows: 3, ph: '찾은 곳 1 — 말하는 내용\n찾은 곳 2 — 말하는 내용' }),
    field('l3.side.first', '④ 처음 출처 · 근거로 든 자료', { ph: '없으면 없음' }),
    choice('l3.side.end', '결론', ['확인됨 — 두 곳 이상이 같은 말', '엇갈림 — 아직 모름', '더 찾아야 함']),
    ask('많은 쪽이 아니라 처음 자료가 있는 쪽 · 없으면 ‘아직 모름’'),
    guide('3차시 연습장에서 익힌 방법을 진짜 검색에 써 봅니다. 새 탭에 ‘연자루 철거’를 검색해 찾은 곳과 말하는 해를 적습니다. 1932년이라는 글이 더 많지만, 서로 옮겨 적은 글이면 개수가 근거가 되지 않습니다. 연구회도 헐린 때의 신문이나 문서 같은 처음 자료를 아직 찾지 못했습니다. 수업 전에 같은 검색을 해 결과를 확인해 둡니다. 학생 기기가 없으면 선생님 화면을 보며 함께 적습니다. 연습장에도 같은 소재의 문제가 있으므로, 그 문제를 이미 푼 모둠은 진짜 검색 결과와 견주게 합니다.'));
  R['l3-c3'] = () => block('활동', 'AI가 그린 연자루와 시',
    two(fig('img/yeonjaru.jpg', '해 질 녘 성곽 옆 이층 누각과 버들, 제비, 성안의 집들을 그린 상상화', '상상해서 그린 그림 · ChatGPT (2026)'),
      col(h('p', { class: 'eyebrow', text: '강담운 「연자루」 풀이' }),
        h('p', { style: 'background:var(--paper);border:2px solid var(--accent);border-radius:12px;padding:12px 16px;line-height:1.8' }, ['연자루 앞 버들개지', '버들개지와 제비가 석양에 비껴나네.', '제비는 꽃을 쫓고, 꽃은 제비를 쫓아', '성안의 여러 집으로 흩어져 들어가네.'].map((l, i) => [i ? h('br') : null, l])),
        note('풀이: 이성혜, 『그대 그리움을 아는가-지재당 강담운의 시집』(2024)'))),
    sorter('l3.c3', [
      { id: 'a', t: '버들개지', a: 0 }, { id: 'b', t: '두 겹 지붕', a: 1 }, { id: 'c', t: '제비', a: 0 }, { id: 'd', t: '기둥의 수', a: 1 }, { id: 'e', t: '석양', a: 0 },
      { id: 'f', t: '바위 언덕', a: 1 }, { id: 'g', t: '성안의 여러 집', a: 0 }, { id: 'h', t: '건물의 색', a: 1 }, { id: 'i', t: '성문', a: 1 }],
      ['시에 있음', '시에 없음'], { hint: '풀이에서 그 낱말 찾기' }),
    ask('시에 없는 부분 = AI가 채워 그린 것 · 사료 아님'));
  R['l3-c4'] = () => block('선생님들이 겪은 일', 'AI가 쓴 글 속 책 이름',
    cards([{ big: '1', h: 'AI 초안에 책 이름', s: '선생님들의 보고서 초안' }, { big: '2', h: '자료에서 찾아봄', s: '자문 자료 · 참고 문헌' }, { big: '3', h: '찾지 못해 지움', s: '확인 못 한 것은 쓰지 않음', hot: 1 }]),
    ask('틀렸다는 뜻이 아님 · 확인하지 못했다는 뜻'),
    field('l3.c4', 'AI가 쓴 글에 책 이름이나 연도가 나오면 나는', { ph: '무엇부터 할지' }),
    guide('연구 보고서 초안을 인공지능의 도움으로 쓰다가 배전의 책이라며 『차산필담』이라는 이름이 들어갔는데, 자문 자료와 참고 문헌에서 확인하지 못해 지운 일입니다. 그 책이 없다고 단정한 것이 아닙니다.'));
  R['l3-ai'] = () => block('활동', 'AI에게 같은 것 묻기',
    note('선생님 화면으로 함께 보기 · 답은 물을 때마다 달라질 수 있음'),
    field('l3.ai.q', '물은 말', { rows: 0, ph: '연자루는 언제 헐렸나요' }), field('l3.ai.a', 'AI의 답 받아 적기', { rows: 3 }), field('l3.ai.base', 'AI가 근거로 든 것', { ph: '없으면 없음' }),
    choice('l3.ai.cmp', '두 해설과 견준 결과', ['해설 가(1932년)와 같음', '해설 나(1938년)와 같음', '둘과 다름', '연도를 말하지 않음']),
    guide('서비스마다 이용할 수 있는 나이가 정해져 있으므로 학생이 직접 쓰지 않고 교사가 시연합니다. 수업 전에 미리 물어 화면을 갈무리해 둡니다. 맞는 답이 나와도 “그것이 맞는지 우리는 어떻게 알았나”를 묻습니다.'));
  R['l3-table'] = () => block('정리', '세 가지 견주기',
    table(['자료', '누가', '근거', '믿기 전에'], [['사료(시)', '그때 사람', '보고 겪은 것', '누가 왜 썼는지 보기'], ['해설 · 백과', '연구자 · 기관', '대개 밝힘', '새 탭에서 다른 곳과 견주기(옆으로 읽기)'], ['AI 답변 · 그림', '프로그램', '없거나 틀리기도', '사료 · 해설로 확인']]),
    field('l3.table', '셋 가운데 내가 가장 조심해서 볼 것과 까닭', { rows: 2 }), ask('셋 다 따져 볼 것 · 해설도 새 탭에서 확인'));

  // ---------- 4차시
  const SORTS = ['오류', '해석 차이', '왜곡', '지어낸 것'];
  R['l4-term'] = () => block('낱말 풀이', '다른 까닭 세 가지',
    cards([{ k: '오류', h: '모르고 틀림', s: '잘못 옮김 · 헷갈림' }, { k: '해석 차이', h: '같은 근거 · 다른 풀이', s: '기준 · 보는 눈의 차이' }, { k: '왜곡', h: '알면서 사실을 바꿈', s: '일부만 보여 주기도', hot: 1 }]),
    ask('다르다고 모두 거짓은 아님'));
  R['l4-sort'] = () => block('활동', '어느 갈래일까',
    note('앞에서 본 사례만 나옴'),
    sorter('l4.sort', [
      { id: 'a', t: '연자루 헐린 해 · 1932년과 1938년', a: 0, why: '둘 중 하나는 틀림', need: 'l3-c1' }, { id: 'b', t: '분산성 쌓은 때 · 처음과 다시', a: 1, why: '기준의 차이', need: 'l3-c2' }, { id: 'c', t: 'AI가 그린 연자루 · 사진과 다른 지붕', a: 3, why: '사진에 없는 것을 채움', need: 'l1-pair' }].filter(it => on(it.need)),
      SORTS, { hint: '일부러 바꿨다고 볼 근거가 있는가' }));
  R['l4-cards'] = () => block('활동', '사례 카드 기록',
    note('선생님이 준 사례 카드를 읽고 갈래와 까닭 적기'),
    rows('l4.cards', [{ k: 'what', label: '사례', ph: '카드 내용 한 줄' }, { k: 'kind', label: '갈래', options: SORTS.concat('모르겠음') }, { k: 'why', label: '그렇게 본 까닭', ph: '근거로 말하기' }], { min: 2 }),
    guide(['사례 카드는 검증이 끝난 것만 쓰고, 실제 사람이나 집단을 깎아내리는 내용은 쓰지 않으며, 카드마다 원래 출처와 검증 결과를 함께 적습니다.',
      '사례 카드를 찾을 곳(연구회가 모아 둔 목록): 한국지능정보사회진흥원 디지털윤리 포털, 시청자미디어재단 팩트체크 동향리포트, 한국언론진흥재단 미디어리터러시 웹진, 서울대 SNU팩트체크 아카이브(2024년 8월부터 새 글 없이 읽기 전용이라는 보도). 수업 전에 접속과 내용을 다시 확인합니다.']));
  R['l4-title'] = () => block('활동', '제목과 내용 견주기',
    cards([{ big: '1', h: '일부만 보여 주기', s: '앞뒤를 자름' }, { big: '2', h: '근거 없이 잘라 말하기', s: '출처가 없음' }, { big: '3', h: '눈길 끄는 제목', s: '내용과 다른 제목' }]),
    field('l4.title', '제목을 보고 눌렀는데 내용이 달랐던 적', { ph: '특정 사람 이름은 적지 않기' }),
    choice('l4.titlekind', '그때 그 제목은 세 길 가운데 어느 쪽이었나', ['일부만 보여 줌', '근거 없이 잘라 말함', '눈길만 끎', '모르겠음']), ask('많이 본 것이 사실이 되는 것은 아님'));
  R['l4-line'] = () => block('토의', '달라도 되는 것 · 안 되는 것',
    sorter('l4.line', [
      { id: 'a', t: '같은 사료를 보고 내린 다른 풀이', a: 0 }, { id: 'b', t: '근거 없이 있었던 일을 없었다고 하기', a: 1 }, { id: 'c', t: '처음 쌓은 때와 다시 쌓은 때 가운데 하나를 기준으로 말하기', a: 0 }, { id: 'd', t: '남을 깎아내리려고 지어낸 이야기', a: 1 }],
      ['달라도 됨', '안 됨'], { hint: '근거가 있는가' }), ask('가르는 기준 · 근거가 있는가'));
  const SAY = [['근거가 무엇인가요', '근거 묻기'], ['누가 처음 말했나요', '출처 묻기'], ['다른 자료는 어떤가요', '견주어 보기']];
  R['l4-say'] = () => {
    const out = h('div');
    const pick = () => { const s = SAY[Math.floor(Math.random() * SAY.length)]; set(out, cards([{ k: '뽑힌 말 · ' + s[1], h: '“' + s[0] + '”', hot: 1 }])); };
    return block('활동', '따지는 말 카드 뽑기',
      cards(SAY.map((s, i) => ({ big: String(i + 1), h: s[0], s: s[1] }))),
      h('div', { class: 'rowbtn noprint' }, h('button', { type: 'button', class: 'btn', text: '카드 뽑기', onclick: pick })), out,
      field('l4.say', '짝에게 뽑힌 말로 묻고 · 들은 답 적기', { rows: 3 }), ask('사람이 아니라 내용을 따지기'));
  };

  R['l4-talk'] = () => block('함께', '따지는 말 주고받기', note('사례를 놓고 다른 모둠에게 묻고 답하기 · 말머리를 고르고 뒤를 이어 쓰기'),
    together(code => Live.wall(code, 'l4-talk', { label: '묻는 말 · 답하는 말', ph: '예: 연자루가 1932년에 헐렸다는', stems: SAY.map(x => x[0]) })),
    ask('사람이 아니라 내용을 따지기'));

  // ---------- 5차시
  const STEPS = [['閭', '들여다보기', '무엇을 어디서 봤나'], ['巷', '들춰내기', '누가 언제 왜 만들었나'], ['見', '견주어 보기', '새 탭 열어 다른 곳은 뭐라고 하나'], ['聞', '묻고 따지기', '왜 다르게 말하나'], ['誌', '기록하여 남기기', '무엇을 확인했나']];
  R['l5-guide'] = () => block('활동', '내 콘텐츠 다섯 걸음',
    note('1차시 일지에 적은 것 하나를 골라 진짜 인터넷에서 옆으로 읽기'),
    golink('#real', '검색 도우미 열기'),
    field('l5.g.name', '따져 볼 콘텐츠', { rows: 0, ph: '1차시 일지에서 고르기 · 만든 사람을 몰랐던 것이면 더 좋음' }),
    STEPS.map((s, i) => h('div', { class: 'card' }, h('p', { class: 'k', text: (i + 1) + '걸음 · ' + s[0] + ' ' + s[1] }), field('l5.g.' + i, s[2], { rows: 2 }))),
    choice('l5.g.end', '이제 어떻게 보나', ['맞음', '일부만 맞음', '맞지 않음', '아직 모름']),
    guide(['선생님이나 어른과 함께 검색합니다. 이름, 전화번호, 학교 이름은 검색 칸에 쓰지 않습니다.', '검색 결과 맨 위의 AI 요약도 하나의 글로 보고 다시 확인합니다. 사진이나 영상 장면은 ‘사진으로 찾기’로 처음 올라온 곳을 찾습니다.', '확인할 수 없으면 ‘아직 모름’으로 적고 카드 뉴스에도 그대로 씁니다.']));
  R['l5-tell'] = () => block('활동', '알리는 편지 쓰기',
    note('틀리거나 출처가 없는 것을 찾았을 때 · 만든 곳이나 친구에게 알리는 짧은 글'),
    field('l5.tell.to', '누구에게', { rows: 0, ph: '예: 영상을 만든 분, 함께 본 친구' }), field('l5.tell.see', '무엇을 보았나', { rows: 2 }), field('l5.tell.found', '무엇을 확인했나 · 어디에서', { rows: 2, ph: '자료 이름과 함께' }), field('l5.tell.ask', '부탁하는 말', { rows: 2, ph: '예: 출처를 적어 주시면 좋겠습니다' }),
    ask('사람을 탓하지 않고 · 자료를 보여 주기'),
    guide('실제로 보낼지는 선생님이 정합니다. 보낼 때에는 선생님 이름으로 보내고 학생의 이름과 연락처는 적지 않습니다.'));
  R['l5-poster'] = () => {
    const box = h('div');
    const draw = () => set(box, h('article', { class: 'paper' }, h('h4', { text: (store.get('l5.own.title', '') || '').trim() || '우리 반 검증 가이드' }),
      table(['걸음', '스스로 묻는 말'], STEPS.map((s, i) => [(i + 1) + ' · ' + s[0] + ' ' + s[1], (store.get('l5.own.' + i, '') || '').trim() || s[2]])), h('p', { class: 'meta', text: '믿기 전에 · 출처를 캐고 · 견주어 보고 · 묻는다' })));
    draw();
    return block('활동', '우리 반 가이드 포스터', note('다섯 걸음의 묻는 말을 우리 반 말로 고쳐 쓰기 · 아래 ‘인쇄 · PDF 저장’으로 뽑아 교실에 붙이기'),
      field('l5.own.title', '포스터 제목', { rows: 0, ph: '우리 반 검증 가이드', on: draw }),
      STEPS.map((s, i) => field('l5.own.' + i, s[0] + ' ' + s[1], { rows: 0, ph: s[2], on: draw })), box);
  };
  const newsObj = () => ({ t: (store.get('l5.n.t', '') || '').trim(), by: store.get('l5.n.team', ''),
    parts: [{ k: '① 본 것', v: store.get('l5.n.1', '') }, { k: '② 출처', v: store.get('l5.n.2', '') }, { k: '③ 견준 것', v: store.get('l5.n.3', '') }, { k: '④ 알게 된 것', v: store.get('l5.n.4', '') }],
    meta: [store.get('l5.n.src', '') && ('출처: ' + store.get('l5.n.src', '')), store.get('l5.n.ai', null) === 0 ? 'AI로 만든 글 · 그림 있음' : null].filter(Boolean).join(' · ') });
  const newsView = () => { const d = newsObj(); return [h('div', { class: 'news' }, d.parts.map((p, i) => h('div', { class: 'n' }, h('i', { text: String(i + 1) }), h('b', { text: p.k.slice(2) }), h('p', { text: p.v || '' })))), h('p', { class: 'note', text: [d.t, d.by && ('만든 모둠: ' + d.by), d.meta].filter(Boolean).join(' · ') })]; };
  R['l5-news'] = () => {
    const prev = h('div'), draw = () => set(prev, newsView());
    draw();
    return block('활동', '카드 뉴스 네 장',
      note('한 모둠 · 한 사례 · 카드 네 장 · 한 장에 한 가지만'),
      h('div', { class: 'grid2' }, field('l5.n.t', '제목', { rows: 0, ph: '예: 연자루의 진짜 모습', on: draw }), field('l5.n.team', '모둠 이름', { rows: 0, help: '사람 이름은 적지 않기', on: draw })),
      h('div', { class: 'grid2' }, field('l5.n.1', '① 본 것 · 무엇을 봤나', { on: draw, max: 120 }), field('l5.n.2', '② 출처 · 어디서 나왔나', { on: draw, max: 120 }),
        field('l5.n.3', '③ 견준 것 · 무엇과 견줬나', { on: draw, max: 120 }), field('l5.n.4', '④ 알게 된 것 · 그래서 어떤가', { on: draw, max: 120 })),
      field('l5.n.src', '출처 적기', { rows: 0, ph: '본 곳 · 만든 사람 · 때', on: draw }),
      choice('l5.n.ai', 'AI로 만든 글이나 그림이 들어갔나요', ['들어감 · 밝혀 적기', '안 들어감'], { on: draw }),
      h('p', { class: 'eyebrow', text: '미리 보기 · 인쇄하면 이 모양대로 나옴' }), prev);
  };
  R['l5-view'] = () => block('활동', '카드 뉴스 보기', note('다른 기기에서 우리 모둠 카드 뉴스를 여는 주소와 QR 코드'), sharePanel(newsObj));
  R['l5-gallery'] = () => block('함께', '카드 뉴스 전시관', note('우리 모둠 카드 뉴스를 올리고 다른 모둠 것 읽기 · 올리기 전에 세 가지 약속 점검'),
    together(code => Live.gallery(code, 'l5-gallery', newsObj, { label: '전시관에 올리기', title: '우리 반 카드 뉴스' })), ask('다른 모둠 카드에서 출처를 어떻게 적었는지 찾아보기'));
  R['l5-rule'] = () => block('만들 때 약속', '세 가지 약속',
    checks('l5.rule', ['출처를 적었음 · 본 곳 · 만든 사람 · 때', 'AI로 만든 것은 밝혔음 · 예: 상상해서 그린 그림', '남을 깎아내리지 않고 내용만 따졌음', '확인한 것과 짐작한 것을 나누어 썼음']));
  const AXES = ['새 탭을 열어 만든 곳을 알아보고 두 곳 이상 견주어 보았나', 'AI가 만든 것이 틀릴 수 있음을 알고 사료와 견주어 보았나', '서로 다르게 말하는 까닭을 근거를 들어 설명했나', '확인한 것을 출처를 밝혀 만들고 나누었나'];
  R['l5-self'] = () => block('돌아보기', '네 가지 기준으로 스스로 점검', AXES.map((t, i) => choice('l5.self.' + i, t, ['잘함', '보통', '더 해 보기'])));
  const DUEL = [
    { q: '강담운이 조선 후기에 쓴 「연자루」 시', c: KIND4, a: 0, why: '그때 사람이 남긴 것' },
    { q: '연구 기관이 요즘 쓴 문화유산 해설', c: KIND4, a: 1, why: '사료를 보고 쓴 것' },
    { q: '2008년에 찍은 수로왕릉 사진', c: KIND4, a: 2, why: '찍은 때의 모습' },
    { q: 'ChatGPT가 2026년에 그린 연자루 그림', c: KIND4, a: 3, why: '프로그램이 지은 것' },
    { q: '“분산성은 1871년에 쌓았다”는 말의 기준', c: ['처음 쌓은 때', '다시 쌓은 때'], a: 1, why: '지금 성벽을 다시 쌓은 해' },
    { q: '연자루가 헐린 해가 해설마다 1932년과 1938년으로 다름', c: SORTS, a: 0, why: '둘 중 하나는 틀림' },
    { q: '분산성을 쌓은 때를 ‘처음’과 ‘다시’로 다르게 말함', c: SORTS, a: 1, why: '기준의 차이' },
    { q: 'AI가 옛 사진과 다르게 두 겹 지붕을 그림', c: SORTS, a: 3, why: '사진에 없는 것을 채움' },
    { q: '처음 보는 곳의 글을 읽을 때 가장 먼저 할 일', c: ['끝까지 꼼꼼히 읽기', '멈추고 새 탭 열기', '친구에게 보내기'], a: 1, why: '먼저 만든 곳부터 알아보기' },
    { q: '근거 없이 있었던 일을 없었다고 하기', c: ['달라도 됨', '안 됨'], a: 1, why: '근거가 없음' },
    { q: '같은 글을 옮겨 적은 블로그 다섯 곳', c: ['근거 다섯 개', '근거 한 곳과 같음'], a: 1, why: '모두 한 곳에서 나온 말' },
    { q: '남을 깎아내리려고 지어낸 이야기', c: ['달라도 됨', '안 됨'], a: 1, why: '지어낸 것' }
  ];
  R['l5-duel'] = () => block('함께', '되짚기 대결', note('다섯 시간에 다룬 것 12문제 · 모둠이 의논해 고르기 · 빠르기는 재지 않음'),
    together(code => Live.duel(code, 'l5-duel', DUEL)), ask('점수보다 · 틀린 문제를 왜 틀렸는지 말해 보기'));
  R['l5-end'] = () => block('마무리', '다섯 시간 돌아보기', big('믿기 전에 · 출처를 캐고 · 새 탭 열어 견주고 · 묻는다'), field('l5.change', '다섯 시간 전과 지금 · 역사 이야기를 볼 때 달라진 점', { rows: 3 }));

  // 활동 머리 그림(ChatGPT로 그린 상상화)
  const ART = {
    'l1-log': ['s_kinds', '책과 교과서, 돋보기가 놓인 노트북, 텔레비전, 반짝이는 태블릿이 나란히 놓인 그림'],
    'l2-four': ['s_four', '탐정 수첩 옆에 사람, 모래시계와 달력, 책을 보는 눈, 물음표 열쇠구멍이 그려진 카드 네 장'],
    'l2-side': ['s_side', '한 페이지만 들여다보는 아이와 새 탭 여러 개를 열어 견주는 아이를 나란히 그린 그림'],
    'l3-prac': ['s_prac', '노트북 옆으로 떠오른 여러 화면을 바라보는 초등학생 두 명을 그린 그림'],
    'l3-term': ['s_ai', '태블릿에서 떠오른 책이 안개처럼 흐려지고, 아이가 돋보기와 두꺼운 책을 들고 견주어 보는 그림'],
    'l4-line': ['s_scale', '양팔저울 한쪽에 두루마리와 책, 다른 쪽에 종이비행기와 말풍선 종이를 올려놓고 두 아이가 들여다보는 그림'],
    'l4-talk': ['s_talk', '두 아이가 마주 앉아 카드를 내밀며 묻고 답하고, 사이에 빈 말풍선 두 개가 떠 있는 그림'],
    'l5-guide': ['s_steps5', '시냇물에 놓인 징검돌 다섯 개를 돋보기를 든 아이가 건너는 그림'],
    'l5-rule': ['s_promise', '아이 세 명이 책상 위에 손을 한데 포개어 약속하는 그림'],
    'l5-duel': ['s_duel', '두 모둠이 저마다 태블릿을 보며 머리를 맞대고 의논하는 그림']
  };
  const meta = id => ACTS.find(a => a.id === id);
  const one = id => { const a = meta(id); if (!a || !R[id]) return null; const b = R[id](); b.querySelector('header').append(App.meta(a)); if (ART[id]) b.querySelector('header').after(App.art('img/' + ART[id][0] + '.jpg', ART[id][1])); return b; };
  const lessonRender = l => () => { const ids = ACTS.filter(a => a.l === l && on(a.id) && R[a.id]).map(a => a.id); return ids.length ? ids.map(one) : [note('이 차시에는 고른 활동이 없음')]; };

  App.start({
    ns: 'literacy', title: '역사 콘텐츠 따져 보기', sub: 'AI 시대 역사 리터러시 · 5~6학년 국어 · 사회',
    badge: cls ? cls.title + ' · ' + cls.code + (cls.closed ? ' · 닫힘' : '') : (code ? '반 코드 ' + code + ' 못 찾음 · 전체 보기' : null),
    footNote: '적은 내용은 이 기기에 저장됨 · 함께 하는 활동에 올린 것만 우리 반에 보이고 선생님이 지울 때까지 남음',
    viewNote: '초등학생이 역사 콘텐츠의 출처를 캐고 다른 자료와 견주어 본 기록입니다.',
    single: id => { const a = meta(id), b = one(id); return b ? [h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: a.l + '차시 · ' + LESSONS[a.l - 1].han + ' ' + LESSONS[a.l - 1].name }), h('h2', { text: a.t })), b] : null; },
    home: App.home({ img: 'img/j0_compare_desk.jpg', side: 'right', alt: '교실 책상에서 옛 책과 옛 지도, 태블릿을 나란히 놓고 돋보기로 견주어 보는 초등학생 네 명을 그린 그림', eyebrow: cls ? cls.title + ' · 우리 반 수업' : '다섯 걸음 · 5차시 · 모든 활동 보기', sub: '믿기 전에 · 출처를 캐고 · 견주어 보고 · 묻는다', cap: '배경은 상상해서 그린 그림(ChatGPT)' }),
    lessons: LESSONS.map(L => Object.assign({}, L, { render: lessonRender(L.id) }))
  });
})();
