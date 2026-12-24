// 마법의 양탄자 게임 서버 (Cloudflare용). server.js와 같은 규칙으로 온라인 방을 연결합니다.
import { DurableObject } from 'cloudflare:workers';
import { serveMedia } from './media.js';

const MAX_GUESTS = 4;           // 방장 포함 최대 5명
const MAX_ROOMS = 500;
const MAX_MESSAGE = 512 * 1024;
const QUIET = 150000;           // 이 시간 동안 신호가 없으면 끊긴 연결로 봅니다.

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/healthz') return new Response('ok');
    if (pathname === '/ws') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket only', { status: 426 });
      return env.ROOMS.get(env.ROOMS.idFromName('lobby'), { locationHint: 'apac' }).fetch(request);
    }
    return await serveMedia(request, env, ctx) || env.ASSETS.fetch(request);
  }
};

const roomKey = r => String(r || '').trim().toLowerCase().normalize('NFC');
const send = (ws, msg) => { try { ws?.send(JSON.stringify(msg)); } catch {} };
const close = (ws, why) => { try { ws.close(1000, why); } catch {} };

// 연결마다 { key, role, id }를 붙여 두므로 서버가 쉬었다 깨어나도 방이 그대로입니다.
export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.meta = new Map();
    this.rooms = new Map(); // key -> { host, guests: Map(id -> ws) }
    for (const ws of ctx.getWebSockets()) {
      const m = ws.deserializeAttachment(); this.meta.set(ws, m || {});
      if (!m?.key) continue;
      const room = this.rooms.get(m.key) || this.rooms.set(m.key, { host: null, guests: new Map() }).get(m.key);
      if (m.role === 'host') room.host = ws; else room.guests.set(m.id, ws);
    }
    for (const [key, room] of this.rooms) if (!room.host) this.shut(key, room);
  }
  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    this.mark(server, { since: Date.now() });
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + 60000);
    return new Response(null, { status: 101, webSocket: client });
  }
  mark(ws, m) { this.meta.set(ws, m); ws.serializeAttachment(m); }
  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string') return;
    if (raw.length > MAX_MESSAGE) { try { ws.close(1009, 'too big'); } catch {} this.leave(ws); return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m && typeof m === 'object') this.handle(ws, m);
  }
  webSocketClose(ws) { this.leave(ws); }
  webSocketError(ws) { this.leave(ws); }
  handle(ws, m) {
    const me = this.meta.get(ws) || {}, room = this.rooms.get(me.key);
    switch (m.t) {
      case 'create': {
        if (me.key) return;
        const key = roomKey(m.room);
        if (!key || key.length > 24) return send(ws, { t: 'error', code: 'bad-room' });
        if (this.rooms.has(key)) return send(ws, { t: 'error', code: 'room-taken' });
        if (this.rooms.size >= MAX_ROOMS) return send(ws, { t: 'error', code: 'server-full' });
        this.rooms.set(key, { host: ws, guests: new Map() });
        this.mark(ws, { ...me, key, role: 'host' });
        return send(ws, { t: 'created', room: key });
      }
      case 'join': {
        if (me.key) return;
        const key = roomKey(m.room), to = this.rooms.get(key);
        if (!to) return send(ws, { t: 'error', code: 'no-room' });
        if (to.guests.size >= MAX_GUESTS) return send(ws, { t: 'error', code: 'room-full' });
        const id = crypto.randomUUID();
        to.guests.set(id, ws);
        this.mark(ws, { ...me, key, role: 'guest', id });
        send(ws, { t: 'joined', room: key });
        return send(to.host, { t: 'peer-join', id });
      }
      case 'to-host': if (me.role === 'guest' && room) send(room.host, { t: 'peer-data', id: me.id, data: m.data }); return;
      case 'to': if (me.role === 'host') send(room?.guests.get(m.id), { t: 'data', data: m.data }); return;
      case 'kick': {
        const g = me.role === 'host' && room?.guests.get(m.id);
        if (g) setTimeout(() => { close(g, 'kicked'); this.leave(g); }, 200); // 거절 메시지가 먼저 도착하도록
      }
    }
  }
  leave(ws) {
    const me = this.meta.get(ws); this.meta.delete(ws);
    const room = this.rooms.get(me?.key); if (!room) return;
    if (me.role === 'host' && room.host === ws) this.shut(me.key, room);
    else if (me.role === 'guest' && room.guests.get(me.id) === ws) {
      room.guests.delete(me.id); send(room.host, { t: 'peer-leave', id: me.id });
    }
  }
  shut(key, room) {
    this.rooms.delete(key);
    for (const g of room.guests.values()) { this.meta.delete(g); send(g, { t: 'host-left' }); close(g, 'host left'); }
  }
  // 1분마다 끊긴 연결을 정리합니다. 아무도 없으면 멈춥니다.
  async alarm() {
    for (const [ws, m] of [...this.meta]) {
      const seen = Math.max(m.since || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0));
      if (Date.now() - seen > QUIET) { close(ws, 'timeout'); this.leave(ws); }
    }
    if (this.meta.size) await this.ctx.storage.setAlarm(Date.now() + 60000);
  }
}
