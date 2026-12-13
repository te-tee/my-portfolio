/**
 * The little robot: one dot template shared by the intro (where thousands of points condense into it),
 * the companion that walks along the page, and the contact card (where it becomes the photo).
 * Same dots, same box everywhere, so every hand-off is seamless.
 *
 * A 13 × 14 cell grid with two dots per cell edge: a big round head, big eyes, small body.
 * part: 0 shell, 1 eye, 2 antenna light, 3 mouth, 4 chest light, 5 cheek, 6 left foot, 7 right foot
 */
export type BotDot = { x: number; y: number; part: number };

export const GW = 13, GH = 14;
/** top-left cells of the two eyes (each 2 × 2 cells) */
export const EYE_CELLS = [
  { x: 3, y: 4 },
  { x: 8, y: 4 },
];

function cells(): { x: number; y: number; part: number }[] {
  const out: { x: number; y: number; part: number }[] = [];
  const add = (x: number, y: number, part = 0) => out.push({ x, y, part });
  // antenna
  add(6, 0, 2);
  add(6, 1);
  // head: rows 2..8, cols 1..11, well rounded
  for (let y = 2; y <= 8; y++)
    for (let x = 1; x <= 11; x++) {
      const edgeY = y === 2 || y === 8, edgeX = x === 1 || x === 11;
      if (edgeX && edgeY) continue;
      if (edgeY && (x === 2 || x === 10)) continue;
      const eye = EYE_CELLS.some((e) => x >= e.x && x <= e.x + 1 && y >= e.y && y <= e.y + 1);
      const cheek = y === 6 && (x === 2 || x === 10);
      const mouth = y === 7 && x === 6;
      add(x, y, eye ? 1 : cheek ? 5 : mouth ? 3 : 0);
    }
  // ears
  add(0, 5);
  add(12, 5);
  // body: rows 9..12, cols 3..9, rounded bottom
  for (let y = 9; y <= 12; y++)
    for (let x = 3; x <= 9; x++) {
      if (y === 12 && (x === 3 || x === 9)) continue;
      add(x, y, y === 10 && x === 6 ? 4 : 0);
    }
  // arms
  add(2, 9);
  add(2, 10);
  add(10, 9);
  add(10, 10);
  // feet
  add(4, 13, 6);
  add(5, 13, 6);
  add(7, 13, 7);
  add(8, 13, 7);
  return out;
}

/** dots in a unit box: x 0..1, y 0..1 */
export const BOT_DOTS: BotDot[] = (() => {
  const out: BotDot[] = [];
  for (const c of cells())
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) out.push({ x: (c.x + 0.25 + i * 0.5) / GW, y: (c.y + 0.25 + j * 0.5) / GH, part: c.part });
  return out;
})();

export const BOT_ASPECT = GH / GW;

/** where the robot waits (css px, top-left of its box): the bottom-right corner, small */
export function botBox(vw: number, vh: number) {
  const small = vw < 768;
  const w = small ? 36 : 44;
  const h = w * BOT_ASPECT;
  const right = small ? 16 : 28, bottom = small ? 18 : 24;
  return { x: vw - right - w, y: vh - bottom - h, w, h };
}

/** dot radius for a given box width */
export const botDotR = (w: number) => (w / GW) * 0.27;
