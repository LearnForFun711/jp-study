/* Local offline neural Japanese audio player (chibi-tts MP3 sprites + speechSynthesis fallback) */
(function (global) {
  "use strict";

  const MANIFEST_URL = "./audio/manifest.json";
  let manifest = null;
  let manifestPromise = null;
  let audioCtx = null;
  const packBuffers = {};
  const packPromises = {};
  let currentSource = null;

  function kataToHira(str) {
    return String(str || "").replace(/[\u30a1-\u30f6]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0x60);
    });
  }

  function cleanText(text) {
    return String(text || "").replace(/<[^>]+>/g, "").trim();
  }

  function getCtx() {
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      try {
        audioCtx = new Ctx();
      } catch (e) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (!manifestPromise) {
      manifestPromise = fetch(MANIFEST_URL)
        .then(function (r) {
          if (!r.ok) throw new Error("manifest HTTP " + r.status);
          return r.json();
        })
        .then(function (json) {
          manifest = json;
          return manifest;
        })
        .catch(function () {
          return null;
        });
    }
    return manifestPromise;
  }

  function loadPack(packKey) {
    if (packBuffers[packKey]) return Promise.resolve(packBuffers[packKey]);
    if (packPromises[packKey]) return packPromises[packKey];

    packPromises[packKey] = loadManifest().then(function (mf) {
      if (!mf || !mf.packs || !mf.packs[packKey]) return null;
      const url = "./audio/" + mf.packs[packKey];
      return fetch(url)
        .then(function (r) {
          if (!r.ok) throw new Error("pack HTTP " + r.status);
          return r.arrayBuffer();
        })
        .then(function (buf) {
          const ctx = getCtx();
          if (!ctx) return null;
          return new Promise(function (resolve, reject) {
            const copy = buf.slice(0);
            ctx.decodeAudioData(copy, resolve, reject);
          });
        })
        .then(function (decoded) {
          packBuffers[packKey] = decoded;
          return decoded;
        })
        .catch(function () {
          delete packPromises[packKey];
          return null;
        });
    });

    return packPromises[packKey];
  }

  function lookupClip(mf, raw) {
    if (!mf || !mf.clips) return null;
    if (mf.clips[raw]) return mf.clips[raw];
    const hira = kataToHira(raw);
    if (hira !== raw && mf.clips[hira]) return mf.clips[hira];
    const noPunct = raw.replace(/[。、？！?!.,\s]+/g, "");
    if (noPunct && mf.clips[noPunct]) return mf.clips[noPunct];
    const hiraNoPunct = kataToHira(noPunct);
    if (hiraNoPunct && mf.clips[hiraNoPunct]) return mf.clips[hiraNoPunct];
    return null;
  }

  function stopCurrent() {
    if (currentSource) {
      try { currentSource.stop(); } catch (e) {}
      try { currentSource.disconnect(); } catch (e) {}
      currentSource = null;
    }
    if (global.speechSynthesis) {
      try { global.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function fallbackTTS(text, rate, onError) {
    if (!("speechSynthesis" in global)) {
      if (onError) onError("此瀏覽器不支援語音朗讀");
      return false;
    }
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ja-JP";
      utter.rate = rate ? Math.max(0.55, Math.min(1.25, rate * 0.92)) : 0.9;
      const voices = global.speechSynthesis.getVoices() || [];
      const jpVoice = voices.find(function (v) {
        return v.lang && v.lang.toLowerCase().startsWith("ja");
      });
      if (jpVoice) utter.voice = jpVoice;
      utter.onerror = function () {
        if (onError) onError("裝置尚未下載離線日文語音包，請依拼音練習。");
      };
      global.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      if (onError) onError("無法啟動語音朗讀。");
      return false;
    }
  }

  function speak(text, opts) {
    const options = opts || {};
    const rate = typeof options.rate === "number" ? options.rate : 1.0;
    const clean = cleanText(text);
    if (!clean) return;

    stopCurrent();
    const ctx = getCtx();

    loadManifest().then(function (mf) {
      const entry = lookupClip(mf, clean);
      if (!entry || !ctx) {
        fallbackTTS(clean, rate, options.onError);
        return;
      }
      const packKey = entry[0];
      const startSec = entry[1];
      const durSec = entry[2];
      loadPack(packKey).then(function (buffer) {
        if (!buffer) {
          fallbackTTS(clean, rate, options.onError);
          return;
        }
        try {
          if (ctx.state === "suspended") ctx.resume().catch(function () {});
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.playbackRate.value = Math.max(0.5, Math.min(1.5, rate));
          src.connect(ctx.destination);
          currentSource = src;
          src.onended = function () {
            if (currentSource === src) currentSource = null;
          };
          const safeDur = Math.max(0.05, Math.min(durSec, buffer.duration - startSec));
          src.start(0, startSec, safeDur);
        } catch (e) {
          fallbackTTS(clean, rate, options.onError);
        }
      });
    });
  }

  function unlock() {
    getCtx();
    loadManifest().then(function (mf) {
      if (mf && mf.packs && mf.packs.kana && !packBuffers.kana) {
        loadPack("kana");
      }
    });
  }

  // Silently preload manifest on script load (does not block rendering)
  if (global.location && global.location.protocol !== "file:") {
    loadManifest();
  }

  global.JP_AUDIO = {
    speak: speak,
    stop: stopCurrent,
    unlock: unlock,
    isReady: function () { return Boolean(manifest && packBuffers.kana); }
  };
})(window);
