// Ember Isle: keyboard and mouse. Keys are edges: `consume` answers true once
// per press, so a tap of E gathers once instead of every frame.
export function makeInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    mouseX: 0,
    mouseY: 0,
    _pressed: new Set(),
    consume(name) {
      if (this._pressed.has(name)) {
        this._pressed.delete(name);
        return true;
      }
      return false;
    },
  };

  const keyMap = {
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
  };

  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code] !== undefined) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
    }
    if (e.repeat) return;
    if (e.code === 'KeyE') input._pressed.add('gather');
    if (e.code === 'Space') { input._pressed.add('swing'); e.preventDefault(); }
    if (e.code === 'KeyQ') input._pressed.add('eat');
    if (e.code === 'Digit1') input._pressed.add('build1');
    if (e.code === 'Digit2') input._pressed.add('build2');
    if (e.code === 'Digit3') input._pressed.add('build3');
    if (e.code === 'Enter') input._pressed.add('confirm');
    if (e.code === 'KeyP') input._pressed.add('pause');
    if (e.code === 'KeyM') input._pressed.add('mute');
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code] !== undefined) input[keyMap[e.code]] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    // A click near something gatherable gathers it; anywhere else swings the axe.
    input._pressed.add('click');
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}
