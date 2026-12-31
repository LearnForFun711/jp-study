/* Local offline neural Japanese audio player (dual-voice chibi-tts MP3 sprites + speechSynthesis fallback) */
(function (global) {
  "use strict";

  const MANIFEST_URL = "./audio/manifest.json";
  const PREFS_KEY = "jp_audio_prefs_v1";
  let manifest = null;
  let manifestPromise = null;
  let audioCtx = null;
  const packBuffers = {};
  const packPromises = {};
  let currentSource = null;

  let prefs = loadPrefs();

  function loadPrefs() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            voice: parsed.voice === "mio" ? "mio" : "yamato",
            slow: Boolean(parsed.slow)
          };
        }
      }
    } catch (e) {}
    return { voice: "yamato", slow: false };
  }

  function savePrefs() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      }
    } catch (e) {}
  }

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

  function resolveVoiceEntry(mf, voiceId) {
    if (!mf) return null;
    if (mf.voices && mf.voices[voiceId]) return { id: voiceId, data: mf.voices[voiceId] };
    if (mf.voices && mf.defaultVoice && mf.voices[mf.defaultVoice]) {
      return { id: mf.defaultVoice, data: mf.voices[mf.defaultVoice] };
    }
    if (mf.packs && mf.clips) {
      return { id: "default", data: { packs: mf.packs, clips: mf.clips } };
    }
    return null;
  }

  function loadPack(voiceId, packKey) {
    const cacheKey = voiceId + ":" + packKey;
    if (packBuffers[cacheKey]) return Promise.resolve(packBuffers[cacheKey]);
    if (packPromises[cacheKey]) return packPromises[cacheKey];

    packPromises[cacheKey] = loadManifest().then(function (mf) {
      const ve = resolveVoiceEntry(mf, voiceId);
      if (!ve || !ve.data.packs || !ve.data.packs[packKey]) return null;
      const url = "./audio/" + ve.data.packs[packKey];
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
          packBuffers[cacheKey] = decoded;
          return decoded;
        })
        .catch(function () {
          delete packPromises[cacheKey];
          return null;
        });
    });

    return packPromises[cacheKey];
  }

  function lookupClip(clips, raw) {
    if (!clips) return null;
    if (clips[raw]) return clips[raw];
    const hira = kataToHira(raw);
    if (hira !== raw && clips[hira]) return clips[hira];
    const noPunct = raw.replace(/[。、？！?!.,\s]+/g, "");
    if (noPunct && clips[noPunct]) return clips[noPunct];
    const hiraNoPunct = kataToHira(noPunct);
    if (hiraNoPunct && clips[hiraNoPunct]) return clips[hiraNoPunct];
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
    const voiceId = options.voice || prefs.voice || "yamato";
    const rate = typeof options.rate === "number" ? options.rate : (prefs.slow ? 0.72 : 1.0);
    const clean = cleanText(text);
    if (!clean) return;

    stopCurrent();
    const ctx = getCtx();

    loadManifest().then(function (mf) {
      const ve = resolveVoiceEntry(mf, voiceId);
      const entry = ve && lookupClip(ve.data.clips, clean);
      if (!entry || !ctx) {
        fallbackTTS(clean, rate, options.onError);
        return;
      }
      const packKey = entry[0];
      const startSec = entry[1];
      const durSec = entry[2];
      loadPack(ve.id, packKey).then(function (buffer) {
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
      const ve = resolveVoiceEntry(mf, prefs.voice);
      if (ve && ve.data.packs && ve.data.packs.kana && !packBuffers[ve.id + ":kana"]) {
        loadPack(ve.id, "kana");
      }
    });
  }

  if (global.location && global.location.protocol !== "file:") {
    loadManifest();
  }

  global.JP_AUDIO = {
    speak: speak,
    stop: stopCurrent,
    unlock: unlock,
    getVoice: function () { return prefs.voice; },
    setVoice: function (v) {
      prefs.voice = v === "mio" ? "mio" : "yamato";
      savePrefs();
      if (audioCtx) {
        loadPack(prefs.voice, "kana");
      }
      return prefs.voice;
    },
    isSlow: function () { return Boolean(prefs.slow); },
    setSlow: function (flag) {
      prefs.slow = Boolean(flag);
      savePrefs();
      return prefs.slow;
    },
    isReady: function () { return Boolean(manifest && packBuffers[prefs.voice + ":kana"]); }
  };
})(window);
