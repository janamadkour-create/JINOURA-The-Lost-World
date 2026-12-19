// main.js - sets up Three.js, runs the game loop, and controls menus, levels, score and timer.

import * as THREE from 'three';
import { camera, rig, setupCameraControls, resizeCamera, updateCamera, shake } from './camera.js';
import { levels, story } from './levels.js';
import { buildLevel, updateWorld, world } from './world.js';
import { player, resetPlayer, updatePlayer } from './player.js';
import { input } from './input.js';
import { initAudio, play, stopLoops, toggleMute, isMuted, setVolume, getVolume } from './audio.js';
import { setTheme } from './materials.js';
import { buildOuterWorld, updateOuterWorld } from './outerworld.js';

// ---------- Page elements ----------
const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const menu = $('menu'), hud = $('hud'), endScreen = $('endScreen'), storyScreen = $('storyScreen'), pauseScreen = $('pauseScreen');
const restartBtn = $('restartBtn'), nextBtn = $('nextBtn');

// ---------- Renderer and scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;                     // real-time shadows
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xff9ad5, 50, 230);

// Lights: hemisphere (sky colour from above, purple bounce from below) + ambient + sun with shadows + cool rim light
const hemi = new THREE.HemisphereLight(0xcdb8ff, 0x6a3c8f, 0.75);
scene.add(hemi, new THREE.AmbientLight(0xddccff, 0.25));
const sun = new THREE.DirectionalLight(0xfff0e0, 1.25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, near: 1, far: 140 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0x6fe7ff, 0.35);
rim.position.set(-20, 15, -25);
scene.add(rim);

scene.add(player.group);
setupCameraControls(canvas);

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeCamera();
});

// ---------- Game state ----------
let state = 'menu';          // 'menu', 'story', 'playing', 'paused', 'levelDone', 'won', 'lost'
let levelIndex = 0;
let score = 0;
let levelStartScore = 0;     // score at the start of this level (used for Retry)
let crystalCount = 0;
let timeLeft = 0;
let messageTimer = 0;
let elapsed = 0;
let lastTick = 99;           // last second for which the 'time is running out' tick was played

function showMessage(text, seconds) {
  $('messageText').textContent = text;
  messageTimer = seconds;
}

// Functions the player calls when something happens
const events = {
  crystal() { crystalCount += 1; score += 100; play('crystal', crystalCount - 1); },
  stomp() { score += 200; showMessage('Imp defeated! +200', 1.5); play('stomp'); shake(0.15); },
  hit(text, penalty) { timeLeft -= penalty; showMessage(text, 2); play('hit'); shake(0.4); },
  fall() { timeLeft -= 5; showMessage('You fell! -5 seconds', 2); play('fall'); }
};

// Builds the 3D world of a level (also used behind the menu)
function loadLevel(index) {
  const data = levels[index];
  setTheme(data.grass);
  scene.background = new THREE.Color(data.sky);
  scene.fog.color.set(data.sky);
  hemi.color.set(data.skyMid);
  sun.color.set(data.sun);
  buildLevel(scene, data);
  buildOuterWorld(world, index);                         // sliding blocks, dragons, fairies, villagers
  resetPlayer(world.start);
  crystalCount = 0;
  timeLeft = data.time;
}

function beginLevel() {
  loadLevel(levelIndex);
  levelStartScore = score;
  menu.classList.add('hidden');
  endScreen.classList.add('hidden');
  storyScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  showMessage(levels[levelIndex].intro, 6);
  rig.yaw = 0;
  rig.pitch = 0.4;
  rig.enabled = true;
  state = 'playing';
  lastTick = 99;
  stopLoops();
  play('start');
  canvas.requestPointerLock();
}

// The story opens before level 1; the Start button leads here, and 'Begin the Journey' starts the level
function startGame() {
  levelIndex = 0;
  score = 0;
  state = 'story';
  menu.classList.add('hidden');
  endScreen.classList.add('hidden');
  storyScreen.classList.remove('hidden');
  $('storyTitle').textContent = story.title;
  $('storyText').textContent = story.intro;
}

function showEndScreen(title, text, restartLabel, showNext, storyText = '') {
  rig.enabled = false;
  document.exitPointerLock();
  stopLoops();
  hud.classList.add('hidden');
  endScreen.classList.remove('hidden');
  $('endTitle').textContent = title;
  $('endText').textContent = text;
  $('endStory').textContent = storyText;          // the story continues on every end screen
  restartBtn.textContent = restartLabel;
  nextBtn.classList.toggle('hidden', !showNext);
}

function finishLevel() {
  score += Math.ceil(timeLeft) * 5;                    // bonus for time left
  const text = 'Crystals: ' + crystalCount + ' / ' + world.crystals.length + '. Score: ' + score + '.';
  if (levelIndex < levels.length - 1) {
    state = 'levelDone';
    play('complete');
    showEndScreen('Level Complete!', text, 'Replay Level', true, levels[levelIndex].after);
  } else {
    state = 'won';
    play('win');
    showEndScreen('You Win! The Realm Is Saved', text, 'Play Again', false, story.ending);
  }
}

