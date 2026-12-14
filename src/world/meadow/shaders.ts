/** GLSL shared by the meadow's hand-painted materials (anime look: banded light, glowing rims, haze). */

export const NOISE = /* glsl */ `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm3(vec2 p) { return 0.55 * vn(p) + 0.3 * vn(p * 2.1 + 3.7) + 0.15 * vn(p * 4.3 + 9.1); }
`;

/** Aerial perspective shared by everything: fade to the horizon colour, warmer towards the sun. */
export const HAZE = /* glsl */ `
  uniform vec3 uHaze;
  uniform vec3 uHazeSun;
  uniform vec3 uSunDir;
  uniform float uHazeDist;
  vec3 haze(vec3 col, vec3 worldPos) {
    vec3 v = worldPos - cameraPosition;
    float d = length(v);
    float f = 1.0 - exp(-pow(d / uHazeDist, 1.35));
    float s = pow(max(dot(normalize(v), uSunDir), 0.0), 6.0);
    return mix(col, mix(uHaze, uHazeSun, s), clamp(f, 0.0, 1.0));
  }
`;
