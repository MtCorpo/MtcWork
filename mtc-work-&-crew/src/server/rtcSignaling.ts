import type { Response } from 'express';

export type RtcSignalType = 'CALL_INVITE' | 'OFFER' | 'ANSWER' | 'ICE' | 'HANGUP' | 'REJECT';

export interface RtcSignalMessage {
  id: string;
  jobId: string;
  fromPeerId: string;
  fromName: string;
  toPeerId?: string;
  type: RtcSignalType;
  payload?: unknown;
  sentAt: string;
}

interface RtcSubscriber {
  peerId: string;
  name: string;
  res: Response;
  joinedAt: string;
}

const MAX_PAYLOAD_BYTES = 64 * 1024;
const ALLOWED_TYPES = new Set<RtcSignalType>([
  'CALL_INVITE',
  'OFFER',
  'ANSWER',
  'ICE',
  'HANGUP',
  'REJECT',
]);

// Ephemeral in-memory WebRTC signaling rooms keyed by sanitized jobId
const rtcRooms = new Map<string, Map<string, RtcSubscriber>>();

export function sanitizeRoomId(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 96);
}

export function sanitizePeerId(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
}

export function sanitizeDisplayName(raw: unknown): string {
  return String(raw || 'Użytkownik MTC')
    .trim()
    .slice(0, 60) || 'Użytkownik MTC';
}

function getOrCreateRoom(roomId: string): Map<string, RtcSubscriber> {
  let room = rtcRooms.get(roomId);
  if (!room) {
    room = new Map();
    rtcRooms.set(roomId, room);
  }
  return room;
}

function sendSseEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function broadcastPresence(roomId: string): void {
  const room = rtcRooms.get(roomId);
  if (!room) return;
  const peers = Array.from(room.values()).map((s) => ({
    peerId: s.peerId,
    name: s.name,
    joinedAt: s.joinedAt,
  }));
  for (const sub of room.values()) {
    try {
      sendSseEvent(sub.res, 'presence', { jobId: roomId, peers });
    } catch {
      room.delete(sub.peerId);
    }
  }
}

export function addRtcSubscriber(
  rawJobId: string,
  rawPeerId: string,
  rawName: string,
  res: Response
): { roomId: string; peerId: string } {
  const roomId = sanitizeRoomId(rawJobId);
  const peerId = sanitizePeerId(rawPeerId);
  const name = sanitizeDisplayName(rawName);
  const room = getOrCreateRoom(roomId);

  room.set(peerId, {
    peerId,
    name,
    res,
    joinedAt: new Date().toISOString(),
  });

  broadcastPresence(roomId);
  return { roomId, peerId };
}

export function removeRtcSubscriber(rawJobId: string, rawPeerId: string): void {
  const roomId = sanitizeRoomId(rawJobId);
  const peerId = sanitizePeerId(rawPeerId);
  const room = rtcRooms.get(roomId);
  if (!room) return;
  room.delete(peerId);
  if (room.size === 0) {
    rtcRooms.delete(roomId);
    return;
  }
  broadcastPresence(roomId);
}

export function relayRtcSignal(input: {
  jobId: unknown;
  fromPeerId: unknown;
  fromName: unknown;
  toPeerId?: unknown;
  type: unknown;
  payload?: unknown;
}): { ok: boolean; delivered: number; error?: string } {
  const roomId = sanitizeRoomId(input.jobId);
  const fromPeerId = sanitizePeerId(input.fromPeerId);
  const fromName = sanitizeDisplayName(input.fromName);
  const toPeerId = input.toPeerId ? sanitizePeerId(input.toPeerId) : undefined;
  const type = String(input.type || '').toUpperCase() as RtcSignalType;

  if (!roomId || !fromPeerId) {
    return { ok: false, delivered: 0, error: 'Brak identyfikatora pokoju lub uczestnika.' };
  }
  if (!ALLOWED_TYPES.has(type)) {
    return { ok: false, delivered: 0, error: 'Nieprawidłowy typ sygnału.' };
  }

  let safePayload: unknown = undefined;
  if (input.payload !== undefined) {
    const encoded = JSON.stringify(input.payload);
    if (encoded.length > MAX_PAYLOAD_BYTES) {
      return { ok: false, delivered: 0, error: 'Zbyt duży pakiet sygnalizacyjny.' };
    }
    safePayload = input.payload;
  }

  const message: RtcSignalMessage = {
    id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    jobId: roomId,
    fromPeerId,
    fromName,
    toPeerId,
    type,
    payload: safePayload,
    sentAt: new Date().toISOString(),
  };

  const room = rtcRooms.get(roomId);
  if (!room) {
    return { ok: true, delivered: 0 };
  }

  let delivered = 0;
  for (const [peerKey, sub] of room.entries()) {
    if (peerKey === fromPeerId) continue;
    if (toPeerId && peerKey !== toPeerId) continue;
    try {
      sendSseEvent(sub.res, 'signal', message);
      delivered += 1;
    } catch {
      room.delete(peerKey);
    }
  }

  return { ok: true, delivered };
}
