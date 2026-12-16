# Handbook sources

From the site directory, run `node tools/build.mjs` with Node 20+. Preview and deploy **dist-pages/**. Every build replaces that directory. The old sample URLs lead to the built pages.

## Import a canvas

Use Python 3 with Beautiful Soup. The normal build uses the committed HTML and JSON and does not need Python.

```sh
python3 tools/import-canvas.py ../book/work/v2/p1-light.dom.html
python3 tools/import-canvas.py ../book/work/v2/p1-light.dom.html --section candles
python3 tools/import-canvas.py ../book/work/v2/p2-light.dom.html
python3 tools/import-canvas.py ../book/work/v2/p3-light.dom.html
```

The importer infers the book key from the dump name. Supply `--book p3` for a renamed file. A direct `h2` identifies a chapter section, so nested sections become subtopics. The title must match the book manifest. When the manifest has a chapter file, its filename supplies the slug for the chapter and all imported cross-links. Keep the original canvas ID in `section`. Repeat `--section` to select several IDs. Use a full dump to keep figure numbers and index links stable. For an isolated section, `--first-figure 4` starts at figure N.4. Book I starts at 1.0 to preserve the anatomy and stories numbers.

The importer replaces the selected files. It converts grid cells to tables, keeps numbered lists, callouts, quotations and order bars, and turns related chapter links into relative links. External citations retain the source address and text as links with `rel="noopener"`. The site does not fetch them. A table with “Tight stop” and “Structural stop” headers gets `data-compare-columns`. The control takes its labels from those headers. It strips canvas presentation attributes from labelled SVGs, preserves their colors and fixes `viewBox`. It compares all non-whitespace text in order. Use `--check` for a dry run.

## Import the playbook

Run `python3 tools/import-playbook.py` from the site root to refresh the 12 imported chapters from `../book/work/chapters.html`. The importer keeps chapter 2 and its R:R controls intact. Use it only with the original 13-chapter manifest. It also extracts the eight rows of `fig-oi` into `explorers/pb-ch8.json`. For `layout: "grid"`, `values` holds the three arrows in Price, CVD, OI order. The `read` and `caption` fields hold the direction and the full explanation.

The chapter files keep the original static artwork. The build uses the drawing functions in `assets/js/playbook.js` for the seven new figures. SVG.js animates these static diagrams when they enter the viewport. They take their labels from the exported SVG. Playbook captions are part of the source and can supply study evidence.

## Add or edit a chapter

Each `books/<order>-<key>/book.json` defines `key`, numeric `order`, `roman`, `title`, `source`, optional `pageMeta` and `chapters`. A chapter entry has a globally unique `id`, numeric `n`, `title`, and optional `file` relative to the book. Each listed chapter needs a matching file. The build also discovers new chapter files by ID.

Put trusted body HTML in `chapters/<nn>-<slug>.html` with JSON frontmatter. Use letters, digits, underscores or hyphens for IDs and slugs. Match the manifest number, title and file path. The optional `section` records the source canvas ID.

```html
---
{"id":"example-ch1","book":"example","n":1,"slug":"opening","title":"Opening","source":"Original notes","section":"intro"}
---
<p>Opening paragraph.</p>
<h3>First topic</h3>
<p>Chapter text.</p>
```

The title prefix supplies the chapter display number in the canvas books. Book IV uses the chapter number from the file. Use `h3` for subtopics and `figure` with a `figcaption` for plates. Keep one full SVG inside `.plate-art` and set `data-fig` to the source figure number. A `data-layout` value selects a responsive layout in `tools/narrow.py`. The Book III layouts in `tools/liquidity.py` reflow the 770-unit source plates at both widths. The importer writes `plates/<id>.json` with `chapter` and `views`, a map from figure numbers to narrow HTML. Regenerate these views with the source. Add a layout for new wide diagrams before publishing them. Preserve every label and check the scaled text at 390 px.

## Study data

`clips.json` lists the explainers in contents order. For each clip, map the storyboard path to a chapter ID in `chapter`. Set `afterFigure` to the first main figure number. Copy `id`, `title` and `duration_s` (seconds) from the storyboard. For `transcript`, use one array per scene. Copy the scene's text strings in order and append its caption. Keep repeated strings and spaces. Store the matching `.mp4`, `.poster.webp`, `.poster.jpg` and `.vtt` files in `assets/clips/` with the clip ID as the base name.

Each optional file has the chapter ID as its filename and its `chapter` field. Use the chapter body as the sole source for examples, options, answers and definitions.

- `quizzes/<id>.json` contains 3–5 `questions`. Each has a short `q`, verbatim `options`, a zero-based `answer` and a verbatim sentence in `quote` that proves the answer. The reader shuffles the options. When options mix uppercase and lowercase initials, the template capitalizes only the first letter for display. Practice uses the same rendering. Book II Zoom out and both Sources chapters allow two questions. Book II Sources has no prose, so its evidence and card statements are complete citation titles.
- `flashcards/<id>.json` contains 2–4 `cards`. Supply a `strip` array, short `title`, `question`, `diagram`, a verbatim sentence in `statement` and a `footer`. Optional `restatement` must be another sentence that restates the idea. Optional `takeaway` has a source `number` string and an array of verbatim `story` fragments. Omit the number or the whole takeaway when unavailable. Choose `"none"`, `"anatomy-mini"`, `"hammer-mini"` or `{"figure":"1.3"}` for a text-free clone of a local plate.
- `stages/<id>.json` has a unique stage `id`, `title`, `type`, optional `afterFigure` and ordered `steps`. Without a placement figure the stage follows the chapter body. Each step has `n` starting at 1, `label`, verbatim `text` and optional verbatim `note`. For `type: "ohlc"`, supply numeric `data` fields `o`, `h`, `l`, `c` and give each step a `focus` of `open`, `low`, `close` or `read`. For `type: "figure"`, set `figure` to the local plate number on the stage or on each step. A step overrides the default. Each link uses `#<stage-id>-step-<n>`.
- A figure step can have a `marker` such as `"A"` for display. Keep `n` numeric for stable links. The optional `frame` object selects geometry from the reflowed source SVG. Set `markers` to the source circle labels to highlight. Set `points` to the number of polyline vertices to show and `level` to show or hide horizontal lines. For paired candle charts, use the verbatim `panel` title and the `candles` count. A frame can omit repeated `text` if its label identifies the step. A leading marker in the step text appears only once in the reader. For the pools chart, `levelKey` identifies the first source label line for a price level. The `flow` figure and one-based `box` select the matching buyer example. See `stages/p2-ch2.json` and `stages/p2-ch7.json`.
- `explorers/<id>.json` contains `title`, optional zero-based `initial`, optional `headers` and `rows`. Each row has an ordered array of source strings in `values` and a source `caption`. For an existing ladder, set `figure` to its number and match the order of the `.explorer-row` elements in the narrow view. Omit `figure` to generate an independent set of rows from the data. This works with multiple columns such as price, CVD and OI. The build embeds the JSON so the same module runs offline.
- The volume profile derives its explorer data directly from the source SVG. Each source bar supplies the price and width. Only the three bars aligned with the horizontal callout lines get a caption. The `below` placement keeps the readout after the bars. The static view retains all three definitions.
- `glossary.json` contains `terms`. Each records `term`, its verbatim source `definition`, the `book` key and `chapter` ID. Include only terms the chapter defines. Optional `context` gives a verbatim source sentence below the definition. For a term that appears only in a diagram, include the label and adjacent text. The build links the excerpt to the matching section or figure. Optional `emphasis` displays a verbatim clause first, with the full definition in a disclosure. `golden-rules.json` contains `rules` with `n`, a neutral topic `title`, the original `sourceTitle` and verbatim `text`.

Run `node tools/verify-rr.mjs` and `python3 tools/verify-site.py` after building. The second check uses the Book I, II and III dumps and the rendered playbook chapters. It checks the original Golden Rules in `../playbook.html`. It checks source fidelity, links, search targets and deployment files. Verify actual layout and interaction separately in a browser.
