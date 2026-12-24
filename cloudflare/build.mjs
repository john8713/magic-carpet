// Cloudflare에 올릴 파일을 dist/에 모읍니다. wrangler deploy가 자동으로 실행합니다.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE), DIST = path.join(ROOT, 'dist');
const PUBLIC = ['index.html', 'js', 'css', 'assets', 'vendor', 'docs'];
// 압축을 풀어 파일로 직접 열 때만 쓰는 3D 모델 사본이라 웹에는 필요 없습니다.
const SKIP = new Set(['js/local-3d.js', 'js/local-shop.js']);
const TYPES = { '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };
const PART = 4 * 1024 * 1024, LIMIT = 25 * 1024 * 1024;
fs.rmSync(DIST, { recursive: true, force: true });
const media = {};
let count = 0;
function add(rel) {
  const from = path.join(ROOT, rel), st = fs.statSync(from);
  if (path.basename(rel).startsWith('.') || SKIP.has(rel)) return;
  if (st.isDirectory()) { for (const n of fs.readdirSync(from)) add(rel + '/' + n); return; }
  const type = TYPES[path.extname(rel).toLowerCase()];
  if (type) { // 영상과 음악은 조각으로 나눕니다.
    const data = fs.readFileSync(from), tag = createHash('sha256').update(data).digest('hex').slice(0, 16);
    const dir = path.join(DIST, '_media', tag); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i * PART < data.length; i++) fs.writeFileSync(path.join(dir, String(i)), data.subarray(i * PART, (i + 1) * PART));
    media[rel.normalize('NFC')] = { size: data.length, part: PART, type, tag };
  } else {
    if (st.size > LIMIT) throw Error(`${rel}: 파일이 25MiB를 넘어 Cloudflare에 올릴 수 없습니다.`);
    const to = path.join(DIST, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to);
  }
  count++;
}
for (const n of PUBLIC) add(n);
fs.writeFileSync(path.join(HERE, 'media.gen.js'), 'export default ' + JSON.stringify(media, null, 1) + ';\n');
console.log(`마법의 양탄자: 파일 ${count}개 준비 완료`);
