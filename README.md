# The Trading Handbooks

The Trading Handbooks has four volumes with 38 chapters, including SriRam's Trading Playbook. The Live lessons section adds one chapter on Fibonacci levels and BTC price action. All 39 chapters have flashcards and a self-check.

The text, tables, diagrams and study material work without JavaScript. With scripts enabled, you can step through lessons, change the reward multiple and explore how Price, CVD and OI move together. The reader uses local files. Citations open the original sites when you follow them.

## Read and study

- Open search with Ctrl-K or Cmd-K. Press G for the Golden Rules. In a chapter, press R for reading mode.
- Select **Clips** on the contents page to find six silent explainers. Each link opens the player in its chapter. Captions appear in the video. Open **Transcript** to read the text for each scene.
- The contents show how many chapters you have read in each volume. A check appears when you reach the chapter pager or complete 60 seconds of reading and reach 80% of the page.
- Practice mixes questions from the books you select. Choose 10, 20 or all available questions. The score page links each missed question to its chapter. The best score uses the percentage correct.
- Review shows the cards due today. Press Space to flip a card. Press 1 for Again or 2 for Got it. Again puts the card at the end of today's queue. Got it schedules the card for 1, 3, 7 or 16 days later.
- Scores, review dates and reading progress stay in this browser. Use **Reset progress** on Practice to clear them. If the browser blocks storage, changes last until you leave the page.

## Preview

From this directory, run

```sh
cd dist-pages
python3 -m http.server
```

Open `http://localhost:8000/`. Press Ctrl-C to stop the server.

## Install the PWA

On localhost or HTTPS, use the install command in a supported browser. The progressive web app (PWA) saves the cover, contents, glossary, study pages, search index and shared assets.

Once the app is installed and its service worker is active, it saves each chapter and its transcript for offline use on your first online visit. If you start on a chapter, keep it open and stay online until installation finishes. The worker then saves the open chapter. It can save posters and caption tracks on first use. It skips MP4 files and range requests. A local file preview uses the static cover and skips service worker registration.

## Rebuild

From the site root, run

```sh
node tools/build.mjs
```

Use Node.js 20 or later. The build needs no package install or network connection. It replaces `dist-pages/`, so edit the sources in `content/`, `_templates/` and `assets/`. Publish the contents of `dist-pages/`, including the empty `.nojekyll` file. Internal links work under a subdirectory.

## Add a chapter

Add one HTML file to a book's `chapters/` folder. For example, a new `content/books/4-pb/chapters/14-example.html` could start like this.

```html
---
{"id":"pb-ch14","book":"pb","n":14,"slug":"example","title":"Example","source":"Original notes"}
---
<p>Opening paragraph.</p>
<h3>First topic</h3>
<p>Chapter text.</p>
```

Give the chapter a unique ID and a short slug. Copy the source wording exactly. The build discovers the file and updates navigation, counts and search. Use the ID as the file name for the matching quiz and flashcards. See [the content guide](content/README.md) for formats and import instructions.

Run `node tools/verify-rr.mjs` to check the slider math. With the source exports, Python 3 and Beautiful Soup available, `python3 tools/verify-site.py` checks the current edition against the originals.

## Refresh generated assets

The regular build uses the committed assets. Run the relevant commands when the source data, artwork or fonts change.

The separate Remotion project in `../clips/` rebuilds the explainers. It does not ship with the site. Copy the finished MP4, WebP and JPG posters, and WebVTT captions from `../clips/out/` to `assets/clips/`. Update `content/clips.json` from the storyboard before you rebuild the site.

```sh
python3 tools/fib-chapter.py
python3 tools/icons.py
node tools/build-three.mjs
node tools/build.mjs
python3 tools/subset-fonts.py
node tools/build.mjs
```

The lesson generator reads `content/lessons/`. The icon script uses Pillow. The three.js script uses three 0.170.0 and esbuild in `../book/work/v3/perf/node_modules`. The font script uses FontTools and the originals in `assets/fonts-src/`. It checks glyph coverage against the built pages. Rebuild after subsetting so the service worker hash includes the new fonts.

## Credits

The site bundles three.js (MIT), SVG.js (MIT) and Motion (MIT). Bricolage Grotesque, Newsreader, IBM Plex Mono and Instrument Serif use the SIL Open Font License 1.1. [License notices](vendor/LICENSES.txt) ship with every build.
