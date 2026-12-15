/**
 * The visible walker for the diorama camera: a small figure in a white shirt, jeans and a backpack,
 * with a simple walk cycle (legs and arms swing with speed, a slight body bob).
 */
import * as THREE from 'three';

export type Walker = THREE.Group & { step: (dt: number, speed: number) => void };

function mat(color: string, roughness = 0.8) {
  const c = new THREE.Color(color);
  // a little emissive fill so the shadow side never goes black, in streets and in the meadow alike
  return new THREE.MeshStandardMaterial({ color: c, roughness, emissive: c.clone().multiplyScalar(0.05) });
}

export type WalkerLook = { shirt?: string; legs?: string; pack?: boolean };

export function makeWalker(look: WalkerLook = {}): Walker {
  const g = new THREE.Group() as Walker;
  const skin = mat('#b98a63', 0.6);
  const shirt = mat(look.shirt ?? '#b9b2a4');
  const jeans = mat(look.legs ?? '#2d3f5c');
  const shoe = mat('#e9e5dc', 0.6);
  const hair = mat('#1a1512', 0.5);
  const bag = mat('#7a4b2a');

  const body = new THREE.Group();
  g.add(body);

  const limb = (r: number, len: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), m);
    mesh.position.y = -len / 2 - r * 0.4;
    return mesh;
  };

  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.09, 0.92, 0);
    hip.add(limb(0.072, 0.7, jeans));
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.25), shoe);
    foot.position.set(0, -0.88, -0.05);
    hip.add(foot);
    body.add(hip);
    legs.push(hip);
  }
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), jeans);
  pelvis.position.y = 0.95;
  body.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 4, 12), shirt);
  torso.scale.set(1.12, 1, 0.72);
  torso.position.y = 1.24;
  body.add(torso);

  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sx * 0.23, 1.43, 0);
    sh.rotation.z = sx * 0.08;
    sh.add(limb(0.052, 0.48, shirt));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skin);
    hand.position.y = -0.62;
    sh.add(hand);
    body.add(sh);
    arms.push(sh);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 10), skin);
  neck.position.y = 1.52;
  body.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), skin);
  head.scale.set(0.92, 1.05, 1);
  head.position.y = 1.64;
  body.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  cap.position.set(0, 1.655, 0.012);
  body.add(cap);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), bag);
  pack.position.set(0, 1.24, 0.17);
  if (look.pack !== false) body.add(pack);

  // soft contact shadow, so the walker sits on the ground even where the sun casts none
  const blob = document.createElement('canvas');
  blob.width = blob.height = 64;
  const bx = blob.getContext('2d')!;
  const grad = bx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  bx.fillStyle = grad;
  bx.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  shadow.renderOrder = 1;
  g.add(shadow);

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o !== shadow) o.receiveShadow = true; // the blob is its shadow; the sun map is static
  });

  let phase = 0;
  let amt = 0;
  g.step = (dt, speed) => {
    const target = Math.min(1, speed / 2.6);
    amt += (target - amt) * (1 - Math.exp(-dt * 8));
    phase += dt * (2.2 + speed * 1.9);
    const swing = Math.sin(phase) * amt;
    legs[0].rotation.x = swing * 0.55;
    legs[1].rotation.x = -swing * 0.55;
    arms[0].rotation.x = -swing * 0.45;
    arms[1].rotation.x = swing * 0.45;
    body.position.y = Math.abs(Math.sin(phase)) * 0.03 * amt;
  };
  return g;
}
