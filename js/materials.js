// materials.js - all materials and textures used by the game.
// MeshPhongMaterial gives us diffuse colour (color) and specular highlights (specular + shininess).

import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
const gray = (v, a) => 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')';

// Procedural 128x128 texture drawn on a 2D canvas (no image files needed).
// It is grey-scale: the material colour tints it.
function makeTexture(kind) {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const base = { grass: 170, earth: 150, stone: 175 }[kind];
  g.fillStyle = gray(base, 1);
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2500; i++) {                         // fine speckles
    g.fillStyle = gray(Math.floor(rnd(base - 45, base + 55)), 0.6);
    g.fillRect(rnd(0, S), rnd(0, S), 2, 2);
  }
  if (kind === 'grass') {                                  // blades of grass
    for (let i = 0; i < 900; i++) {
      const x = rnd(0, S), y = rnd(0, S);
      g.strokeStyle = gray(Math.floor(rnd(120, 255)), 0.8);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 9)); g.stroke();
    }
  } else if (kind === 'stone') {                           // rock layers and cracks
    g.strokeStyle = gray(60, 0.55); g.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = i * 20 + rnd(0, 8);
      g.beginPath(); g.moveTo(0, y);
      for (let x = 16; x <= S; x += 16) g.lineTo(x, y + rnd(-4, 4));
      g.stroke();
    }
    g.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      let x = rnd(0, S), y = rnd(0, S);
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += rnd(-10, 10); y += rnd(4, 12); g.lineTo(x, y); }
      g.stroke();
    }
  } else {                                                 // earth with pebbles
    for (let i = 0; i < 60; i++) {
      g.fillStyle = gray(Math.floor(rnd(90, 210)), 0.7);
      g.beginPath(); g.arc(rnd(0, S), rnd(0, S), rnd(1, 3.5), 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Soft round glow (white centre fading to transparent): used for clouds, sun, stars and sparkles.
function makeGlow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const glowTexture = makeGlow();

const grassTexture = makeTexture('grass');
const stoneTexture = makeTexture('stone');
const earthTexture = makeTexture('earth');

function phong(color, specular, shininess, extra) {
  return new THREE.MeshPhongMaterial(Object.assign({ color: color, specular: specular, shininess: shininess }, extra));
}

export const mats = {
  // Platforms: textured stone, earth (island sides), grass (tint changes per level)
  stone: phong(0x9a86c4, 0x443366, 12, { map: stoneTexture }),
  earth: phong(0x8a5a8c, 0x221133, 5, { map: earthTexture }),
  grass: [0, 1, 2, 3].map(() => phong(0xffffff, 0x332244, 6, { map: grassTexture })),
  gold: phong(0xffc933, 0xffffaa, 90),
  // Obstacles
  bar: phong(0xe0307a, 0xffffff, 100),
  enemy: phong(0x2a1a40, 0xaa66ff, 60, { emissive: 0x220044 }),
  // Crystals: shiny and emissive, so they glow
  crystal: [0xffd54a, 0xff7bd5, 0x7be8ff].map(c =>
    phong(c, 0xffffff, 120, { emissive: c, emissiveIntensity: 0.7 })),

  // Princess Nyra
  dress: phong(0x8a35e0, 0xffffff, 60),
  dress2: phong(0xe4ccff, 0xffffff, 40),
  sash: phong(0xff5fb0, 0xffffff, 80),
  cape: phong(0xd23fa8, 0xffffff, 30, { side: THREE.DoubleSide }),
  skin: phong(0xffd7bd, 0x664444, 25),
  hair: phong(0x4a1a8c, 0xcc99ff, 60),
  eyeWhite: phong(0xffffff, 0xffffff, 80),
  iris: phong(0x7a3cff, 0xffffff, 100, { emissive: 0x2a0a66 }),
  lip: phong(0xe0507e, 0xffffff, 60),
  shoe: phong(0xffd54a, 0xffffff, 90),
  gem: phong(0xff5fd0, 0xffffff, 120, { emissive: 0xaa2288 }),
  black: new THREE.MeshBasicMaterial({ color: 0x111111 }),
  white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  blush: new THREE.MeshBasicMaterial({ color: 0xff8fb8, transparent: true, opacity: 0.55 }),

  // Scenery: trees, flowers
  trunk: phong(0x6b4a5e, 0x222222, 8),
  stem: phong(0x4fbf8a, 0x224422, 10),
  leaves: [0xb36bff, 0xff7bd5, 0x62e0c8, 0xffa24a].map(c =>
    phong(c, 0xffffff, 25, { emissive: c, emissiveIntensity: 0.12 })),
  flowers: [0xff7bd5, 0xffe066, 0x7be8ff, 0xffffff, 0xff9a5c].map(c =>
    phong(c, 0xffffff, 60, { emissive: c, emissiveIntensity: 0.3 }))
};

// Changes the grass colours when a new level starts
export function setTheme(grassColors) {
  mats.grass.forEach((m, i) => m.color.set(grassColors[i % grassColors.length]));
}
