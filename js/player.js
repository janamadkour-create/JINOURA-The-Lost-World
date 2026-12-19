// player.js - Princess Nyra: model, movement, jumping, gliding and collisions.

import * as THREE from 'three';
import { mats } from './materials.js';
import { keys, input } from './input.js';
import { rig } from './camera.js';
import { world } from './world.js';
import { play, setGlide } from './audio.js';

const GRAVITY = 25;
const JUMP_SPEED = 9;
const MOVE_SPEED = 7;
const GLIDE_FALL_SPEED = 2.5;   // while gliding she falls slowly
const FALL_LIMIT = -15;
const HEIGHT = 1.9;

// ---------- Model (primitive shapes). The group origin is at her feet, she faces +z. ----------
const group = new THREE.Group();
const part = (geo, mat, x, y, z, parent = group) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
const scaled = (m, x, y, z) => { m.scale.set(x, y, z); return m; };

// Gown: purple skirt, lavender ruffle, gold hem, bodice, pink sash with a bow
part(new THREE.CylinderGeometry(0.2, 0.55, 0.75, 24), mats.dress, 0, 0.82, 0);
part(new THREE.CylinderGeometry(0.4, 0.6, 0.35, 24), mats.dress2, 0, 0.65, 0);
const hem = part(new THREE.TorusGeometry(0.6, 0.02, 8, 36), mats.gold, 0, 0.475, 0);
hem.rotation.x = Math.PI / 2;
scaled(part(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 20), mats.dress, 0, 1.4, 0), 1, 1, 0.75);
const sash = part(new THREE.TorusGeometry(0.17, 0.035, 8, 20), mats.sash, 0, 1.22, 0);
sash.rotation.x = Math.PI / 2;
scaled(part(new THREE.SphereGeometry(0.06, 10, 8), mats.sash, -0.07, 1.22, -0.18), 1.6, 1, 0.6);
scaled(part(new THREE.SphereGeometry(0.06, 10, 8), mats.sash, 0.07, 1.22, -0.18), 1.6, 1, 0.6);
part(new THREE.SphereGeometry(0.035, 8, 8), mats.gem, 0, 1.55, 0.15);          // brooch

// Neck and head
part(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), mats.skin, 0, 1.62, 0);
scaled(part(new THREE.SphereGeometry(0.28, 28, 20), mats.skin, 0, 1.78, 0), 1, 1.06, 1);
part(new THREE.SphereGeometry(0.025, 10, 8), mats.skin, 0, 1.72, 0.272);       // nose

// Big shiny eyes (white, violet iris, pupil, highlight), lashes and brows
[-1, 1].forEach(s => {
  const x = 0.1 * s;
  scaled(part(new THREE.SphereGeometry(0.07, 14, 12), mats.eyeWhite, x, 1.77, 0.235), 1, 1.25, 0.5);
  scaled(part(new THREE.SphereGeometry(0.052, 14, 12), mats.iris, x, 1.77, 0.252), 1, 1.25, 0.45);
  scaled(part(new THREE.SphereGeometry(0.03, 10, 8), mats.black, x, 1.77, 0.264), 1, 1.3, 0.45);
  part(new THREE.SphereGeometry(0.013, 8, 6), mats.white, x + 0.018 * s, 1.795, 0.274);
  const lash = part(new THREE.BoxGeometry(0.11, 0.014, 0.02), mats.black, x, 1.855, 0.25);
  lash.rotation.z = -0.25 * s;
  const brow = part(new THREE.BoxGeometry(0.09, 0.012, 0.015), mats.hair, x, 1.89, 0.238);
  brow.rotation.z = -0.12 * s;
  const blush = scaled(part(new THREE.SphereGeometry(0.04, 10, 8), mats.blush, 0.16 * s, 1.70, 0.215), 1, 0.6, 0.2);
  blush.rotation.y = 0.6 * s;
  part(new THREE.SphereGeometry(0.028, 8, 8), mats.gem, 0.285 * s, 1.7, 0.02);  // earring
});
const smile = part(new THREE.TorusGeometry(0.04, 0.01, 6, 14, Math.PI), mats.lip, 0, 1.69, 0.255);
smile.rotation.z = Math.PI;                                                     // lower half of a ring = smile

