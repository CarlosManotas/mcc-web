// Side of the rocker that is pressed down
export type TiltSide = "left" | "right";

export type TiltState = {
  // Last samples, used to know when the rocker is at rest
  window: number[];
  // Learned rest angle of each side
  rest: Record<TiltSide, number | null>;
  side: TiltSide | null;
  // When the rocker started moving away from its last rest position
  movedAt: number | null;
  // When the current side was reached (start of the movement), in ms
  changedAt: number | null;
};

// Samples that must agree to consider the rocker at rest (~150ms at 50ms)
export const STABLE_SAMPLES = 3;
// Max spread (degrees) between those samples to consider it at rest
export const STABLE_RANGE = 0.5;
// Min distance (degrees) from the center to decide a side
export const HYSTERESIS = 1;
// Midpoint between both rest positions (left down ≈ -3°, right down ≈ +3°)
export const DEFAULT_CENTER = 0;
// Larger angles mean the phone is not on the rocker (e.g. in the hand)
export const MAX_ANGLE = 10;
// Max time a change can be dated back to the start of the movement (ms)
export const MAX_BACKDATE_MS = 600;

export const initTilt = (): TiltState => ({
  window: [],
  rest: { left: null, right: null },
  side: null,
  movedAt: null,
  changedAt: null,
});

export const tiltCenter = ({ rest }: TiltState): number =>
  rest.left !== null && rest.right !== null
    ? (rest.left + rest.right) / 2
    : DEFAULT_CENTER;

export function updateTilt(
  state: TiltState,
  angle: number,
  now: number
): TiltState {
  const window = [...state.window, angle].slice(-STABLE_SAMPLES);
  if (window.length < STABLE_SAMPLES) return { ...state, window };

  // Spikes while pressing are ignored: only decide once the rocker is still
  if (Math.max(...window) - Math.min(...window) > STABLE_RANGE) {
    return { ...state, window, movedAt: state.movedAt ?? now };
  }
  const base = { ...state, window, movedAt: null };
  const mean = window.reduce((a, b) => a + b, 0) / window.length;
  if (Math.abs(mean) > MAX_ANGLE) return base;

  const center = tiltCenter(state);
  let { side, changedAt } = state;
  if (mean < center - HYSTERESIS) side = "left";
  else if (mean > center + HYSTERESIS) side = "right";
  if (!side) return base;
  if (side !== state.side) changedAt = Math.max(state.movedAt ?? now, now - MAX_BACKDATE_MS);

  // Keep learning the rest angle of the current side
  const previous = state.rest[side];
  const rest = {
    ...state.rest,
    [side]: previous === null ? mean : previous + 0.1 * (mean - previous),
  };
  return { ...base, rest, side, changedAt };
}
