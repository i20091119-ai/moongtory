// 들어오는 요청 가운데 /api/ 만 서버 코드가 맡고, 나머지 화면 파일은 public 폴더에서 바로 나간다.
import { api, cleanup } from './api.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return api(request, env);
    return env.ASSETS.fetch(request);
  },
  // 30분마다: 6시간 지난 함께 활동 글, 끝난 로그인, 오래된 실패 기록을 지운다.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(cleanup(env));
  }
};
