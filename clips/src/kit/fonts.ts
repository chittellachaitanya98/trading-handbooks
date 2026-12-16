import { loadFont } from "@remotion/fonts";
import {
  staticFile,
  delayRender,
  continueRender,
  cancelRender,
} from "remotion";
import { display, mono, serif } from "./theme";

const fonts = [
  [display, "BricolageGrotesque-normal-400_800", "400 800"],
  [serif, "Newsreader-normal-300_700", "300 700"],
  [mono, "IBMPlexMono-normal-400", "400"],
  [mono, "IBMPlexMono-normal-500", "500"],
];
if (typeof document !== "undefined") {
  const handle = delayRender("Local typefaces");
  Promise.all(
    fonts.map(([family, file, weight]) =>
      loadFont({
        family,
        weight,
        url: staticFile(`fonts/${file}.woff2`),
      }),
    ),
  )
    .then(() => continueRender(handle))
    .catch(cancelRender);
}
