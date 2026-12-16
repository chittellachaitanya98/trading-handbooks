import { useCurrentFrame } from "remotion";
import {
  Candle,
  Card,
  Grid,
  Heading,
  Label,
  Pin,
  Title,
  blue,
  box,
  candles,
  clamp,
  enter,
  ink,
  label,
  line,
  makeClip,
  muted,
  pop,
  ramp,
  type Shot,
} from "../../kit";

const day = "2026-12-15 ";
const bars = candles.filter(([t]) => t >= day + "11:00" && t <= day + "23:45");
if (
  bars.length !== 52 ||
  bars.some(
    ([t], i) =>
      t !==
      day + Math.floor(11 + i / 4) + ":" + ["00", "15", "30", "45"][i % 4],
  )
)
  throw new Error("Expected 52 consecutive quarter-hour candles");
function anchor(time: string, field: 2 | 3, expected: number) {
  const index = bars.findIndex(([t]) => t === day + time);
  if (bars[index]?.[field] !== expected)
    throw new Error(`Unexpected candle at ${time}, expected ${expected}`);
  return { index, price: bars[index][field] };
}
const high = anchor("13:00", 2, 45850);
const low = anchor("19:00", 3, 44100);
const rejection = anchor("23:00", 2, 45222);
const x = (index: number) => 40 + 15 * index;
const y = (v: number) => 30 + ((46000 - v) * 420) / (46000 - 43950);
const levels = [44513, 44769, 44975, 45182, 45238, 45476];
const top = y(levels[4]),
  bottom = y(levels[3]);
const peakX = x(rejection.index),
  peakY = y(rejection.price);

const Opening: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Title text={text[0]} size={65} accent={[0, 1]}>
      <g transform="translate(0 2) scale(0.474 0.82)">
        <rect
          x={16}
          width={810}
          y={top}
          height={bottom - top}
          fill={blue}
          opacity={0.3}
        />
        {bars.map((bar, i) => (
          <Candle
            key={i}
            x={x(i)}
            y={y}
            width={11}
            wick={4}
            bar={bar}
            progress={pop(f, 5 + i * 1.6)}
          />
        ))}
        <Pin x={peakX} y={peakY} p={pop(f, 92)} r={14} />
      </g>
    </Title>
  );
};

// Reach the rejection before the poster frame, then slow down for the turn.
const replayAt = (index: number) =>
  index <= rejection.index
    ? 12 + (index - low.index - 1) * 9
    : 180 + (index - rejection.index) * 28;

const Plot = ({
  phase = "draw",
}: {
  phase?: "draw" | "replay" | "complete";
}) => {
  const f = useCurrentFrame();
  return (
    <>
      <g transform="translate(22 16)">
        <Grid width={808} height={448} />
      </g>
      {bars.map((bar, i) => {
        const p =
          i <= low.index || phase === "complete"
            ? 1
            : phase === "replay"
              ? pop(f, replayAt(i), 19)
              : 0;
        return (
          <Candle
            key={i}
            bar={bar}
            x={x(i)}
            y={y}
            width={10}
            wick={2.4}
            progress={p}
          />
        );
      })}
    </>
  );
};

const Draw: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const drag = ramp(f, 29, 56);
  const from = x(high.index),
    to = x(low.index);
  const start = y(high.price),
    end = y(low.price);
  return (
    <Card>
      <svg width={1152} height={480}>
        {levels.map((value, i) => {
          const at = 92 + i * 31;
          const sy = y(value),
            ly = 355 - i * 49;
          const p = clamp(pop(f, at, 20));
          const color = i === 3 || i === 4 ? blue : muted;
          return (
            <g key={value} opacity={p}>
              <path
                d={`M24 ${sy}H${24 + 800 * p}`}
                stroke={color}
                strokeWidth={2}
                opacity={0.66}
              />
              <g opacity={clamp(pop(f, at + 10))}>
                <path
                  d={`M824 ${sy}L864 ${ly}H879`}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                />
                <text
                  x={889}
                  y={ly + 9}
                  fill={color}
                  style={{ ...label, fontSize: 27 }}
                >
                  {text[2 + i]}
                </text>
              </g>
            </g>
          );
        })}
        <Plot />
        <path
          d={`M${from} ${start}L${from + (to - from) * drag} ${start + (end - start) * drag}`}
          stroke={blue}
          strokeDasharray="9 7"
          strokeWidth={3}
        />
        <Pin x={from} y={start} p={pop(f, 3)} />
        <Pin
          x={from + (to - from) * drag}
          y={start + (end - start) * drag}
          p={pop(f, 29)}
        />
      </svg>
      <Label
        style={{
          ...box(193, start - 28),
          fontSize: 32,
          color: ink,
          ...enter(f, 4),
        }}
      >
        {text[0]}
      </Label>
      <Label style={{ ...box(555, end - 17), fontSize: 32, ...enter(f, 85) }}>
        {text[1]}
      </Label>
    </Card>
  );
};

