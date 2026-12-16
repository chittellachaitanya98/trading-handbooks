import { mkdir, readFile, writeFile } from "node:fs/promises";
import { captionCues, fps } from "../src/kit/timing.mjs";

const root = new URL("../", import.meta.url);
const { clips } = JSON.parse(
  await readFile(new URL("storyboard.json", root), "utf8"),
);
const out = new URL("out/", root);
await mkdir(out, { recursive: true });
const time = (frame) =>
  new Date(Math.round((frame * 1000) / fps)).toISOString().slice(11, 23);
const escape = (str) =>
  str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
for (const { id, scenes } of clips) {
  const cues = scenes
    .flatMap(captionCues)
    .map(
      ({ start, end, text }) =>
        `${time(start)} --> ${time(end)}\n${escape(text)}`,
    );
  const items = scenes.map(
    ({ text, caption }) =>
      `  <li>\n${[...text, caption].map((line) => `    <p style="white-space: pre-wrap">${escape(line)}</p>`).join("\n")}\n  </li>`,
  );
  await writeFile(
    new URL(`${id}.vtt`, out),
    `WEBVTT\n\n${cues.join("\n\n")}\n`,
  );
  await writeFile(
    new URL(`${id}.transcript.html`, out),
    `<ol>\n${items.join("\n")}\n</ol>\n`,
  );
}
