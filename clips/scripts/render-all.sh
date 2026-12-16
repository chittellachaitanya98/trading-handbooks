#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export npm_config_offline=true
mkdir -p out/frames
node scripts/make-vtt.mjs
browser=--browser-executable=/usr/bin/google-chrome
manifest=$(node --input-type=module <<'NODE'
import storyboard from "./storyboard.json" with {type:"json"};
import ids from "./src/compositions.json" with {type:"json"};
import {fps} from "./src/kit/timing.mjs";
for (const {id, poster, scenes} of storyboard.clips) {
  if (!ids[id]) throw new Error(id);
  console.log(["clip", id, ids[id], poster*fps].join("\t"));
  for (const {s,e,name} of scenes)
    console.log(["frame",id,name,(s+e)/2].join("\t"));
}
NODE
)
while IFS=$'\t' read -r kind id name at <&3; do
  base="out/$id"
  if [[ $kind == clip ]]; then
    npx remotion render "$name" "$base.raw.mp4" "$browser" --codec=h264 --crf=26 --muted
    ffmpeg -y -i "$base.raw.mp4" -an -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart "$base.mp4"
    npx remotion still "$name" "$base.poster.png" --frame="$at" "$browser"
    ffmpeg -y -i "$base.poster.png" -frames:v 1 -c:v libwebp -quality 80 "$base.poster.webp"
    ffmpeg -y -i "$base.poster.png" -frames:v 1 -q:v 4 -update 1 "$base.poster.jpg"
  else
    ffmpeg -y -ss "$at" -i "$base.mp4" -frames:v 1 -update 1 "out/frames/$id-$name.png"
  fi
done 3<<< "$manifest"
