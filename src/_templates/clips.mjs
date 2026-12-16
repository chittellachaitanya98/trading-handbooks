import { escape as e } from '../tools/chapter.mjs';

function duration(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function clipPlate({ id, title, duration_s, transcript }) {
  const path = '../../../assets/clips/' + id;
  const player = poster => `<video controls playsinline preload="none" width="1280" height="720" ${poster}="${path}.poster.webp" aria-label="${e(title)}">
      <source src="${path}.mp4" type="video/mp4">
      <track kind="captions" srclang="en" label="English" src="${path}.vtt">
      <a href="${path}.mp4">Open the video (MP4)</a>
    </video>`;
  const scenes = transcript.map(scene =>
    `<li>${scene.map(line => `<p>${e(line)}</p>`).join('')}</li>`).join('\n');
  return `<figure class="plate clip" id="clip-${id}">
    ${player('data-poster')}
    <noscript>${player('poster')}</noscript>
    <img class="clip-print" src="${path}.poster.jpg" width="1280" height="720" alt="">
    <figcaption><span class="fig-no">Clip</span> · ${e(title)} · <time datetime="PT${duration_s}S">${duration(duration_s)}</time>
      <details><summary>Transcript</summary><ol>${scenes}</ol></details>
    </figcaption>
  </figure>`;
}

export function clipList(clips, chapters) {
  const rows = clips.map(({ id, chapter, title, duration_s }) => {
    const target = chapters.find(c => c.id === chapter);
    return `<li><a href="../${target.href}#clip-${id}">
      <img src="../assets/clips/${id}.poster.webp" width="1280" height="720" loading="lazy" alt="">
      <span>${e(title)}</span><time datetime="PT${duration_s}S">${duration(duration_s)}</time>
    </a></li>`;
  }).join('\n');
  return `<section class="clip-list" aria-labelledby="clips"><h2 id="clips">Clips</h2><ol>${rows}</ol></section>`;
}
