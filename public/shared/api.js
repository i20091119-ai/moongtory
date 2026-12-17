/* 서버(/api) 부르기. 서버가 없는 곳(파일로 열기 등)에서는 실패하고, 부른 쪽이 알아서 넘어간다. */
const Api = (() => {
  async function call(method, path, body) {
    const r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    let d = {};
    try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error(d.error || ('오류 ' + r.status));
    return d;
  }
  return { get: p => call('GET', p), post: (p, b) => call('POST', p, b || {}), put: (p, b) => call('PUT', p, b || {}), del: p => call('DELETE', p) };
})();
