import { useCurrentFrame } from "remotion";
import {
  Candle,
  Card,
  Grid,
  Heading,
  Label,
  Title,
  blue,
  box,
  candles,
  clamp,
  enter,
  ink,
  line,
  makeClip,
  pop,
  ramp,
  white,
  type Shot,
} from "../../kit";

const run = candles.slice(142, 150);
const floor = run[4][3];
const y = (p: number) => 36 + (47290 - p) * 0.414;
const x = (i: number) => 84 + i * 112;
const Opening: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Title text={text[0]} size={68} accent={[0, 2]}>
      <path
        d={`M12 ${y(floor)}H388`}
        stroke={blue}
        strokeWidth={4}
        strokeDasharray="10 6"
      />
      {run.slice(2).map((bar, i) => (
        <Candle
          key={i}
          x={45 + i * 62}
          bar={bar}
          width={36}
          wick={4}
          y={y}
          progress={pop(f, 10 + i * 10)}
        />
      ))}
    </Title>
  );
};

const Chart = ({ text, stage }: { text: string[]; stage: number }) => {
  const f = useCurrentFrame();
  const support = y(floor);
  const heading = stage ? 0 : 2;
  const sweep = stage === 1 ? clamp(pop(f, 38, 20)) : 1;
  const last = stage === 0 ? 5 : stage === 1 ? 6 : stage === 2 ? 7 : 8;
  return (
    <>
      <div
        style={{ display: "flex", alignItems: "center", gap: 24, ...enter(f) }}
      >
        <Label
          style={{
            background: blue,
            color: white,
            width: 64,
            height: 64,
            borderRadius: "50%",
            textAlign: "center",
            lineHeight: "64px",
            fontSize: 36,
          }}
        >
          {text[heading]}
        </Label>
        <Heading>{text[heading + 1]}</Heading>
      </div>
      <Card style={{ top: 82, height: 398 }}>
        <svg width={1152} height={398}>
          <g transform="translate(25 9)">
            <Grid width={1100} height={380} step={112} />
          </g>
          <path d={`M32 ${support}H1120`} stroke={blue} strokeWidth={4} />
          {stage < 2 &&
            Array.from({ length: 21 }, (_, i) => {
              const col = (i % 7) - 3,
                row = Math.floor(i / 7);
              const hit = 48 + Math.abs(col) * 3 + row * 2;
              const scale =
                stage === 0
                  ? pop(f, 12 + i * 2)
                  : 1 + 0.9 * ramp(f, hit, 5) - 1.9 * ramp(f, hit + 5, 16);
              return (
                <circle
                  key={i}
                  cx={x(5) + col * 30}
                  cy={support + 17 + row * 22}
                  r={Math.max(0, scale * 7)}
                  fill={blue}
                  opacity={stage === 1 ? 1 - ramp(f, hit + 5, 16) : 1}
                />
              );
            })}
          {run.slice(0, last).map((bar, i) => {
            const p =
              stage === 0
                ? pop(f, 43 + i * 19)
                : stage === 1 && i === 5
                  ? sweep
                  : stage === 2 && i === 6
                    ? pop(f, 22)
                    : stage === 3 && i === 7
                      ? pop(f, 33)
                      : 1;
            return (
              <Candle
                key={i}
                bar={bar}
                y={y}
                x={x(i)}
                width={55}
                progress={p}
                wick={4}
              />
            );
          })}
          {stage === 1 && (
            <circle
              cx={x(5)}
              cy={y(run[5][3])}
              r={12 + ramp(f, 48, 54) * 68}
              stroke={blue}
              strokeWidth={4}
              opacity={ramp(f, 46, 6) * (1 - ramp(f, 52, 50))}
              fill="none"
            />
          )}
          {stage === 3 && (
            <g
              fill="none"
              stroke={blue}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M688 353 Q863 278 987 55"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - ramp(f, 38, 50)}
              />
              <path d="M946 69L987 55L995 98" opacity={ramp(f, 84, 8)} />
            </g>
          )}
        </svg>
        {stage === 0 && (
          <>
            <Label
              style={{
                ...box(886, support - 50),
                fontSize: 32,
                color: blue,
                ...enter(f, 2),
              }}
            >
              {text[0]}
            </Label>
            <Label
              style={{
                ...box(886, support + 23),
                fontSize: 32,
                ...enter(f, 22),
              }}
            >
              {text[1]}
            </Label>
            <div
              style={{
                ...box(766, support + 40, 100, 2),
                background: line,
                ...enter(f, 22),
              }}
            />
          </>
        )}
      </Card>
    </>
  );
};
const Cluster: Shot = (props) => <Chart {...props} stage={0} />;
const Sweep: Shot = (props) => <Chart {...props} stage={1} />;
const Reclaim: Shot = (props) => <Chart {...props} stage={2} />;
const Rally: Shot = (props) => <Chart {...props} stage={3} />;
const Breakdown: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const breakdown = candles.slice(271, 278);
  const price = (p: number) => 30 + (45380 - p) * 0.3;
  return (
    <>
      <Heading style={enter(f)}>{text[0]}</Heading>
      <Card style={{ top: 82, height: 398 }}>
        <svg width={655} height={398}>
          <g transform="translate(24 20)">
            <Grid width={600} height={360} />
          </g>
          <path
            d={`M24 ${price(breakdown[2][3])}H630`}
            stroke={blue}
            strokeWidth={4}
          />
          {breakdown.map((bar, i) => (
            <Candle
              key={i}
              x={75 + i * 83}
              y={price}
              width={44}
              wick={4}
              bar={bar}
              progress={i < 3 ? 1 : pop(f, [16, 70, 125, 150][i - 3])}
            />
          ))}
        </svg>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              ...box(670, 40 + 110 * i, 464, 92),
              display: "flex",
              alignItems: "center",
              gap: 18,
              ...enter(f, [16, 70, 125][i]),
            }}
          >
            <Label style={{ fontSize: 34, color: blue }}>
              {text[1 + 2 * i]}
            </Label>
            <Heading style={{ fontSize: 34, color: ink }}>
              {text[2 + 2 * i]}
            </Heading>
          </div>
        ))}
      </Card>
    </>
  );
};
export default makeClip("liquidity-sweeps", [
  Opening,
  Cluster,
  Sweep,
  Reclaim,
  Rally,
  Breakdown,
]);
