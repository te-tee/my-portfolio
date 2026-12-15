/**
 * The street, heard: a low bed of traffic, horns and bicycle bells where the vehicles are, the murmur
 * of voices at the tea shops, a crow now and then. All of it is made here from oscillators and noise,
 * nothing is downloaded. The voices are not real speech: they are shaped to the rise and fall of
 * talk, so the tea shops sound busy without anyone saying words.
 */
import * as THREE from 'three';
import { rng } from '../core/noise';
import { worldAudio, worldSoundOn } from '../core/audio';

type Kind = 'car' | 'taxi' | 'bus' | 'bicycle' | 'trishaw';

export function yangonSounds(opts: { voices: THREE.Vector3[] }) {
  const r = rng(91);
  let ready = false;
  let ctx: AudioContext;
  let bus: GainNode;
  const nodes: AudioNode[] = [];
  const sources: AudioScheduledSourceNode[] = [];
  type Voice = { at: THREE.Vector3; osc: OscillatorNode; f1: BiquadFilterNode; f2: BiquadFilterNode; amp: GainNode; next: number; pitch: number };
  const voices: Voice[] = [];
  let nextCrow = 0;
  let noise: AudioBuffer;

  // vowel formants (F1, F2), roughly a, e, i, o, u
  const VOWELS: [number, number][] = [
    [750, 1200],
    [500, 1900],
    [320, 2300],
    [500, 900],
    [350, 800],
  ];

  const panner = (p: THREE.Vector3, ref = 3) => {
    const pn = ctx.createPanner();
    pn.panningModel = 'equalpower';
    pn.distanceModel = 'inverse';
    pn.refDistance = ref;
    pn.rolloffFactor = 1.3;
    pn.maxDistance = 200;
    if (pn.positionX) {
      pn.positionX.value = p.x;
      pn.positionY.value = p.y;
      pn.positionZ.value = p.z;
    } else pn.setPosition(p.x, p.y, p.z);
    pn.connect(bus);
    return pn;
  };

  function init() {
    const a = worldAudio();
    if (!a) return false;
    ctx = a.ctx;
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2);
    bus.connect(a.out);
    nodes.push(bus);

    // brown noise, a few seconds, looped
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = (last + 0.02 * (r() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }

    // the traffic bed: a low rumble that swells and settles
    const bed = ctx.createBufferSource();
    bed.buffer = noise;
    bed.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.12;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 0.05;
    lfo.connect(lfoAmt).connect(bedGain.gain);
    bed.connect(lp).connect(bedGain).connect(bus);
    bed.start();
    lfo.start();
    sources.push(bed, lfo);
    nodes.push(lp, bedGain, lfoAmt);

    // a faint wash of air and distant city, higher up
    const air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    air.playbackRate.value = 1.7;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.4;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.018;
    air.connect(bp).connect(airGain).connect(bus);
    air.start(ctx.currentTime + 0.37);
    sources.push(air);
    nodes.push(bp, airGain);

    // voices at the tea shops
    for (const at of opts.voices) {
      const pn = panner(at, 2.5);
      for (let k = 0; k < 3; k++) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        const female = r() < 0.5;
        const pitch = female ? 190 + r() * 50 : 105 + r() * 30;
        osc.frequency.value = pitch;
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.Q.value = 6;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.Q.value = 8;
        const amp = ctx.createGain();
        amp.gain.value = 0;
        const mix = ctx.createGain();
        mix.gain.value = 0.11;
        osc.connect(f1).connect(amp);
        osc.connect(f2).connect(amp);
        amp.connect(mix).connect(pn);
        osc.start();
        sources.push(osc);
        nodes.push(f1, f2, amp, mix);
        voices.push({ at, osc, f1, f2, amp, next: ctx.currentTime + r() * 3, pitch });
      }
      nodes.push(pn);
    }
    nextCrow = ctx.currentTime + 4 + r() * 6;
    return true;
  }

  /** Schedule a phrase of syllables: pitch steps (high, low, creaky), vowels changing, little pauses. */
  function speak(v: Voice) {
    let t = Math.max(v.next, ctx.currentTime + 0.05);
    const n = 3 + Math.floor(r() * 9);
    for (let i = 0; i < n; i++) {
      const dur = 0.09 + r() * 0.13;
      const [a, b] = VOWELS[Math.floor(r() * VOWELS.length)];
      const tone = [1, 1.18, 0.86, 1.05][Math.floor(r() * 4)];
      v.osc.frequency.setTargetAtTime(v.pitch * tone * (1 - i * 0.012), t, 0.03);
      v.f1.frequency.setTargetAtTime(a, t, 0.02);
      v.f2.frequency.setTargetAtTime(b, t, 0.02);
      v.amp.gain.setTargetAtTime(0.5 + r() * 0.5, t, 0.015);
      v.amp.gain.setTargetAtTime(0, t + dur * 0.8, 0.03);
      t += dur + (r() < 0.15 ? 0.12 : 0.02);
    }
    // someone else takes a turn
    v.next = t + 0.4 + r() * (r() < 0.3 ? 4 : 1.2);
  }

  function horn(at: THREE.Vector3, kind: Kind) {
    if (!ready || !worldSoundOn()) return;
    const t = ctx.currentTime + 0.02;
    const pn = panner(at, 6);
    const end = t + 1.2;
    if (kind === 'bicycle' || kind === 'trishaw') {
      // ring-ring: a bright struck bell, twice
      for (const dt of [0, 0.16]) {
        for (const [f, g] of [
          [2650, 0.18],
          [3960, 0.09],
          [5400, 0.04],
        ]) {
          const o = ctx.createOscillator();
          o.frequency.value = f * (kind === 'trishaw' ? 0.92 : 1);
          const e = ctx.createGain();
          e.gain.setValueAtTime(0, t + dt);
          e.gain.linearRampToValueAtTime(g, t + dt + 0.004);
          e.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.5);
          o.connect(e).connect(pn);
          o.start(t + dt);
          o.stop(t + dt + 0.55);
          o.onended = () => e.disconnect();
        }
      }
    } else {
      // two detuned reeds, a short beep or two; the bus deeper and longer
      const base = kind === 'bus' ? 290 : 400 + r() * 60;
      const taps = kind === 'bus' ? [[0, 0.55]] : r() < 0.6 ? [[0, 0.16], [0.24, 0.3]] : [[0, 0.32]];
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;
      lp.connect(pn);
      for (const [dt, len] of taps) {
        for (const f of [base, base * 1.26]) {
          const o = ctx.createOscillator();
          o.type = 'square';
          o.frequency.value = f;
          const e = ctx.createGain();
          e.gain.setValueAtTime(0, t + dt);
          e.gain.linearRampToValueAtTime(0.07, t + dt + 0.015);
          e.gain.setValueAtTime(0.07, t + dt + len);
          e.gain.linearRampToValueAtTime(0, t + dt + len + 0.04);
          o.connect(e).connect(lp);
          o.start(t + dt);
          o.stop(t + dt + len + 0.06);
          o.onended = () => e.disconnect();
        }
      }
      setTimeout(() => lp.disconnect(), 1500);
    }
    setTimeout(() => pn.disconnect(), (end - t) * 1000 + 600);
  }

  function crow() {
    const at = new THREE.Vector3((r() - 0.5) * 30, 9 + r() * 4, -10 - r() * 80);
    const pn = panner(at, 8);
    let t = ctx.currentTime + 0.02;
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(820, t);
      o.frequency.exponentialRampToValueAtTime(520, t + 0.28);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1300;
      bp.Q.value = 1.5;
      const e = ctx.createGain();
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(0.09, t + 0.03);
      e.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(bp).connect(e).connect(pn);
      o.start(t);
      o.stop(t + 0.32);
      o.onended = () => {
        bp.disconnect();
        e.disconnect();
      };
      t += 0.38 + r() * 0.15;
    }
    setTimeout(() => pn.disconnect(), 2500);
  }

  const fwd = new THREE.Vector3();
  return {
    horn,
    update(camera: THREE.Camera) {
      if (!ready) {
        if (!worldSoundOn()) return;
        ready = init();
        if (!ready) return;
      }
      if (ctx.state !== 'running') return;
      const L = ctx.listener;
      const p = camera.position;
      camera.getWorldDirection(fwd);
      if (L.positionX) {
        const now = ctx.currentTime;
        L.positionX.setTargetAtTime(p.x, now, 0.05);
        L.positionY.setTargetAtTime(p.y, now, 0.05);
        L.positionZ.setTargetAtTime(p.z, now, 0.05);
        L.forwardX.setTargetAtTime(fwd.x, now, 0.05);
        L.forwardY.setTargetAtTime(fwd.y, now, 0.05);
        L.forwardZ.setTargetAtTime(fwd.z, now, 0.05);
        L.upX.value = 0;
        L.upY.value = 1;
        L.upZ.value = 0;
      } else {
        L.setPosition(p.x, p.y, p.z);
        L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
      }
      // keep about half a second of talk scheduled; only the voices near the listener talk
      for (const v of voices) {
        if (v.next < ctx.currentTime + 0.5 && v.at.distanceToSquared(p) < 60 * 60) speak(v);
      }
      if (ctx.currentTime > nextCrow) {
        crow();
        nextCrow = ctx.currentTime + 7 + r() * 14;
      }
    },
    dispose() {
      if (!ready) return;
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, 0.1);
      setTimeout(() => {
        for (const s of sources) {
          try {
            s.stop();
          } catch {
            /* already stopped */
          }
        }
        for (const n of nodes) n.disconnect();
      }, 500);
    },
  };
}
