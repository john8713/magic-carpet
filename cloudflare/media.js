// 영상과 음악을 내보냅니다. build.mjs가 큰 파일을 조각으로 나눠 두면 여기서 이어 붙입니다.
// (Cloudflare 무료 플랜은 파일 하나가 25MiB까지이고, Safari는 구간 요청에 206으로 답해야 재생합니다.)
import MEDIA from './media.gen.js';

export async function serveMedia(request, env, ctx) {
  const url = new URL(request.url);
  let name; try { name = decodeURIComponent(url.pathname).slice(1); } catch { return null; }
  const info = Object.hasOwn(MEDIA, name) ? MEDIA[name] : null;
  if (!info) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const { size, part, type, tag } = info, etag = `"${tag}"`;
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', ETag: etag, 'Cache-Control': 'no-cache' };
  if (request.headers.get('If-None-Match')?.includes(etag)) return new Response(null, { status: 304, headers });

  let start = 0, end = size - 1, status = 200;
  const ifRange = request.headers.get('If-Range');
  const m = (!ifRange || ifRange === etag) && /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
    else start = Math.max(0, size - Number(m[2]));
    if (start > end) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${size}` } });
    status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  const length = end - start + 1;
  if (request.method === 'HEAD') return new Response(null, { status, headers: { ...headers, 'Content-Length': String(length) } });

  const load = async i => {
    const r = await env.ASSETS.fetch(new Request(new URL(`/_media/${tag}/${i}`, url)));
    if (!r.ok) throw Error('missing media part');
    return r;
  };
  const first = Math.floor(start / part), last = Math.floor(end / part);
  const cut = async (r, i) => (await r.arrayBuffer()).slice(Math.max(0, start - i * part), Math.min(part, end - i * part + 1));
  if (first === last) return new Response(await cut(await load(first), first), { status, headers });

  const { readable, writable } = new FixedLengthStream(length);
  ctx.waitUntil((async () => {
    try {
      for (let i = first; i <= last; i++) {
        const r = await load(i);
        if (i > first && i < last) { await r.body.pipeTo(writable, { preventClose: true }); continue; }
        const w = writable.getWriter(); await w.write(new Uint8Array(await cut(r, i))); w.releaseLock();
      }
      await writable.close();
    } catch { try { await writable.abort(); } catch {} } // 보는 사람이 창을 닫으면 여기서 끝납니다.
  })());
  return new Response(readable, { status, headers });
}
