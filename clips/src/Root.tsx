import { Composition } from "remotion";
import "./kit/fonts";
import { fps } from "./kit/timing.mjs";
import ids from "./compositions.json";
import candlesticks from "./clips/candlesticks";
import sweeps from "./clips/liquidity-sweeps";
import why from "./clips/why-1-5b";
import heatmap from "./clips/liquidation-heatmap";
import breakeven from "./clips/rr-breakeven";
import fib from "./clips/fib-golden-pocket";

const clips = {
  candlesticks,
  "liquidity-sweeps": sweeps,
  "why-1-5b": why,
  "liquidation-heatmap": heatmap,
  "rr-breakeven": breakeven,
  "fib-golden-pocket": fib,
};
export const RemotionRoot = () => (
  <>
    {(Object.keys(clips) as (keyof typeof clips)[]).map((key) => (
      <Composition
        key={key}
        id={ids[key]}
        {...clips[key]}
        fps={fps}
        width={1280}
        height={720}
      />
    ))}
  </>
);
