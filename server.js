'use strict';
/*
 * 마법의 양탄자 게임 서버
 * - 게임 파일(index.html, js, css, assets)을 그대로 내보냅니다.
 * - /ws 웹소켓으로 온라인 방을 관리합니다. 방 이름 = 화면의 "서버명".
 *   방을 만든 사람(방장)의 기기가 게임 규칙을 계산하고, 서버는 방장과 참가자 사이의 메시지를 전달합니다.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const MAX_GUESTS = 4;          // 방장 포함 최대 5명
const MAX_ROOMS = 500;
const MAX_MESSAGE = 512 * 1024; // 게임 상태 한 번 보내기에 충분한 크기

// ---------- static files ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp4':'video/mp4', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8'
};
const PUBLIC = new Set(['index.html', 'js', 'css', 'assets', 'vendor', 'docs']);

function serveStatic(req, res) {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  const top = path.relative(ROOT, file).split(path.sep)[0];
  if (!file.startsWith(ROOT + path.sep) || !PUBLIC.has(top) || rel.includes('/.')) { res.writeHead(404).end('Not found'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Content-Length': st.size, 'Last-Modified': st.mtime.toUTCString(),
      'Cache-Control': type.startsWith('text/html') ? 'no-cache' : 'public, max-age=3600' };
    if (req.headers['if-modified-since'] && new Date(req.headers['if-modified-since']) >= new Date(st.mtime.toUTCString())) {
      res.writeHead(304, headers).end(); return;
    }
    const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range) { // 음악 파일 탐색(Safari 등)용
      const start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
      const end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
      if (start >= st.size || start < 0 || end < start) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }).end(); return; }
      res.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes' });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file, { start, end }).pipe(res); return;
    }
    res.writeHead(200, { ...headers, 'Accept-Ranges': 'bytes' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  if (req.url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  serveStatic(req, res);
});

// ---------- rooms ----------
/** room: { host: WebSocket, guests: Map<id, WebSocket> } */
const rooms = new Map();
const roomKey = r => String(r || '').trim().toLowerCase().normalize('NFC');
const send = (ws, msg) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); };

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MESSAGE });

wss.on('connection', ws => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    handle(ws, m);
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => {});
});

function handle(ws, m) {
  const me = ws.meta;
  switch (m.t) {
    case 'create': {
      if (me) return;
      const key = roomKey(m.room);
      if (!key || key.length > 24) return send(ws, { t: 'error', code: 'bad-room' });
      if (rooms.has(key)) return send(ws, { t: 'error', code: 'room-taken' });
      if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'error', code: 'server-full' });
      rooms.set(key, { host: ws, guests: new Map() });
      ws.meta = { key, role: 'host' };
      send(ws, { t: 'created', room: key });
      log(`room open "${key}" (${rooms.size} rooms)`);
      return;
    }
    case 'join': {
      if (me) return;
      const key = roomKey(m.room), room = rooms.get(key);
      if (!room) return send(ws, { t: 'error', code: 'no-room' });
      if (room.guests.size >= MAX_GUESTS) return send(ws, { t: 'error', code: 'room-full' });
      const id = crypto.randomUUID();
      room.guests.set(id, ws);
      ws.meta = { key, role: 'guest', id };
      send(ws, { t: 'joined', room: key });
      send(room.host, { t: 'peer-join', id });
      return;
    }
    case 'to-host': { // guest -> host
      if (me?.role !== 'guest') return;
      const room = rooms.get(me.key);
      if (room) send(room.host, { t: 'peer-data', id: me.id, data: m.data });
      return;
    }
    case 'to': { // host -> one guest
      if (me?.role !== 'host') return;
      send(rooms.get(me.key)?.guests.get(m.id), { t: 'data', data: m.data });
      return;
    }
    case 'kick': {
      if (me?.role !== 'host') return;
      const g = rooms.get(me.key)?.guests.get(m.id);
      if (g) setTimeout(() => g.close(1000, 'kicked'), 200); // 거절 메시지가 먼저 도착하도록
      return;
    }
  }
}

function leave(ws) {
  const me = ws.meta; if (!me) return;
  const room = rooms.get(me.key); if (!room) return;
  if (me.role === 'host' && room.host === ws) {
    for (const g of room.guests.values()) { send(g, { t: 'host-left' }); g.close(1000, 'host left'); }
    rooms.delete(me.key);
    log(`room closed "${me.key}" (${rooms.size} rooms)`);
  } else if (me.role === 'guest' && room.guests.get(me.id) === ws) {
    room.guests.delete(me.id);
    send(room.host, { t: 'peer-leave', id: me.id });
  }
}

// 끊긴 연결 정리 + 무료 호스팅의 유휴 연결 끊김 방지
const beat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 25000);
wss.on('close', () => clearInterval(beat));

function log(s) { console.log(new Date().toISOString(), s); }

server.listen(PORT, () => log(`Magic Carpet server on http://localhost:${PORT}`));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { wss.close(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
