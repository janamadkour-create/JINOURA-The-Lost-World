// levels.js - the data for all 5 levels (and the story). The player always walks towards -z.
//
// Each platform is:  [x, top height, z, width, depth, options]
//   - the FIRST platform is the start, the LAST platform is the golden goal
//   - one crystal is placed above every platform in between
//   - options (all optional):
//       move: ['z' or 'x', distance, speed]   -> moving platform
//       spinner: speed                        -> rotating bar in the middle
//       enemy: true                           -> a shadow imp that patrols
//
// Colours of each level: sky = horizon (also the fog), skyMid / skyTop = higher up in the sky,
// clouds = colours of the glowing clouds, sun = colour of the sun and its light.

export const levels = [
  {
    name: 'Level 1 - Amethyst Meadow',
    time: 90, need: 3,
    sky: 0xffb08a, skyMid: 0xa24bd6, skyTop: 0x2d1b7a,
    clouds: [0xff7bd5, 0x7be8ff, 0xffd86b, 0xc49bff], sun: 0xfff0c8,
    intro: "The meadow has lost its glow. Gather the crystals and find the golden beam.",
    after: "The meadow blooms again, pink and gold. A voice drifts down from the clouds: 'Well done, little princess. The sky is waiting.'",
    grass: [0xb388ff, 0xc9a0ff, 0x9c6bff],
    platforms: [
      [0, 0, 0, 8, 8], [0, 0.5, -9, 5, 5], [0, 1, -16, 5, 5],
      [4, 1.5, -23, 5, 5], [0, 2, -30, 5, 5], [0, 2.5, -39, 8, 8]
    ]
  },
  {
    name: 'Level 2 - Violet Skies',
    time: 100, need: 4,
    sky: 0x5fd8e8, skyMid: 0x8a4fe0, skyTop: 0x1f2f8f,
    clouds: [0xff9ad5, 0x9ff0ff, 0xd0a6ff, 0xffffff], sun: 0xe8f4ff,
    intro: "The islands drift on the wind. Ride the moving platform!",
    after: "The violet clouds part, and the first shard of the Heart glows warm in Nyra's hands. Far below, something dark begins to stir.",
    grass: [0xa066ff, 0x8b5cf6, 0xd08cff],
    platforms: [
      [0, 0, 0, 8, 8], [5, 0.5, -8, 4, 4], [5, 1, -15, 4, 4, { move: ['z', 2.5, 0.8] }],
      [5, 1.5, -24, 5, 5], [-2, 2, -31, 5, 5], [-2, 2.5, -38, 4, 4], [-2, 3, -47, 8, 8]
    ]
  },
  {
    name: 'Level 3 - Twilight Spinners',
    time: 110, need: 4,
    sky: 0xff6f91, skyMid: 0x7a2fb5, skyTop: 0x180a45,
    clouds: [0xff9a5c, 0xff5fb0, 0x8f7bff, 0xffd86b], sun: 0xffd2a0,
    intro: "Morwen's spinning bars guard the twilight. Time your jumps!",
    after: "The Queen's spinning traps fall still. Nyra hears laughter in the ruins ahead: the shadow imps know she is coming.",
    grass: [0x9b5de5, 0xc77dff, 0x7b4fd6],
    platforms: [
      [0, 0, 0, 8, 8], [0, 0.5, -9, 5, 5], [0, 1, -19, 10, 10, { spinner: 1.5 }],
      [0, 2, -30, 5, 5], [5, 2.5, -37, 4, 4], [5, 3, -44, 4, 4, { move: ['z', 3, 0.8] }],
      [0, 3.5, -54, 10, 10, { spinner: 1.8 }], [0, 4, -66, 8, 8]
    ]
  },
  {
    name: 'Level 4 - Orchid Ruins',
    time: 120, need: 5,
    sky: 0xffc2a0, skyMid: 0xd04fc0, skyTop: 0x4a1a7a,
    clouds: [0xffa6e8, 0xb48cff, 0x7bffd8, 0xffe08a], sun: 0xffe2d0,
    intro: "Shadow imps lurk in the ruins. Jump on their heads!",
    after: "The imps scatter, and the ruins glitter with colour once more. At the end of the sky, the Royal Citadel rises like a purple star.",
    grass: [0xe879f9, 0xc084fc, 0xf0abfc],
    platforms: [
      [0, 0, 0, 8, 8], [0, 0.5, -9, 6, 6, { enemy: true }], [-5, 1, -17, 4, 4],
      [2, 1.5, -24, 6, 6, { enemy: true }], [4, 2, -32, 4, 4, { move: ['x', 4, 0.9] }],
      [4, 2.5, -40, 6, 6], [-3, 3, -48, 4, 4], [-3, 3.5, -58, 10, 10, { spinner: 2 }],
      [-3, 4, -70, 8, 8]
    ]
  },
  {
    name: 'Level 5 - Royal Citadel',
    time: 150, need: 7,
    sky: 0xff59d0, skyMid: 0x5a1fa8, skyTop: 0x0d0630,
    clouds: [0x59f0ff, 0xff59d0, 0x9d6bff, 0x6bffb8], sun: 0xfff2a8,
    intro: "The Royal Citadel. Everything Morwen has is waiting. Be brave, Nyra!",
    grass: [0x8b5cf6, 0xd946ef, 0xa855f7],
    platforms: [
      [0, 0, 0, 8, 8], [0, 0.5, -9, 4, 4], [0, 1, -17, 4, 4, { move: ['z', 3, 0.9] }],
      [0, 1.5, -27, 6, 6, { enemy: true }], [6, 2, -34, 4, 4], [3, 2.5, -41, 4, 4, { move: ['x', 4, 1] }],
      [0, 3, -51, 10, 10, { spinner: 2 }], [0, 3.5, -61, 4, 4], [0, 4, -69, 4, 4, { move: ['z', 3, 1.1] }],
      [0, 4.5, -80, 10, 10, { spinner: 2.4 }], [0, 5, -92, 8, 8]
    ]
  }
];

// The story, told in short screens: before level 1, after every level, and after the last level.
export const story = {
  title: 'The Legend of Nyra',
  intro: [
    'Jinoura was a kingdom of a thousand colours, floating in the sky and lit by the Heart Crystal.',
    "Then the Shadow Queen Morwen shattered the Heart, and its royal crystals scattered across five lost realms. The colours began to fade.",
    "Princess Nyra is the last keeper of the Heart's light. Follow the golden beam, gather the crystals, and bring the colours home."
  ].join('\n\n'),
  ending: [
    'Nyra raises the last crystal. The shards sing, join together, and the Heart Crystal blazes whole above the Citadel.',
    "Colour floods back into Jinoura: gold, pink, teal and royal purple. The islands drift home and the Shadow Queen's spell breaks.",
    'But on the far horizon a new light flickers, calling from beyond the clouds. Another lost world is waiting for its princess.',
    'To be continued...'
  ].join('\n\n')
};
