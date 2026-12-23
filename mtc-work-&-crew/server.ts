import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  ensureInitialAbroadSync,
  geocodeLocationServerSide,
  getAbroadSnapshot,
  runAbroadSync,
  startDailySevenAmScheduler,
} from './src/server/abroadSync.ts';
import {
  getLedgerSnapshot,
  recordLedgerEntry,
  toggleMonthVerification,
  updateLedgerPolicy,
} from './src/server/mtcosLedger.ts';
import {
  consumePostingQuota,
  getPostingQuota,
  purchaseListingPackage,
  updateGlobalFreeMonthlyLimit,
} from './src/server/postingQuota.ts';
import {
  executeSubAccountPayout,
  getSubAccountWallet,
  settleJobExpress,
  topUpSubAccount,
  updateSubAccountPreferences,
} from './src/server/subAccounts.ts';
import {
  ensureInitialPupSync,
  getPupSnapshot,
  runPupSync,
} from './src/server/pupSync.ts';
import {
  addChatSubscriber,
  getChatThreadFromStore,
  getFacebookPublishedPosts,
  publishJobToFacebookTargets,
  removeChatSubscriber,
  upsertChatThreadInStore,
} from './src/server/realtimeChatAndFb.ts';
import {
  addRtcSubscriber,
  relayRtcSignal,
  removeRtcSubscriber,
} from './src/server/rtcSignaling.ts';
import type { ChatThread, FacebookAutoPublishTarget } from './src/types/jobs.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/abroad/offers', async (_req, res) => {
    try {
      const snap = getAbroadSnapshot();
      if (snap.offers.length === 0 || !snap.report) {
        const synced = await ensureInitialAbroadSync();
        res.json({
          offers: synced.offers,
          report: synced.report,
          schedule_label: snap.schedule_label,
        });
        return;
      }
      res.json(snap);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Nie udało się pobrać ofert zagranicznych.',
      });
    }
  });

  app.get('/api/abroad/report', async (_req, res) => {
    try {
      const snap = getAbroadSnapshot();
      if (!snap.report) {
        const synced = await ensureInitialAbroadSync();
        res.json(synced.report);
        return;
      }
      res.json(snap.report);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Błąd odczytu raportu porannego.',
      });
    }
  });

  app.post('/api/abroad/sync', async (_req, res) => {
    try {
      const synced = await runAbroadSync('MANUAL');
      res.json(synced);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Błąd synchronizacji ofert zagranicznych.',
      });
    }
  });

  app.post('/api/abroad/geocode', async (req, res) => {
    try {
      const body = req.body as { location?: string; countryCode?: string };
      const code = String(body?.countryCode || 'DE').toUpperCase();
      if (!['DE', 'FR', 'NL', 'SE', 'NO'].includes(code) || !body?.location) {
        res.status(400).json({ error: 'Wymagane pola location oraz countryCode (DE/FR/NL/SE/NO).' });
        return;
      }
      const result = await geocodeLocationServerSide(
        String(body.location).slice(0, 120),
        code as 'DE' | 'FR' | 'NL' | 'SE' | 'NO'
      );
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Błąd geokodowania lokalizacji.' });
    }
  });

  // Unified non-custodial MTC OS Payment Gateway Ledger & Monthly Statements
  app.get('/api/mtcos/ledger', (_req, res) => {
    try {
      res.json(getLedgerSnapshot());
    } catch {
      res.status(500).json({ error: 'Nie udało się odczytać rejestru MTC OS.' });
    }
  });

  app.post('/api/mtcos/ledger/entry', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const snapshot = recordLedgerEntry({
        appId: typeof body.appId === 'string' ? body.appId : undefined,
        planId: typeof body.planId === 'string' ? body.planId : undefined,
        paymentMethod: typeof body.paymentMethod === 'string' ? body.paymentMethod : undefined,
        amountPln: Number(body.amountPln),
        currency: typeof body.currency === 'string' ? body.currency : undefined,
        amountOriginal: Number(body.amountOriginal),
        payerLabel: typeof body.payerLabel === 'string' ? body.payerLabel : undefined,
        status: typeof body.status === 'string' ? body.status : undefined,
        note: typeof body.note === 'string' ? body.note : undefined,
        monthKey: typeof body.monthKey === 'string' ? body.monthKey : undefined,
      });
      res.json(snapshot);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nieprawidłowy wpis ewidencyjny.',
      });
    }
  });

  app.post('/api/mtcos/ledger/policy', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const snapshot = updateLedgerPolicy({
        freeLimitMode: typeof body.freeLimitMode === 'string' ? body.freeLimitMode : undefined,
        monthlyFreeTxLimit: Number(body.monthlyFreeTxLimit),
        monthlyFreeAmountPln: Number(body.monthlyFreeAmountPln),
        settlementFeePercent: Number(body.settlementFeePercent),
      });
      res.json(snapshot);
    } catch {
      res.status(400).json({ error: 'Nie udało się zaktualizować polityki limitów.' });
    }
  });

  app.post('/api/mtcos/ledger/verify', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const snapshot = toggleMonthVerification({
        monthKey: typeof body.monthKey === 'string' ? body.monthKey : undefined,
        status: typeof body.status === 'string' ? body.status : undefined,
        verifiedBy: typeof body.verifiedBy === 'string' ? body.verifiedBy : undefined,
        note: typeof body.note === 'string' ? body.note : undefined,
      });
      res.json(snapshot);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nie udało się zmienić statusu weryfikacji.',
      });
    }
  });

  // Global free posting quota & purchasable add-on packages
  app.get('/api/mtcos/quota', (req, res) => {
    try {
      const accountKey = req.query.accountKey;
      res.json(getPostingQuota(accountKey));
    } catch {
      res.status(500).json({ error: 'Nie udało się odczytać limitu ogłoszeń.' });
    }
  });

  app.post('/api/mtcos/quota/consume', (req, res) => {
    try {
      const body = req.body as { accountKey?: string };
      const result = consumePostingQuota(body?.accountKey);
      if (!result.allowed) {
        res.status(402).json(result);
        return;
      }
      res.json(result);
    } catch {
      res.status(400).json({ error: 'Nie udało się sprawdzić limitu ogłoszeń.' });
    }
  });

  app.post('/api/mtcos/quota/purchase', (req, res) => {
    try {
      const body = req.body as {
        accountKey?: string;
        packageId?: string;
        currency?: string;
        payerLabel?: string;
      };
      const result = purchaseListingPackage({
        accountKey: body?.accountKey,
        packageId: body?.packageId,
        currency: body?.currency,
        payerLabel: body?.payerLabel,
      });
      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nie udało się aktywować pakietu ogłoszeń.',
      });
    }
  });

  app.post('/api/mtcos/quota/config', (req, res) => {
    try {
      const body = req.body as { freeMonthlyLimit?: number };
      const updated = updateGlobalFreeMonthlyLimit(body?.freeMonthlyLimit);
      res.json(updated);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nieprawidłowy limit miesięczny.',
      });
    }
  });

  // MTC Sub-accounts, Express Settlement & Weekly Auto-Payout API
  app.get('/api/wallet/account', (req, res) => {
    try {
      res.json(getSubAccountWallet(req.query.accountKey));
    } catch {
      res.status(500).json({ error: 'Nie udało się odczytać subkonta MTC.' });
    }
  });

  app.post('/api/wallet/topup', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      res.json(
        topUpSubAccount({
          accountKey: body.accountKey,
          amountPln: body.amountPln,
          sourceLabel: body.sourceLabel,
        })
      );
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nie udało się zasilić subkonta.',
      });
    }
  });

  app.post('/api/wallet/preferences', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      res.json(
        updateSubAccountPreferences({
          accountKey: body.accountKey,
          bankName: body.bankName,
          ibanLast4: body.ibanLast4,
          payoutMode: body.payoutMode,
          creatorSupportPreset: body.creatorSupportPreset,
          customSupportPln: body.customSupportPln,
        })
      );
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nie udało się zapisać ustawień subkonta.',
      });
    }
  });

  app.post('/api/wallet/settle', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const result = settleJobExpress({
        accountKey: body.accountKey,
        jobId: body.jobId,
        jobTitle: body.jobTitle,
        agreedAmountPln: body.agreedAmountPln,
        settlementMode: body.settlementMode,
        creatorTipPln: body.creatorTipPln,
        includeLimitFee: body.includeLimitFee,
        role: body.role,
        payerLabel: body.payerLabel,
      });
      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nie udało się rozliczyć zlecenia.',
      });
    }
  });

  app.post('/api/wallet/payout', (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      res.json(
        executeSubAccountPayout({
          accountKey: body.accountKey,
          mode: body.mode,
        })
      );
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Nie udało się zlecić wypłaty.',
      });
    }
  });

  // Isolated PUP (Polish Public Employment Offices / CBOP) endpoints
  app.get('/api/pup/offers', async (_req, res) => {
    try {
      const snap = getPupSnapshot();
      if (snap.offers.length === 0 || !snap.report) {
        const synced = await ensureInitialPupSync();
        res.json(synced);
        return;
      }
      res.json(snap);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Nie udało się pobrać ofert PUP.',
      });
    }
  });

  app.post('/api/pup/sync', async (_req, res) => {
    try {
      const synced = await runPupSync();
      res.json(synced);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Błąd synchronizacji ofert PUP.',
      });
    }
  });

  // Real-time SSE Chat & Negotiation Sync endpoints
  app.get('/api/chat/:jobId', (req, res) => {
    const jobId = String(req.params.jobId || '').slice(0, 128);
    if (!jobId) {
      res.status(400).json({ error: 'Brak jobId' });
      return;
    }
    const thread = getChatThreadFromStore(jobId);
    res.json({ thread });
  });

  app.get('/api/chat/:jobId/stream', (req, res) => {
    const jobId = String(req.params.jobId || '').slice(0, 128);
    if (!jobId) {
      res.status(400).end();
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const current = getChatThreadFromStore(jobId);
    if (current) {
      res.write(`data: ${JSON.stringify(current)}\n\n`);
    }

    addChatSubscriber(jobId, res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      removeChatSubscriber(jobId, res);
    });
  });

  app.post('/api/chat/:jobId/sync', (req, res) => {
    const jobId = String(req.params.jobId || '').slice(0, 128);
    const body = req.body as { thread?: ChatThread };
    if (!jobId || !body?.thread || body.thread.jobId !== jobId) {
      res.status(400).json({ error: 'Nieprawidłowy wątek czatu' });
      return;
    }
    const updated = upsertChatThreadInStore(body.thread);
    res.json({ thread: updated });
  });

  // Real-time WebRTC video/audio call signaling (SSE + POST relay)
  app.get('/api/chat/:jobId/rtc/stream', (req, res) => {
    const jobId = String(req.params.jobId || '').slice(0, 96);
    const peerId = String(req.query.peerId || '').slice(0, 64);
    const name = String(req.query.name || 'Użytkownik MTC').slice(0, 60);
    if (!jobId || !peerId) {
      res.status(400).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sub = addRtcSubscriber(jobId, peerId, name, res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': rtc-keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      removeRtcSubscriber(sub.roomId, sub.peerId);
    });
  });

  app.post('/api/chat/:jobId/rtc/signal', (req, res) => {
    const body = req.body as {
      fromPeerId?: unknown;
      fromName?: unknown;
      toPeerId?: unknown;
      type?: unknown;
      payload?: unknown;
    };
    const result = relayRtcSignal({
      jobId: req.params.jobId,
      fromPeerId: body?.fromPeerId,
      fromName: body?.fromName,
      toPeerId: body?.toPeerId,
      type: body?.type,
      payload: body?.payload,
    });
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  // Facebook Profile (MTCwork) & Groups Auto-Publish endpoints
  app.get('/api/facebook/posts', (_req, res) => {
    res.json({
      posts: getFacebookPublishedPosts(),
      graphApiConfigured: Boolean(process.env.FB_PAGE_ACCESS_TOKEN && process.env.FB_PAGE_ID),
    });
  });

  app.post('/api/facebook/auto-publish', async (req, res) => {
    try {
      const body = req.body as {
        jobId?: string;
        jobTitle?: string;
        city?: string;
        priceLabel?: string;
        whenLabel?: string;
        tag?: string;
        moduleType?: string;
        appUrl?: string;
        targets?: FacebookAutoPublishTarget[];
      };
      if (!body?.jobId || !body?.jobTitle) {
        res.status(400).json({ error: 'Brak wymaganych danych oferty' });
        return;
      }
      const record = await publishJobToFacebookTargets({
        jobId: String(body.jobId),
        jobTitle: String(body.jobTitle),
        city: String(body.city || 'Polska'),
        priceLabel: String(body.priceLabel || ''),
        whenLabel: String(body.whenLabel || 'Do ustalenia'),
        tag: String(body.tag || 'Zlecenie'),
        moduleType: String(body.moduleType || 'DAM_PRACE'),
        appUrl: body.appUrl ? String(body.appUrl) : undefined,
        targets: Array.isArray(body.targets) ? body.targets : undefined,
      });
      res.json({ post: record });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Błąd publikacji na Facebooku.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  startDailySevenAmScheduler();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MTC WORK server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
