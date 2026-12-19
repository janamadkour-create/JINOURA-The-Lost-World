// input.js - keyboard state.

export const keys = {};            // keys[code] is true while that key is held
export const input = { jump: false };   // set to true for ONE press of Space (used for double jump)

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && !e.repeat) input.jump = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});

window.addEventListener('keyup', e => { keys[e.code] = false; });
