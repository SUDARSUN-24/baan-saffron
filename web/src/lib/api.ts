import type {
  Bill, FloorView, KitchenOrder, MenuItem, MenuResponse, Order, SessionView, SpinPrizeResult, StatsView,
} from './types-extra';

export const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public data: Record<string, any> = {}) { super(message); }
}

type Opts = { method?: string; body?: unknown; pin?: string | null };

export async function api<T>(path: string, { method = 'GET', body, pin }: Opts = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(pin ? { 'x-pin': pin } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', 'Can’t reach the restaurant server. Check your connection.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.code ?? 'error', data.error ?? `Request failed (${res.status})`, data);
  return data as T;
}

export const liveUrl = (channels: string[]) => `${API_BASE.replace(/^http/, 'ws')}/api/live?channels=${encodeURIComponent(channels.join(','))}`;

export const endpoints = {
  menu: () => api<MenuResponse>('/menu'),
  openTable: (tableId: string) => api<SessionView>(`/tables/${tableId}/session`, { method: 'POST' }),
  session: (sid: string) => api<SessionView>(`/sessions/${sid}`),
  placeOrder: (sid: string, lines: unknown[], note?: string) => api<{ order: Order; pointsEarned: number }>(`/sessions/${sid}/orders`, { method: 'POST', body: { lines, note } }),
  callWaiter: (sid: string, reason: string) => api<{ ok: boolean; duplicate: boolean }>(`/sessions/${sid}/calls`, { method: 'POST', body: { reason } }),
  spin: (sid: string) => api<SpinPrizeResult>(`/sessions/${sid}/spin`, { method: 'POST' }),
  redeem: (sid: string) => api<{ ok: boolean }>(`/sessions/${sid}/redeem`, { method: 'POST' }),
  createBill: (sid: string, body: unknown) => api<Bill>(`/sessions/${sid}/bill`, { method: 'POST', body }),
  payInfo: (pid: string) => api<{ part: Bill['parts'][number]; tableId: string; sessionId: string; receiptNo: string; billStatus: string; billTotal: number }>(`/pay/${pid}`),
  pay: (pid: string, body: unknown) => api<{ ok: boolean; billPaid?: boolean; alreadyPaid?: boolean }>(`/pay/${pid}`, { method: 'POST', body }),
  review: (sid: string, rating: number, comment: string) => api<{ ok: boolean }>(`/sessions/${sid}/review`, { method: 'POST', body: { rating, comment } }),
  auth: (role: string, pin: string) => api<{ ok: boolean; role: string }>('/auth', { method: 'POST', body: { role, pin } }),

  kitchen: (pin: string) => api<{ orders: KitchenOrder[]; now: number }>('/kitchen/orders', { pin }),
  kitchenOrder: (pin: string, id: string, body: unknown) => api<{ ok: boolean }>(`/kitchen/orders/${id}`, { method: 'PATCH', body, pin }),
  kitchenItem: (pin: string, id: string, status: string) => api<{ ok: boolean }>(`/kitchen/items/${id}`, { method: 'PATCH', body: { status }, pin }),

  floor: (pin: string) => api<FloorView>('/staff/floor', { pin }),
  updateCall: (pin: string, id: string, status: 'ack' | 'resolved') => api<{ ok: boolean }>(`/staff/calls/${id}`, { method: 'PATCH', body: { status }, pin }),
  serve: (pin: string, id: string) => api<{ ok: boolean }>(`/staff/orders/${id}/serve`, { method: 'POST', pin }),
  resetTable: (pin: string, tableId: string) => api<{ ok: boolean }>(`/staff/tables/${tableId}/reset`, { method: 'POST', pin }),

  stats: (pin: string, range: 'today' | '7d') => api<StatsView>(`/admin/stats?range=${range}`, { pin }),
  adminMenu: (pin: string) => api<MenuResponse>('/admin/menu', { pin }),
  updateItem: (pin: string, id: string, body: Partial<MenuItem> | Record<string, unknown>) => api<MenuItem>(`/admin/menu/${id}`, { method: 'PATCH', body, pin }),
  createItem: (pin: string, body: Record<string, unknown>) => api<MenuItem>('/admin/menu', { method: 'POST', body, pin }),
  resetDemo: (pin: string) => api<{ ok: boolean }>('/admin/reset', { method: 'POST', pin }),
};
