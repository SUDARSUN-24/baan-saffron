import { useEffect, useRef, useState } from 'react';
import { POLL_MS } from '../../../shared/config';
import type { LiveEvent } from '../../../shared/types';
import { liveUrl } from './api';

/**
 * Realtime with two interchangeable transports:
 *  - "websocket": Durable Object hub pushes events, screens refetch on each one.
 *  - "polling":   a tick every POLL_MS (3 s); screens refetch on each tick.
 * WebSocket is tried first and we fall back to polling automatically if it can't connect,
 * or always poll when VITE_REALTIME=poll. While a socket is reconnecting we poll so nothing goes stale.
 */
export type LiveMode = 'connecting' | 'websocket' | 'polling';

export interface Subscription { close(): void }

export function subscribe(channels: string[], onEvent: (e: LiveEvent) => void, onMode: (m: LiveMode) => void): Subscription {
  let closed = false;
  let ws: WebSocket | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let failures = 0;
  let everOpened = false;

  const startPolling = () => {
    if (pollTimer) return;
    pollTimer = setInterval(() => onEvent({ type: 'poll', at: Date.now() }), POLL_MS);
  };
  const stopPolling = () => { if (pollTimer) clearInterval(pollTimer); pollTimer = null; };

  const forcePoll = import.meta.env.VITE_REALTIME === 'poll' || typeof WebSocket === 'undefined';

  const connect = () => {
    if (closed) return;
    try {
      ws = new WebSocket(liveUrl(channels));
    } catch {
      failures++;
      return scheduleRetry();
    }
    ws.onopen = () => {
      failures = 0;
      everOpened = true;
      stopPolling();
      onMode('websocket');
      onEvent({ type: 'reconnected', at: Date.now() }); // catch up on anything missed
      pingTimer = setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send('ping'), 25_000);
    };
    ws.onmessage = (m) => {
      if (m.data === 'pong') return;
      try { onEvent(JSON.parse(m.data)); } catch { /* ignore junk */ }
    };
    ws.onclose = () => {
      if (pingTimer) clearInterval(pingTimer);
      if (closed) return;
      failures++;
      scheduleRetry();
    };
  };

  const scheduleRetry = () => {
    startPolling();
    onMode(!everOpened && failures >= 3 ? 'polling' : everOpened ? 'polling' : 'connecting');
    const delay = Math.min(30_000, 1000 * 2 ** Math.min(failures, 5));
    retry = setTimeout(connect, delay);
  };

  if (forcePoll) {
    startPolling();
    onMode('polling');
  } else {
    connect();
  }

  return {
    close() {
      closed = true;
      stopPolling();
      if (pingTimer) clearInterval(pingTimer);
      if (retry) clearTimeout(retry);
      if (ws) { ws.onclose = null; ws.close(); }
    },
  };
}

/** Subscribe a component to channels; calls onEvent for pushes or poll ticks. */
export function useLive(channels: string[], onEvent: (e: LiveEvent) => void, enabled = true): LiveMode {
  const [mode, setMode] = useState<LiveMode>('connecting');
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const key = channels.join(',');
  useEffect(() => {
    if (!enabled || !key) return;
    const sub = subscribe(key.split(','), (e) => handler.current(e), setMode);
    return () => sub.close();
  }, [key, enabled]);
  return mode;
}
