import { useCurrentFrame } from "remotion";
import {
  Card,
  Grid,
  Heading,
  Label,
  Title,
  blue,
  box,
  clamp,
  enter,
  ink,
  line,
  makeClip,
  pop,
  body,
  type Shot,
} from "../../kit";

// The two teaching examples use the exact prices written in the storyboard.
const Example = ({
  x,
  bear = false,
  frame = 200,
}: {
  x: number;
  bear?: boolean;
  frame?: number;
}) => {
  const open = bear ? 186 : 180,
    close = bear ? 180 : 186;
  const y = (value: number) => 49 + (188 - value) * 30;
  const color = bear ? ink : blue;
  const grow = (value: number, at: number) =>
    y(open) + (y(value) - y(open)) * clamp(pop(frame, at, 19));
  const edge = grow(close, 78);
  return (
    <g
      stroke={color}
      strokeWidth={8}
      strokeLinecap="butt"
      opacity={clamp(pop(frame, 3))}
    >
      <path d={`M${x} ${grow(188, 27)}V${grow(178, 52)}`} />
      <path d={`M${x - 61} ${y(open)}h122`} strokeWidth={4} />
      <rect
        stroke="none"
        fill={color}
        x={x - 63}
        width={126}
        y={Math.min(y(open), edge)}
        height={Math.abs(y(open) - edge)}
        rx={6}
      />
    </g>
  );
};
const Opening: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Title text={text[0]} size={79} accent={[3, 6]}>
      <g transform="translate(0 1)">
        <Example x={115} frame={f * 2} />
        <Example x={285} bear frame={(f - 14) * 2} />
      </g>
    </Title>
  );
};
const Formation = ({
  text,
  bear = false,
}: {
  text: string[];
  bear?: boolean;
}) => {
  const f = useCurrentFrame();
  const x = bear ? 630 : 495;
  const levels = [bear ? 109 : 289, 49, 349, bear ? 289 : 109];
  return (
    <>
      <Heading style={enter(f)}>{text[0]}</Heading>
      <Card style={{ top: 82, height: 398 }}>
        <svg width={1152} height={398}>
          {levels.map((y) => (
            <path
              key={y}
              d={`M48 ${y}H1104`}
              stroke={line}
              strokeDasharray="5 9"
            />
          ))}
          {bear && <Example x={495 - 117 * pop(f)} />}
          <Example x={x} bear={bear} frame={f} />
          {levels.map((y, i) => {
            const right = i === 0 || i === 3;
            const start = right ? x + 62 : x;
            const end = right ? 864 : 276;
            return (
              <path
                key={y}
                d={`M${start} ${y}H${start + (end - start) * pop(f, 3 + i * 25)}`}
                stroke={right && !bear ? blue : ink}
                strokeWidth={3}
              />
            );
          })}
        </svg>
        {levels.map((y, i) => {
          const right = i === 0 || i === 3;
          return (
            <Label
              key={y}
              style={{
                ...box(right ? 875 : 44, y - 22, 211, 44),
                background: "white",
                fontSize: 34,
                textAlign: right ? "left" : "right",
                color: right && !bear ? blue : ink,
                ...enter(f, 4 + i * 25),
              }}
            >
              {text[i + 1]}
            </Label>
          );
        })}
      </Card>
    </>
  );
};
const Bullish: Shot = (props) => <Formation {...props} />;
const Bearish: Shot = (props) => <Formation {...props} bear />;
const Anatomy: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Card>
      <svg width={1152} height={480}>
        <g transform="translate(24 41)">
          <Grid width={408} height={398} />
          <Example x={116} />
          <Example x={312} bear />
        </g>
        {[240, 120, 360].map((y, i) => {
          const x = i === 0 ? 399 : 336;
          const end = [240, 86, 394][i];
          return (
            <g key={y} opacity={clamp(pop(f, 5 + 72 * i))}>
              <path
                d={`M${x} ${y}H452L494 ${end}H536`}
                stroke={blue}
                strokeWidth={3}
                fill="none"
              />
              <circle
                cx={x}
                cy={y}
                r={7}
                fill={blue}
                stroke="white"
                strokeWidth={2}
              />
            </g>
          );
        })}
      </svg>
      {text.map((t, i) => {
        const end = t.indexOf(":") + 1;
        return (
          <div
            key={i}
            style={{
              ...body,
              ...box(556, [240, 86, 394][i] - 65, 562, 130),
              display: "flex",
              alignItems: "center",
              ...enter(f, 8 + 72 * i),
            }}
          >
            <div>
              <strong style={{ color: blue }}>{t.slice(0, end)}</strong>
              {t.slice(end)}
            </div>
          </div>
        );
      })}
    </Card>
  );
};
export default makeClip("candlesticks", [Opening, Bullish, Bearish, Anatomy]);
