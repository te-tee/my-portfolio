/**
 * The Earth everything stands on. One world unit is the same everywhere: 30 units per degree of
 * latitude, so the globe's radius is 30 · 180 / π. Countries are raised tiles that follow the
 * curve of the globe, and the cities stand on them.
 *
 * World frame: y is the north pole, longitude 0 faces +z, longitude 90° E faces +x.
 */
import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import type { Shared } from './materials';

export const KDEG = 30;
export const RG = (KDEG * 180) / Math.PI;
const D2R = Math.PI / 180;

/** unit normal at lon, lat (degrees) */
export function normalAt(lon: number, lat: number, out = new THREE.Vector3()) {
  const a = lon * D2R, b = lat * D2R;
  return out.set(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a));
}

/** east, up and south at a point on the globe: the local frame a city is built in */
export function frameAt(n: THREE.Vector3, e = new THREE.Vector3(), s = new THREE.Vector3()) {
  e.set(n.z, 0, -n.x);
  if (e.lengthSq() < 1e-8) e.set(1, 0, 0);
  e.normalize();
  // south = east × up
  s.crossVectors(e, n).normalize();
  return { e, s };
}

export function lonLatOf(v: THREE.Vector3): [number, number] {
  const n = v.clone().normalize();
  return [Math.atan2(n.x, n.z) / D2R, Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) / D2R];
}

/** a matrix that puts local (x east, y up, z south) at a point on the globe, `alt` above it */
export function placeOnGlobe(lon: number, lat: number, alt: number, out = new THREE.Matrix4()) {
  const n = normalAt(lon, lat);
  const { e, s } = frameAt(n);
  out.makeBasis(e, n, s);
  out.setPosition(n.clone().multiplyScalar(RG + alt));
  return out;
}

const HIGHLIGHT = new Set(['276', '104', '702', '764']);

function drawTexture() {
  const W = 4096, H = 2048;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const fc = feature(topo, topo.objects.countries);
  const X = (lon: number) => ((lon + 180) / 360) * W, Y = (lat: number) => ((90 - lat) / 180) * H;
  const rings = (geom: GeoJSON.Geometry): number[][][] => (geom.type === 'Polygon' ? geom.coordinates : geom.type === 'MultiPolygon' ? geom.coordinates.flat() : []);
  // rings that cross the date line are unwrapped and drawn three times, shifted by a full turn
  const trace = (ring: number[][], shift: number) => {
    let prev = ring[0][0];
    let off = 0;
    ring.forEach(([lon, lat], i) => {
      if (i && Math.abs(lon - prev) > 180) off += lon < prev ? 360 : -360;
      prev = lon;
      const x = X(lon + off + shift), y = Y(lat);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.closePath();
  };
  const paint = (f: GeoJSON.Feature, fill: string | null, stroke: string | null) => {
    for (const shift of [-360, 0, 360]) {
      g.beginPath();
      for (const r of rings(f.geometry)) trace(r, shift);
      if (fill) {
        g.fillStyle = fill;
        g.fill('evenodd');
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.stroke();
      }
    }
  };
  for (const f of fc.features) paint(f, '#ff0000', null);
  g.globalCompositeOperation = 'lighter';
  for (const f of fc.features) if (HIGHLIGHT.has(String(f.id))) paint(f, '#0000ff', null);
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  for (const f of fc.features) paint(f, null, '#00ff00');
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export const GLOBE_COLORS = {
  day: { ocean: '#d9dcd4', dot: '#c6c3b4', land: '#cfc8b4', line: '#ffffff', hi: '#b6c79a', glow: '#bcd6e6' },
  night: { ocean: '#08131a', dot: '#16303b', land: '#1d2c33', line: '#3e5a66', hi: '#2f4a3c', glow: '#2e5d82' },
};

export function buildGlobe(sh: Shared) {
  const map = drawTexture();
  const c = (s: string) => new THREE.Color(s);
  const D = GLOBE_COLORS.day, N = GLOBE_COLORS.night;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uMap: { value: map },
      uNight: sh.night,
      uOcean: { value: [c(D.ocean), c(N.ocean)] },
      uDot: { value: [c(D.dot), c(N.dot)] },
      uLand: { value: [c(D.land), c(N.land)] },
      uLine: { value: [c(D.line), c(N.line)] },
      uHi: { value: [c(D.hi), c(N.hi)] },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vView;
      #include <fog_pars_vertex>
      void main() {
        vN = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vView = normalize(cameraPosition - wp.xyz);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uNight;
      uniform vec3 uOcean[2], uDot[2], uLand[2], uLine[2], uHi[2];
      varying vec3 vN;
      varying vec3 vView;
      #include <fog_pars_fragment>
      vec3 pick(vec3 c[2]) { return mix(c[0], c[1], uNight); }
      void main() {
        vec3 n = normalize(vN);
        float lat = asin(clamp(n.y, -1.0, 1.0));
        float lon = atan(n.x, n.z);
        vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5);
        vec4 t = texture2D(uMap, uv);
        // the dotted sea, like the rest of the site
        vec2 g = vec2(degrees(lon) * cos(lat), degrees(lat)) / 1.1;
        float d = length(fract(g) - 0.5);
        float w = fwidth(d) * 1.2;
        float dots = 1.0 - smoothstep(0.16 - w, 0.16 + w, d);
        dots *= (1.0 - smoothstep(0.08, 0.25, fwidth(g.x))) * smoothstep(0.035, 0.08, fwidth(g.x));
        vec3 col = mix(pick(uOcean), pick(uDot), dots);
        col = mix(col, pick(uLand), smoothstep(0.35, 0.65, t.r));
        col = mix(col, pick(uHi), smoothstep(0.3, 0.7, t.b));
        col = mix(col, pick(uLine), t.g * 0.6 * mix(0.35, 1.0, smoothstep(0.02, 0.1, fwidth(g.x))));
        float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
        col *= mix(0.78, 1.0, pow(facing, 0.6));
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
    fog: true,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(RG, 160, 110), mat);
  mesh.name = 'globe';
  // the thin halo of air round the edge
  const glow = new THREE.ShaderMaterial({
    uniforms: { uNight: sh.night, uDay: { value: c(D.glow) }, uNightC: { value: c(N.glow) } },
    vertexShader: /* glsl */ `
      varying vec3 vNv;
      void main() {
        vNv = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform vec3 uDay, uNightC;
      varying vec3 vNv;
      void main() {
        float i = pow(clamp(0.72 + vNv.z, 0.0, 1.0), 4.0);
        gl_FragColor = vec4(mix(uDay, uNightC, uNight), i * 0.9);
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(RG * 1.06, 96, 64), glow);
  halo.renderOrder = -1;
  return { mesh, halo, map };
}
