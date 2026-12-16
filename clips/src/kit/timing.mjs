export const fps = 30;
export const captionWidth = 1096;

// Newsreader Regular advances in thousandths of an em (ASCII 32..126).
// The strip uses default optical size with kerning and ligatures off so
// the browser and the offline VTT writer can use the same measurements.
const advances = [
  222, 258, 341, 550, 550, 762, 695, 190, 271, 271, 430, 500, 230, 342, 220,
  392, 550, 550, 550, 550, 550, 550, 550, 550, 550, 550, 242, 260, 500, 500,
  500, 410, 878, 688, 625, 690, 748, 618, 571, 732, 780, 323, 422, 708, 584,
  955, 750, 762, 590, 762, 620, 534, 649, 749, 668, 936, 694, 664, 622, 317,
  392, 318, 500, 410, 500, 432, 523, 414, 531, 440, 324, 475, 536, 267, 234,
  516, 256, 796, 548, 504, 540, 522, 378, 354, 322, 512, 498, 714, 482, 499,
  408, 309, 242, 309, 500,
];
function fits(text, size) {
  let lines = 1,
    width = 0;
  for (const word of text.split(" ")) {
    const length = [...word].reduce(
      (sum, c) => sum + (advances[c.charCodeAt(0) - 32] ?? 1000),
      0,
    );
    if (length * size > captionWidth * 1000) return false;
    if ((width + length) * size > captionWidth * 1000) {
      lines++;
      width = 0;
    }
    width += length + advances[0];
  }
  return lines <= 2;
}

/** @param {{caption: string, s: number, e: number}} scene */
export function captionCues({ caption, s, e }) {
  const start = s * fps,
    end = e * fps;
  for (const size of [30, 29, 28]) {
    if (fits(caption, size)) return [{ start, end, text: caption, size }];
  }
  // Split only after punctuation followed by a space, never inside a price.
  const boundaries = [...caption.matchAll(/[.!?,](?= )/g)]
    .map((m) => m.index + 1)
    .sort(
      (a, b) =>
        Math.abs(2 * a - caption.length) - Math.abs(2 * b - caption.length),
    );
  const mid = Math.floor((start + end) / 2);
  for (const cut of boundaries) {
    const first = caption.slice(0, cut),
      second = caption.slice(cut + 1);
    if (fits(first, 28) && fits(second, 28))
      return [
        { start, end: mid, text: first, size: 28 },
        { start: mid, end, text: second, size: 28 },
      ];
  }
  throw new Error(`No two-line caption break at ${s}s`);
}
