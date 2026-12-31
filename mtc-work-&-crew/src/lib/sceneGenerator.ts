/**
 * MTC Work — darmowy generator scen cyfrowych krajów/miast/ulic.
 * Pollinations (image.pollinations.ai) bez klucza + proceduralny fallback
 * canvas, gdy generator jest niedostępny. Bez płatnych silników i kluczy.
 * Sceny są cache'owane (localStorage), żeby ruch awatara nie generował
 * grafiki przy każdym kroku — nowa scena powstaje przy zmianie kraju/miasta
 * albo po przejściu do kolejnego sektora ulicy.
 */

export interface SceneRequest {
  region: string; // SWIAT | POLSKA | NIEMCY | HISZPANIA | stolica
  city: string;
  sector: number; // sektor ulicy wg przebytej drogi awatara
  category: string;
}

const CACHE_PREFIX = 'mtc-scene-gen-v1:';
const memoryCache = new Map<string, string>();

export function sceneKey(req: SceneRequest): string {
  return `${req.region}|${req.city.toLowerCase()}|${req.sector}|${req.category}`;
}

export function pollinationsUrl(req: SceneRequest): string {
  const place = req.city && req.city !== 'Olkusz' ? req.city : 'Olkusz market square Poland';
  const prompt = [
    `photorealistic third person game view walking in ${place}`,
    'European old town street at dusk, people walking, yellow taxis and cars driving',
    'cafe storefronts, street lamps, wet cobblestones, cinematic teal night light',
    'digital twin city, no text, no watermark, vertical composition',
    `street sector ${req.sector}`,
  ].join(', ');
  const seed = Math.abs(hashCode(sceneKey(req))) % 100000;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=1280&seed=${seed}&model=flux&nologo=true`;
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h << 5) - h + s.charCodeAt(i);
  return h | 0;
}

export function cachedScene(req: SceneRequest): string | null {
  const key = CACHE_PREFIX + sceneKey(req);
  const mem = memoryCache.get(key);
  if (mem) return mem;
  try {
    const stored = window.localStorage.getItem(key);
    if (stored) { memoryCache.set(key, stored); return stored; }
  } catch { /* localStorage niedostępny */ }
  return null;
}

function storeScene(req: SceneRequest, url: string): void {
  const key = CACHE_PREFIX + sceneKey(req);
  memoryCache.set(key, url);
  try { window.localStorage.setItem(key, url); } catch { /* quota */ }
}

/** Proceduralna scena canvas: cyfrowe miasto rysowane lokalnie (fallback). */
export function proceduralScene(req: SceneRequest): string {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const seed = Math.abs(hashCode(sceneKey(req)));
  const rand = mulberry32(seed);
  const sky = ctx.createLinearGradient(0, 0, 0, 1280);
  sky.addColorStop(0, '#04101f'); sky.addColorStop(0.45, '#0b2a4a'); sky.addColorStop(1, '#0a1c33');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 768, 1280);
  // gwiazdy / światła miasta
  for (let i = 0; i < 140; i += 1) {
    ctx.fillStyle = `rgba(186,230,253,${0.25 + rand() * 0.6})`;
    ctx.beginPath(); ctx.arc(rand() * 768, rand() * 520, rand() * 1.8 + 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // kamienice po obu stronach ulicy w perspektywie
  const horizon = 640;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i += 1) {
      const depth = i / 7;
      const x = side < 0 ? depth * 300 : 768 - depth * 300;
      const w = 190 - depth * 120;
      const h = 560 - depth * 330 + rand() * 60;
      const y = horizon + depth * 90 - h;
      ctx.fillStyle = ['#13283f', '#1a3350', '#102238', '#213a55'][Math.floor(rand() * 4)];
      ctx.fillRect(side < 0 ? x - w : x, y, w, h);
      for (let wy = y + 22; wy < y + h - 24; wy += 44) {
        for (let wx = 14; wx < w - 20; wx += 38) {
          ctx.fillStyle = rand() > 0.45 ? 'rgba(254,240,180,0.92)' : 'rgba(125,211,252,0.35)';
          ctx.fillRect((side < 0 ? x - w : x) + wx, wy, 18, 26);
        }
      }
    }
  }
  // ulica z siatką cyfrową
  const road = ctx.createLinearGradient(0, horizon, 0, 1280);
  road.addColorStop(0, '#16324f'); road.addColorStop(1, '#050d1a');
  ctx.fillStyle = road;
  ctx.beginPath(); ctx.moveTo(330, horizon); ctx.lineTo(438, horizon); ctx.lineTo(720, 1280); ctx.lineTo(48, 1280); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(103,232,249,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8; const y = horizon + t * t * (1280 - horizon);
    ctx.beginPath(); ctx.moveTo(384 - t * 336, y); ctx.lineTo(384 + t * 336, y); ctx.stroke();
  }
  for (let i = -4; i <= 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(384 + i * 14, horizon); ctx.lineTo(384 + i * 96, 1280); ctx.stroke();
  }
  // latarnie
  for (let i = 0; i < 6; i += 1) {
    const t = i / 6; const y = horizon + 30 + t * 520; const spread = 60 + t * 280;
    for (const sx of [384 - spread, 384 + spread]) {
      const glow = ctx.createRadialGradient(sx, y, 0, sx, y, 46);
      glow.addColorStop(0, 'rgba(254,240,180,0.95)'); glow.addColorStop(1, 'rgba(254,240,180,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, y, 46, 0, Math.PI * 2); ctx.fill();
    }
  }
  return canvas.toDataURL('image/png');
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generuje scenę: najpierw cache, potem Pollinations (preload obrazka),
 * przy błędzie/timeout proceduralny canvas. Zwraca URL gotowy do <img>.
 */
export function generateScene(req: SceneRequest, timeoutMs = 25000): Promise<{ url: string; source: 'cache' | 'pollinations' | 'procedural' }> {
  const cached = cachedScene(req);
  if (cached) return Promise.resolve({ url: cached, source: 'cache' });
  const url = pollinationsUrl(req);
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (result: { url: string; source: 'pollinations' | 'procedural' }) => {
      if (done) return; done = true;
      storeScene(req, result.url);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish({ url: proceduralScene(req), source: 'procedural' }), timeoutMs);
    img.onload = () => { window.clearTimeout(timer); finish({ url, source: 'pollinations' }); };
    img.onerror = () => { window.clearTimeout(timer); finish({ url: proceduralScene(req), source: 'procedural' }); };
    img.src = url;
  });
}
