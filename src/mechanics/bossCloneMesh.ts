import * as THREE from 'three';
import {
  BOSS_TARGET_CIRCLE_COLOR,
  BOSS_TARGET_CIRCLE_RADIUS,
  BOSS_TARGET_CIRCLE_THICKNESS,
  type SwordSide,
} from '@/constants';

export const BOSS_CLONE_MESH_SCALE = 2;

const COLORS = {
  silver: 0xa8b0bc,
  pauldron: 0xd0d8e0,
  pauldronUnderside: 0x8878aa,
  skin: 0xe8e4dc,
  yellow: 0xffdd22,
  black: 0x111111,
  horn: 0x1a1a1a,
  blueAccent: 0x3388ff,
  sword: 0x88ccff,
  swordEmissive: 0x4488ff,
  redEye: 0xff2222,
} as const;

function silverMat() {
  return new THREE.MeshLambertMaterial({ color: COLORS.silver });
}

function pauldronMat() {
  return new THREE.MeshLambertMaterial({ color: COLORS.pauldron });
}

function skinMat() {
  return new THREE.MeshLambertMaterial({ color: COLORS.skin });
}

function yellowMat() {
  return new THREE.MeshLambertMaterial({ color: COLORS.yellow });
}

function blackMat() {
  return new THREE.MeshLambertMaterial({ color: COLORS.black });
}

function blueAccentMat() {
  return new THREE.MeshLambertMaterial({
    color: COLORS.blueAccent,
    emissive: COLORS.blueAccent,
    emissiveIntensity: 0.35,
  });
}

function redEyeMat() {
  return new THREE.MeshLambertMaterial({
    color: COLORS.redEye,
    emissive: COLORS.redEye,
    emissiveIntensity: 0.8,
  });
}

function swordMat() {
  return new THREE.MeshLambertMaterial({
    color: COLORS.sword,
    emissive: COLORS.swordEmissive,
    emissiveIntensity: 0.5,
  });
}

function addCylinderBetween(
  group: THREE.Group,
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  material: THREE.Material,
): void {
  const dir = new THREE.Vector3().subVectors(to, from);
  const length = dir.length();
  if (length < 0.001) return;

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.88, length, 6),
    material,
  );
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  group.add(mesh);
}

function addLegs(group: THREE.Group): void {
  const legMat = silverMat();
  for (const x of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.85, 8), legMat);
    leg.position.set(x, 0.425, 0);
    leg.castShadow = true;
    group.add(leg);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.32), legMat);
    foot.position.set(x, 0.05, 0.06);
    foot.castShadow = true;
    group.add(foot);
  }
}

function addTorso(group: THREE.Group): void {
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 10), silverMat());
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  for (const y of [1.35, 1.15, 0.95]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.08), blueAccentMat());
    strip.position.set(0, y, 0.44);
    group.add(strip);
  }

  for (const x of [-0.58, 0.58]) {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.4), pauldronMat());
    pauldron.position.set(x, 1.62, 0);
    pauldron.castShadow = true;
    group.add(pauldron);

    const underside = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.08, 0.32),
      new THREE.MeshLambertMaterial({ color: COLORS.pauldronUnderside }),
    );
    underside.position.set(x, 1.52, 0);
    group.add(underside);
  }
}

function addHead(group: THREE.Group): void {
  const headGroup = new THREE.Group();
  headGroup.position.y = 2.25;
  group.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), skinMat());
  head.castShadow = true;
  headGroup.add(head);

  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.18, 8), silverMat());
  neckCollar.position.y = -0.38;
  headGroup.add(neckCollar);

  for (const x of [-0.14, 0.14]) {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.04), blackMat());
    sclera.position.set(x, 0.02, 0.38);
    headGroup.add(sclera);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), redEyeMat());
    eye.position.set(x, 0.02, 0.41);
    headGroup.add(eye);
  }

  for (const x of [-0.1, 0.1]) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.03), blackMat());
    mark.position.set(x, 0.2, 0.36);
    mark.rotation.z = x < 0 ? 0.35 : -0.35;
    headGroup.add(mark);
  }

  for (const x of [-0.12, 0.12]) {
    const horn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.025, 0.45, 4),
      new THREE.MeshLambertMaterial({ color: COLORS.horn }),
    );
    horn.position.set(x * 0.6, 0.38, 0.05);
    horn.rotation.z = x < 0 ? -0.25 : 0.25;
    horn.rotation.x = -0.15;
    headGroup.add(horn);
  }
}

