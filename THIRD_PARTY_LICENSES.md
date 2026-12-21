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
