import fs from 'fs';
import path from 'path';
import type { Response } from 'express';
import type {
  ChatMessage,
  ChatThread,
  FacebookAutoPublishTarget,
  FacebookPublishedPost,
} from '../types/jobs.ts';
import { DEFAULT_FACEBOOK_TARGETS } from '../types/jobs.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const CHATS_FILE = path.join(DATA_DIR, 'chat_threads.json');
const FB_POSTS_FILE = path.join(DATA_DIR, 'fb_published_posts.json');

type ChatStore = Record<string, ChatThread>;

const sseSubscribers = new Map<string, Set<Response>>();

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
    }
  } catch {
    // Ignore corrupted cache
  }
  return fallback;
}

function writeJson(filePath: string, data: unknown): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export function getChatThreadFromStore(jobId: string): ChatThread | null {
  const store = readJson<ChatStore>(CHATS_FILE, {});
  return store[jobId] || null;
}

export function upsertChatThreadInStore(thread: ChatThread): ChatThread {
  const store = readJson<ChatStore>(CHATS_FILE, {});
  const existing = store[thread.jobId];
  const mergedMessages: ChatMessage[] = existing
    ? mergeMessageLists(existing.messages, thread.messages)
    : thread.messages;

  const updated: ChatThread = {
    jobId: thread.jobId,
    negotiationStatus:
      thread.negotiationStatus === 'FINALIZED' || existing?.negotiationStatus === 'FINALIZED'
        ? 'FINALIZED'
        : 'NEGOTIATING',
    agreedAmountPln: thread.agreedAmountPln ?? existing?.agreedAmountPln,
    timingStatus:
      thread.timingStatus === 'FINALIZED' || existing?.timingStatus === 'FINALIZED'
        ? 'FINALIZED'
        : thread.timingStatus || existing?.timingStatus || 'NEGOTIATING',
    agreedTimingLabel: thread.agreedTimingLabel ?? existing?.agreedTimingLabel,
    messages: mergedMessages.slice(-150),
  };

  store[thread.jobId] = updated;
  writeJson(CHATS_FILE, store);
  broadcastChatUpdate(updated);
  return updated;
}

function mergeMessageLists(a: ChatMessage[], b: ChatMessage[]): ChatMessage[] {
  const map = new Map<string, ChatMessage>();
  for (const m of a) map.set(m.id, m);
  for (const m of b) map.set(m.id, m);
  return Array.from(map.values());
}

export function addChatSubscriber(jobId: string, res: Response): void {
  let set = sseSubscribers.get(jobId);
  if (!set) {
    set = new Set();
    sseSubscribers.set(jobId, set);
  }
  set.add(res);
}

export function removeChatSubscriber(jobId: string, res: Response): void {
  const set = sseSubscribers.get(jobId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    sseSubscribers.delete(jobId);
  }
}

export function broadcastChatUpdate(thread: ChatThread): void {
  const set = sseSubscribers.get(thread.jobId);
  if (!set) return;
  const payload = `data: ${JSON.stringify(thread)}\n\n`;
  for (const res of set) {
    try {
      res.write(payload);
    } catch {
      set.delete(res);
    }
  }
}

// Facebook MTCwork Page & Groups Auto-Publisher Outbox + Optional Graph API Relay
export function getFacebookPublishedPosts(): FacebookPublishedPost[] {
  return readJson<FacebookPublishedPost[]>(FB_POSTS_FILE, []);
}

export async function publishJobToFacebookTargets(payload: {
  jobId: string;
  jobTitle: string;
  city: string;
  priceLabel: string;
  whenLabel: string;
  tag: string;
  moduleType: string;
  appUrl?: string;
  targets?: FacebookAutoPublishTarget[];
}): Promise<FacebookPublishedPost> {
  const activeTargets = (payload.targets?.length ? payload.targets : DEFAULT_FACEBOOK_TARGETS).filter(
    (t) => t.enabled
  );

  const header =
    payload.moduleType === 'SZUKAM_ZAJECIA'
      ? '🙋‍♂️ DOSTĘPNY WYKONAWCA — MTC WORK'
      : '🚀 NOWA OFERTA PRACY — MTC WORK';

  const messageText = [
    header,
    `📌 ${payload.jobTitle}`,
    `📍 Lokalizacja: ${payload.city}`,
    `💰 Stawka: ${payload.priceLabel}`,
    `🕒 Termin: ${payload.whenLabel}`,
    `🏷️ Kategoria: ${payload.tag}`,
    `👉 Sprawdź i zgłoś się na MTC WORK: ${payload.appUrl || 'https://www.facebook.com/MTCwork'}`,
  ].join('\n');

  const fbPageAccessToken = process.env.FB_PAGE_ACCESS_TOKEN?.trim();
  const fbPageId = process.env.FB_PAGE_ID?.trim();

  let pagePublishedViaGraph = false;
  if (fbPageAccessToken && fbPageId) {
    try {
      const graphRes = await fetch(`https://graph.facebook.com/v21.0/${fbPageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          link: payload.appUrl || 'https://www.facebook.com/MTCwork',
          access_token: fbPageAccessToken,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (graphRes.ok) {
        pagePublishedViaGraph = true;
      }
    } catch {
      // Fallback cleanly to recorded outbox item
    }
  }

  const record: FacebookPublishedPost = {
    id: `fbpost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    jobId: payload.jobId,
    jobTitle: payload.jobTitle,
    city: payload.city,
    priceLabel: payload.priceLabel,
    messageText,
    targets: activeTargets.map((t) => ({
      id: t.id,
      name: t.name,
      kind: t.kind,
      url: t.url,
      status: t.kind === 'PAGE' && pagePublishedViaGraph ? 'PUBLISHED_API' : 'QUEUED_FOR_GROUP',
    })),
    publishedAt: new Date().toISOString(),
  };

  const existing = getFacebookPublishedPosts();
  const next = [record, ...existing].slice(0, 50);
  writeJson(FB_POSTS_FILE, next);
  return record;
}
