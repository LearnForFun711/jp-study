const CACHE_VERSION = "jp-study-v8";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./game.html",
  "./pdf.html",
  "./manifest.webmanifest",
  "./japanese_foundation_study_guide.pdf",
  "./vendor/hanzi-writer.min.js",
  "./vendor/pdf.min.js",
  "./vendor/pdf.worker.min.js",
  "./data/kana-strokes.json",
  "./data/game-curriculum.js",
  "./audio/jp-player.js",
  "./audio/manifest.json",
  "./audio/yamato-kana.mp3",
  "./audio/yamato-words.mp3",
  "./audio/yamato-phrases.mp3",
  "./audio/mio-kana.mp3",
  "./audio/mio-words.mp3",
  "./audio/mio-phrases.mp3",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./assets/icons/heart-full.svg",
  "./assets/icons/heart-empty.svg",
  "./assets/icons/heart-infinity.svg",
  "./assets/icons/hanko-pass.svg",
  "./assets/icons/hanko-master.svg",
  "./assets/icons/streak-lantern.svg",
  "./assets/icons/brush-fude.svg",
  "./assets/icons/cards-match.svg",
  "./assets/icons/audio-wave.svg",
  "./assets/icons/compass-jump.svg",
  "./assets/icons/weak-review.svg",
  "./assets/icons/scroll-banner.svg",
  "./assets/icons/seal-check.svg",
  "./assets/icons/seal-cross.svg"
];

function resolveAsset(path) {
  return new URL(path, self.registration.scope).href;
}

function getCanonicalUrl(requestUrl) {
  const url = new URL(requestUrl);
  url.search = "";
  url.hash = "";
  return url.href;
}

async function precacheAll() {
  const cache = await caches.open(CACHE_VERSION);
  const results = await Promise.allSettled(
    PRECACHE_ASSETS.map(async function (path) {
      const absUrl = resolveAsset(path);
      const req = new Request(absUrl, { cache: "reload" });
      const resp = await fetch(req);
      if (!resp || !resp.ok) {
        throw new Error("Failed to precache " + path + " (" + (resp ? resp.status : "no response") + ")");
      }
      await cache.put(absUrl, resp);
      return absUrl;
    })
  );
  const failed = results.filter(function (r) { return r.status === "rejected"; });
  if (failed.length > 0) {
    throw new Error("Precache incomplete: " + failed.length + " asset(s) failed");
  }
}

async function createRangeResponse(cachedResponse, rangeHeader) {
  const match = /bytes=(\d+)-(\d*)/i.exec(rangeHeader || "");
  if (!match) return cachedResponse;

  const buf = await cachedResponse.arrayBuffer();
  const total = buf.byteLength;
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;

  if (Number.isNaN(start) || Number.isNaN(end) || start >= total || start > end) {
    return new Response(null, {
      status: 416,
      statusText: "Range Not Satisfiable",
      headers: { "Content-Range": "bytes */" + total }
    });
  }

  const chunk = buf.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cachedResponse.headers.get("Content-Type") || "application/pdf",
      "Content-Range": "bytes " + start + "-" + end + "/" + total,
      "Accept-Ranges": "bytes",
      "Content-Length": String(chunk.byteLength)
    }
  });
}

async function getCacheStatus() {
  const cache = await caches.open(CACHE_VERSION);
  const indexUrl = resolveAsset("./index.html");
  const pdfUrl = resolveAsset("./japanese_foundation_study_guide.pdf");
  const [appMatch, pdfMatch] = await Promise.all([
    cache.match(indexUrl),
    cache.match(pdfUrl)
  ]);
  return {
    type: "CACHE_STATUS",
    version: CACHE_VERSION,
    appCached: Boolean(appMatch),
    pdfCached: Boolean(pdfMatch)
  };
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    precacheAll().then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    (async function () {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(function (k) { return k !== CACHE_VERSION; })
          .map(function (k) { return caches.delete(k); })
      );
      await self.clients.claim();
      const status = await getCacheStatus();
      const clients = await self.clients.matchAll({ type: "window" });
      clients.forEach(function (client) {
        client.postMessage({
          type: "OFFLINE_READY",
          version: CACHE_VERSION,
          appCached: status.appCached,
          pdfCached: status.pdfCached
        });
      });
    })()
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  const scopeUrl = resolveAsset("./");
  if (!requestUrl.href.startsWith(scopeUrl)) return;

  const canonicalUrl = getCanonicalUrl(request.url);
  const indexUrl = resolveAsset("./index.html");
  const rangeHeader = request.headers.get("range");

  event.respondWith(
    (async function () {
      const cache = await caches.open(CACHE_VERSION);
      let cached = await cache.match(canonicalUrl);
      if (!cached && request.mode === "navigate") {
        cached = (await cache.match(indexUrl)) || (await cache.match(scopeUrl));
      }

      if (cached) {
        if (!canonicalUrl.toLowerCase().endsWith(".pdf") && !canonicalUrl.toLowerCase().endsWith(".mp3")) {
          event.waitUntil(
            fetch(request)
              .then(function (resp) {
                if (resp && resp.ok && resp.type === "basic") {
                  return cache.put(canonicalUrl, resp.clone());
                }
              })
              .catch(function () {})
          );
        }
        if (rangeHeader) {
          return createRangeResponse(cached.clone(), rangeHeader);
        }
        return cached;
      }

      try {
        const networkResp = await fetch(request);
        if (networkResp && networkResp.ok && networkResp.type === "basic" && !rangeHeader) {
          cache.put(canonicalUrl, networkResp.clone()).catch(function () {});
        }
        return networkResp;
      } catch (err) {
        if (request.mode === "navigate") {
          const fallback = (await cache.match(indexUrl)) || (await cache.match(scopeUrl));
          if (fallback) return fallback;
        }
        throw err;
      }
    })()
  );
});

self.addEventListener("message", function (event) {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "CHECK_STATUS" && event.source) {
    event.waitUntil(
      getCacheStatus().then(function (status) {
        event.source.postMessage(status);
      })
    );
    return;
  }
  if (data.type === "RECACHE" && event.source) {
    event.waitUntil(
      precacheAll()
        .then(function () { return getCacheStatus(); })
        .then(function (status) {
          event.source.postMessage(status);
        })
        .catch(function (err) {
          event.source.postMessage({
            type: "CACHE_ERROR",
            message: err && err.message ? err.message : String(err)
          });
        })
    );
  }
});