// Hair: back of the head, fringe, locks at the sides
scaled(part(new THREE.SphereGeometry(0.31, 20, 16), mats.hair, 0, 1.82, -0.06), 1.02, 1.1, 1);
[[-0.12, 1.97, 0.17], [0, 1.99, 0.2], [0.12, 1.97, 0.17]].forEach(p =>
  scaled(part(new THREE.SphereGeometry(0.12, 12, 10), mats.hair, p[0], p[1], p[2]), 1, 0.6, 0.6));
[-1, 1].forEach(s => {
  const lock = part(new THREE.CylinderGeometry(0.06, 0.025, 0.5, 8), mats.hair, 0.27 * s, 1.55, 0.03);
  lock.rotation.z = 0.12 * s;
});

// Tiara: gold ring on the hairline, small spikes and a pink gem
const tiara = part(new THREE.TorusGeometry(0.26, 0.022, 8, 28), mats.gold, 0, 1.99, -0.02);
tiara.rotation.x = Math.PI / 2;
[-0.12, -0.06, 0.06, 0.12].forEach(x =>
  part(new THREE.ConeGeometry(0.02, 0.08, 6), mats.gold, x, 2.04, -0.02 + Math.sqrt(0.26 * 0.26 - x * x)));
part(new THREE.OctahedronGeometry(0.055), mats.gem, 0, 2.05, 0.245);

// Ponytail: it hangs behind her, and spins like a helicopter when she glides (like Rayman's hair!)
const tail = new THREE.Group();
tail.position.set(0, 1.9, -0.12);
[0, 0.25].forEach(a => {
  const strand = part(new THREE.ConeGeometry(0.13, 0.95, 10), mats.hair, 0.5, 0, 0, tail);
  strand.rotation.z = -Math.PI / 2 + a;                  // tip points away from the head
});
const ribbon = part(new THREE.TorusGeometry(0.09, 0.025, 8, 14), mats.sash, 0.12, 0, 0, tail);
ribbon.rotation.y = Math.PI / 2;
group.add(tail);

// Cape: hangs from the shoulders and flutters when she moves
const cape = new THREE.Group();
cape.position.set(0, 1.6, -0.17);
const capeGeo = new THREE.PlaneGeometry(0.5, 0.95);
capeGeo.translate(0, -0.475, 0);
cape.add(new THREE.Mesh(capeGeo, mats.cape));
group.add(cape);

// Arms and legs: geometry is moved down so they swing from the shoulder / hip
const armGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.5, 10);
armGeo.translate(0, -0.25, 0);
const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.45, 10);
legGeo.translate(0, -0.225, 0);
function limb(geo, x, y, isArm) {
  const l = part(geo, mats.skin, x, y, 0);
  if (isArm) part(new THREE.SphereGeometry(0.05, 10, 8), mats.skin, 0, -0.5, 0, l);                    // hand
  else scaled(part(new THREE.SphereGeometry(0.075, 10, 8), mats.shoe, 0, -0.43, 0.04, l), 1, 0.6, 1.5); // shoe
  return l;
}
const armLeft = limb(armGeo, -0.28, 1.52, true);
const armRight = limb(armGeo, 0.28, 1.52, true);
const legLeft = limb(legGeo, -0.13, 0.45, false);
const legRight = limb(legGeo, 0.13, 0.45, false);
part(new THREE.SphereGeometry(0.1, 12, 10), mats.dress2, -0.27, 1.55, 0);       // puffed sleeves
part(new THREE.SphereGeometry(0.1, 12, 10), mats.dress2, 0.27, 1.55, 0);

group.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; });