function loseLevel() {
  state = 'lost';
  play('lose');
  showEndScreen('Time\'s Up!', 'You collected ' + crystalCount + ' of ' + levels[levelIndex].need + ' needed crystals.', 'Retry Level', false, '');
}

// ---------- Pause menu ----------
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  rig.enabled = false;
  document.exitPointerLock();                          // give the mouse back so the buttons can be clicked
  stopLoops();
  play('pause');
  pauseScreen.classList.remove('hidden');
}

function resumeGame(withSound) {
  if (state !== 'paused') return;
  state = 'playing';
  pauseScreen.classList.add('hidden');
  input.jump = false;                                  // a Space press made during the pause must not become a jump
  rig.enabled = true;
  if (withSound) play('resume');
  canvas.requestPointerLock();
}

function quitToMenu() {
  state = 'menu';
  rig.enabled = false;
  document.exitPointerLock();
  stopLoops();
  pauseScreen.classList.add('hidden');
  hud.classList.add('hidden');
  menu.classList.remove('hidden');
  levelIndex = 0;
  loadLevel(0);                                        // level 1 is shown behind the menu again
}

// Esc (the browser frees the mouse), P, or leaving the window pauses the game
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && state === 'playing') pauseGame();
});
window.addEventListener('blur', pauseGame);
window.addEventListener('keydown', e => {
  initAudio();                                         // sound may only start after a key press or click
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame(true);
  }
  if (e.code === 'KeyM') { toggleMute(); refreshSoundUi(); }
});

// ---------- Sound buttons and volume ----------
const soundButtons = document.querySelectorAll('.soundToggle');
const volumeSlider = $('volume');
function refreshSoundUi() {
  soundButtons.forEach(b => { b.textContent = isMuted() ? 'Sound: Off' : 'Sound: On'; });
  volumeSlider.value = Math.round(getVolume() * 100);
}
soundButtons.forEach(b => b.addEventListener('click', () => { toggleMute(); refreshSoundUi(); }));
volumeSlider.addEventListener('input', () => { setVolume(volumeSlider.value / 100); });
refreshSoundUi();

// Click sound on every button (the first click also starts the audio)
document.addEventListener('click', e => {
  if (e.target.closest('button')) { initAudio(); play('click'); }
}, true);

// ---------- Buttons ----------
$('startBtn').addEventListener('click', startGame);
$('storyBtn').addEventListener('click', beginLevel);
$('resumeBtn').addEventListener('click', () => resumeGame(false));
$('pauseRestartBtn').addEventListener('click', () => {
  score = levelStartScore;                             // restart this level from the pause menu
  beginLevel();
});
$('quitBtn').addEventListener('click', quitToMenu);
nextBtn.addEventListener('click', () => { levelIndex += 1; beginLevel(); });
restartBtn.addEventListener('click', () => {
  if (state === 'won') {
    startGame();                                       // play again from level 1
  } else {
    score = levelStartScore;                           // replay / retry the same level
    beginLevel();
  }
});

// ---------- HUD ----------
function updateHud() {
  const data = levels[levelIndex];
  $('levelText').textContent = data.name;
  $('scoreText').textContent = score;
  $('crystalText').textContent = crystalCount + ' / ' + data.need + ' needed';
  $('timerText').textContent = Math.ceil(timeLeft);
  if (messageTimer <= 0) $('messageText').textContent = '';
}

// ---------- Main loop ----------
const clock = new THREE.Clock();
loadLevel(0);                                          // level 1 is shown behind the menu

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);         // limit dt so lag does not break physics
  // While the game is paused the world stands still (the camera and the picture still update)
  if (state !== 'paused') {
    elapsed += dt;
    updateWorld(dt, elapsed);
    updateOuterWorld(world, dt, elapsed, player.pos);
  }

  if (state === 'playing') {
    updatePlayer(dt, events);
    timeLeft -= dt;
    messageTimer -= dt;

    // Goal: stand on the golden platform with enough crystals
    if (player.ground === world.final) {
      if (crystalCount >= levels[levelIndex].need) finishLevel();
      else showMessage('Collect ' + (levels[levelIndex].need - crystalCount) + ' more crystals to finish!', 0.5);
    }
    if (state === 'playing' && timeLeft <= 0) { timeLeft = 0; loseLevel(); }
    const sec = Math.ceil(timeLeft);                   // tick every second during the last 10 seconds
    if (sec > 10) lastTick = 99;
    else if (sec > 0 && sec !== lastTick && state === 'playing') { lastTick = sec; play('tick'); }
    updateHud();
  }

  updateCamera(player.pos, dt, state === 'menu' || state === 'story');

  // The sun (and its shadow camera) follows the player; the sky sphere follows the camera
  sun.position.set(player.pos.x + 20, player.pos.y + 40, player.pos.z + 15);
  sun.target.position.copy(player.pos);
  if (world.sky) world.sky.position.copy(camera.position);
  renderer.render(scene, camera);   // GPU applies: projection * view * model * vertex
}
animate();
