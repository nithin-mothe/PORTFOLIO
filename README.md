# Between the Lines
One page that shows words hidden in a file from people but still readable by an AI.
Build: `node src/build.mjs TOOLS` where TOOLS has npm pdfjs-dist, esbuild, @fontsource-variable/atkinson-hyperlegible-next.
Test: `node src/test.cjs TOOLS site samples SHOTS` (also needs playwright-core, @sparticuz/chromium). Video: `src/stage.html` + `src/video.cjs` + `src/sound.py`. The built page is index.html in this folder.
PDF method: each page is drawn twice, with and without its words. Words that change no pixels can't be seen. PDF reading by Mozilla pdf.js (Apache 2.0); font Atkinson Hyperlegible Next (OFL).
