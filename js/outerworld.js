// outerworld.js - extra world file.
//   1. Blocks that slide LEFT and RIGHT (not only straight ahead), and crystals that ride on them.
//   2. The outer world: dragons flying in the sky, fairies flitting around, villagers waving from far islands.
// main.js calls buildOuterWorld() after every buildLevel() and updateOuterWorld() every frame.

import * as THREE from 'three';
import { mats, glowTexture } from './materials.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
const phong = (color, extra) => new THREE.MeshPhongMaterial(Object.assign({ color: color, specular: 0xffffff, shininess: 50 }, extra));

// ---------- Materials and shapes (made once, reused for every level) ----------
const dragonColors = [[0xe0307a, 0xff9ad5], [0x1fb5b0, 0x9ff0ff], [0xf2a31b, 0xffe08a], [0x4b3bd6, 0xb9a6ff], [0x6fd83a, 0xc6ff9a]];
const dragonMats = dragonColors.map(c => ({
  body: phong(c[0]),
  wing: phong(c[1], { side: THREE.DoubleSide, emissive: c[1], emissiveIntensity: 0.25 })
}));
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
const robeMats = [0xff5fb0, 0x5fd8e8, 0xffd54a, 0x9d6bff, 0xff9a5c].map(c => phong(c, { shininess: 15 }));
const hairMats = [0x3a1670, 0x8a4b1f, 0xf2c94c, 0xd23fa8].map(c => phong(c, { shininess: 30 }));
const skinMat = phong(0xffd7bd, { shininess: 20 });
const blackMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
const unitSphere = new THREE.SphereGeometry(1, 14, 10);

// Bat-like dragon wing, lying flat (trailing edge towards -z, because the dragon faces +z)
const wingShape = new THREE.Shape();
wingShape.moveTo(0, -0.2);
[[1.2, -0.7], [2.6, -0.3], [2.0, 0.2], [2.3, 0.9], [1.3, 0.5], [0.8, 1.1], [0.3, 0.6]].forEach(p => wingShape.lineTo(p[0], p[1]));
wingShape.closePath();
const wingGeo = new THREE.ShapeGeometry(wingShape);
wingGeo.rotateX(-Math.PI / 2);

// What is alive in the current level
const outer = { dragons: [], fairies: [], villagers: [] };

function ball(parent, mat, sx, sy, sz, x, y, z) {
  const m = new THREE.Mesh(unitSphere, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// =====================================================================
// 1. Blocks that move left and right
// =====================================================================
function addSwayingBlocks(world, levelIndex) {
  if (levelIndex === 0) return;                          // level 1 stays simple: basic jumping
  const last = world.platforms.length - 1;
  const eligible = [];
  world.platforms.forEach((plat, i) => {
    if (i === 0 || i === last || plat.mover) return;     // never the start, the goal or a block that already moves
    const p = plat.mesh.position;
    const hasSpinner = world.spinners.some(s => Math.abs(s.group.position.x - p.x) < 0.01 && Math.abs(s.group.position.z - p.z) < 0.01);
    const hasEnemy = world.enemies.some(e => e.plat === plat);
    if (!hasSpinner && !hasEnemy) eligible.push(i);
  });
  eligible.forEach((i, k) => {
    if (k % 2 !== 0) return;                             // every second block slides sideways
    const plat = world.platforms[i];
    // same mover format as levels.js: world.js moves it and the player rides along (axis 'x' = left and right)
    plat.mover = { axis: 'x', base: plat.mesh.position.x, amp: plat.w <= 4 ? 1.6 : 2.4, speed: 0.7 + levelIndex * 0.08 };
    [-1, 1].forEach(s => {                               // gold arrows on both sides: this block slides sideways
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 3), mats.gold);
      arrow.rotation.z = -s * Math.PI / 2;
      arrow.position.set(s * (plat.w / 2 + 0.5), -0.5, 0);
      plat.mesh.add(arrow);
    });
  });
}

// A crystal remembers where it sits on its block, so it travels with moving blocks (straight or sideways)
function linkCrystals(world) {
  world.crystals.forEach((c, j) => {
    const plat = world.platforms[j + 1];                 // crystals are made for platforms 1 .. last-1, in order
    c.plat = plat;
    c.offX = c.mesh.position.x - plat.mesh.position.x;
    c.offZ = c.mesh.position.z - plat.mesh.position.z;
  });
}

