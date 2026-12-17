// 들어오는 요청 가운데 /api/ 만 서버 코드가 맡고, 나머지 화면 파일은 public 폴더에서 바로 나간다.
import { api } from './api.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return api(request, env);
    return env.ASSETS.fetch(request);
  }
};
