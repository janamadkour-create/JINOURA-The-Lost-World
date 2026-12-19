// world.js - builds a level from the data in levels.js and animates everything except the player.

import * as THREE from 'three';
import { mats, glowTexture } from './materials.js';

// Everything the other files need to know about the current level
export const world = {
  group: null,        // all level objects live inside this group
  platforms: [], crystals: [], spinners: [], enemies: [], far: [],
  start: new THREE.Vector3(),
  final: null,        // the golden goal platform
  beam: null, sky: null, dust: null
};

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];

// Shared shapes for the scenery
const shapes = {
  trunk: new THREE.CylinderGeometry(0.1, 0.16, 1.1, 8),
  leaf: new THREE.IcosahedronGeometry(0.7, 1),
  stem: new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5),
  bloom: new THREE.SphereGeometry(0.09, 8, 6),
  tuft: new THREE.ConeGeometry(0.05, 0.4, 4),
  horn: new THREE.ConeGeometry(0.1, 0.3, 6)
};

function makeTree(size) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(shapes.trunk, mats.trunk);
  trunk.position.y = 0.55;
  tree.add(trunk);
  const leafMat = pick(mats.leaves);
  [[0, 1.5, 0, 1], [0.35, 1.2, 0.1, 0.7], [-0.3, 1.25, -0.1, 0.75]].forEach(l => {
    const leaf = new THREE.Mesh(shapes.leaf, leafMat);
    leaf.position.set(l[0], l[1], l[2]);
    leaf.scale.setScalar(l[3]);
    tree.add(leaf);
  });
  tree.scale.setScalar(size);
  return tree;
}

function makeFlower() {
  const flower = new THREE.Group();
  const stem = new THREE.Mesh(shapes.stem, mats.stem);
  stem.position.y = 0.15;
  const bloom = new THREE.Mesh(shapes.bloom, pick(mats.flowers));
  bloom.position.y = 0.33;
  flower.add(stem, bloom);
  return flower;
}

// Trees in the back corners, flowers and grass tufts near the edges (the middle stays clear for the path)
function decorate(g, w, d, grassIndex) {
  const edgePoint = () => {
    const side = Math.random() < 0.5 ? -1 : 1;
    return Math.random() < 0.5
      ? [side * rnd(w / 2 - 0.8, w / 2 - 0.3), rnd(-d / 2 + 0.3, d / 2 - 0.3)]
      : [rnd(-w / 2 + 0.3, w / 2 - 0.3), side * rnd(d / 2 - 0.8, d / 2 - 0.3)];
  };
  if (w >= 6) {
    const corners = w >= 8 ? [-1, 1] : [Math.random() < 0.5 ? -1 : 1];
    corners.forEach(c => {
      const tree = makeTree(rnd(0.9, 1.3));
      tree.position.set(c * (w / 2 - 0.7), 0, -d / 2 + 0.7);
      g.add(tree);
    });
  }
  const count = Math.max(3, Math.min(9, Math.round(w * d / 8)));
  for (let i = 0; i < count; i++) {
    const p = edgePoint();
    const flower = makeFlower();
    flower.position.set(p[0], 0, p[1]);
    g.add(flower);
    const q = edgePoint();
    const tuft = new THREE.Mesh(shapes.tuft, mats.grass[grassIndex % 4]);
    tuft.position.set(q[0], 0.2, q[1]);
    tuft.rotation.z = rnd(-0.3, 0.3);
    g.add(tuft);
  }
}

// One floating island. (x, top, z) = centre of its top surface.
function makePlatform(x, top, z, w, d, grassIndex, isGoal) {
  const group = new THREE.Group();
  group.position.set(x, top, z);                      // TRANSLATION

  const topMat = isGoal ? mats.gold : mats.grass[grassIndex % 4];
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d),
    [mats.earth, mats.earth, topMat, mats.earth, mats.earth, mats.earth]);   // face 2 = top
  box.position.y = -0.5;
  group.add(box);

  // Upside-down 5-sided cone = rocky bottom of the island
  const rock = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.55, 4, 5), mats.stone);
  rock.rotation.z = Math.PI;                          // ROTATION: point downwards
  rock.scale.set(1, 1.2, 1);                          // SCALING: 20% taller
  rock.position.y = -3.4;
  group.add(rock);

  if (!isGoal) decorate(group, w, d, grassIndex);

  world.group.add(group);
  return {
    mesh: group, w: w, d: d, top: top,
    mover: null, delta: new THREE.Vector3(),
    spawn: new THREE.Vector3(x, top, z + d / 2 - 1)   // respawn point: the entrance edge of the island
  };
}

