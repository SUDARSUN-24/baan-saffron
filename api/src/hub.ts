import { DurableObject } from 'cloudflare:workers';

/**
 * One LiveHub instance per restaurant. Screens connect with a WebSocket tagged by channel
 * (table:T3, kitchen, staff, admin). The Worker calls broadcast() after every change and the
 * screens refetch. Uses the Hibernation API so idle sockets cost nothing.
 */
export class LiveHub extends DurableObject<Record<string, unknown>> {
  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env);
    // Answer keep-alive pings without waking the object.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const channels = (new URL(request.url).searchParams.get('channels') ?? '')
      .split(',').map((c) => c.trim()).filter((c) => /^(table:T\d{1,2}|kitchen|staff|admin)$/.test(c)).slice(0, 5);
    if (!channels.length) return new Response('No valid channels', { status: 400 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], channels);
    pair[1].send(JSON.stringify({ type: 'hello', at: Date.now() }));
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async broadcast(channels: string[], event: Record<string, unknown>): Promise<number> {
    const msg = JSON.stringify(event);
    const sent = new Set<WebSocket>();
    for (const ch of channels) {
      for (const ws of this.ctx.getWebSockets(ch)) {
        if (sent.has(ws)) continue;
        sent.add(ws);
        try { ws.send(msg); } catch { /* socket closing */ }
      }
    }
    return sent.size;
  }

  async webSocketMessage(): Promise<void> { /* clients only listen */ }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch { /* already closed */ }
  }
}
