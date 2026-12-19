// camera.js - the third-person camera and mouse controls.

import * as THREE from 'three';
import { world } from './world.js';

// PERSPECTIVE PROJECTION: field of view 60 degrees, aspect ratio, near and far planes (far is large for the sky).
export const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 600);
camera.position.set(0, 4, 9);

// The camera sits on a sphere around the player. yaw = left/right angle, pitch = up/down angle.
export const rig = { yaw: 0, pitch: 0.4, distance: 9, enabled: false };

let mouseDown = false;

export function setupCameraControls(canvas) {
  // Clicking the canvas locks the mouse so it can rotate the camera freely
  canvas.addEventListener('click', () => { if (rig.enabled) canvas.requestPointerLock(); });
  canvas.addEventListener('mousedown', () => { mouseDown = true; });
  window.addEventListener('mouseup', () => { mouseDown = false; });

  window.addEventListener('mousemove', e => {
    if (!rig.enabled) return;
    if (document.pointerLockElement === canvas || mouseDown) {   // locked mouse, or dragging as a fallback
      rig.yaw -= e.movementX * 0.003;
      rig.pitch += e.movementY * 0.003;
      rig.pitch = Math.max(0.1, Math.min(1.3, rig.pitch));       // do not flip over
    }
  });
}

// Rebuild the projection matrix when the window size changes
export function resizeCamera() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

// ---------- Camera collision ----------
// Every island is a box (width x 1 x depth). We follow a line from the player's head to the camera and find
// where it first enters an island box (made a little bigger so the camera does not touch the surface).
// Result: 1 = the way is free, less than 1 = the camera must sit closer to the player.
const CAM_RADIUS = 0.45;

function freeFraction(from, dir) {
  const o = [from.x, from.y, from.z];
  const d = [dir.x, dir.y, dir.z];
  let best = 1;
  for (const plat of world.platforms) {
    const c = plat.mesh.position;                        // moving islands are handled too
    const min = [c.x - plat.w / 2 - CAM_RADIUS, plat.top - 1 - CAM_RADIUS, c.z - plat.d / 2 - CAM_RADIUS];
    const max = [c.x + plat.w / 2 + CAM_RADIUS, plat.top + CAM_RADIUS, c.z + plat.d / 2 + CAM_RADIUS];
    let t0 = 0, t1 = 1;                                  // "slab" test: enter/leave time on each axis
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-6) {
        if (o[a] < min[a] || o[a] > max[a]) { t0 = 2; break; }   // parallel to the slab and outside it
      } else {
        let ta = (min[a] - o[a]) / d[a], tb = (max[a] - o[a]) / d[a];
        if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
        if (t0 > t1) break;
      }
    }
    if (t0 <= t1 && t0 > 0 && t0 < best) best = t0;      // t0 > 0: ignore a box the player's head is already inside
  }
  return best;
}

// ---------- Camera shake (called when Nyra is hurt or stomps an imp) ----------
let shakeAmount = 0;
const lastShake = new THREE.Vector3();
export function shake(amount) { shakeAmount = Math.max(shakeAmount, amount); }

// Follow the player smoothly. In the menu the camera slowly circles around.
export function updateCamera(playerPos, dt, spin) {
  if (spin) rig.yaw += 0.2 * dt;
  camera.position.sub(lastShake);                        // take last frame's shake away first

  const target = new THREE.Vector3(playerPos.x, playerPos.y + 1.4, playerPos.z);
  const offset = new THREE.Vector3(
    Math.sin(rig.yaw) * Math.cos(rig.pitch),
    Math.sin(rig.pitch),
    Math.cos(rig.yaw) * Math.cos(rig.pitch)
  ).multiplyScalar(rig.distance);

  camera.position.lerp(target.clone().add(offset), 1 - Math.exp(-10 * dt));

  // Collision: if an island is between the player and the camera, move the camera in front of it.
  // When the way is free again the lerp above moves the camera back out smoothly.
  const toCamera = camera.position.clone().sub(target);
  const free = freeFraction(target, toCamera);
  if (free < 1) camera.position.copy(target).addScaledVector(toCamera, Math.max(free, 0.12));

  // Shake: small random push that fades quickly
  lastShake.set(0, 0, 0);
  if (shakeAmount > 0.002) {
    lastShake.set((Math.random() - 0.5) * shakeAmount, (Math.random() - 0.5) * shakeAmount, (Math.random() - 0.5) * shakeAmount);
    camera.position.add(lastShake);
    shakeAmount *= Math.exp(-8 * dt);
  } else {
    shakeAmount = 0;
  }
  camera.lookAt(target);        // builds the VIEW matrix
}