// A small decorative island in the distance (no collision)
function makeFarIsland() {
  const g = new THREE.Group();
  const r = rnd(3, 7);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 1, 12), [mats.earth, mats.grass[Math.floor(rnd(0, 4))], mats.earth]));
  const rock = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, r * 1.6, 6), mats.stone);
  rock.rotation.z = Math.PI;
  rock.position.y = -(0.5 + r * 0.8);
  g.add(rock);
  const tree = makeTree(rnd(1, 1.8));
  tree.position.set(rnd(-r / 3, r / 3), 0.5, rnd(-r / 3, r / 3));
  g.add(tree);
  return g;
}

// Big sphere around the camera with a purple-to-horizon colour gradient
function makeSky(data) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(data.skyTop) },
      mid: { value: new THREE.Color(data.skyMid) },
      low: { value: new THREE.Color(data.sky) }
    },
    vertexShader: 'varying vec3 vPos;\nvoid main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 c = mix(low, mid, smoothstep(0.0, 0.3, abs(h)));
        if (h > 0.0) c = mix(c, top, smoothstep(0.25, 0.9, h));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}

function glowSprite(color, opacity, additive) {
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: color, transparent: true, opacity: opacity,
    depthWrite: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  }));
}

export function buildLevel(scene, data) {
  // Remove the previous level
  if (world.group) {
    scene.remove(world.group);
    world.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }
  world.group = new THREE.Group();
  scene.add(world.group);
  world.platforms = []; world.crystals = []; world.spinners = []; world.enemies = []; world.far = [];

  const last = data.platforms.length - 1;

  data.platforms.forEach((p, i) => {
    const [x, top, z, w, d, opts = {}] = p;
    const plat = makePlatform(x, top, z, w, d, i, i === last);
    world.platforms.push(plat);

    // Moving platform
    if (opts.move) plat.mover = { axis: opts.move[0], base: opts.move[0] === 'x' ? x : z, amp: opts.move[1], speed: opts.move[2] };

    // Rotating obstacle: a bar on a post
    if (opts.spinner) {
      const group = new THREE.Group();
      group.position.set(x, top, z);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 1, 0.6), mats.bar);
      bar.position.y = 0.5;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 10), mats.stone);
      post.position.y = 0.7;
      group.add(bar, post);
      world.group.add(group);
      world.spinners.push({ group: group, length: w - 2, thickness: 0.6, height: 1, speed: opts.spinner });
    }

    // Enemy that patrols left and right on the island: a shadow imp with horns and glowing eyes
    if (opts.enemy) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), mats.enemy);
      const eyeGeo = new THREE.SphereGeometry(0.1, 8, 8);
      const eye1 = new THREE.Mesh(eyeGeo, mats.crystal[1]);
      eye1.position.set(-0.2, 0.1, 0.42);
      const eye2 = eye1.clone();
      eye2.position.x = 0.2;
      const horn1 = new THREE.Mesh(shapes.horn, mats.enemy);
      horn1.position.set(-0.25, 0.5, 0);
      horn1.rotation.z = 0.4;
      const horn2 = horn1.clone();
      horn2.position.x = 0.25;
      horn2.rotation.z = -0.4;
      mesh.add(eye1, eye2, horn1, horn2);
      world.group.add(mesh);
      world.enemies.push({ mesh: mesh, plat: plat, range: w / 2 - 1.2, alive: true, size: 1 });
    }

    // One crystal above every platform except the start and the goal
    if (i > 0 && i < last) {
      let cx = x, cz = z;
      if (opts.spinner) { cx = x + w / 2 - 1.5; cz = z + d / 2 - 1.5; }   // keep it away from the bar
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), mats.crystal[i % 3]);
      mesh.position.set(cx, top + 1.2, cz);
      const halo = glowSprite(mats.crystal[i % 3].color, 0.55, true);     // soft glow around the crystal
      halo.scale.setScalar(3);
      mesh.add(halo);
      world.group.add(mesh);
      world.crystals.push({ mesh: mesh, baseY: top + 1.2, collected: false });
    }
  });

  world.final = world.platforms[last];
  const first = world.platforms[0];
  world.start.set(first.mesh.position.x, first.top, first.mesh.position.z);

  // Goal: a tall beam of light, a second light source and a golden portal ring
  const gp = world.final.mesh.position;
  world.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 25, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.3 }));
  world.beam.position.set(gp.x, gp.y + 12.5, gp.z);
  const goalLight = new THREE.PointLight(0xffd45a, 1.5, 30);
  goalLight.position.set(gp.x, gp.y + 3, gp.z);
  const portal = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.14, 12, 40), mats.gold);
  portal.position.set(gp.x, gp.y + 2, gp.z - 2);
  const portalGlow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshBasicMaterial({ color: 0xff7bd5, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  portalGlow.position.copy(portal.position);
  world.group.add(world.beam, goalLight, portal, portalGlow);

  // ----- Background: colourful sky, glowing clouds, sun, coloured stars, far islands, sparkles -----
  const length = Math.abs(gp.z);
  world.sky = makeSky(data);
  world.group.add(world.sky);

  for (let i = 0; i < 16; i++) {                       // big soft clouds in the level's colours
    const cloud = glowSprite(data.clouds[i % data.clouds.length], rnd(0.25, 0.5), false);
    cloud.position.set((i % 2 ? 1 : -1) * rnd(40, 160), rnd(-10, 60), rnd(40, -(length + 150)));
    cloud.scale.set(rnd(60, 130), rnd(30, 60), 1);
    world.group.add(cloud);
  }

  const sun = glowSprite(data.sun, 1, true);           // the sun waits beyond the goal
  sun.position.set(gp.x + 30, 35, gp.z - 110);
  sun.scale.setScalar(110);
  const sunCore = glowSprite(0xffffff, 1, true);
  sunCore.position.copy(sun.position);
  sunCore.scale.setScalar(35);
  world.group.add(sun, sunCore);

  const starColors = [0xffffff, 0xffd9ff, 0xbfe9ff, 0xffe9a8, 0xd3b3ff].map(c => new THREE.Color(c));
  const starPos = [], starCol = [];
  for (let i = 0; i < 260; i++) {
    starPos.push((Math.random() - 0.5) * 300, rnd(5, 100), 30 - Math.random() * (length + 150));
    const c = pick(starColors);
    starCol.push(c.r, c.g, c.b);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starCol, 3));
  world.group.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 1.8, map: glowTexture, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false
  })));

  for (let i = 0; i < 10; i++) {                       // small floating islands with trees, far from the path
    const island = makeFarIsland();
    island.userData.baseY = rnd(-6, 20);
    island.position.set((i % 2 ? 1 : -1) * rnd(22, 70), island.userData.baseY, rnd(20, -(length + 60)));
    world.group.add(island);
    world.far.push(island);
  }

  const sparkPos = [], sparkCol = [];                  // floating sparkles (fireflies / petals)
  const sparkColors = [0xff9ad5, 0xffe066, 0x9ff0ff, 0xd0a6ff, 0xffffff].map(c => new THREE.Color(c));
  for (let i = 0; i < 140; i++) {
    sparkPos.push(rnd(-25, 25), rnd(-3, 15), rnd(15, -(length + 15)));
    const c = pick(sparkColors);
    sparkCol.push(c.r, c.g, c.b);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.Float32BufferAttribute(sparkCol, 3));
  world.dust = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    size: 0.5, map: glowTexture, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  world.group.add(world.dust);

  // Shadows: everything solid casts and receives them (the shadow camera follows the player, see main.js)
  world.group.traverse(o => {
    if (o.isMesh && o !== world.sky && !(o.material.isMeshBasicMaterial)) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
}

// Animations. Called every frame; elapsed = seconds since the start.
export function updateWorld(dt, elapsed) {
  // Crystals: rotate, float up and down, pulse in size
  world.crystals.forEach((c, i) => {
    c.mesh.rotation.y += 2 * dt;                                      // ROTATION
    c.mesh.position.y = c.baseY + Math.sin(elapsed * 2 + i) * 0.15;   // TRANSLATION
    c.mesh.scale.setScalar(1 + Math.sin(elapsed * 3 + i) * 0.1);      // SCALING
  });
  mats.crystal.forEach(m => { m.emissiveIntensity = 0.7 + Math.sin(elapsed * 3) * 0.3; });

  // Rotating bars
  world.spinners.forEach(s => { s.group.rotation.y += s.speed * dt; });

  // Moving platforms: store how far they moved so the player can ride along
  world.platforms.forEach(p => {
    if (!p.mover) return;
    const old = p.mesh.position[p.mover.axis];
    p.mesh.position[p.mover.axis] = p.mover.base + Math.sin(elapsed * p.mover.speed) * p.mover.amp;
    p.delta.set(0, 0, 0);
    p.delta[p.mover.axis] = p.mesh.position[p.mover.axis] - old;
  });

  // Enemies walk left and right
  world.enemies.forEach(e => {
    if (!e.alive) return;
    e.mesh.position.set(
      e.plat.mesh.position.x + Math.sin(elapsed * 1.5) * e.range,
      e.plat.top + 0.5 + Math.abs(Math.sin(elapsed * 4)) * 0.2,
      e.plat.mesh.position.z);
    e.mesh.rotation.y += 3 * dt;
  });

  // Far islands bob gently, sparkles drift
  world.far.forEach((f, i) => { f.position.y = f.userData.baseY + Math.sin(elapsed * 0.5 + i) * 0.7; });
  if (world.dust) {
    world.dust.position.y = Math.sin(elapsed * 0.6) * 0.6;
    world.dust.position.x = Math.sin(elapsed * 0.3) * 0.8;
  }
  if (world.beam) world.beam.rotation.y += dt;
}