function addHair(group: THREE.Group): void {
  const hairGroup = new THREE.Group();
  hairGroup.position.y = 2.25;
  group.add(hairGroup);

  const mat = yellowMat();
  const spikes: Array<{
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
    h: number;
  }> = [
    { x: 0, y: 0.35, z: 0, rx: 0, ry: 0, rz: 0, h: 0.55 },
    { x: -0.35, y: 0.2, z: 0.05, rx: 0, ry: 0, rz: 0.6, h: 0.45 },
    { x: 0.35, y: 0.2, z: 0.05, rx: 0, ry: 0, rz: -0.6, h: 0.45 },
    { x: -0.42, y: 0.05, z: -0.05, rx: 0.2, ry: 0.3, rz: 0.9, h: 0.4 },
    { x: 0.42, y: 0.05, z: -0.05, rx: 0.2, ry: -0.3, rz: -0.9, h: 0.4 },
    { x: 0, y: 0.15, z: -0.3, rx: -0.5, ry: 0, rz: 0, h: 0.38 },
    { x: -0.2, y: 0.25, z: 0.25, rx: -0.2, ry: 0.4, rz: 0.4, h: 0.35 },
    { x: 0.2, y: 0.25, z: 0.25, rx: -0.2, ry: -0.4, rz: -0.4, h: 0.35 },
  ];

  for (const s of spikes) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, s.h, 5), mat);
    spike.position.set(s.x, s.y, s.z);
    spike.rotation.set(s.rx, s.ry, s.rz);
    spike.castShadow = true;
    hairGroup.add(spike);
  }
}

function addArmsAndSword(group: THREE.Group, swordSide: SwordSide): void {
  const side = swordSide === 'right' ? 1 : -1;
  const grip = new THREE.Vector3(side * 0.55, 1.3, 0.15);
  const nearShoulder = new THREE.Vector3(side * 0.48, 1.62, 0);
  const farShoulder = new THREE.Vector3(-side * 0.48, 1.58, 0.05);
  const armMat = silverMat();
  const handMat = skinMat();

  const nearElbow = new THREE.Vector3(side * 0.52, 1.48, grip.z * 0.5);
  const farElbow = new THREE.Vector3(-side * 0.15, 1.45, grip.z * 0.7);

  addCylinderBetween(group, nearShoulder, nearElbow, 0.1, armMat);
  addCylinderBetween(group, nearElbow, grip, 0.09, armMat);
  addCylinderBetween(group, farShoulder, farElbow, 0.1, armMat);
  addCylinderBetween(group, farElbow, grip, 0.09, armMat);

  for (const offset of [0.04, -0.04]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), handMat);
    hand.position.set(grip.x, grip.y + offset, grip.z + 0.02);
    hand.castShadow = true;
    group.add(hand);
  }

  const swordGroup = new THREE.Group();
  swordGroup.position.copy(grip);
  // Blade slants outward (away from body center) and upward.
  const outwardTilt = 0.55;
  swordGroup.rotation.z = -side * outwardTilt;
  swordGroup.rotation.x = -0.12;
  group.add(swordGroup);

  const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), silverMat());
  hilt.position.y = -0.08;
  swordGroup.add(hilt);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.1), silverMat());
  guard.position.y = 0.04;
  swordGroup.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 0.1), swordMat());
  blade.position.y = 1.35;
  blade.castShadow = true;
  swordGroup.add(blade);

  const bladeGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.4, 0.18),
    new THREE.MeshLambertMaterial({
      color: COLORS.sword,
      emissive: COLORS.swordEmissive,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.4,
    }),
  );
  bladeGlow.position.y = 1.35;
  swordGroup.add(bladeGlow);
}

