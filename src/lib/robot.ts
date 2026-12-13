/**
 * The little robot: one dot template shared by the intro (where thousands of points condense into it)
 * and the companion that rides along the page afterwards. Same dots, same box, so the hand-off is seamless.
 *
 * Drawn on a 15 × 19 cell grid with two dots per cell edge, so it reads as dense and small.
 * part: 0 shell, 1 eye, 2 antenna light, 3 mouth, 4 chest light
 */
export type BotDot = { x: number; y: number; part: number };

const GW = 15, GH = 19;

function cells(): { x: number; y: number; part: number }[] {
  const out: { x: number; y: number; part: number }[] = [];
  const add = (x: number, y: number, part = 0) => out.push({ x, y, part });
  // antenna: light on top, short stem
  for (let x = 6; x <= 8; x++) add(x, 0, 2);
  add(7, 1);
  add(7, 2);
  // head: rounded rectangle x 1..13, y 3..11
  for (let y = 3; y <= 11; y++)
    for (let x = 1; x <= 13; x++) {
      const corner = (x === 1 || x === 13) && (y === 3 || y === 11);
      if (corner) continue;
      // eyes: 2 × 3 each
      const eye = (x === 4 || x === 5 || x === 9 || x === 10) && y >= 5 && y <= 7;
      // mouth: a small line
      const mouth = y === 9 && x >= 6 && x <= 8;
      add(x, y, eye ? 1 : mouth ? 3 : 0);
    }
  // ears
  add(0, 6);
  add(0, 7);
  add(14, 6);
  add(14, 7);
  // neck
  for (let x = 6; x <= 8; x++) add(x, 12);
  // body x 3..11, y 13..17, rounded bottom
  for (let y = 13; y <= 17; y++)
    for (let x = 3; x <= 11; x++) {
      if (y === 17 && (x === 3 || x === 11)) continue;
      const chest = y === 15 && x === 7;
      add(x, y, chest ? 4 : 0);
    }
  // arms
  for (let y = 13; y <= 16; y++) {
    add(1, y);
    add(13, y);
  }
  // feet
  add(5, 18);
  add(6, 18);
  add(8, 18);
  add(9, 18);
  return out;
}

/** dots in a unit box: x 0..1, y 0..1 (aspect GW+1 : GH+1) */
export const BOT_DOTS: BotDot[] = (() => {
  const out: BotDot[] = [];
  for (const c of cells())
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) out.push({ x: (c.x + 0.25 + i * 0.5) / GW, y: (c.y + 0.25 + j * 0.5) / GH, part: c.part });
  return out;
})();

export const BOT_ASPECT = GH / GW;

/** where the robot sits on screen (css px, top-left), bottom-right corner, out of the way */
export function botBox(vw: number, vh: number) {
  const small = vw < 768;
  const w = small ? 46 : 62;
  const h = w * BOT_ASPECT;
  const right = small ? 18 : 30, bottom = small ? 22 : 30;
  return { x: vw - right - w, y: vh - bottom - h, w, h };
}

/** dot radius for a given box width */
export const botDotR = (w: number) => (w / GW) * 0.26;
