# The Trading Handbooks

## Scope and navigation

The cover opens the contents. The reader has a book tree, a chapter column and an outline with scroll tracking. Below 1200 px the outline moves into the article. Below 768 px the tree opens in a drawer. Books I, II and III contain all 25 canvas chapters. Book IV contains the 13 playbook chapters. The Live lessons section follows the four volumes and contains one additional chapter. Previous and next links follow published order across books.

Routes are relative to the deployment folder. Source citations use the original links and load only on activation. The cover is `index.html`, the reference pages are `contents/index.html` and `glossary/index.html`, and chapters use `read/<book>/<slug>/index.html`. Headings, figures and lesson steps have stable fragment targets. The error page computes a relative base for nested paths under `/trading-handbooks/`.

## Reader behavior

- Ctrl/Cmd-K or / opens search. Arrow keys select results. Enter follows a result. Escape closes the dialog. The index groups chapter titles, headings, paragraphs, list items, cells and figure labels by anchor. Glossary results point to terms. Golden Rules results open the dialog at a specific rule. G opens the dialog directly.
- The shared SVG.js module draws visible plates once. Candle wicks precede bodies. Other lines draw in and marks appear in sequence. Original stroke patterns return at the end. Narrow variants stack or reflow labels and art without horizontal scrolling.
- Lesson steps support Back, Next, numbered buttons, arrow keys and deep links. One timeline button enters the tab order. The image description changes on each step. Step markers may be letters. Fragment numbers stay sequential. The liquidity lesson highlights the equal highs, equal lows and buyer example. The order book and volume profile support pointer, touch and keyboard selection. The volume profile shows the selected price below the bars and includes the source definition at each labeled node. The stop control highlights a column in the source table. The live R:R slider and buttons share the source calculations. The OI and CVD explorer uses arrow keys to move between price and OI combinations. Its CVD buttons preserve the selected cell.
- Cards use Show answer and Show question. Enter and Space activate the button. Arrow keys change cards. A live region announces the new face and the counter includes the title. Selecting text preserves the current face.
- Quiz choices appear in random order. The next button refers to the verdict and verbatim quote. The last question offers another attempt.
- Without JavaScript the cover uses its poster. Chapters, both card faces, steps, answers, Golden Rules and source charts remain readable. Reduced motion shows final states. Use local fonts and libraries. Use the Desk lab light and dark palettes. Check both themes at 390 and 1440 px for 12 px minimum rendered text, targets of at least 24 px, no page overflow and no external requests.

## Local study and offline use

- `practice/index.html` and `review/index.html` use the reference template. The static question lists and card posters work without scripts. The review page embeds the checked cards and chapter links as JSON. Practice uses a new seed per attempt for both question order and option order.
- `th:progress:v1` stores chapter completion, last and best self-check scores, question totals and dates. The practice record retains the best fraction. `th:srs:v1` maps card IDs to a Leitner box and a local calendar day number. Boxes 1 through 5 use intervals of 0, 1, 3, 7 and 16 days. The Practice reset clears both records after confirmation. The reading preference in `th:reading:v1` remains independent.
- The relative manifest and worker share the deployment directory. The build hashes the worker template and output files. The shell includes Review and Practice. The worker refreshes saved HTML in the background. Cache other assets on first use, including the WebGL module when the cover requests it. Bypass MP4 and range requests.

## Data contract

The full authoring instructions are in [content/README.md](content/README.md).

| File | Fields |
| --- | --- |
| `books/<order>-<key>/book.json` | key, order, roman, title, source, optional pageMeta, chapters with id, n, title and optional file |
| `chapters/<nn>-<slug>.html` | JSON frontmatter with id, book, n, slug, title, source and optional canvas section, followed by trusted verbatim HTML |
| `plates/<id>.json` | chapter, views keyed by data-fig for narrow versions of data-layout plates |
| `stages/<id>.json` | chapter, id, title, type, optional afterFigure, OHLC data or default figure, steps with n, label, text (optional for a labeled frame) and optional focus, figure, marker, frame and note |
| `explorers/<id>.json` | chapter, title, rows with values and caption, optional figure, headers and initial selection. Grid rows include read labels |
| `flashcards/<id>.json` | chapter, 2–4 cards with strip, title, question, diagram, statement, footer and optional restatement and takeaway. A takeaway may have number and story. Diagrams accept none, a mini or a local figure reference |
| `quizzes/<id>.json` | chapter, 3–5 questions with q, options, answer index and quote. Book II Zoom out and both Sources chapters allow two questions |
| `glossary.json` | terms with term, definition, book, chapter and optional emphasis and context |
| `golden-rules.json` | rules with n, neutral topic title, sourceTitle and text |

Retain every source sentence, number, rule, list item, cell and diagram label. Only whitespace may change. Use only the same chapter for study material. All new instructions, help and feedback follow ASD-STE100 style.

## Build

The Python canvas importer converts the selected sections and generates narrow views. The Node build checks source fragments and generates a clean `dist-pages/` with the routes above, `404.html`, `search-index.json`, `assets/`, `vendor/` and an empty `.nojekyll`. Preview this folder under a static server for the three.js cover. Local file previews use the poster and a classic-script search index. No package installation or network access is needed to build.
