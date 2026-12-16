import type { CSSProperties, FC, PropsWithChildren } from "react";
import { AbsoluteFill, Series, useCurrentFrame } from "remotion";
import storyboard from "../../storyboard.json";
import chart from "../../public/data/chart-data.json";
import { captionCues, captionWidth, fps } from "./timing.mjs";
import {
  blue,
  box,
  clamp,
  enter,
  headline,
  ink,
  label,
  line,
  paper,
  pop,
  serif,
  white,
} from "./theme";
export * from "./theme";

type Clip = (typeof storyboard.clips)[number];
type Scene = Clip["scenes"][number];
export type Shot = FC<Pick<Scene, "text">>;
type Styled = PropsWithChildren<{ style?: CSSProperties }>;

export const Card = ({ children, style }: Styled) => (
  <div
    style={{
      ...box(0, 0, 1152, 480),
      boxSizing: "border-box",
      background: white,
      borderRadius: 28,
      boxShadow: "0 8px 24px #14213D0B, 0 2px 4px #14213D06",
      ...style,
    }}
  >
    {children}
  </div>
);
export const Label = ({ children, style }: Styled) => (
  <div style={{ ...label, ...style }}>{children}</div>
);
export const Heading = ({ children, style }: Styled) => (
  <div style={{ ...headline, ...style }}>{children}</div>
);

export const Caption = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame() + scene.s * fps;
  const cue = captionCues(scene).find((c) => frame >= c.start && frame < c.end);
  if (!cue) return null;
  return (
    <Card
      style={{ top: 500, height: 92, display: "grid", placeItems: "center" }}
    >
      <div
        style={{
          width: captionWidth,
          fontSize: cue.size,
          lineHeight: "34px",
          paddingTop: 4,
          fontKerning: "none",
          fontVariantLigatures: "none",
          textAlign: "center",
          textWrap: "balance",
        }}
      >
        {cue.text}
      </div>
    </Card>
  );
};

export function makeClip(id: string, shots: Shot[]) {
  const clip = storyboard.clips.find((c) => c.id === id);
  if (!clip || clip.scenes.length !== shots.length)
    throw new Error(`Missing scene in ${id}`);
  const { scenes, duration } = clip;
  const component = () => (
    <AbsoluteFill
      style={{
        background: paper,
        color: ink,
        fontFamily: serif,
        fontOpticalSizing: "none",
        whiteSpace: "pre-wrap",
      }}
    >
      <Series>
        {scenes.map((scene, i) => {
          const Component = shots[i];
          if (
            scene.s !== (scenes[i - 1]?.e ?? 0) ||
            scene.e !== (scenes[i + 1]?.s ?? duration)
          )
            throw new Error(scene.name);
          return (
            <Series.Sequence
              name={scene.name}
              key={scene.name}
              durationInFrames={(scene.e - scene.s) * fps}
            >
              <div style={box(64, 64, 1152, 480)}>
                <Component text={scene.text} />
                <Caption scene={scene} />
              </div>
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
  return { component, durationInFrames: duration * fps };
}

// Highlight a range of whole words without rewriting any of the copy.
export const Title = ({
  text,
  size,
  accent,
  children,
}: PropsWithChildren<{
  text: string;
  size: number;
  accent: [number, number];
}>) => {
  const f = useCurrentFrame();
  const words = [...text.matchAll(/\S+/g)];
  const start = words[accent[0]].index,
    end = words[accent[1]]?.index ?? text.length;
  return (
    <Card>
      <div
        style={{
          ...box(48, 0, 642, 480),
          display: "flex",
          alignItems: "center",
        }}
      >
        <Heading
          style={{
            fontSize: size,
            opacity: 0.5 + 0.5 * clamp(pop(f)),
            transform: `translateY(${(1 - pop(f)) * 18}px)`,
          }}
        >
          {text.slice(0, start)}
          <span style={{ color: blue }}>{text.slice(start, end)}</span>
          {text.slice(end)}
        </Heading>
      </div>
      <svg
        style={{ ...box(716, 40, 400, 400), ...enter(f, 4) }}
        viewBox="0 0 400 400"
      >
        <Grid width={400} height={400} step={50} />
        {children}
      </svg>
    </Card>
  );
};

export const Grid = ({
  width,
  height,
  step = 80,
}: {
  width: number;
  height: number;
  step?: number;
}) => (
  <g stroke={line} opacity={0.47}>
    {Array.from({ length: Math.floor(width / step) }, (_, i) => (
      <path key={i} d={`M${step * (i + 0.5)} 0v${height}`} />
    ))}
    {Array.from({ length: Math.floor(height / step) }, (_, i) => (
      <path key={i} d={`M0 ${step * (i + 0.5)}h${width}`} />
    ))}
  </g>
);

export type Bar = [
  time: string,
  open: number,
  high: number,
  low: number,
  close: number,
];
export const candles = chart.candles as Bar[];
export const Candle = ({
  x,
  width,
  bar,
  y,
  progress = 1,
  wick = 2.5,
}: {
  x: number;
  width: number;
  bar: Bar;
  y: (price: number) => number;
  progress?: number;
  wick?: number;
}) => {
  const [, o, h, l, c] = bar;
  const color = c >= o ? blue : ink;
  return (
    <g
      fill={color}
      opacity={clamp(progress * 3)}
      transform={`translate(${x} ${y(o)}) scale(1 ${clamp(progress)})`}
    >
      <path
        stroke={color}
        strokeWidth={wick}
        d={`M0 ${y(h) - y(o)}V${y(l) - y(o)}`}
      />
      <rect
        x={-width / 2}
        y={Math.min(y(c) - y(o), 0)}
        width={width}
        height={Math.max(1, Math.abs(y(c) - y(o)))}
        rx={Math.min(width / 12, 4)}
      />
    </g>
  );
};

export const Pin = ({
  x,
  y,
  p = 1,
  color = blue,
  r = 9,
}: {
  x: number;
  y: number;
  p?: number;
  color?: string;
  r?: number;
}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} fill={color}>
    <circle r={r * 2.2} opacity={0.14} />
    <circle r={r} stroke={white} strokeWidth={3} />
  </g>
);
