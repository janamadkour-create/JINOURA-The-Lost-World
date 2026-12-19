# JINOURA – The Lost World

A 3D platformer for a Computer Graphics course, built with **HTML, CSS, JavaScript and Three.js (WebGLRenderer)**. It is inspired by the colourful platforming of *Rayman Legends*: you play **Princess Nyra**, run and double-jump across five floating realms in a **royal purple** world, collect glowing crystals, glide with her helicopter ponytail, and reach the golden platform before time runs out.

No build tools, no frameworks, no external assets. All textures are generated in code.

## Project structure

```
index.html        page, HUD, menu / end screens, Three.js import map
style.css         royal purple styling
js/
  main.js         renderer, scene, lights, game loop, levels, score, timer, UI
  camera.js       third-person camera + mouse controls
  player.js       the girl character: model, movement, jump, glide, collisions
  world.js        builds a level (islands, crystals, bars, enemies) and animates it
  outerworld.js   extra world file: left/right sliding blocks, dragons, fairies and villagers
  audio.js        all sound effects (made with the Web Audio API, no sound files)
  levels.js       data for the 5 levels, their sky colours and the story text
  materials.js    materials and procedural textures
  input.js        keyboard state
README.md
```

## How to run

The game uses JavaScript modules, so browsers **block it if you double-click `index.html`** (`file://`). Use a local server. Internet is needed to load Three.js from the CDN.

**VS Code Live Server:** install the "Live Server" extension, then right-click `index.html` → **Open with Live Server**.

**Python:** run `python -m http.server 8000` inside the folder, then open `http://localhost:8000`.

## Controls

| Input | Action |
|-------|--------|
| W A S D / Arrow keys | Move (relative to the camera) |
| Space | Jump |
| Space again in the air | Double jump |
| Hold Space while falling | Glide (ponytail spins like a helicopter) |
| Mouse | Rotate the camera (click the game to lock the mouse) |
| Esc or P | Pause menu (Esc frees the mouse, so it also pauses). Press again to resume |
| M | Sound on / off |
| Touch crystals | Collect (+100 each) |
| Land on an imp | Defeat it (+200) |

## Game rules

- Each level has a time limit and a number of crystals you must collect. Stand on the **golden platform** with enough crystals to finish the level.
- Time left at the end gives a bonus (5 points per second).
- Falling off an island: respawn on the last island you stood on, **-5 s**.
- Spinning bar or imp touching you: knocked back, **-3 s**.
- Run out of time: **Retry Level**. Finish level 5 to win the game.

| Level | Theme | New idea |
|-------|-------|----------|
| 1 | Amethyst Meadow | Basic jumping |
| 2 | Violet Skies | Moving platform |
| 3 | Twilight Spinners | Rotating bars |
| 4 | Orchid Ruins | Imps + a sideways moving platform |
| 5 | Royal Citadel | Everything together |

## Graphics techniques (and where to find them)

1. **Primitive modeling:** the princess (`player.js`) uses cylinders (gown, arms, legs), spheres (head, eyes, hair, sleeves), tori (tiara, hem, sash), cones (ponytail, tiara spikes), octahedrons (gems) and a plane (cape). Trees, flowers and far islands in `world.js` use the same idea. Islands use box + cone (`world.js`). Crystals use octahedrons, imps use icosahedrons.
2. **Translation, rotation, scaling:**
   - Translation: island positions, bobbing crystals, moving platforms, patrolling imps.
   - Rotation: spinning crystals, rotating bars, ponytail, leg and arm swing, facing direction.
   - Scaling: crystals pulse, the rock under each island is stretched with `scale.set(1, 1.2, 1)`.
3. **Model, view, projection:** model matrix = each mesh's position/rotation/scale; view matrix = `camera.lookAt` (`camera.js`); projection matrix = `PerspectiveCamera`, rebuilt on resize. Three.js sends them to the vertex shader (`projection × view × model × vertex`).
4. **Perspective projection:** `new THREE.PerspectiveCamera(60, aspect, 0.1, 300)` in `camera.js`.
5. **Dynamic camera:** the camera sits on a sphere around the player; the mouse changes yaw and pitch and it follows smoothly.
6. **Lighting:** `AmbientLight` and `DirectionalLight` (`main.js`), plus a `PointLight` at every goal (`world.js`).
7. **Diffuse and specular:** all main materials are `MeshPhongMaterial` with `color`, `specular` and `shininess` (`materials.js`). Grass is matte, bars and crystals are shiny.
8. **Materials and textures:** grass and stone use procedural `CanvasTexture`s; plus gold, bar, imp, crystal (emissive), dress, skin and hair materials. Grass tint changes per level.
9. **Animation:** rotation and translation animation using a time step `dt` (`updateWorld`, `updatePlayer`).
10. **Physics-like effects:** gravity, jump, double jump, glide (reduced fall speed), landing, moving platforms carrying the player, knockback, stomping imps.

