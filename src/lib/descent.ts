/**
 * Shared state of the page-wide descent. The Traveller writes it every frame; readers poll it in
 * their own animation frame, so nothing re-renders React at 60 fps.
 */
export const descent = {
  /** 0 = just left the hero terrain, 1 = landed on the contact badge */
  progress: 0,
  /** 0–1, how visible the traveller is */
  visible: 0,
  landed: false,
};

const K = 4;
const FLOOR = Math.exp(-K);

/**
 * A believable training curve over the descent: steep at first, then a long plateau, with
 * SGD-style wiggle that dies out as it converges. Deterministic in p, so it never jitters at rest,
 * and exactly 0 at p = 1.
 */
export function lossAt(p: number) {
  const x = Math.min(1, Math.max(0, p));
  const base = (Math.exp(-K * x) - FLOOR) / (1 - FLOOR);
  const noise = 0.035 * (1 - x) ** 1.5 * (Math.sin(x * 97) * 0.6 + Math.sin(x * 41 + 1.7) * 0.4);
  return x >= 1 ? 0 : Math.max(0, Math.min(1, base + noise));
}
