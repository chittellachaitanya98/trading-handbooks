# Explainer clips (Remotion source)

Six silent explainer clips for the site. Every on-screen string comes from `storyboard.json`, which is copied verbatim from the chapters.

Rebuild:

```sh
npm ci
mkdir -p public/fonts && cp ../src/assets/fonts-src/*.woff2 public/fonts/
./scripts/render-all.sh      # writes out/<id>.mp4, posters, .vtt captions, check frames
```

Copy `out/<id>.mp4`, `.poster.webp`, `.poster.jpg` and `.vtt` to `src/assets/clips/`, then rebuild the site.