## Version 2 - what changed

- **Nyra:** big shiny eyes, lashes, brows, blush, smile, long hair with a fringe and a ribbon ponytail, a gold tiara with gems, a layered gown with a sash and bow, puffed sleeves, shoes, and a cape that flutters. Her arms spread out when she glides.
- **Realistic look:** real-time soft shadows (`PCFSoftShadowMap`, the shadow camera follows the player), hemisphere light + sun + a cool rim light, fog that matches each sky, richer textures (grass blades, rock layers and cracks, earth), earthy island sides, trees, flowers, grass tufts, horned imps, glowing crystal halos and a golden portal at the goal.
- **Colourful background:** a gradient sky dome in a different palette for every level (always with purple), glowing coloured clouds, a big sun beyond the goal, coloured twinkling stars, floating islands in the distance and drifting sparkles (`world.js`, colours in `levels.js`).
- **Story:** a story screen before level 1, a short story passage after every level, a short hint at the start of each level, and an epilogue after level 5 that ends with "To be continued..." (`levels.js`, `main.js`).

## Extra world file (`js/outerworld.js`)

- **Blocks that slide left and right:** from level 2 on, every second normal block slides sideways (`axis: 'x'`) and has gold arrows on its sides. Levels 4 and 5 already had a sideways block, so those levels now have more. Blocks with a rotating bar or an imp, the start and the goal never slide. The player rides along, and crystals now travel with their block (also on the blocks that move straight).
- **Dragons:** coloured dragons (body, neck, head, horns, spines, flapping wings, wavy tail) fly big circles beside the path. 2 dragons in level 1, one more per level, and a giant dragon in level 5.
- **Fairies:** 12 glowing fairies flit around the path, and 2 of them keep Nyra company.
- **Villagers:** friendly characters wave from the far floating islands.
- To tune it: change `amp`, `speed` and the `k % 2` rule in `addSwayingBlocks`, or `dragonCount` in `buildOuterWorld`.

## Pause menu, sound effects and camera collision

- **Pause menu** (`main.js`, `index.html`): Esc, P, or switching to another window pauses. The world, timer and sounds stop. Buttons: Resume, Restart Level, Main Menu, a Sound on/off button and a volume slider (saved in the browser).
- **Sound effects** (`audio.js`): jump, double jump, landing, footsteps, gliding wind, crystals (each crystal in a row sounds higher), imp stomp, hurt, falling, a tick in the last 10 seconds, level start, level complete, win, game over, pause and button clicks. Sound starts after the first click or key press, as browsers require.
- **Camera collision** (`camera.js`): a line from Nyra's head to the camera is tested against every island box (moving islands too). If an island is in the way, the camera moves in front of it, and slides back out smoothly when the way is free. The camera also shakes a little when Nyra is hurt or stomps an imp.

## Collision detection

- **Platforms:** inside the island's X/Z area and crossing its top while falling.
- **Crystals:** distance between the player's centre and the crystal.
- **Rotating bar:** the player position is converted into the bar's rotated coordinates, then a box test (you can jump over it).
- **Imps:** horizontal distance + vertical overlap. Coming down from above = stomp, otherwise it hurts.

## Requirements checklist

| Requirement | Status | File |
|-------------|--------|------|
| HTML + CSS + JS + Three.js WebGLRenderer | Done | all |
| 4–6 levels (5 built) | Done | `levels.js` |
| Floating islands, grass/stone look, goal platform | Done | `world.js` |
| Girl character from primitive shapes | Done | `player.js` |
| WASD/Arrows, Space jump, gravity, collision | Done | `player.js` |
| Double jump and glide | Done | `player.js` |
| Third-person camera, mouse rotation | Done | `camera.js` |
| Rotating glowing crystals, score | Done | `world.js`, `main.js` |
| Moving platforms, rotating obstacle, enemies | Done | `world.js`, `player.js` |
| Menu, score, timer, win, lose, restart, next level | Done | `index.html`, `main.js` |
| Translation, rotation, scaling | Done | see technique 2 |
| Model/view/projection, perspective | Done | techniques 3, 4 |
| Light source, diffuse + specular | Done | techniques 6, 7 |
| 2+ materials/textures | Done | `materials.js` |
| Code split into several files | Done | `js/` |

## Known limitations

- Platforms only collide from above (no side or underneath collision).
- The camera collides with islands only, not with trees, rotating bars or decorations.
- Keyboard and mouse only. Sound effects only, no music.
- Shadows need a normal GPU; on a very weak device lower `sun.shadow.mapSize` in `main.js` to 1024.
- Rayman Legends is only an inspiration for the style of play; all models, names and levels here are original.

## Tech

[Three.js](https://threejs.org/) r160 via the jsDelivr CDN.
