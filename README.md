# The Trading Handbooks

A static reader for four trading books and 38 chapters: the Trading Technical Analysis Handbook, Parts 2 and 3, and SriRam's Trading Playbook. Every chapter has live or animated diagrams, flashcards and a self-check quiz. Search with Ctrl-K or Cmd-K, and press G for the Golden Rules.

Live site: https://chittellachaitanya98.github.io/trading-handbooks/

## Layout

- `docs/` is the built site that GitHub Pages serves. It has no backend and makes no external requests. All libraries and fonts are vendored.
- `src/` holds the sources: `content/` (chapters, quizzes, flashcards, glossary, Golden Rules as data files), `_templates/`, `assets/`, `vendor/` and `tools/`.

## Rebuild

Use Node.js 20 or later. No package install is needed.

```sh
cd src
node tools/build.mjs        # writes src/dist-pages/
node tools/verify-rr.mjs    # checks the risk:reward math
rm -rf ../docs && cp -r dist-pages ../docs && touch ../docs/.nojekyll
```

To add a chapter, add one HTML file with a short JSON header to `src/content/books/<book>/chapters/`. See `src/content/README.md` for the fields.

## Preview locally

```sh
cd docs && python3 -m http.server
```

## Credits

three.js, svg.js, Motion and anime.js are MIT licensed. The fonts are under the SIL Open Font License. See `docs/vendor/LICENSES.txt`.

Education, not financial advice. Prices in the diagrams are illustrative.