// =====================================================================
// 2. The outer world
// =====================================================================
function makeDragon(m) {
  const d = new THREE.Group();
  ball(d, m.body, 0.9, 0.8, 1.8, 0, 0, 0);               // body
  ball(d, m.body, 0.5, 0.5, 0.6, 0, 0.5, 1.6);           // neck
  ball(d, m.body, 0.42, 0.42, 0.55, 0, 0.95, 2.2);
  ball(d, m.body, 0.5, 0.42, 0.65, 0, 1.25, 2.85);       // head
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), m.body);
  snout.rotation.x = Math.PI / 2;                        // tip points forward (+z)
  snout.position.set(0, 1.15, 3.4);
  d.add(snout);
  [-1, 1].forEach(s => {
    ball(d, eyeMat, 0.09, 0.09, 0.09, 0.28 * s, 1.35, 3.0);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 6), mats.gold);
    horn.rotation.x = -0.6;                              // horns sweep backwards
    horn.position.set(0.25 * s, 1.65, 2.65);
    d.add(horn);
  });
  for (let k = 0; k < 5; k++) {                          // spines along the back
    const z = 1.2 - k * 0.6;
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 4), mats.gold);
    spine.position.set(0, 0.8 * Math.sqrt(1 - (z / 1.8) * (z / 1.8)) + 0.1, z);
    d.add(spine);
  }
  const wings = [-1, 1].map(s => {                       // wings flap around the shoulder
    const pivot = new THREE.Group();
    pivot.position.set(0.55 * s, 0.5, 0.2);
    const wing = new THREE.Mesh(wingGeo, m.wing);
    wing.scale.set(1.3 * s, 1, 1.3);
    pivot.add(wing);
    d.add(pivot);
    return { pivot: pivot, side: s };
  });
  const tail = [];                                       // tail: 7 segments, each one turns a little
  let parent = d;
  for (let i = 0; i < 7; i++) {
    const k = 1 - i * 0.12;
    const seg = new THREE.Group();
    seg.position.z = i === 0 ? -1.6 : -(1 - (i - 1) * 0.12);
    parent.add(seg);
    ball(seg, m.body, 0.5 * k, 0.45 * k, 0.75 * k, 0, 0, -0.5 * k);
    tail.push(seg);
    parent = seg;
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 4), mats.gold);
  tip.rotation.x = -Math.PI / 2;                         // tip points backwards (-z)
  tip.position.z = -1.0;
  parent.add(tip);
  return { group: d, wings: wings, tail: tail };
}

function makeFairy(color) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: color })));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skinMat);
  head.position.y = 0.17;
  g.add(head);
  const wingMat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => {
    const pivot = new THREE.Group();
    pivot.position.y = 0.05;
    const wing = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), wingMat);
    wing.rotation.x = -Math.PI / 2;                      // flat, like a real wing
    wing.position.x = 0.2 * s;
    pivot.add(wing);
    g.add(pivot);
    return { pivot: pivot, side: s };
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: color, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  halo.scale.setScalar(1.8);
  g.add(halo);
  return { group: g, wings: wings };
}

// A friendly villager: robe, head, hair, pointy hat, one arm that waves
function makeVillager() {
  const g = new THREE.Group();
  const robe = pick(robeMats);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 14), robe);
  body.position.y = 0.55;
  g.add(body);
  ball(g, skinMat, 0.22, 0.22, 0.22, 0, 1.28, 0);
  ball(g, pick(hairMats), 0.24, 0.2, 0.24, 0, 1.36, -0.04);
  [-1, 1].forEach(s => ball(g, blackMat, 0.035, 0.035, 0.035, 0.08 * s, 1.3, 0.19));
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 10), robe);
  hat.position.y = 1.7;
  g.add(hat);
  const armGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8);
  const rest = new THREE.Mesh(armGeo.clone().translate(0, -0.22, 0), skinMat);
  rest.position.set(-0.32, 0.95, 0);
  const arm = new THREE.Group();                         // the waving arm
  arm.position.set(0.32, 0.95, 0);
  arm.add(new THREE.Mesh(armGeo.clone().translate(0, 0.22, 0), skinMat));
  g.add(rest, arm);
  return { group: g, arm: arm };
}

