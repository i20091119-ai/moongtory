/* 지정과제 '여항인의 발자국' 1~6차시 */
(async () => {
  // 반 코드(?c=)로 들어오면 여항인 기록관을 쓸 수 있고, 짧은 주소(?r=)로 들어오면 올린 전 하나만 보여 준다.
  const qs = new URLSearchParams(location.search), code = (qs.get('c') || '').toUpperCase(), token = (qs.get('r') || '').toUpperCase();
  let cls = null, record = null;
  if (/^[A-Z0-9]{10}$/.test(token)) { try { record = await Api.get('/record/' + token); } catch (e) { record = {}; } }
  else if (/^[A-Z0-9]{6}$/.test(code)) { try { cls = await Api.get('/class/' + code); if (cls.course !== 'yeohang') cls = null; } catch (e) {} }
  const ACTS = window.YEO_ACTS, LESSONS = window.YEO_LESSONS;
  // 활동을 고르기 전에 만든 반(기록관만 적힌 반)은 모든 활동을 보여 준다.
  const legacy = cls && !cls.plan.acts.some(a => /^y[1-6]-/.test(a));
  const chosen = new Set(cls && !legacy ? cls.plan.acts : ACTS.map(a => a.id));
  ACTS.filter(a => a.core).forEach(a => chosen.add(a.id));
  const { h, block, note, ask, cards, guide, fold, fig, list, table, two, reveal, field, choice, checks, sorter, rows, filled, poem, pager, paper, sharePanel, store } = App;
  const D = window.DATA;
  const SRC_KANG = '풀이: 이성혜, 『그대 그리움을 아는가-지재당 강담운의 시집』(2024)';
  const SRC_BAE = '풀이: 이성혜 박사 자문 자료(2026. 11. 25.)';
  const SRC_GEUM = '풀이: 이성혜 박사 자문 자료(2026. 12. 4.)';
  const AI = '상상해서 그린 그림(ChatGPT) · 실제 모습 아님';
  const four = (pre) => h('div', { class: 'grid2' },
    field(pre + '.who', '누가 썼나', { ph: '모르면 ‘알 수 없음’' }), field(pre + '.when', '언제 썼나', { ph: '계절 · 시간' }),
    field(pre + '.what', '무엇을 썼나', { ph: '장소 · 사람 · 물건 · 일' }), field(pre + '.why', '왜 썼을까', { ph: '짐작 + 근거가 되는 구절' }));

  // ---------- 1차시
  const L1 = () => [
    block('낱말 풀이', '여항(閭巷)',
      cards([{ big: '閭', h: '려 · 마을 문' }, { big: '巷', h: '항 · 골목' }, { k: '여항인', h: '마을 골목에 살던 보통 사람들', s: '왕 · 장군 · 벼슬아치가 아닌 사람', hot: 1 }]),
      ask('이름이 잘 남지 않은 사람들의 발자국 찾기')),
    block('도입', '150년 전 이 거리',
      two(fig(D.street, '성문과 기와집, 초가집, 장터가 있는 옛 김해 거리 상상화', '상상해서 그린 그림(ChatGPT) · 실제 모습과 다를 수 있음'),
        h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, cards([{ k: '그때', h: '김해읍성 안 거리', s: '성문 · 기와집 · 초가집 · 장터' }, { k: '지금', h: '동상동 일대', s: '시장 · 가게 · 절(연화사)' }]),
          field('l1.street', '이 거리를 걷던 사람들은 누구였을까', { ph: '떠오르는 사람' })))),
    block('활동 1', '단서 카드 살피기',
      pager('l1.card', D.clues.length, i => {
        const c = D.clues[i];
        return two(fig(c.img, c.title + (c.cap.startsWith('실제') ? ' 사진' : ' 상상화'), c.cap),
          h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, h('h3', { style: 'font-family:var(--serif);font-size:26px', text: '단서 ' + (i + 1) + ' · ' + c.title }), list(c.facts), ask(c.ask),
            field('l1.note.' + c.id, '이 단서에서 궁금한 점', { ph: '사람에 대한 질문이면 더 좋음' })));
      }, { done: i => (store.get('l1.note.' + D.clues[i].id, '') || '').trim() }),
      guide('모둠에 단서 카드 6장을 한 장씩 넘겨 보게 합니다. 왕이나 건물보다 그곳에 드나든 사람에게 눈을 돌리게 하는 발문을 씁니다. 사진 3장은 실제 모습, 그림 3장은 지금 남아 있지 않아 상상해서 그린 것임을 구분해 줍니다.')),
    block('활동 2', '그때와 지금 잇기',
      two(fig(D.map1, '김해 읍성 둘레 지도. 수로왕릉, 구지봉, 분산성, 연자루와 함허정과 객사 터를 번호로 표시', '지도 © OpenStreetMap 기여자 · 번호 = 단서 카드', true),
        h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, list(['① 수로왕릉', '② 구지봉', '③ 분산성', '④ 연자루 · 함허정 · 객사 터']), ask('옛 읍성 안팎에 모여 있음'))),
      sorter('l1.remain', [
        { id: 'suro', t: '수로왕릉', a: 0, why: '무덤 그대로' }, { id: 'guji', t: '구지봉', a: 0, why: '봉우리 · 고인돌 그대로' }, { id: 'bunsan', t: '분산성', a: 0, why: '다시 쌓은 성벽' },
        { id: 'yeonja', t: '연자루', a: 1, why: '동상동 연화사 일대' }, { id: 'hamheo', t: '함허정', a: 1, why: '연화사 대웅전 자리' }, { id: 'gaeksa', t: '김해객사', a: 1, why: '동상동 일대 · 뒤뜰 터' }],
        ['남아 있음', '사라짐'], { hint: '단서 카드 다시 보기' }),
      ask('같은 자리, 다른 모습')),
    block('활동 3', '질문 만들기',
      note('단서 하나를 골라 질문 카드 3장 쓰기 · 사람에 대한 질문 1장 이상'),
      rows('l1.questions', [{ k: 'clue', label: '단서', options: D.clues.map(c => c.title) }, { k: 'kind', label: '질문 갈래', options: ['누가', '언제', '무엇을', '왜'] }, { k: 'q', label: '질문', ph: '예: 연자루에는 누가 올라갔을까' }], { min: 3 }),
      ask('다음 시간 · 옛사람이 직접 남긴 글 읽기'),
      guide('보기 질문: 연자루에는 누가 올라갔을까 / 함허정 연꽃은 언제 피었을까 / 객사 사람들은 무슨 일을 했을까 / 연자루는 왜 사라졌을까. 적은 질문은 교실 질문 벽에도 붙여 6차시까지 둡니다.'))
  ];

  // ---------- 2차시
  const L2 = () => [
    block('도입 · 질문 벽 다시 보기', '사람에 대한 질문',
      (() => { const qs = filled('l1.questions', ['q']); return qs.length ? list(qs.map(r => (r.clue ? r.clue + ' · ' : '') + r.q)) : note('1차시에 적은 질문이 여기에 보임 · 아직 적은 질문 없음'); })(),
      ask('이 질문에 답해 줄 수 있는 것')),
    block('낱말 풀이', '사료(史料)',
      cards([{ k: '사료', h: '그때 사람이 직접 남긴 것', s: '글 · 그림 · 물건 · 건물' }, { k: '사료가 아닌 것', h: '나중에 지어낸 이야기', s: '드라마 · 만화 · 상상화' }, { k: '오늘의 사료', h: '한자로 쓴 시 두 편', s: '19세기 김해 사람의 글', hot: 1 }]),
      sorter('l2.saryo', [
        { id: 'a', t: '19세기 김해 사람이 쓴 한시', a: 0 }, { id: 'b', t: '어제 본 연자루 그림(ChatGPT)', a: 1, why: '요즘 상상해서 그린 것' }, { id: 'c', t: '분산성 성벽', a: 0, why: '그때 사람이 쌓은 것' },
        { id: 'd', t: '역사 드라마 속 장면', a: 1 }, { id: 'e', t: '관청이 만든 읍지 · 옛 지도', a: 0 }, { id: 'f', t: '역사 만화', a: 1 }], ['사료', '사료 아님'], { hint: '그때 사람이 남겼는가' }),
      cards([{ k: '관청이 남긴 기록', h: '읍지 · 지도 · 지리지', s: '땅 이름 · 건물 · 세금' }, { k: '사람이 남긴 시', h: '눈으로 본 장면', s: '일하는 모습 · 마음', hot: 1 }]),
      ask('기록에 잘 남지 않은 사람 · 시에서 찾기')),
    block('활동 1', '사료 읽기 네 질문',
      cards([{ big: '1', h: '누가 썼나', s: '글쓴이는 어떤 사람' }, { big: '2', h: '언제 썼나', s: '계절 · 시간 · 시대' }, { big: '3', h: '무엇을 썼나', s: '장소 · 사람 · 물건 · 일' }, { big: '4', h: '왜 썼을까', s: '글쓴이의 마음' }]),
      ask('답할 수 없는 질문에는 ‘알 수 없음’')),
    block('활동 2 · 사료 1', '「연자루」',
      note('글쓴이 이름은 가리고 읽기 · 한자는 외우지 않고 뜻만 찾기'),
      poem(Object.assign({}, D.p_yeonja, { alt: '연자루와 버들, 제비, 성안의 집들을 그린 상상화' }), { src: SRC_KANG }),
      h('p', { class: 'eyebrow', text: '한자 뜻 찾기 · 눌러서 확인' }), reveal(D.hanja, true),
      four('l2.p1'), ask('‘성안의 여러 집’에는 누가 살았을까'),
      guide('먼저 원문만 보고 아는 글자를 찾게 한 뒤 한자 여섯 자의 뜻을 눌러 확인하고, 떠오르는 장면을 말하게 한 다음 풀이를 엽니다. 보기 답: 누가 — 글에 이름 없음 / 언제 — 봄 · 저녁(버들개지 · 석양) / 무엇을 — 연자루와 제비, 성안의 여러 집 / 왜 — 짐작, 근거 구절과 함께.')),
    block('활동 3 · 사료 2', '「연꽃」',
      two(fig(D.img_hamheo, '연꽃 가득한 연못 가운데 정자를 그린 함허정 상상화', '상상해서 그린 그림(ChatGPT) · 사료 아님'), h('div', null, list(['함허정 · 객사 뒤뜰 연못의 정자', '여름 · 연꽃으로 이름난 곳', '荷(하) = 연꽃 · 연잎']), note('1차시 단서 카드 5'))),
      poem(Object.assign({}, D.p_yeonkkot, { alt: '달밤 연못가 정자에 홀로 앉은 선비와 연꽃을 그린 상상화' }), { src: SRC_BAE }),
      four('l2.p2'), ask('아름다운 연꽃 앞에서 왜 마음이 아팠을까')),
    block('정리', '알 수 있는 것, 알 수 없는 것',
      sorter('l2.know', [
        { id: 'a', t: '연자루 앞 버들과 제비', a: 0 }, { id: 'b', t: '글쓴이가 누구인지', a: 1 }, { id: 'c', t: '성안에 집이 많았음', a: 0 },
        { id: 'd', t: '성안 집에 누가 살았는지', a: 1 }, { id: 'e', t: '함허정 연못의 연꽃', a: 0 }, { id: 'f', t: '왜 애간장이 에였는지', a: 1 }], ['글로 알 수 있음', '글로 알 수 없음'], { hint: '풀이에 그 말이 있는가' }),
      ask('다음 시간 · 두 시를 쓴 두 사람 만나기'))
  ];

  // ---------- 3차시
  const table3 = (pre) => h('div', { class: 'grid2' },
    field(pre + '.job', '신분 · 하는 일', { help: '생애 카드의 말 그대로' }), field(pre + '.place', '지낸 곳', { help: '장소를 알려 주는 낱말' }),
    field(pre + '.mind', '그리워한 것 · 마음', { help: '‘~인 것 같다’로 쓰기' }), field(pre + '.quote', '근거 구절', { help: '풀이에서 그대로 옮겨 쓰기' }));
  const L3 = () => {
    const grp = store.get('l3.grp', null);
    const person = grp === 0 ? { name: '차산 배전', img: D.img_bae, life: D.life_bae, tip: '아전 집안 · 벼슬길이 좁았던 자리', poems: [D.p_gaeulbam, D.p_heungchwi], src: SRC_BAE, pre: 'l3.bae', alt: '난초를 그리는 조선 시대 선비를 그린 상상화' }
      : { name: '지재당 강담운', img: D.img_kang, life: D.life_kang, tip: '금릉 = 김해의 다른 이름', poems: [D.p_sulhoe, D.p_neutbom], src: SRC_KANG, pre: 'l3.kang', alt: '붓을 들고 시를 쓰는 조선 시대 여성을 그린 상상화' };
    return [
      block('도입 · 글쓴이 공개', '두 시를 쓴 사람',
        cards([{ k: '「연자루」를 쓴 사람', big: '강담운', s: '호 지재당(只在堂) · 김해의 기녀' }, { k: '「연꽃」을 쓴 사람', big: '배전', s: '호 차산(此山) · 김해 아전 집안' }]),
        ask('두 사람은 어떤 자리에서 살았을까')),
      block('활동 1 · 배경 풀이', '조선의 신분',
        cards([{ k: '양반', h: '벼슬 · 글공부', s: '과거 시험' }, { k: '중인', h: '기술 · 관아 실무', s: '아전 · 배전의 집안', hot: 1 }, { k: '상민', h: '농사 · 장사', s: '백성의 대부분' }, { k: '천민', h: '노비 · 기녀 · 광대', s: '기녀 · 강담운', hot: 1 }]),
        ask('태어날 때 정해지는 자리 · 할 수 있는 일이 달랐음'),
        h('p', { class: 'eyebrow', text: '시에 나오는 낱말 · 눌러서 확인' }), reveal(D.words3)),
      block('활동 2', '전문가 모둠 시 읽기',
        choice('l3.grp', '우리 모둠이 맡은 사람', ['A 모둠 · 배전', 'B 모둠 · 강담운'], { on: () => App.rerender() }),
        grp == null ? note('모둠을 고르면 생애 카드와 시가 보임') : [
          two(fig(person.img, person.alt, AI), h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, h('h3', { style: 'font-family:var(--serif);font-size:26px', text: '생애 카드 · ' + person.name }), list(person.life), ask(person.tip))),
          h('p', { class: 'eyebrow', text: '꼭 읽는 시' }), h('h3', { text: person.poems[0].title }), poem(person.poems[0], { src: person.src, um: true }),
          fold('더 읽는 시 · ' + person.poems[1].title, poem(person.poems[1], { src: person.src, um: true })),
          h('p', { class: 'eyebrow', text: '정리표 · 확인한 것과 짐작한 것을 나누어 쓰기' }), table3(person.pre)],
        guide('전문가 모둠에서 시를 읽고 정리표를 쓴 뒤, A와 B가 짝을 지어 서로 가르칩니다. 신분과 하는 일은 생애 카드에서 확인할 수 있는 사실이고, 마음은 시를 읽고 짐작하는 것이므로 근거 구절을 함께 적게 합니다. 두 사람의 관계는 이 수업에서 다루지 않습니다.')),
      block('활동 3', '견주어 보기',
        sorter('l3.venn', [
          { id: 'a', t: '아전 집안 · 중인', a: 0 }, { id: 'b', t: '19세기 김해 사람', a: 1 }, { id: 'c', t: '기녀 · 천민', a: 2 }, { id: 'd', t: '한시를 남김', a: 1 }, { id: 'e', t: '객지에서 고향과 가족 생각', a: 0 },
          { id: 'f', t: '청루 생활 스무 해의 근심', a: 2 }, { id: 'g', t: '양반이 아닌 자리', a: 1 }, { id: 'h', t: '남성', a: 0 }, { id: 'i', t: '여성', a: 2 }, { id: 'j', t: '시에 담긴 근심', a: 1 }],
          ['배전만', '같은 점', '강담운만'], { hint: '생애 카드와 시 다시 보기' }),
        ask('자리가 다르면 무엇이 달라졌을까'),
        field('l3.line', '한 문장 쓰기', { help: '○○은(는) ~한 자리에서 ~하게 살았다 · 근거 구절 붙이기', rows: 3 }),
        note('다음 시간 · 시에 이름이 없는 사람들'))
    ];
  };

  // ---------- 4차시
  const pickName = () => { const i = store.get('l4.pick', null); return i == null ? null : D.geum[i]; };
  const L4 = () => [
    block('도입 · 지난 시간', '이름이 남은 사람, 남지 않은 사람',
      cards([{ k: '이름이 남은 사람', h: '배전 · 강담운', s: '시와 시집을 남김' }, { k: '이름이 남지 않은 사람', h: '‘성안의 여러 집’ 사람들', s: '「연자루」 시에 집만 나옴', hot: 1 }]),
      ask('그 사람들은 무슨 일을 하며 살았을까')),
    block('오늘의 사료', '「금릉잡시」 34수 가운데 10수',
      cards([{ k: '지은이', h: '지재당 강담운', s: '김해의 기녀 시인' }, { k: '꼴', h: '일곱 글자 · 네 줄', s: '34수가 이어지는 시' }, { k: '담긴 것', h: '김해 곳곳 · 일하는 사람들', s: '오늘 읽을 시 · 10수', hot: 1 }]),
      h('p', { class: 'eyebrow', text: '낱말 풀이 · 눌러서 확인' }), reveal(D.words4)),
    block('활동 1', '지도에서 찾기',
      two(h('div', null, fig(D.map4a, '김해 읍성 둘레 지도. 시에 나오는 호계, 진남문, 순지와 답곡, 영운동의 위치를 시 번호로 표시', '지도 ① 읍성 둘레 · © OpenStreetMap 기여자 · 번호 = 시 번호 · 흰 원 = 대략의 위치', true), list(D.map4a_list)),
        h('div', null, fig(D.map4b, '김해 읍성에서 낙동강 하구 바다까지의 지도. 조만포, 해창, 부교와 신문장, 명도의 위치를 시 번호로 표시', '지도 ② 읍성에서 바다까지 · © OpenStreetMap 기여자', true), list(D.map4b_list))),
      ask('강과 바다를 따라 늘어선 일터')),
    block('활동 2', '시에서 단서 찾기',
      note('곳 · 사람 · 하는 일 · 먹을거리와 물건 · 단서마다 근거 구절 함께 적기'),
      pager('l4.cur', D.geum.length, i => {
        const g = D.geum[i], pre = 'l4.p' + g.n;
        return [h('h3', { style: 'font-family:var(--serif);font-size:26px', text: '시 카드 ' + g.title }),
          poem({ title: g.title, han: g.han, tr: g.tr, notes: g.notes, img: g.img, alt: g.alt }, { src: SRC_GEUM, tr: true }),
          h('div', { class: 'grid2' }, field(pre + '.place', '곳', { ph: '땅 이름 · 강 · 문 · 장', rows: 0 }), field(pre + '.who', '사람', { ph: '몇 명 · 누구', rows: 0 }),
            field(pre + '.work', '하는 일', { ph: '움직임을 나타내는 말', rows: 0 }), field(pre + '.thing', '먹을거리 · 물건', { ph: '물고기 · 옷감 · 도구', rows: 0 })),
          field(pre + '.quote', '근거 구절', { ph: '풀이에서 그대로 옮겨 쓰기' }), field(pre + '.none', '시에 나오지 않아 알 수 없는 것', { ph: '예: 이름 · 나이 · 마음' })];
      }, { done: i => ['place', 'who', 'work'].some(k => (store.get('l4.p' + D.geum[i].n + '.' + k, '') || '').trim()) }),
      fold('선생님 정리표 · 열 수에서 찾은 사람들', table(['시', '곳', '사람', '하는 일'], D.geum.map(g => [g.title.slice(0, 1), g.place, g.who, g.work]))),
      guide('모둠마다 시 카드 2~3장을 나누어 맡거나 번호를 정해 줍니다. 도고 선창(시 ⑥)은 위치를 확인하지 못해 지도에 표시하지 않았습니다. 시 ②의 그림은 냇가에서 비단을 다루는 장면으로 그렸으나 해석이 확정된 것은 아닙니다.')),
    block('활동 3', '묻고 따지기',
      field('l4.q1', '질문 1 · 열 수에 이름이 나오는 사람은 몇 명일까'), field('l4.q2', '질문 2 · 이 사람들의 이름이 남지 않은 까닭', { help: '글을 남긴 사람 · 남기지 못한 사람' }),
      field('l4.q3', '질문 3 · 누구의 눈으로 본 김해일까', { help: '기녀 시인 강담운' }), ask('시에 있는 것 = 확인 · 시에 없는 것 = 짐작')),
    block('정리', '한 사람 고르기',
      choice('l4.pick', '우리 모둠이 고른 사람', D.geum.map(g => g.title.slice(0, 1) + ' ' + g.who), { on: () => App.rerender() }),
      pickName() ? ask('고른 사람 · ' + pickName().place + '의 ' + pickName().who) : null,
      field('l4.pickwhy', '고른 까닭'), field('l4.pickmore', '더 알고 싶은 것 한 가지'), note('다음 시간 · 그 사람의 전(傳) 쓰기'))
  ];

  // ---------- 5차시
  const jeonObj = () => ({ t: (store.get('l5.title', '') || '').trim() ? '「' + store.get('l5.title', '').trim() + '전」' : '', by: store.get('l5.team', ''),
    parts: [{ k: '인정 기술', v: store.get('l5.a', '') }, { k: '일화', v: store.get('l5.b', '') }, { k: '논평', v: store.get('l5.c', '') }], meta: '○ 시에 있는 말 · △ 짐작한 말 · 근거: 강담운 「금릉잡시」' });
  const exJeon = (e, src) => h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, e.parts.map(p => h('div', null, h('p', { class: 'eyebrow', text: p.k }), h('p', { text: p.v }))), note(src));
  const L5 = () => {
    const g = pickName();
    const prev = h('div');
    const draw = () => prev.replaceChildren(paper(jeonObj()));
    draw();
    return [
      block('도입', '기록의 이유',
        h('p', { style: 'font-family:var(--serif);font-weight:700;font-size:24px;line-height:1.6;text-align:center', text: '여항의 사람은 기록해 주는 이를 만나지 못하면 이름이 전해지지 않는다' }),
        note('사마천, 『사기』 「백이열전」 끝부분의 뜻을 쉽게 풀어 씀'), ask('이름 없는 사람을 어떻게 남길 수 있을까')),
      block('활동 1', '전(傳)의 짜임',
        cards([{ big: '1', h: '인정 기술', s: '누구인가 · 이름 · 사는 곳 · 하는 일' }, { big: '2', h: '일화', s: '그 사람을 보여 주는 이야기' }, { big: '3', h: '논평', s: '글쓴이의 생각' }]),
        note('전 = 한 사람의 삶을 적은 글 · 일화가 둘 · 셋으로 늘기도 · 논평이 길어지기도'),
        fold('예시 ① ' + D.ex_idong.title, exJeon(D.ex_idong, '조희룡, 『호산외기』 · 풀이: 이성혜 박사 자문 자료')),
        fold('예시 ② ' + D.ex_choibuk.title + ' (줄임)', exJeon(D.ex_choibuk, '조희룡, 『호산외기』 · 풀이: 이성혜 박사 자문 자료 · 달관 = 지위가 높은 사람')),
        fold('보기 · ' + D.ex_sample.title, exJeon(D.ex_sample, '선생님이 「금릉잡시」 ⑩을 읽고 쓴 보기 · ○ 확인 △ 짐작'))),
      block('활동 2', '근거 모으기',
        g ? [ask('우리 모둠이 고른 사람 · ' + g.place + '의 ' + g.who), fold('시 다시 보기 · ' + g.title, poem({ title: g.title, han: g.han, tr: g.tr, notes: g.notes, img: g.img, alt: g.alt }, { src: SRC_GEUM, tr: true }))] : note('4차시에서 한 사람을 고르면 그 시가 여기에 보임'),
        cards([{ big: '○', h: '확인', s: '시에 있는 말 · 구절 적기' }, { big: '△', h: '짐작', s: '시에 없는 말 · ‘~였을 것이다’', hot: 1 }]),
        rows('l5.ev', [{ k: 't', label: '찾은 것', ph: '예: 십 리 길을 가서 땔감을 팖' }, { k: 'm', label: '표시', options: ['○ 확인', '△ 짐작'] }, { k: 'q', label: '근거 구절', ph: '짐작이면 비워 두기' }], { min: 4 }),
        ask('기록의 빈 곳을 채우되 · 채운 곳은 표시하기')),
      block('활동 3', '전 쓰기',
        h('div', { class: 'grid2' }, field('l5.title', '붙인 이름', { rows: 0, ph: '예: 영운동 나무꾼', help: '이름을 모르면 사는 곳이나 하는 일로', on: draw }), field('l5.team', '모둠 이름', { rows: 0, ph: '예: 3모둠', help: '사람 이름은 적지 않기', on: draw })),
        field('l5.a', '인정 기술 · 누구인가', { rows: 3, ph: '○○은(는) 이름을 알지 못한다. … 문장 끝에 ○ △ 표시', on: draw }),
        field('l5.b', '일화 · 어느 하루의 한 장면', { rows: 5, on: draw, max: 900 }),
        field('l5.c', '논평 · 내 생각', { rows: 3, ph: '○○은(는) 말한다. …', on: draw }),
        h('p', { class: 'eyebrow', text: '미리 보기' }), prev),
      block('정리', '전 읽어 주기',
        checks('l5.check', ['시에서 찾은 말(○ 문장)이 있음', '짐작한 문장에 △ 를 붙였음', '논평에 내 생각이 있음']),
        note('다음 시간 · 기록한 사람을 만들어 남기기'),
        guide('근거 모으기 10분, 전 쓰기 15분, 표시하기 5분으로 나눕니다. 짐작도 쓸 수 있으며 표시만 하면 됩니다. 「백이열전」 문장과 교사 보기 글은 연구회가 쓴 것으로 전문가 감수를 받지 않았습니다.'))
    ];
  };

  // ---------- 6차시
  const L6 = () => [
    block('도입 · 전 다시 읽기', '이 사람은 어떤 모습이었을까',
      paper(jeonObj()),
      cards([{ big: '○', h: '하는 일 · 물건', s: '전과 시에서 확인' }, { big: '△', h: '얼굴 · 옷차림', s: '초상이 남지 않음 · 짐작', hot: 1 }]),
      ask('모습을 정한 근거는 어디에 있나')),
    block('활동 1', '도안 고르고 색 정하기',
      fig(D.img_plate, '차산 배전, 지재당 강담운, 연자루, 이름 없는 여항인 네 가지 펄프클레이 도안 판 미리 보기', '도안 판 4종 · 3D 인쇄 · 가로세로 6cm · 칸마다 색 반죽을 채움', true),
      choice('l6.plate', '우리 모둠 도안', ['이름 없는 여항인', '차산 배전', '지재당 강담운', '연자루']),
      rows('l6.design', [{ k: 'p', label: '칸', ph: '예: 머릿수건 · 저고리 · 광주리' }, { k: 't', label: '채울 색', ph: '예: 흰색' }, { k: 'm', label: '표시', options: ['○ 확인', '△ 짐작'] }, { k: 'q', label: '근거 구절', ph: '짐작이면 비워 두기' }], { min: 4 }),
      ask('칸마다 색과 ○ △ 적기 · 시와 전에 없으면 △'),
      guide('도안은 정해져 있고, 학생이 정하는 것은 칸마다 채울 색입니다. 옷과 물건의 색은 시에 나오지 않는 경우가 많아 대부분 △가 됩니다. △가 많은 것은 틀린 것이 아니며, 짐작한 것을 짐작이라고 밝히는 것이 이 활동의 목표입니다. 기본 도안은 5차시 전의 주인공에 맞는 ‘이름 없는 여항인’이고, 나머지 세 도안은 선택입니다.')),
    block('활동 2', '도안에 펄프클레이 채우기',
      cards([{ k: '재료', h: '색 펄프클레이 · 도안 판', s: '이쑤시개 · 물티슈' }, { k: '채우기', h: '칸마다 한 가지 색', s: '색 계획표대로' }, { k: '말리기', h: '하루 · 이틀', s: '판째로 말림' }]),
      checks('l6.steps', ['색 반죽 나누기 · 칸에 맞는 양', '넓은 칸부터 눌러 채우기', '좁은 칸 · 이쑤시개로 밀어 넣기', '경계선 밖으로 넘친 반죽 닦기', '이름표 · 5차시에 붙인 이름']),
      ask('경계선이 보이게 · 칸 높이만큼만 채우기')),
    block('활동 3', '기록 잇기',
      note('태그 = 가까이 대면 읽히는 작은 칩 · 도안 판 뒷면이나 받침에 붙임 · 기기를 대면 우리 모둠이 쓴 전이 열림'),
      cls && cls.plan.acts.includes('y-archive') ? (cls.closed ? note('선생님이 닫은 반 · 기록관 올리기는 멈춤') : Live.gallery(cls.code, 'y-archive', jeonObj, { label: '기록관에 올리기', title: '우리 반 여항인 기록관', open: true, link: t => location.origin + '/yeohang/?r=' + t }))
        : note('반 코드로 들어오면 전을 기록관에 올리고 태그에 넣을 짧은 주소를 받을 수 있음 · 선생님 화면에서 지정과제 반을 만들면 반 주소가 생김'),
      guide(['반 코드로 들어온 기기에서 ‘기록관에 올리기’를 누르면 5차시에 쓴 전이 서버에 저장되고 짧은 주소가 생깁니다. 짧은 주소는 작은 태그(NTAG213)에도 들어갑니다. 전을 고친 뒤 다시 올리면 같은 주소에 새 내용이 들어가므로 태그를 다시 쓸 필요가 없습니다.',
        '올린 전은 선생님이 지울 때까지 남고, 주소를 가진 사람은 누구나 읽을 수 있습니다. 그래서 사람 이름 대신 모둠 이름만 적습니다. 지울 때는 선생님 화면의 ‘함께 활동 보기’에서 숨기거나 지웁니다.']),
      fold('서버에 올리지 않고 주소 안에 담기', sharePanel(jeonObj), guide('‘주소와 QR 코드 만들기’를 누르면 5차시에 쓴 전이 주소 안에 담깁니다. 이 주소를 태그 쓰기 앱으로 태그에 넣거나, QR 코드를 인쇄해 받침에 붙입니다. 전이 길면 작은 태그에는 들어가지 않으므로 주소 길이 안내를 보고 정합니다. 주소에 글이 그대로 들어가므로 학생 이름은 쓰지 않게 합니다.'))),
    block('정리 · 전시', '여항인 기록관',
      cards([{ big: '1', h: '지도 위에 놓기', s: '그 사람이 일하던 곳' }, { big: '2', h: '다른 모둠 전 읽기', s: '기기를 대어 열기' }, { big: '3', h: '근거 찾기', s: '이 색과 물건은 어느 구절에서 왔나' }]),
      field('l6.other', '다른 모둠 작품에서 찾은 근거', { ph: '어느 모둠 · 어떤 물건 · 어느 구절' })),
    block('마무리', '여섯 시간 돌아보기',
      cards([{ big: '閭', h: '들여다보기', s: '1차시' }, { big: '巷', h: '들춰내기', s: '2차시' }, { big: '見', h: '견주어 보기', s: '3차시' }, { big: '聞', h: '묻고 따지기', s: '4차시' }, { big: '誌', h: '기록하기', s: '5 · 6차시' }]),
      (() => { const qs = filled('l1.questions', ['q']); return qs.length ? [h('p', { class: 'eyebrow', text: '1차시에 만든 질문' }), list(qs.map(r => r.q))] : null; })(),
      field('l6.answered', '답을 찾은 질문'), field('l6.left', '아직 남은 질문'),
      choice('l6.self', '사료에서 찾은 것과 짐작한 것을 나누어 썼나요', ['잘함', '보통', '더 해 보기']))
  ];

  // 차시 함수가 돌려준 블록을 활동 목록과 차례대로 짝지어, 고른 활동만 보여 준다.
  const RENDER = { 1: L1, 2: L2, 3: L3, 4: L4, 5: L5, 6: L6 };
  const blocksOf = l => { const acts = ACTS.filter(a => a.l === l), bs = RENDER[l](); if (bs.length !== acts.length) throw new Error(l + '차시 블록 수와 활동 목록이 다름'); return bs.map((b, i) => ({ a: acts[i], b })); };
  // 활동 머리 그림(ChatGPT로 그린 상상화) · 셋째 값이 1이면 키가 큰 그림
  const ART = {
    'y1-term': ['ya_gate', '마을 문과 돌담 골목을 물동이를 인 여인, 지게를 진 남자, 아이들이 지나는 상상화'],
    'y2-four': ['ya_source', '낮은 책상 위에 펼친 옛 책, 시 한 장, 붓과 벼루, 돋보기가 놓인 그림'],
    'y3-rank': ['ya_rank', '갓을 쓰고 책을 든 사람, 장부를 든 사람, 호미를 든 농부, 가야금을 든 여성이 나란히 선 상상화', 1],
    'y4-source': ['ya_people', '강가 마을에서 빨래하는 사람, 그물 던지는 어부, 생선 장수, 물레 잣는 사람, 소금 수레를 미는 사람, 나무꾼을 그린 상상화'],
    'y5-intro': ['ya_record', '펼친 옛 책에서 걸어 나온 나무꾼과 사람들이 오른쪽으로 갈수록 흐려지는 상상화'],
    'y6-fill': ['ya_clay', '네모 판의 칸에 이쑤시개로 색 종이찰흙을 채우는 두 손을 그린 그림'],
    'y-archive': ['ya_tap', '옛 지도 위에 세운 작은 판 다섯 개에 태블릿을 가까이 대는 손을 그린 그림'],
    'y6-end': ['ya_path', '옛 마을 성문에서 이어진 발자국 길 끝에서 뒤돌아보는 요즘 아이 둘을 그린 그림']
  };
  const tag = ({ a, b }) => { const hd = b.querySelector('header'); hd.append(App.meta(a)); if (ART[a.id]) hd.after(App.art('img/' + ART[a.id][0] + '.jpg', ART[a.id][1], ART[a.id][2])); return b; };
  const lessonRender = l => () => blocksOf(l).filter(x => chosen.has(x.a.id)).map(tag);

  App.start({
    ns: 'yeohang', title: '여항인의 발자국', sub: '김해의 보통 사람을 찾아 기록하기 · 5~6학년 사회',
    record, badge: cls ? cls.title + ' · ' + cls.code + (cls.closed ? ' · 닫힘' : '') : (code && !token ? '반 코드 ' + code + ' 못 찾음' : null),
    footNote: '적은 내용은 이 기기에 저장됨 · 기록관에 올린 전만 서버에 남음(선생님이 지울 때까지)',
    viewNote: '초등학생이 강담운의 한시 「금릉잡시」를 읽고 쓴 전(傳)입니다. ○는 시에서 확인한 말, △는 짐작한 말입니다.',
    single: id => { const a = ACTS.find(x => x.id === id); if (!a) return null; const b = blocksOf(a.l).find(x => x.a.id === id); return [h('div', { class: 'lead' }, h('p', { class: 'eyebrow', text: a.l + '차시 · ' + LESSONS[a.l - 1].han + ' ' + LESSONS[a.l - 1].name }), h('h2', { text: a.t })), tag(b)]; },
    home: App.home({ img: D.street, pos: 'center 70%', alt: '성문과 기와집, 초가집, 장터가 있는 옛 김해 거리 상상화', eyebrow: cls ? cls.title + ' · 우리 반 수업' : '여항 5단 · 6차시', sub: '들여다보기 – 들춰내기 – 견주어\u00a0보기 – 묻고\u00a0따지기 – 기록하여\u00a0남기기', cap: '배경은 상상해서 그린 그림(ChatGPT)',
      extra: location.protocol === 'file:' ? null : h('div', { class: 'linkrow noprint' }, h('a', { class: 'btn ghost sm', href: '../files/yeohang-worksheets.pdf', download: 'yeohang-worksheets-1-6.pdf', text: '활동지·자료 PDF 내려받기(1~6차시 · 활동지는 차시마다 1장)' })) }),
    lessons: LESSONS.map(L => Object.assign({}, L, { render: lessonRender(L.id) }))
  });
})();
