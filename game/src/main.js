// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and win.
// A click never waits: it either dismisses a dialogue line, picks up a pocket, asks for a
// hint, or sends Wren walking to a hotspot — and the moment she arrives, the act happens.
// ?seed=N fixes the night's stars and fireflies. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_PICKUP, EVENT_SOLVED, EVENT_WIN, createGame, hintLine } from './state.js';
import { ACTION_DISMISS, ACTION_HINT, ACTION_RESTART, ACTION_TAB, createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createScenery, hotspotAt, visibleHotspots } from './scenes.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
// A read-only handle for play-testing in the browser console; the game never reads it.
window.__debugGame = game;
const scenery = createScenery(seed);
const renderer = createRenderer(canvas, scenery);
const sound = createSound();

/** Minutes left before midnight, for the best-time record. */
function minutesLeft() {
  return Math.max(0, 24 * 60 - Math.floor(game.state.minutes));
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, { hovered: null, pointer: null, hoveredSlot: null, best: scene.best });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // The hotspot Wren is walking to, and the click she will act on when she arrives.
  let pendingHotspot = null;
  // Tab cycles the hotspots; this is the one it currently highlights.
  let tabIndex = -1;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.reset();
    pendingHotspot = null;
    tabIndex = -1;
    screen = SCREEN_PLAY;
    announce('Playing. The lamp is dark, and the supply ship rounds the point at midnight.');
  }

  function endGame() {
    screen = SCREEN_WIN;
    const left = minutesLeft();
    if (left > best) {
      best = left;
      saveBest(best);
    }
    announce(`The light is lit, with ${left} minutes to spare.`);
  }

  function handleEvents(events) {
    if (events & EVENT_PICKUP) sound.pickup();
    if (events & EVENT_SOLVED) sound.solved();
    if (events & EVENT_WIN) {
      sound.win();
      endGame();
    }
  }

  /** Which inventory slot, if any, a logical point falls in. */
  function slotAt(point) {
    const { INVENTORY } = renderer;
    if (point.y < INVENTORY.y + 6 || point.y > INVENTORY.y + 6 + INVENTORY.slot) return null;
    for (let i = 0; i < game.state.inventory.length; i += 1) {
      const sx = 130 + i * (INVENTORY.slot + 12);
      if (point.x >= sx && point.x <= sx + INVENTORY.slot) return i;
    }
    return null;
  }

  function hintAt(point) {
    const button = renderer.HINT_BUTTON;
    return point.x >= button.x && point.x <= button.x + button.width && point.y >= button.y && point.y <= button.y + button.height;
  }

  function showHint() {
    game.state.hint = hintLine(game.state);
    announce(`Hint: ${game.state.hint}`);
  }

  function handleClick(point) {
    sound.unlock();
    if (screen === SCREEN_TITLE) {
      sound.click();
      startGame();
      return;
    }
    if (screen === SCREEN_WIN) return;
    if (game.state.dialogue) {
      game.clearDialogue();
      return;
    }
    if (game.state.hint && hintAt(point)) {
      game.state.hint = null;
      return;
    }
    if (hintAt(point)) {
      showHint();
      return;
    }
    const slot = slotAt(point);
    if (slot !== null) {
      const id = game.state.inventory[slot];
      game.state.selected = game.state.selected === id ? null : id;
      sound.click();
      return;
    }
    const hotspot = hotspotAt(game.state.scene, game.state, point.x, point.y);
    if (hotspot) {
      pendingHotspot = hotspot;
      game.walkTo(hotspot.walkX, hotspot);
      // Already standing on it: act at once, never make the player wait.
      if (Math.abs(game.state.wren.x - hotspot.walkX) < 4) {
        pendingHotspot = null;
        handleEvents(game.act(hotspot));
      } else {
        sound.click();
      }
      return;
    }
    // Bare floor: just walk there.
    pendingHotspot = null;
    game.walkTo(point.x, null);
    sound.click();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen === SCREEN_WIN) {
      startGame();
      return;
    }
    if (actions & ACTION_DISMISS) {
      if (screen === SCREEN_TITLE) {
        startGame();
        return;
      }
      if (game.state.dialogue) {
        game.clearDialogue();
        return;
      }
      if (game.state.hint) {
        game.state.hint = null;
        return;
      }
      if (game.state.selected) {
        game.state.selected = null;
        return;
      }
    }
    if (actions & ACTION_HINT && screen === SCREEN_PLAY) showHint();
    if (actions & ACTION_TAB && screen === SCREEN_PLAY) {
      const list = visibleHotspots(game.state.scene, game.state);
      if (list.length > 0) {
        tabIndex = (tabIndex + 1) % list.length;
        game.state.hovered = list[tabIndex];
      }
    }
  }

  function step() {
    // On the title screen the night is only a backdrop: the story clock stays at 11:20
    // until the player begins. In play, walk and let the clock run.
    if (screen === SCREEN_TITLE) {
      game.state.elapsed += STEP;
      return;
    }
    const arrived = game.step(STEP);
    if (arrived === 'arrived' && pendingHotspot) {
      const hotspot = pendingHotspot;
      pendingHotspot = null;
      handleEvents(game.act(hotspot));
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (input.takeRightClick()) game.state.selected = null;
    const click = input.takeClick();
    if (click) handleClick(click);
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_TITLE)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // The pointer's hover, fresh every frame, drives the cursor and its verb label.
    // A Tab highlight survives only while the pointer is off the canvas.
    const pointer = input.pointer();
    let hovered = null;
    let hoveredSlot = null;
    if (pointer.inside && screen === SCREEN_PLAY && !game.state.dialogue) {
      hovered = hotspotAt(game.state.scene, game.state, pointer.x, pointer.y);
      if (!hovered) hoveredSlot = slotAt(pointer);
      if (!hovered && hintAt(pointer)) hovered = { verb: 'Ask for a hint', label: 'Hint' };
    }
    if (hovered) {
      game.state.hovered = hovered;
      tabIndex = -1;
    } else if (pointer.inside) {
      game.state.hovered = null;
      tabIndex = -1;
    }
    renderer.draw(game.state, screen, { hovered: game.state.hovered, pointer, hoveredSlot, best });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('The Lighthouse Keeper’s Last Candle. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
