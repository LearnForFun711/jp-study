# Third-Party Open Source Licenses

This project bundles the following open-source software and character stroke-order data locally so the Japanese study game works 100% offline.

## Hanzi Writer

- **File:** `vendor/hanzi-writer.min.js`
- **Version:** `3.5.0`
- **Source:** https://github.com/chanind/hanzi-writer
- **License:** MIT License
- **Copyright:** Copyright (c) David Chanin

## Japanese Kana Stroke Order Data (`@k1low/hanzi-writer-data-jp` / AnimCJK)

- **File:** `data/kana-strokes.json`
- **Sources:**
  - `@k1low/hanzi-writer-data-jp` (https://www.npmjs.com/package/@k1low/hanzi-writer-data-jp)
  - Upstream vector stroke data from **AnimCJK** (https://github.com/parsimonhi/animCJK)
- **License:** Arphic Public License (APL) / GNU Lesser General Public License (LGPL), as distributed by AnimCJK and derivative packages.
- **Note:** All stroke outline paths (`strokes`) and centerline trajectories (`medians`) are derived from open-source AnimCJK `svgsJaKana` resources. Some canonical kana strokes are intentionally split into multiple directional segments for accurate animation and handwriting quiz evaluation.

## PDF.js (`pdfjs-dist`)

- **Files:** `vendor/pdf.min.js`, `vendor/pdf.worker.min.js`
- **Version:** `3.11.174`
- **Source:** https://github.com/mozilla/pdf.js
- **License:** Apache License 2.0
- **Copyright:** Copyright (c) Mozilla Foundation and contributors

## Chibi TTS (`chibi-tts`, `chibi-yomi`, `chibi-runtime`)

- **Files:** `audio/yamato-{kana,words,phrases}.mp3`, `audio/mio-{kana,words,phrases}.mp3`, `audio/manifest.json` (pre-generated locally using `chibi-runtime` `chibi-tts:int8`, default voice `"yamato"` male + alternate voice `"mio"` female)
- **Sources:**
  - https://github.com/simulacra-inc/chibi-tts
  - https://github.com/simulacra-inc/chibi-runtime
- **Note:** Audio clips are pre-synthesized locally into compact 48 kbps MP3 sprites so Japanese pronunciation plays instantaneously and 100% offline on iOS and other devices without downloading neural model weights in the browser.
