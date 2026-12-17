// 배포 전에 한 번 도는 준비 작업.
// 1) 바깥 라이브러리 두 개(주소 압축, QR 코드)를 node_modules에서 public/shared로 복사한다.
// 2) 그림 파일이 저장소에 없으면 예전 게시 주소에서 받아 온다. 저장소에 그림을 올려 두면 받지 않는다.
import { copyFile, mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname } from 'node:path';

const OLD_SITE = 'https://history-c2f0e.web.app/';
const has = p => access(p).then(() => true, () => false);

await mkdir('public/shared', { recursive: true });
await copyFile('node_modules/lz-string/libs/lz-string.min.js', 'public/shared/lz-string.min.js');
await copyFile('node_modules/qrcode-generator/qrcode.js', 'public/shared/qrcode.js');

const list = JSON.parse(await readFile('scripts/images.json', 'utf8'));
let got = 0;
const missing = [];
for (const rel of list) {
  const to = 'public/' + rel;
  if (await has(to)) continue;
  try {
    const r = await fetch(OLD_SITE + rel);
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) throw new Error(r.status + ' ' + type);
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, Buffer.from(await r.arrayBuffer()));
    got++;
  } catch (e) { missing.push(rel + ' (' + e.message + ')'); }
}
console.log(`그림 ${list.length}장 가운데 ${got}장을 받아 옴`);
if (missing.length) { console.error('받지 못한 그림:\n' + missing.join('\n')); process.exit(1); }
