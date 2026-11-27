// Pos Udara — keyboard and mouse, both steering the same plane.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    climb: 0,
    throttleUp: false,
    throttleDown: false,
    brake: false,
    steerY: null,
    steerAt: 0,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
  };

  function refresh() {
    input.climb = (keys.has('ArrowUp') || keys.has('KeyW') ? -1 : 0)
      + (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
    input.throttleUp = keys.has('ArrowRight') || keys.has('KeyD');
    input.throttleDown = keys.has('ArrowLeft') || keys.has('KeyA');
    input.brake = keys.has('Space');
    // A mouse steer fades out 1.5 s after the pointer stops moving.
    if (input.steerY !== null && performance.now() - input.steerAt > 1500) input.steerY = null;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyP') input.pausePressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.height / rect.height;
    input.steerY = (event.clientY - rect.top) * scale;
    input.steerAt = performance.now();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.height / rect.height;
    input.steerY = (event.clientY - rect.top) * scale;
    input.steerAt = performance.now();
    input.startPressed = true;
  });
  window.addEventListener('blur', () => {
    keys.clear();
    input.steerY = null;
    refresh();
  });
  return input;
}

export function consumePresses(input) {
  const pressed = {
    start: input.startPressed,
    restart: input.restartPressed,
    pause: input.pausePressed,
    mute: input.mutePressed,
  };
  input.startPressed = false;
  input.restartPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  return pressed;
}
