// Service Worker：電波がなくてもアプリを開けるようにする。
// 「まず通信して最新を取り、だめなら保存した分を使う」方法にしている。
// 保存した分を先に出すと、更新しても古い画面が残りやすいため。

const CACHE_PREFIX = 'daily-log-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const TIMEOUT_MS = 4000;

// ファイルを増やしたら、ここにも足す（足し忘れるとオフラインで動かない）
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/app.js',
  './js/backup.js',
  './js/celebrate.js',
  './js/config.js',
  './js/date.js',
  './js/db.js',
  './js/marks.js',
  './js/pet-art.js',
  './js/rules.js',
  './js/icons.js',
  './js/undo.js',
  './js/swipe.js',
  './js/theme.js',
  './js/view-book.js',
  './js/view-day.js',
  './js/view-guide.js',
  './js/view-list.js',
  './js/view-month.js',
  './js/view-pet.js',
  './js/view-week.js',
  './js/view-settings.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 'reload' はブラウザが一時的に持っている古い分を使わない指定
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // GitHub Pages では別のアプリと保存場所を共有するので、自分の分だけ消す
    const names = await caches.keys();
    const old = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME);
    await Promise.all(old.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    // 電波が弱いときに待ち続けないよう、時間を区切る
    const response = await fetch(request.url, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`読み込みに失敗: ${response.status}`);
    await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});