export function createBossCloneMesh(swordSide: SwordSide): THREE.Group {
  const group = new THREE.Group();
  addLegs(group);
  addTorso(group);
  addHead(group);
  addHair(group);
  addArmsAndSword(group, swordSide);
  group.scale.setScalar(BOSS_CLONE_MESH_SCALE);
  return group;
}

/** Local-space sphere around the torso; slightly larger than the mesh so impacts sit outside. */
export const BOSS_HITBOX_NAME = 'bossHitbox';
export const BOSS_HITBOX_LOCAL_Y = 1.15;
export const BOSS_HITBOX_LOCAL_RADIUS = 0.55;

export function createBossHitbox(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(BOSS_HITBOX_LOCAL_RADIUS, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  mesh.name = BOSS_HITBOX_NAME;
  mesh.position.y = BOSS_HITBOX_LOCAL_Y;
  return mesh;
}

function createBossTargetCircleArrow(): THREE.Mesh {
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.25);
  arrowShape.lineTo(-0.2, 0);
  arrowShape.lineTo(0.2, 0);
  arrowShape.lineTo(0, 0.25);
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(arrowShape),
    new THREE.MeshBasicMaterial({
      color: BOSS_TARGET_CIRCLE_COLOR,
      transparent: true,
      opacity: 0.5,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = Math.PI;
  return mesh;
}

function createBossTargetCircleMaterial(): THREE.ShaderMaterial {
  const color = new THREE.Color(BOSS_TARGET_CIRCLE_COLOR);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: color },
      uOpacity: { value: 0.3 },
    },
    vertexShader: `
      varying vec2 vLocal;
      void main() {
        vLocal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vLocal;

      void main() {
        float angle = atan(vLocal.y, vLocal.x);
        float t = angle / 6.28318530718 + 0.5;
        float d = min(t, 1.0 - t);
        float alpha = smoothstep(0.125, 0.22, d);
        gl_FragColor = vec4(uColor, uOpacity * alpha);
      }
    `,
  });
}

export function createBossTargetCircle(): THREE.Group {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(
      BOSS_TARGET_CIRCLE_RADIUS - BOSS_TARGET_CIRCLE_THICKNESS,
      BOSS_TARGET_CIRCLE_RADIUS,
      64,
    ),
    createBossTargetCircleMaterial(),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = -Math.PI / 2;
  mesh.position.y = 0.1;
  group.add(mesh);
  const arrow = createBossTargetCircleArrow();
  arrow.position.z = BOSS_TARGET_CIRCLE_RADIUS - 0.05;
  arrow.position.y = 0.1;
  group.add(arrow);
  return group;
}

/** World-space point on the hitbox surface facing `fromWorld` (near side from the attacker). */
export function getBossHitImpactPoint(boss: THREE.Group, fromWorld: THREE.Vector3): THREE.Vector3 {
  const hitbox = boss.getObjectByName(BOSS_HITBOX_NAME);
  const center = new THREE.Vector3();
  let radius: number;

  if (hitbox) {
    hitbox.getWorldPosition(center);
    const worldScale = new THREE.Vector3();
    hitbox.getWorldScale(worldScale);
    radius = BOSS_HITBOX_LOCAL_RADIUS * Math.max(worldScale.x, worldScale.y, worldScale.z);
  } else {
    boss.getWorldPosition(center);
    center.y += BOSS_HITBOX_LOCAL_Y * BOSS_CLONE_MESH_SCALE;
    radius = BOSS_HITBOX_LOCAL_RADIUS * BOSS_CLONE_MESH_SCALE;
  }

  const outward = new THREE.Vector3().subVectors(fromWorld, center);
  if (outward.lengthSq() < 1e-6) {
    outward.set(0, 0, 1);
  } else {
    outward.normalize();
  }
  return center.addScaledVector(outward, radius);
}
