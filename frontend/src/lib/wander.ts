export interface Step {
  /** Where along the track, from 0 to 1. Below 0 is off screen, on the left. */
  x: number;
  facing: 1 | -1;
  walking: boolean;
  /** How long this walk takes, in milliseconds. */
  duration: number;
}

/** Pixels per second: the pace of someone in no hurry. */
const PACE = 42;
const EDGE = 0.04;

/** The next walk from `x`, on a track of `width` pixels. The two draws go from 0 to 1. */
export function stepFrom(x: number, width: number, towards: number, far: number): Step {
  const right = x < EDGE || (x < 1 - EDGE && towards < 0.5);
  const room = right ? 1 - EDGE - x : x - EDGE;
  // At least a few strides, at most half the screen.
  const distance = Math.min(room, Math.max(0, -x) + 0.12 + far * 0.38);
  const target = x + (right ? distance : -distance);
  return { x: target, facing: right ? 1 : -1, walking: true, duration: Math.max(600, (distance * width) / PACE * 1000) };
}