export function buildOuterWorld(world, levelIndex) {
  outer.dragons = []; outer.fairies = []; outer.villagers = [];
  const gp = world.final.mesh.position;
  const length = Math.abs(gp.z);

  addSwayingBlocks(world, levelIndex);
  linkCrystals(world);

  // Dragons: they fly big circles beside the path (never over it). More dragons in later levels.
  const dragonCount = Math.min(6, 2 + levelIndex);
  for (let i = 0; i < dragonCount; i++) {
    const made = makeDragon(dragonMats[i % dragonMats.length]);
    const side = i % 2 ? 1 : -1;
    const cx = side * rnd(35, 60);
    made.group.scale.setScalar(rnd(1.6, 3));
    world.group.add(made.group);
    outer.dragons.push({
      d: made, cx: cx, cy: rnd(16, 40), cz: rnd(10, -(length + 40)),
      rx: rnd(10, Math.abs(cx) - 15), rz: rnd(25, 60),
      speed: (Math.random() < 0.5 ? -1 : 1) * rnd(0.12, 0.25), phase: rnd(0, 6.28), flap: rnd(3, 4.5)
    });
  }
  if (levelIndex === 4) {                                // level 5: one giant dragon guards the Citadel
    const boss = makeDragon(dragonMats[0]);
    boss.group.scale.setScalar(6);
    world.group.add(boss.group);
    outer.dragons.push({ d: boss, cx: -75, cy: 50, cz: gp.z - 10, rx: 20, rz: 60, speed: 0.08, phase: 0, flap: 2 });
  }

  // Fairies: wander around the path, and two of them keep Nyra company
  const fairyColors = [0xff9ad5, 0x9ff0ff, 0xffe066, 0xd0a6ff];
  for (let i = 0; i < 12; i++) {
    const made = makeFairy(fairyColors[i % fairyColors.length]);
    world.group.add(made.group);
    outer.fairies.push({
      f: made, follow: i < 2, ax: rnd(-8, 8), ay: rnd(2, 10), az: rnd(5, -(length + 5)),
      r: i < 2 ? 2.5 : 3, f1: rnd(0.5, 1), f2: rnd(0.8, 1.4), ph: rnd(0, 6.28)
    });
  }

  // Villagers: wave from the far islands, turned towards the path
  world.far.slice(0, 6).forEach((island, i) => {
    const r = island.children[0].geometry.parameters.radiusTop;
    const count = i % 3 === 0 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const v = makeVillager();
      v.group.scale.setScalar(1.8);
      v.group.position.set((k ? -1 : 1) * r * 0.55, 0.5, rnd(-1, 1));
      v.group.rotation.y = island.position.x > 0 ? -Math.PI / 2 : Math.PI / 2;
      island.add(v.group);
      outer.villagers.push({ v: v, ph: rnd(0, 6.28) });
    }
  });
}

// Called every frame (after updateWorld)
export function updateOuterWorld(world, dt, elapsed, playerPos) {
  // Crystals ride on their block
  world.crystals.forEach(c => {
    if (!c.plat) return;
    c.mesh.position.x = c.plat.mesh.position.x + c.offX;
    c.mesh.position.z = c.plat.mesh.position.z + c.offZ;
  });

  outer.dragons.forEach(D => {
    const a = D.phase + elapsed * D.speed;
    const g = D.d.group;
    g.position.set(D.cx + Math.cos(a) * D.rx, D.cy + Math.sin(a * 2 + D.phase) * 3, D.cz + Math.sin(a) * D.rz);
    g.rotation.y = Math.atan2(-Math.sin(a) * D.rx * D.speed, Math.cos(a) * D.rz * D.speed);   // face the flying direction
    g.rotation.z = Math.sign(D.speed) * 0.2;                                                   // lean into the turn
    D.d.wings.forEach(w => { w.pivot.rotation.z = w.side * Math.sin(elapsed * D.flap + D.phase) * 0.7; });
    D.d.tail.forEach((seg, i) => { seg.rotation.y = Math.sin(elapsed * 3 - i * 0.7 + D.phase) * 0.25; });
  });

  outer.fairies.forEach(F => {
    const g = F.f.group;
    const cx = F.follow && playerPos ? playerPos.x : F.ax;
    const cy = F.follow && playerPos ? playerPos.y + 2 : F.ay;
    const cz = F.follow && playerPos ? playerPos.z : F.az;
    g.position.set(cx + Math.sin(elapsed * F.f1 + F.ph) * F.r,
                   cy + Math.sin(elapsed * F.f2 + F.ph * 2) * 0.8,
                   cz + Math.cos(elapsed * F.f1 * 0.8 + F.ph) * F.r);
    F.f.wings.forEach(w => { w.pivot.rotation.z = w.side * Math.sin(elapsed * 30 + F.ph) * 0.9; });
  });

  outer.villagers.forEach(V => { V.v.arm.rotation.z = -0.5 + Math.sin(elapsed * 6 + V.ph) * 0.4; });
}