// ---------- State ----------
export const player = {
  group: group,
  pos: new THREE.Vector3(),       // feet position
  vy: 0,                          // vertical speed
  onGround: false,
  ground: null,                   // platform she is standing on
  jumpsLeft: 1,                   // air jumps left (double jump)
  gliding: false,
  hitCooldown: 0,
  lastSafe: new THREE.Vector3(),
  walkTime: 0,
  lastStep: 0
};

export function resetPlayer(spawn) {
  player.pos.copy(spawn);
  player.pos.y += 0.5;
  player.lastSafe.copy(spawn);
  player.vy = 0;
  player.onGround = false;
  player.ground = null;
  player.jumpsLeft = 1;
  player.hitCooldown = 0;
  input.jump = false;
  group.position.copy(player.pos);
}

// Pushes the player away from a point and takes time off
function hurt(fromX, fromZ, text, penalty, events) {
  const dx = player.pos.x - fromX;
  const dz = player.pos.z - fromZ;
  const len = Math.max(Math.sqrt(dx * dx + dz * dz), 0.01);
  player.pos.x += (dx / len) * 1.5;
  player.pos.z += (dz / len) * 1.5;
  player.vy = 7;
  player.hitCooldown = 1;
  events.hit(text, penalty);
}

// ---------- Update (every frame) ----------
// events = { crystal(), stomp(), hit(text, penalty), fall() } are functions from main.js
export function updatePlayer(dt, events) {
  const p = player;
  const wasGrounded = p.onGround;      // used for the landing sound

  // ----- Keyboard -> movement relative to the camera -----
  let right = 0, forward = 0;
  if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
  if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) right += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) right -= 1;

  let vx = 0, vz = 0;
  const moving = right !== 0 || forward !== 0;
  if (moving) {
    const len = Math.sqrt(right * right + forward * forward);
    right /= len;
    forward /= len;                                            // diagonal is not faster
    const fx = -Math.sin(rig.yaw), fz = -Math.cos(rig.yaw);    // camera forward on the ground
    const rx = Math.cos(rig.yaw), rz = -Math.sin(rig.yaw);     // camera right
    vx = (fx * forward + rx * right) * MOVE_SPEED;
    vz = (fz * forward + rz * right) * MOVE_SPEED;
    group.rotation.y = Math.atan2(vx, vz);                     // face the walking direction
  }
  p.pos.x += vx * dt;
  p.pos.z += vz * dt;

  // ----- Ride on a moving platform -----
  if (p.ground && p.ground.mover) p.pos.add(p.ground.delta);

  // ----- Jump (press Space again in the air = double jump) -----
  if (input.jump) {
    input.jump = false;
    if (p.onGround) {
      p.vy = JUMP_SPEED;
      p.onGround = false;
      play('jump');
    } else if (p.jumpsLeft > 0) {
      p.vy = JUMP_SPEED * 0.9;
      p.jumpsLeft -= 1;
      play('doubleJump');
    }
  }

  // ----- Gravity, and gliding (hold Space while falling) -----
  p.gliding = keys['Space'] && !p.onGround && p.vy < 0;
  p.vy -= GRAVITY * dt;
  if (p.gliding) p.vy = Math.max(p.vy, -GLIDE_FALL_SPEED);
  const previousY = p.pos.y;
  const fallSpeed = p.vy;                                // speed just before landing
  p.pos.y += p.vy * dt;

  // ----- Landing on platforms (platform collision) -----
  p.onGround = false;
  p.ground = null;
  for (const plat of world.platforms) {
    const insideX = Math.abs(p.pos.x - plat.mesh.position.x) < plat.w / 2 + 0.2;
    const insideZ = Math.abs(p.pos.z - plat.mesh.position.z) < plat.d / 2 + 0.2;
    if (insideX && insideZ && p.vy <= 0 && previousY >= plat.top - 0.1 && p.pos.y <= plat.top) {
      p.pos.y = plat.top;
      p.vy = 0;
      p.onGround = true;
      p.ground = plat;
      p.jumpsLeft = 1;
    }
  }
  if (p.ground && !p.ground.mover) p.lastSafe.copy(p.ground.spawn);
  if (!wasGrounded && p.onGround && fallSpeed < -6) play('land');   // soft thud after a real fall

  // ----- Fell off the world -----
  if (p.pos.y < FALL_LIMIT) {
    p.pos.copy(p.lastSafe);
    p.pos.y += 0.5;
    p.vy = 0;
    events.fall();
  }

  // ----- Rotating bars -----
  p.hitCooldown -= dt;
  for (const s of world.spinners) {
    const dx = p.pos.x - s.group.position.x;
    const dz = p.pos.z - s.group.position.z;
    const a = s.group.rotation.y;
    // Put the player into the bar's own rotated coordinates, then do a box test
    const localX = dx * Math.cos(a) - dz * Math.sin(a);
    const localZ = dx * Math.sin(a) + dz * Math.cos(a);
    const hit = Math.abs(localX) < s.length / 2 + 0.3 && Math.abs(localZ) < s.thickness / 2 + 0.3 &&
                p.pos.y < s.group.position.y + s.height && p.pos.y + HEIGHT > s.group.position.y;
    if (hit && p.hitCooldown <= 0) hurt(s.group.position.x, s.group.position.z, 'Ouch! The bar hit you. -3 seconds', 3, events);
  }

  // ----- Enemies: jump on them to defeat them, touch from the side and it hurts -----
  for (const e of world.enemies) {
    if (!e.alive) continue;
    const dx = p.pos.x - e.mesh.position.x;
    const dz = p.pos.z - e.mesh.position.z;
    const enemyTop = e.plat.top + 1;
    if (Math.sqrt(dx * dx + dz * dz) < 0.9 && p.pos.y < enemyTop + 0.2 && p.pos.y + HEIGHT > e.plat.top) {
      if (p.vy < 0 && previousY >= enemyTop - 0.2) {   // coming down from above = stomp
        e.alive = false;
        e.mesh.visible = false;
        p.vy = 8;
        p.jumpsLeft = 1;
        events.stomp();
      } else if (p.hitCooldown <= 0) {
        hurt(e.mesh.position.x, e.mesh.position.z, 'A shadow imp got you! -3 seconds', 3, events);
      }
    }
  }

  // ----- Crystals (distance check) -----
  const center = new THREE.Vector3(p.pos.x, p.pos.y + 0.9, p.pos.z);
  for (const c of world.crystals) {
    if (!c.collected && c.mesh.position.distanceTo(center) < 1.2) {
      c.collected = true;
      c.mesh.visible = false;
      events.crystal();
    }
  }

  // ----- Animation of the model -----
  const walking = moving && p.onGround;
  if (walking) p.walkTime += dt * 10;
  const swing = walking ? Math.sin(p.walkTime) * 0.7 : 0;
  if (walking) {                                         // a footstep every time a foot touches the ground
    const step = Math.floor(p.walkTime / Math.PI);
    if (step !== p.lastStep) { p.lastStep = step; play('step'); }
  }
  setGlide(p.gliding);                                   // wind sound while gliding
  legLeft.rotation.x = swing;
  legRight.rotation.x = -swing;
  armLeft.rotation.x = -swing;
  armRight.rotation.x = swing;
  const open = p.gliding ? 1.3 : 0.08;                   // arms spread out while gliding
  armLeft.rotation.z = -open;
  armRight.rotation.z = open;
  const capeTarget = 0.12 + (moving ? 0.3 : 0) + (p.onGround ? 0 : 0.35) + Math.sin(performance.now() / 250) * 0.04;
  cape.rotation.x += (capeTarget - cape.rotation.x) * Math.min(1, 8 * dt);
  if (p.gliding) {
    tail.rotation.y += 25 * dt;                          // helicopter ponytail
  } else {
    tail.rotation.y = Math.PI / 2 + Math.sin(performance.now() / 200) * 0.2;   // hangs behind, sways a bit
  }
  group.position.copy(p.pos);
}