const Rejection: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const glow = 0.2 + 0.09 * Math.sin(f / 15);
  return (
    <Card>
      <svg width={1152} height={480}>
        {levels.map((v, i) => (
          <path
            key={v}
            d={`M24 ${y(v)}H1128`}
            stroke={i === 3 || i === 4 ? blue : line}
            strokeWidth={2}
          />
        ))}
        <rect
          x={24}
          width={1104}
          y={top}
          height={bottom - top}
          fill={blue}
          opacity={glow}
        />
        <Plot phase="replay" />
        <path
          d={`M1044 93V${top}`}
          stroke={blue}
          strokeWidth={3}
          opacity={clamp(pop(f, 6))}
        />
        <Pin x={peakX} y={peakY} p={pop(f, 157)} />
        <path
          d={`M${peakX} ${peakY}l35 -43h24`}
          stroke={blue}
          strokeWidth={3}
          fill="none"
          opacity={clamp(pop(f, 157))}
        />
      </svg>
      <Label
        style={{
          ...box(457, 43, 650),
          color: blue,
          textAlign: "right",
          fontSize: 34,
          ...enter(f),
        }}
      >
        {text[0]}
      </Label>
      <Label
        style={{
          ...box(832, 127),
          fontSize: 36,
          color: blue,
          ...enter(f, 159),
        }}
      >
        {text[1]}
      </Label>
    </Card>
  );
};

// The 07:30 high is outside both axes. Keep it off the candlestick chart.
// A separate swing diagram uses the actual elapsed intervals and price deltas.
const swings = [
  ["07:30", 2],
  ["10:15", 3],
  ["13:00", 2],
  ["19:00", 3],
  ["23:00", 2],
] as const;
const first = candles.findIndex(([t]) => t === day + "07:30");
const turns = swings.map(([time, field]) => {
  const index = candles.findIndex(([t]) => t === day + time);
  return {
    x: 38 + (index - first) * 5,
    y: 66 + (46150 - candles[index][field]) * 0.129,
  };
});
if (candles[first][2] !== 46150) throw new Error("Unexpected morning high");

const LowerHighs: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const peaks = turns.filter((_, i) => i % 2 === 0);
  const points = (arr: typeof turns) =>
    arr.map((p) => [p.x, p.y].join(",")).join(" ");
  return (
    <>
      <Heading style={{ ...enter(f), textAlign: "center" }}>{text[0]}</Heading>
      <Card style={{ ...box(0, 82, 748, 398) }}>
        <svg width={748} height={398} viewBox="0 0 848 480">
          <Plot phase="complete" />
          {[high, rejection].map((p, i) => (
            <Pin
              key={i}
              x={x(p.index)}
              y={y(p.price)}
              p={pop(f, 64 + i * 73)}
            />
          ))}
        </svg>
      </Card>
      <Card style={{ ...box(768, 82, 384, 398) }}>
        <svg width={384} height={398}>
          <polyline
            points={points(turns)}
            fill="none"
            stroke={ink}
            strokeLinejoin="round"
            strokeWidth={5}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - ramp(f, 12, 127)}
          />
          {peaks.slice(1).map((point, i) => {
            const a = peaks[i],
              p = ramp(f, 30 + i * 73, 42);
            return (
              <path
                key={i}
                d={`M${a.x} ${a.y}L${a.x + (point.x - a.x) * p} ${a.y + (point.y - a.y) * p}`}
                stroke={blue}
                strokeWidth={4}
                strokeDasharray="10 7"
              />
            );
          })}
          {peaks.map((point, i) => (
            <Pin key={i} {...point} p={pop(f, [8, 64, 137][i])} />
          ))}
        </svg>
      </Card>
    </>
  );
};
export default makeClip("fib-golden-pocket", [
  Opening,
  Draw,
  Rejection,
  LowerHighs,
]);
