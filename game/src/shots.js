// The screenshot scenes behind ?shot=start|play|end. Each one sets the real game state to
// a fixed, played moment — no faked pixels, no separate demo — so the frame is what a short
// game really looks like, and the same seed always gives the same frame.
//   start — the title over the lamp room, the lamp dark, Marlow waiting.
//   play  — mid-puzzle in the lamp room: the oil can full and the damp cloth in Wren's
//           pockets, the oil already poured, Marlow mid-sentence, every hotspot labelled.
//   end   — the win: the lamp lit, the beam sweeping, Marlow's congratulation on screen.
import { STEP } from './config.js';
import { ITEM_CLOTH_DAMP, ITEM_OIL_CAN_FULL, ITEM_STRIKER, SCENE_LAMP } from './state.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** The lamp-room backdrop behind the title, a few seconds in so the sea is moving. */
const TITLE_SECONDS = 6;
/** The play scene's staged clock: 11:47 pm, thirteen minutes to midnight. */
const PLAY_MINUTES = 23 * 60 + 47;

/**
 * Set `game` to the named scene and return the screen to draw over it and the best
 * lighting time to show on the title.
 */
export function stageShot(name, game) {
  const state = game.state;
  game.reset();
  state.elapsed = 0;
  if (name === 'end') {
    state.scene = SCENE_LAMP;
    state.oilFilled = true;
    state.lensClean = true;
    state.lampLit = true;
    state.won = true;
    state.hasStriker = true;
    state.inventory = [ITEM_STRIKER];
    state.talkedToMarlow = true;
    state.marlowStage = 4;
    state.minutes = 23 * 60 + 52;
    state.clicks = 41;
    state.wren.x = 560;
    state.wren.facing = 1;
    state.dialogue = {
      speaker: 'Marlow',
      text: 'There she burns! Twelve miles out, the ship will see us. You did it, keeper — all three jobs, before midnight.',
    };
    // Let the beam sweep a little so the frame catches it mid-sweep.
    for (let i = 0; i < 5 / STEP; i += 1) state.elapsed += STEP;
    return { screen: SCREEN_WIN, best: 8 };
  }
  if (name === 'play') {
    state.scene = SCENE_LAMP;
    state.oilFilled = true;
    state.inventory = [ITEM_OIL_CAN_FULL, ITEM_CLOTH_DAMP];
    state.talkedToMarlow = true;
    state.marlowStage = 1;
    state.minutes = PLAY_MINUTES;
    state.clicks = 23;
    // Left of the dialogue box, so Wren herself is in the frame, not behind it.
    state.wren.x = 170;
    state.wren.facing = 1;
    state.showAllLabels = true;
    state.dialogue = {
      speaker: 'Marlow',
      text: 'Oil in. Good hands. The lens still wears its salt — wet that cloth in the rain barrel, then wipe the glass clean.',
    };
    for (let i = 0; i < 2 / STEP; i += 1) state.elapsed += STEP;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // start (and any other name): the title over a living lamp room.
  state.scene = SCENE_LAMP;
  state.wren.x = 300;
  state.wren.facing = 1;
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) state.elapsed += STEP;
  return { screen: SCREEN_TITLE, best: 0 };
}
