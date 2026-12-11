# Third-party notices

- pdf-lib 1.17.1 — MIT — https://github.com/Hopding/pdf-lib
- @pdf-lib/fontkit 1.1.1 — MIT — https://github.com/Hopding/fontkit
- pdfjs-dist 3.11.174 (build/pdf.min.js + build/pdf.worker.min.js) — Apache-2.0 — https://github.com/mozilla/pdf.js
- React 18.3.1 UMD (dev preview only) — MIT — https://react.dev

These are vendored under vendor/ and inlined into lib/client.js at build time.
The bundled fonts are NOT redistributed: the host serves the user's installed
TTFs (Alibaba PuHuiTi / Noto / SimHei / SimSun) to the local PDF exporter.
