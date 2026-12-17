/* 자유과제 활동 목록. 학생 앱과 교사의 수업 짜기 화면이 함께 쓴다.
   core=뼈대(빼지 못함), min=예상 시간(분, 시범 수업 전 추정), needs=먼저 해야 하는 활동, soon=준비 중 */
window.LIT_LESSONS = [
  { id: 1, han: '閭', name: '들여다보기', title: '내가 본 역사 콘텐츠', goal: '내가 본 역사 이야기는 어디에서 왔을까' },
  { id: 2, han: '巷', name: '들춰내기', title: '출처 캐기', goal: '출처를 캐어 사료와 콘텐츠를 나누어 봅시다' },
  { id: 3, han: '見', name: '견주어 보기', title: '사료 · 해설 · AI 답변', goal: '사료 · 해설 · AI 답변을 견주어 봅시다' },
  { id: 4, han: '聞', name: '묻고 따지기', title: '왜 다르게 말할까', goal: '왜 다르게 말하는지 묻고 따져 봅시다' },
  { id: 5, han: '誌', name: '기록하여 남기기', title: '검증 가이드와 카드 뉴스', goal: '검증 가이드와 카드 뉴스를 만들어 남겨 봅시다' }
];
window.LIT_ACTS = [
  { id: 'l1-term', l: 1, t: '낱말 카드', min: 3 },
  { id: 'l1-log', l: 1, t: '콘텐츠 일지', core: 1, min: 15 },
  { id: 'l1-tally', l: 1, t: '갈래 집계', core: 1, min: 5, needs: ['l1-log'] },
  { id: 'l1-team', l: 1, t: '모둠 일지 모으기', min: 7, needs: ['l1-log'], soon: 1 },
  { id: 'l1-q', l: 1, t: '궁금한 점 쓰기', core: 1, min: 5 },
  { id: 'l2-term', l: 2, t: '세 갈래 낱말 카드', min: 3 },
  { id: 'l2-four', l: 2, t: '출처 캐기 네 질문', core: 1, min: 10 },
  { id: 'l2-photo', l: 2, t: '사진과 그림', min: 7 },
  { id: 'l2-kind', l: 2, t: '갈래표', core: 1, min: 7 },
  { id: 'l2-mine', l: 2, t: '내 일지 갈래 넣기', min: 6, needs: ['l1-log'] },
  { id: 'l2-card', l: 2, t: '출처 카드 인쇄', min: 5, needs: ['l2-four'] },
  { id: 'l3-term', l: 3, t: 'AI 환각 낱말 카드', min: 3 },
  { id: 'l3-c1', l: 3, t: '사례 1 두 해설', core: 1, min: 7 },
  { id: 'l3-c2', l: 3, t: '사례 2 분산성', min: 7 },
  { id: 'l3-c3', l: 3, t: '사례 3 AI 그림 뜯어보기', core: 1, min: 8 },
  { id: 'l3-c4', l: 3, t: '사례 4 확인 순서', min: 5 },
  { id: 'l3-ai', l: 3, t: 'AI에게 묻기 기록', min: 8, needs: ['l3-c1'] },
  { id: 'l3-table', l: 3, t: '세 가지 견주기 표', core: 1, min: 5, needs: ['l3-c1', 'l3-c3'] },
  { id: 'l4-term', l: 4, t: '다른 까닭 낱말 카드', min: 3 },
  { id: 'l4-sort', l: 4, t: '갈래 넣기', core: 1, min: 8 },
  { id: 'l4-cards', l: 4, t: '사례 카드 기록', min: 8, needs: ['l4-sort'] },
  { id: 'l4-title', l: 4, t: '제목과 내용 견주기', min: 6 },
  { id: 'l4-line', l: 4, t: '달라도 되는 것 · 안 되는 것', core: 1, min: 7 },
  { id: 'l4-say', l: 4, t: '따지는 말 카드 뽑기', min: 6 },
  { id: 'l5-guide', l: 5, t: '검증 다섯 걸음 점검', core: 1, min: 10 },
  { id: 'l5-poster', l: 5, t: '우리 반 가이드 포스터', min: 7, needs: ['l5-guide'] },
  { id: 'l5-news', l: 5, t: '카드 뉴스 만들기', core: 1, min: 15 },
  { id: 'l5-view', l: 5, t: '카드 뉴스 보기', min: 3, needs: ['l5-news'] },
  { id: 'l5-rule', l: 5, t: '세 가지 약속', core: 1, min: 3, needs: ['l5-news'] },
  { id: 'l5-self', l: 5, t: '네 가지 기준 자기 점검', min: 5 },
  { id: 'l5-end', l: 5, t: '다섯 시간 돌아보기', min: 5 }
];
