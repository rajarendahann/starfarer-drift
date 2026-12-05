// Keyboard and mouse input handling
export function createInput(canvas) {
  const keys = Object.create(null);
  const pressedActions = Object.create(null);

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyL', 'KeyM', 'KeyR', 'KeyP'].includes(e.code) || e.key === ' ') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
    }
    keys[e.code] = true;

    if (e.code === 'KeyE') pressedActions.scan = true;
    if (e.code === 'KeyL') pressedActions.log = true;
    if (e.code === 'KeyM') pressedActions.map = true;
    if (e.code === 'KeyR') pressedActions.restart = true;
    if (e.code === 'Space' || e.code === 'Enter') pressedActions.confirm = true;
    if (e.code === 'KeyP') pressedActions.pause = true;
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener('pointerdown', () => {
    pressedActions.confirm = true;
  });

  return {
    getControls() {
      return {
        thrust: !!(keys['KeyW'] || keys['ArrowUp']),
        reverse: !!(keys['KeyS'] || keys['ArrowDown']),
        left: !!(keys['KeyA'] || keys['ArrowLeft']),
        right: !!(keys['KeyD'] || keys['ArrowRight']),
      };
    },
    takeActions() {
      const act = {
        scan: !!pressedActions.scan,
        log: !!pressedActions.log,
        map: !!pressedActions.map,
        restart: !!pressedActions.restart,
        confirm: !!pressedActions.confirm,
        pause: !!pressedActions.pause,
      };
      pressedActions.scan = false;
      pressedActions.log = false;
      pressedActions.map = false;
      pressedActions.restart = false;
      pressedActions.confirm = false;
      pressedActions.pause = false;
      return act;
    }
  };
}
