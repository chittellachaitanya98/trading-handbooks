import { useCurrentFrame } from "remotion";
import {
  Card,
  Heading,
  Label,
  Title,
  blue,
  body,
  box,
  clamp,
  dark,
  enter,
  ink,
  label,
  makeClip,
  muted,
  pop,
  ramp,
  white,
  yellow,
  type Shot,
} from "../../kit";

// Values above price are positive. Annotation leaders spread the text out
// independently of the 20 px per percentage point scale.
const offsets = [10, 4, 2, 1, 0, -1, -2, -4, -10];
const y = (percent: number) => 240 - 20 * percent;
const bright = (percent: number) => percent === 2 || percent === -4;
const Opening: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Title text={text[0]} size={78} accent={[4, 6]}>
      {offsets.map((v, i) => (
        <rect
          key={v}
          x={24}
          y={200 - v * 16 - (v === 0 ? 2 : 4)}
          height={v === 0 ? 4 : 8}
          width={352 * clamp(pop(f, 9 + i * 6))}
          fill={bright(v) ? blue : ink}
          opacity={bright(v) || v === 0 ? 1 : 0.25}
        />
      ))}
      <path
        d="M28 194L95 210L118 202L167 244L197 236L243 271L265 252L300 261L364 168"
        fill="none"
        stroke={ink}
        strokeWidth={7}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - ramp(f, 65, 76)}
      />
    </Title>
  );
};

const Panel = ({ text }: { text?: string[] }) => {
  const f = useCurrentFrame();
  const left = text ? 310 : 24;
  return (
    <Card style={{ width: 766, background: dark }}>
      <svg width={766} height={480}>
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={`M${left + ((742 - left) * i) / 11} 25V455`}
            stroke={white}
            opacity={0.08}
          />
        ))}
        {offsets.map((v, i) => {
          const at = 28 + 24 * Math.abs(i - 4);
          const p = text && v ? clamp(pop(f, at, 20)) : 1;
          const sy = 48 + 48 * i;
          const color = bright(v) ? yellow : white;
          const index = i === 4 ? 0 : i < 4 ? i + 1 : i;
          return (
            <g key={i} opacity={p}>
              {text && (
                <>
                  <text
                    x={24}
                    y={sy + 9}
                    fill={color}
                    style={{
                      ...label,
                      fontSize: 26,
                      fontWeight: v === 0 || bright(v) ? 500 : 400,
                    }}
                  >
                    {text[index]}
                  </text>
                  <path
                    d={`M251 ${sy}H261L299 ${y(v)}H${left}`}
                    stroke={color}
                    opacity={bright(v) ? 1 : 0.56}
                    strokeWidth={2}
                    fill="none"
                  />
                </>
              )}
              {v === 0 ? (
                <path
                  d={`M${left} 240H742`}
                  stroke={white}
                  strokeDasharray="9 6"
                  strokeWidth={2.5}
                />
              ) : (
                <g
                  transform={`translate(${left} ${y(v)})`}
                  fill={bright(v) ? yellow : muted}
                >
                  {bright(v) &&
                    [30, 22, 14].map((h) => (
                      <rect
                        key={h}
                        y={-h / 2}
                        width={742 - left}
                        height={h}
                        opacity={0.08}
                      />
                    ))}
                  <rect
                    width={742 - left}
                    height={8}
                    y={-4}
                    opacity={bright(v) ? 0.8 : 0.47}
                  />
                  {Array.from({ length: 24 }, (_, j) => (
                    <rect
                      key={j}
                      x={(j * (742 - left)) / 24}
                      width={(742 - left) / 24 + 0.2}
                      y={-4}
                      height={8}
                      opacity={0.15 + ((j * 11 + i * 3) % 13) * 0.055}
                    />
                  ))}
                </g>
              )}
            </g>
          );
        })}
        {!text && <Trace />}
      </svg>
    </Card>
  );
};

const Bands: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Panel text={text} />
      <Card style={{ left: 786, width: 366 }}>
        <Label
          style={{
            ...box(26, 218, 314),
            color: blue,
            textAlign: "center",
            lineHeight: "44px",
            fontSize: 28,
          }}
        >
          {text[11]}
        </Label>
        {[0, 1].map((i) => (
          <div
            key={i}
            style={{
              ...box(28, 14 + i * 258, 310, 194),
              ...body,
              fontSize: 34,
              display: "flex",
              alignItems: "center",
              ...enter(f, 150 + i * 85),
            }}
          >
            <div>{text[9 + i]}</div>
          </div>
        ))}
      </Card>
    </>
  );
};

const stages = [0, 101, 245];
const marks = [89, 62, 131];
const points = [
  [289, y(-4)],
  [426, y(-6.8)],
  [702, y(2)],
];
const Trace = () => {
  const f = useCurrentFrame();
  const paths = [
    "M32 240L72 224L105 253L146 250L170 277L196 267L234 301L253 293L289 320",
    "M289 320L328 295L369 311L396 301L426 376L443 310",
    "M443 310L478 279L510 291L543 263L566 271L609 227L647 245L702 200",
  ];
  return (
    <g
      fill="none"
      stroke={white}
      strokeWidth={5}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - ramp(f, stages[i] + 12, [78, 62, 120][i])}
        />
      ))}
    </g>
  );
};
const Path: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Panel />
      {points.map(([x, py], i) => {
        const cy = py + (i === 1 ? 46 : -54);
        const at = stages[i];
        return (
          <div key={i}>
            <div
              style={{
                ...box(x - 1, Math.min(py, cy), 3, Math.abs(py - cy)),
                background: white,
                opacity: clamp(pop(f, at + marks[i])),
              }}
            />
            <Label
              style={{
                ...box(x - 24, cy - 24, 48, 48),
                borderRadius: 24,
                background: white,
                color: ink,
                textAlign: "center",
                lineHeight: "48px",
                fontSize: 32,
                ...enter(f, at + marks[i]),
              }}
            >
              {text[i]}
            </Label>
            <Card
              style={{
                ...box(786, i * 166, 366, 148),
                padding: "0 18px",
                display: "flex",
                alignItems: "center",
                ...body,
                fontSize: 32,
                lineHeight: 1.08,
                ...enter(f, at + 2),
              }}
            >
              <div style={{ color: f >= (stages[i + 1] ?? 480) ? muted : ink }}>
                {text[i + 3]}
              </div>
            </Card>
          </div>
        );
      })}
    </>
  );
};
const Rule: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Card>
      <svg width={294} height={480} style={{ ...box(12, 0), ...enter(f, 14) }}>
        <g
          transform="translate(130 238) rotate(24) scale(0.88)"
          fill="none"
          strokeWidth={54}
        >
          <path d="M-72 -55V34A72 72 0 0 0 72 34V-55" stroke={blue} />
          <path d="M-72 -62V-105M72 -62V-105" stroke={ink} />
          <path
            d="M-73 -128V-162M-104 -121L-129 -148M73 -128V-162M104 -121L129 -148"
            stroke={blue}
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>
      </svg>
      <div
        style={{
          ...box(315, 0, 800, 480),
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 32,
        }}
      >
        <Heading style={enter(f)}>{text[0]}</Heading>
        <div style={{ ...body, color: blue, fontSize: 39, ...enter(f, 106) }}>
          {text[1]}
        </div>
      </div>
    </Card>
  );
};
export default makeClip("liquidation-heatmap", [Opening, Bands, Path, Rule]);
