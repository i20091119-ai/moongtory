# 뭉토리 (moongtory)

디지털 교육콘텐츠 교사연구협회 뭉클의 2026 역사 교사학습공동체 수업 웹앱.

주소: https://moongtory.pages.dev (Cloudflare Pages · 기관망에서도 열림) · https://moongtory.gnmc-swteacher.workers.dev (Workers · 일부 기관망에서 막힘)

두 주소는 같은 저장소와 같은 D1을 쓴다. main에 올리면 둘 다 다시 게시된다. Pages 쪽은 빌드할 때 `src/worker.js`를 `public/_worker.js`로 묶고 `/api/*`만 그쪽으로 보낸다(빌드 명령은 Pages 프로젝트 설정에 있음). 정해진 시간 청소(cron)는 Workers 쪽에서만 돈다.

- 지정과제 「여항인의 발자국」 1~6차시 (`/yeohang/`) · 활동 32개(뼈대 19 · 선택 13) 가운데 선생님이 고른 것만 열림 · 6차시 여항인 기록관(올린 전의 짧은 주소 → NFC 태그 · QR)
- 자유과제 「역사 콘텐츠 따져 보기」 1~5차시 (`/literacy/`) · 활동 42개(뼈대 16 · 선택 26, 그 가운데 함께 하는 활동 6)
- 옆으로 읽기 연습장 (`/sideread/`) · 수평적 읽기(lateral reading) 연습 문제 28개(주제 7)와 확인 문제 6개. 서버를 쓰지 않고 기록은 그 기기에만 남음
- 선생님 화면 (`/teacher/`) · 가입, 로그인, 반 만들기, 수업 짜기
- 관리자 설정 (`/admin/`) · 구글 로그인, 가입 코드, 교사 계정 관리

## 쓰는 순서

1. 선생님이 `/teacher/`에서 가입 코드로 가입한다. 아이디와 비밀번호는 스스로 정한다.
2. 반을 만들고 선택 활동을 고른다. 여섯 글자 반 코드와 반 주소(QR)가 생긴다.
3. 학생은 반 주소나 첫 화면의 반 코드 칸으로 들어온다. 선생님이 고른 활동만 보인다.
4. 반 코드 없이 `/literacy/`를 열면 모든 활동이 보인다.

## 개인정보

- 학생은 로그인하지 않는다. 학생 이름을 적는 칸이 없다(모둠 이름만).
- 학생이 적은 내용은 그 기기 안에만 저장된다.
- 함께 하는 활동(질문 벽, 주고받기, 손들기, 콘텐츠 지도, 되짚기 대결, 카드 뉴스 전시관, 여항인 기록관)에 올린 것만 서버로 간다. 모둠 이름과 올린 내용뿐이고, 같은 반 코드로 들어온 기기에 보인다.
- 함께 하는 활동에 올린 것은 반 안에 쌓이고, 선생님이 숨기거나 지울 때까지 남는다. 반을 삭제하면 함께 지워진다. 자동으로 지우는 기한은 없다.
- 여항인 기록관에 올린 전은 짧은 주소(`/yeohang/?r=…`)가 생긴다. 이 주소(태그 · QR)를 가진 사람은 반 코드 없이도 그 전을 읽는다.
- 서버에 저장하는 것: 교사 아이디, 표시 이름, 비밀번호의 해시값, 반 이름, 반이 고른 활동 목록.
- 비밀번호는 PBKDF2-SHA256(10만 회, 계정마다 다른 소금값)으로 바꿔 저장한다. 원래 비밀번호는 저장하지 않는다.
- 관리자 메일 주소는 이 저장소에 적지 않는다. Cloudflare의 비밀 값으로만 둔다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `public/` | 화면 파일. 빌드 도구 없이 쓴 HTML · CSS · JS |
| `public/shared/` | 두 앱이 함께 쓰는 틀(`core.js`, `core.css`)과 서버 부르기(`api.js`) |
| `public/shared/live.js` | 함께 하는 활동 부품(글 올리기, 손들기, 콘텐츠 지도, 대결, 전시관 · 기록관) |
| `public/literacy/acts.js` | 자유과제 활동 목록(뼈대 여부, 예상 시간, 먼저 필요한 활동) |
| `src/` | 서버 코드. `/api/` 아래 주소만 맡는다 |
| `scripts/prepare.mjs` | 배포 전 준비(라이브러리 복사, 없는 그림 받아 오기) |

## 배포

GitHub `main`에 올리면 Cloudflare Workers Builds가 `npm run build` 뒤 `npx wrangler deploy`를 돌린다.

Cloudflare 쪽 설정(Workers → moongtory → 설정 → 변수 및 비밀):

| 이름 | 내용 |
| --- | --- |
| `ADMIN_EMAIL` | 관리자 구글 계정 메일. 이 계정 하나만 관리자 화면에 들어온다 |
| `GOOGLE_CLIENT_ID` | Google Cloud 콘솔에서 만든 OAuth 클라이언트 ID(웹 애플리케이션) |
| `SIGNUP_CODE` | 처음 가입 코드. 관리자 화면에서 바꾸면 그 값이 우선한다 |

세 값 모두 **비밀(Secret)** 유형으로 넣는다. 일반 변수로 넣으면 배포할 때 지워진다.

데이터베이스는 D1 `moongtory-db`(바인딩 이름 `DB`). 표는 서버가 첫 요청 때 스스로 만든다.

### 구글 클라이언트 ID 만들기

1. Google Cloud 콘솔 → API 및 서비스 → 사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID
2. 애플리케이션 유형: 웹 애플리케이션
3. 승인된 자바스크립트 원본: `https://moongtory.pages.dev` 와 `https://moongtory.gnmc-swteacher.workers.dev` (둘 다)
4. 만들어진 클라이언트 ID를 `GOOGLE_CLIENT_ID`에 넣는다. 클라이언트 보안 비밀번호는 쓰지 않는다.

### 그림

그림 33장은 `public/yeohang/img`, `public/literacy/img`에 있다.
`scripts/prepare.mjs`는 `scripts/images.json`에 적힌 그림이 저장소에 없을 때만 예전 게시 주소(`history-c2f0e.web.app`)에서 받아 온다. 새 그림을 넣으면 `images.json`에도 이름을 적는다.

## 내 컴퓨터에서 돌려 보기

```
npm install
npm run dev
```

`.dev.vars` 파일에 `ADMIN_EMAIL`, `GOOGLE_CLIENT_ID`, `SIGNUP_CODE`를 적는다. 이 파일은 저장소에 올리지 않는다.

## 출처

- 그림: 상상해서 그린 그림은 ChatGPT(2026). 실제 사진은 각 화면에 출처 표기.
- 한시 풀이: 이성혜, 『그대 그리움을 아는가-지재당 강담운의 시집』(2024) 등. 화면마다 표기.
- 라이브러리: lz-string 1.5.0(MIT), qrcode-generator 1.4.4(MIT).
