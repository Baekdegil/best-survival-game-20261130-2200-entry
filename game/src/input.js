// Keyboard and mouse state for the game. Keys are tracked by code so WASD and
// arrows both work; clicks are delivered as world-space events the game loop
// consumes once, and the crafting/build menus read the same mouse position.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, worldX: 0, worldY: 0, down: false, clicked: false, rightClicked: false };
  let wheelDelta = 0;

  function updateMousePosition(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    mouse.y = (event.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => { keys.delete(event.code); });
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });
  canvas.addEventListener('mousemove', updateMousePosition);
  canvas.addEventListener('mousedown', (event) => {
    updateMousePosition(event);
    mouse.down = true;
    if (event.button === 0) mouse.clicked = true;
    if (event.button === 2) mouse.rightClicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (event) => { event.preventDefault(); });
  canvas.addEventListener('wheel', (event) => { event.preventDefault(); wheelDelta += event.deltaY; }, { passive: false });

  return {
    keys,
    mouse,
    isDown(code) { return keys.has(code); },
    wasPressed(code) { return pressed.has(code); },
    consumeClick() { const clicked = mouse.clicked; mouse.clicked = false; return clicked; },
    consumeRightClick() { const clicked = mouse.rightClicked; mouse.rightClicked = false; return clicked; },
    consumeWheel() { const delta = wheelDelta; wheelDelta = 0; return delta; },
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    endFrame() { pressed.clear(); },
  };
}
