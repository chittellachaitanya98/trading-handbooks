import type { CSSProperties } from "react";
import { spring } from "remotion";
import { fps } from "./timing.mjs";

export const paper = "#F4F1EA",
  white = "#FFFFFF",
  ink = "#14213D",
  blue = "#2447D6",
  muted = "#5B6475",
  line = "#DAD5CA",
  dark = "#101828",
  yellow = "#F5C542";
export const display = "Bricolage Grotesque",
  serif = "Newsreader",
  mono = "IBM Plex Mono";
export const headline: CSSProperties = {
  fontFamily: display,
  fontSize: 56,
  lineHeight: 1.04,
  fontWeight: 750,
  letterSpacing: "-0.035em",
  textWrap: "balance",
};
export const body: CSSProperties = {
  fontFamily: serif,
  fontSize: 36,
  lineHeight: 1.14,
};
export const label: CSSProperties = {
  fontFamily: mono,
  fontSize: 28,
  fontWeight: 500,
  lineHeight: 1.15,
};
export const box = (
  left: number,
  top: number,
  width?: number,
  height?: number,
): CSSProperties => ({ position: "absolute", left, top, width, height });

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const ramp = (frame: number, start: number, duration: number) =>
  clamp((frame - start) / duration);
export const pop = (frame: number, delay = 0, damping = 17) =>
  spring({ fps, frame: frame - delay, config: { damping, stiffness: 112 } });
export function enter(frame: number, delay = 0): CSSProperties {
  const p = pop(frame, delay);
  return {
    opacity: clamp(p),
    transform: `translateY(${(1 - p) * 14}px) scale(${0.97 + 0.03 * p})`,
  };
}
