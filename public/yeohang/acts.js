/* 지정과제 활동 목록. 학생 앱과 교사의 수업 짜기 화면이 함께 쓴다. 차례는 app.js의 차시별 블록 차례와 같아야 한다.
   core=뼈대(빼지 못함), min=예상 시간(분, 수업과정안 기준 · 시범 수업 전 추정), live=함께 하는 활동(올린 것은 반 안에 쌓이고 선생님이 지울 때까지 남음) */
window.YEO_LESSONS = [
  { id: 1, han: '閭', name: '들여다보기', title: '김해의 옛 흔적', goal: '김해에 남은 옛 흔적에서 궁금한 점을 찾아봅시다', img: 'img/gaeksa.jpg', th: 'img/gaeksa.jpg' },
  { id: 2, han: '巷', name: '들춰내기', title: '옛사람이 남긴 글', goal: '옛 글을 읽고 그 글이 알려 주는 것을 찾아봅시다', img: 'img/yeonjaru.jpg', th: 'img/yeonjaru.jpg' },
  { id: 3, han: '見', name: '견주어 보기', title: '두 사람, 두 자리', goal: '김해에 살았던 두 사람의 삶을 견주어 봅시다', img: 'img/y3_two.jpg', th: 'img/th_y3.jpg' },
  { id: 4, han: '聞', name: '묻고 따지기', title: '시에서 만난 김해 사람들', goal: '시에서 19세기 김해 사람들의 생활 모습을 찾아봅시다', img: 'img/g08_sinmun_market.jpg', th: 'img/g08_sinmun_market.jpg' },
  { id: 5, han: '誌', name: '기록하기 ①', title: '이름 없는 사람의 전(傳) 쓰기', goal: '시 속 이름 없는 사람의 전(傳)을 써 봅시다', img: 'img/c5_jeon_writer.jpg', th: 'img/th_y5.jpg', flip: 1 },
  { id: 6, han: '誌', name: '기록하기 ②', title: '여항인 기록관', goal: '우리가 기록한 사람을 근거 있는 모습으로 남겨 봅시다', img: 'img/c6_archive_table.jpg', th: 'img/th_y6.jpg', flip: 1 }
];
window.YEO_ACTS = [
  { id: 'y1-term', l: 1, t: '낱말 풀이 · 여항', min: 2 },
  { id: 'y1-intro', l: 1, t: '150년 전 이 거리', min: 3 },
  { id: 'y1-cards', l: 1, t: '단서 카드 살피기', core: 1, min: 12 },
  { id: 'y1-link', l: 1, t: '그때와 지금 잇기', min: 8 },
  { id: 'y1-q', l: 1, t: '질문 만들기', core: 1, min: 10 },
  { id: 'y2-intro', l: 2, t: '질문 벽 다시 보기', min: 2 },
  { id: 'y2-term', l: 2, t: '낱말 풀이 · 사료 가르기', min: 3 },
  { id: 'y2-four', l: 2, t: '사료 읽기 네 질문', core: 1, min: 5 },
  { id: 'y2-yeonja', l: 2, t: '사료 1 「연자루」', core: 1, min: 12 },
  { id: 'y2-yeonkkot', l: 2, t: '사료 2 「연꽃」', core: 1, min: 13 },
  { id: 'y2-wrap', l: 2, t: '알 수 있는 것, 알 수 없는 것', min: 5 },
  { id: 'y3-intro', l: 3, t: '글쓴이 공개', core: 1, min: 5 },
  { id: 'y3-rank', l: 3, t: '조선의 신분', core: 1, min: 5 },
  { id: 'y3-expert', l: 3, t: '전문가 모둠 시 읽기', core: 1, min: 15 },
  { id: 'y3-compare', l: 3, t: '견주어 보기', core: 1, min: 10 },
  { id: 'y4-intro', l: 4, t: '이름이 남은 사람, 남지 않은 사람', min: 2 },
  { id: 'y4-source', l: 4, t: '오늘의 사료 「금릉잡시」', core: 1, min: 3 },
  { id: 'y4-map', l: 4, t: '지도에서 찾기', min: 8 },
  { id: 'y4-clue', l: 4, t: '시에서 단서 찾기', core: 1, min: 15 },
  { id: 'y4-ask', l: 4, t: '묻고 따지기', core: 1, min: 7 },
  { id: 'y4-pick', l: 4, t: '한 사람 고르기', core: 1, min: 5 },
  { id: 'y5-intro', l: 5, t: '기록의 이유', min: 5 },
  { id: 'y5-form', l: 5, t: '전(傳)의 짜임', core: 1, min: 5 },
  { id: 'y5-basis', l: 5, t: '근거 모으기', core: 1, min: 8 },
  { id: 'y5-write', l: 5, t: '전 쓰기', core: 1, min: 17 },
  { id: 'y5-read', l: 5, t: '전 읽어 주기', min: 5 },
  { id: 'y6-intro', l: 6, t: '전 다시 읽기', min: 5 },
  { id: 'y6-design', l: 6, t: '도안 고르고 색 정하기', core: 1, min: 8 },
  { id: 'y6-fill', l: 6, t: '도안에 펄프클레이 채우기', core: 1, min: 20 },
  { id: 'y-archive', l: 6, t: '기록 잇기 · 여항인 기록관', core: 1, min: 2, live: 1 },
  { id: 'y6-show', l: 6, t: '전시', min: 2 },
  { id: 'y6-end', l: 6, t: '여섯 시간 돌아보기', min: 3 }
];
