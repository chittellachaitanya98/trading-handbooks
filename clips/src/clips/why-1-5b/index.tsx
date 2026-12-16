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
  enter,
  headline,
  ink,
  line,
  makeClip,
  muted,
  pop,
  white,
  type Shot,
} from "../../kit";

const Opening: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Title text={text[0]} size={84} accent={[1, 2]}>
      <path d="M16 218H384" stroke={line} strokeWidth={2} />
      {Array.from({ length: 4 }, (_, i) => (
        <path
          key={i}
          d={`M12 ${260 + i * 33}q47 -35 94 0t94 0t94 0t94 0`}
          opacity={1 - i * 0.17}
          stroke={blue}
          strokeWidth={8}
          fill="none"
          transform={`translate(0 ${5 * Math.sin(f / 25 + i)})`}
        />
      ))}
      <g transform={`translate(200 ${182 * pop(f, 22)})`}>
        <path d="M-145 -24Q-130 18 -78 18H78Q130 18 145 -24Z" fill={ink} />
        <path
          d="M0 -136C-14 -109 -39 -86 -39 -70A39 39 0 0 0 39 -70C39 -88 14 -109 0 -136Z"
          fill={blue}
        />
      </g>
    </Title>
  );
};

const Sea: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const width = 1040;
  return (
    <Card>
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            ...headline,
            ...box(56, 40 + 156 * i, 1040),
            fontSize: 38,
            ...enter(f, i * 46),
          }}
        >
          {text[i]}
        </div>
      ))}
      <svg width={1152} height={480}>
        {[1, 1 / 5000].map((ratio, i) => (
          <rect
            key={i}
            x={56}
            y={106 + 156 * i}
            width={width * ratio * clamp(pop(f, 12 + i * 46, 20))}
            height={61}
            fill={i ? blue : ink}
          />
        ))}
        <g
          stroke={blue}
          fill="none"
          strokeWidth={3}
          opacity={clamp(pop(f, 86))}
        >
          <path d="M56 337V381H137M44 349L56 337L68 349" />
        </g>
      </svg>
      <div
        style={{ ...body, ...box(158, 364, 960), color: blue, ...enter(f, 89) }}
      >
        {text[2]}
      </div>
    </Card>
  );
};
const Zoom: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const zoom = pop(f, 0, 20);
  return (
    <Card
      style={{
        transformOrigin: "0% 60%",
        transform: `scale(${0.86 + zoom * 0.14})`,
        opacity: clamp(zoom * 2),
      }}
    >
      <Heading style={{ ...box(48, 19, 1056), fontSize: 56 }}>
        {text[0]}
      </Heading>
      <svg width={1152} height={480}>
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d={`M${51 + i * 70} 181V434`}
            stroke={line}
            strokeWidth={1.5}
            strokeDasharray="4 7"
          />
        ))}
        {[200, 1500].map((value, i) => (
          <rect
            key={i}
            x={51}
            y={199 + i * 160}
            width={value * 0.7 * clamp(pop(f, 15 + i * 37, 20))}
            height={64}
            rx={6}
            fill={i ? blue : ink}
          />
        ))}
      </svg>
      {[0, 1].map((i) => (
        <Label
          key={i}
          style={{
            ...box(51, 153 + i * 160),
            fontSize: 32,
            ...enter(f, 10 + i * 37),
          }}
        >
          {text[1 + i]}
        </Label>
      ))}
      <Heading
        style={{
          ...box(517, 204, 584),
          color: blue,
          fontSize: 48,
          textAlign: "right",
          ...enter(f, 81),
        }}
      >
        {text[3]}
      </Heading>
    </Card>
  );
};

const Cascade: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const sequence = [0, 1, 2, 3, 1, 2, 3, 1];
  const active = sequence[Math.floor(f / 60)];
  const arrows = [
    "M548 109h54m-12 -12l12 12 -12 12",
    "M884 224v32m-12 -12l12 12 12 -12",
    "M604 371h-54m12 -12l-12 12 12 12",
    "M529 270L623 210m-20 -3l20 3 -4 20",
  ];
  return (
    <>
      {[0, 4, 7, 11].map((start, i) => {
        const focus = clamp(pop(f % 60)) * Number(active === i);
        const lines = text.slice(start + 2, [4, 7, 11, text.length][i]);
        return (
          <Card
            key={start}
            style={{
              ...box(i === 0 || i === 3 ? 0 : 616, i < 2 ? 0 : 264, 536, 216),
              padding: "20px 24px",
              ...enter(f, i * 60),
              boxShadow: `inset 0 0 0 4px rgba(36,71,214,${focus}),0 8px 24px #14213D0B`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                marginBottom: 12,
              }}
            >
              <Label
                style={{
                  width: 48,
                  height: 48,
                  lineHeight: "48px",
                  fontSize: 30,
                  borderRadius: "50%",
                  textAlign: "center",
                  background: active === i ? blue : ink,
                  color: white,
                }}
              >
                {text[start]}
              </Label>
              <Heading style={{ fontSize: 35 }}>{text[start + 1]}</Heading>
            </div>
            <div
              style={{ ...body, color: muted, fontSize: 32, lineHeight: 1.12 }}
            >
              {lines.map((t, j) => (
                <div key={j}>{t}</div>
              ))}
            </div>
          </Card>
        );
      })}
      <svg width={1152} height={480} style={box(0, 0)}>
        {arrows.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={i === 3 ? blue : muted}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
            strokeLinejoin="round"
            opacity={clamp(pop(f, 48 + 60 * i))}
          />
        ))}
      </svg>
    </>
  );
};
export default makeClip("why-1-5b", [Opening, Sea, Zoom, Cascade]);
