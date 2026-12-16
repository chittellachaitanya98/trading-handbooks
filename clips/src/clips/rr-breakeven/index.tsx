import { useCurrentFrame } from "remotion";
import {
  Card,
  Heading,
  Label,
  Title,
  blue,
  box,
  clamp,
  enter,
  ink,
  label,
  line,
  makeClip,
  pop,
  ramp,
  white,
  type Shot,
} from "../../kit";

const rewards = [1, 2, 3, 5];
const Opening: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Title text={text[0]} size={105} accent={[2, 3]}>
      {rewards.map((r, i) => (
        <g key={r} transform={`translate(82 ${58 + i * 79})`}>
          <rect x={-56} width={56} height={48} rx={6} fill={ink} />
          <rect
            x={16}
            width={r * 56 * clamp(pop(f, 14 + i * 10))}
            height={48}
            rx={6}
            fill={blue}
          />
        </g>
      ))}
    </Title>
  );
};
const Reward: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Card>
      <Heading style={{ ...box(45, 27, 1062), ...enter(f) }}>
        {text[11]}
      </Heading>
      {[0, 1].map((i) => (
        <Label
          key={i}
          style={{
            ...box(i ? 355 : 211, 114),
            color: i ? blue : ink,
            fontSize: 30,
          }}
        >
          {text[i]}
        </Label>
      ))}
      <div style={{ ...box(342, 103, 2, 341), background: line }} />
      {rewards.map((r, i) => {
        const start = 15 + i * 45;
        const scale = clamp(pop(f, start + 8, 19));
        return (
          <div key={i} style={box(0, 163 + i * 72, 1152, 56)}>
            <Label style={{ ...box(52, 6), fontSize: 36, ...enter(f, start) }}>
              {text[4 + 2 * i]}
            </Label>
            <div
              style={{
                ...box(194, 0, 136, 56),
                background: ink,
                borderRadius: 6,
                ...enter(f, start),
              }}
            >
              <Label
                style={{
                  textAlign: "center",
                  lineHeight: "56px",
                  color: white,
                  fontSize: 32,
                }}
              >
                {text[2]}
              </Label>
            </div>
            <div
              style={{
                ...box(356, 0, 136 * r * scale, 56),
                background: blue,
                borderRadius: 6,
              }}
            />
            <Label
              style={{
                ...box(356 + 136 * r + 13, 8),
                color: blue,
                fontSize: 32,
                ...enter(f, start + 17),
              }}
            >
              {text[3 + 2 * i]}
            </Label>
          </div>
        );
      })}
    </Card>
  );
};

// Roll a drum of complete, approved percentages. The settled frame always
// uses the original string (including decimal precision) directly.
const Rate = ({
  rates,
  index,
  frame,
}: {
  rates: string[];
  index: number;
  frame: number;
}) => {
  const values = rates.slice(index).reverse();
  const pos = ramp(frame, 0, 42);
  const shift = (1 - pos) ** 3 * values.length * 56;
  return (
    <div
      style={{
        ...label,
        height: 56,
        lineHeight: "56px",
        fontSize: 42,
        overflow: "hidden",
      }}
    >
      {pos === 1 ? (
        rates[index]
      ) : (
        <div
          style={{
            transform: `translateY(${shift - (values.length - 1) * 56}px)`,
          }}
        >
          {values.map((v) => (
            <div key={v}>{v}</div>
          ))}
        </div>
      )}
    </div>
  );
};
const Breakeven: Shot = ({ text }) => {
  const f = useCurrentFrame();
  const rates = rewards.map((_, i) => text[1 + i * 2]);
  return (
    <Card>
      <Heading style={{ ...box(48, 26, 1056), ...enter(f) }}>{text[0]}</Heading>
      {rates.map((rate, i) => {
        const at = 14 + i * 48;
        const selected = i === 1;
        const progress = 1 - (1 - ramp(f, at, 42)) ** 3;
        return (
          <div
            key={rate}
            style={{
              ...box(32, 110 + i * 87, 1088, 78),
              borderRadius: 17,
              background: selected ? "#2447D612" : "transparent",
              opacity: clamp(pop(f, at - 7)),
            }}
          >
            <Label
              style={{
                ...box(24, 16),
                fontSize: 38,
                color: selected ? blue : ink,
              }}
            >
              {text[2 + 2 * i]}
            </Label>
            <div
              style={{
                ...box(167, 17, Number.parseFloat(rate) * 13.4 * progress, 44),
                background: selected ? blue : ink,
                borderRadius: 6,
              }}
            />
            <div
              style={{
                ...box(852, 11, 208),
                textAlign: "right",
                color: selected ? blue : ink,
              }}
            >
              <Rate rates={rates} index={i} frame={f - at} />
            </div>
          </div>
        );
      })}
    </Card>
  );
};
const Takeaway: Shot = ({ text }) => {
  const f = useCurrentFrame();
  return (
    <Card
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 32,
        padding: "0 60px",
        textAlign: "center",
      }}
    >
      <Heading style={{ fontSize: 66, ...enter(f) }}>{text[0]}</Heading>
      <div style={{ background: line, width: 940, height: 2 }} />
      <Label style={{ fontSize: 34, color: blue, ...enter(f, 66) }}>
        {text[1]}
      </Label>
    </Card>
  );
};
export default makeClip("rr-breakeven", [Opening, Reward, Breakeven, Takeaway]);
