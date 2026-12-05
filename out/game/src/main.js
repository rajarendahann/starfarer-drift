// Main entry point for Starfarer Drift
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_DRIFT } from './render.js';
import { initAudio, playScan, playPickup, playLowFuel } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const world = createWorld(Math.floor(Math.random() * 1000000));
const renderer = createRenderer(canvas);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
const uiState = {
  showMap: false,
  showLog: false
};

let lastTime = performance.now();
let lowFuelWarned = false;

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function runGame() {
  function frame(now) {
    requestAnimationFrame(frame);

    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    // Handle input actions (one-shot presses)
    const actions = input.takeActions();

    if (actions.confirm) {
      initAudio();
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        world.reset();
        announce('Voyage started. Pilot your ship across the sector.');
      } else if (screen === SCREEN_DRIFT && actions.restart) {
        screen = SCREEN_PLAY;
        world.reset();
        lowFuelWarned = false;
        announce('Voyage restarted.');
      }
    }

    if (actions.restart) {
      if (screen === SCREEN_DRIFT || screen === SCREEN_PLAY) {
        initAudio();
        screen = SCREEN_PLAY;
        world.reset();
        lowFuelWarned = false;
        announce('Voyage restarted.');
      }
    }

    if (screen === SCREEN_PLAY) {
      if (actions.scan) {
        initAudio();
        const res = world.triggerScan();
        if (res.planet) {
          playScan();
          announce(`Scanned ${res.planet.name}. Lore unlocked: ${res.planet.lore}`);
        } else if (res.success) {
          playScan();
          announce('Sector scanned. No uncharted planet in immediate range.');
        } else {
          announce('No planet in scanning range.');
        }
      }

      if (actions.log) {
        uiState.showLog = !uiState.showLog;
        announce(uiState.showLog ? 'Discovery log opened.' : 'Discovery log closed.');
      }

      if (actions.map) {
        uiState.showMap = !uiState.showMap;
        announce(uiState.showMap ? 'Minimap enabled.' : 'Minimap disabled.');
      }

      // Step world simulation
      const controls = input.getControls();
      const simResult = world.step(dt, controls);

      // Check mineral pickup events
      if (simResult.events && simResult.events.length > 0) {
        playPickup();
      }

      // Low fuel warning
      if (world.state.fuel <= 25 && world.state.fuel > 0 && !lowFuelWarned) {
        lowFuelWarned = true;
        playLowFuel();
        announce('Warning: Stellar fuel low!');
      } else if (world.state.fuel > 35) {
        lowFuelWarned = false;
      }

      if (simResult.gameOver) {
        screen = SCREEN_DRIFT;
        announce('Fuel depleted. Ship is drifting.');
      }
    }

    // Render current frame
    renderer.draw(world.state, world, screen, uiState);
  }

  announce('Starfarer Drift. Press Space or Click to launch.');
  requestAnimationFrame(frame);
}

runGame();
