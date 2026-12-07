// The game's state and its rules, with no drawing and no browser in it: where Wren is,
// what she carries, which of the three lamp jobs are done, and what Marlow remembers.
// A click resolves here first (walk to the hotspot, then act); the renderer only paints
// what this module says is true. Nothing here allocates after createGame returns.

import { FIELD, STORY_START_MINUTES, WALK_SPEED } from './config.js';

export const SCENE_LAMP = 'lamp';
export const SCENE_GARDEN = 'garden';

export const ITEM_OIL_CAN = 'oil-can';
export const ITEM_OIL_CAN_FULL = 'oil-can-full';
export const ITEM_CLOTH = 'cloth';
export const ITEM_CLOTH_DAMP = 'cloth-damp';
export const ITEM_STRIKER = 'striker';

export const EVENT_DIALOGUE = 1;
export const EVENT_PICKUP = 2;
export const EVENT_SOLVED = 4;
export const EVENT_WIN = 8;
export const EVENT_SCENE = 16;

/** The three jobs, in the order Marlow names them: oil, a clean lens, a spark. */
export function lampJobs(state) {
  return [
    { id: 'oil', done: state.oilFilled, label: 'Oil in the tank' },
    { id: 'lens', done: state.lensClean, label: 'Lens wiped clear' },
    { id: 'spark', done: state.lampLit, label: 'Wick lit' },
  ];
}

export function jobsDone(state) {
  return (state.oilFilled ? 1 : 0) + (state.lensClean ? 1 : 0) + (state.lampLit ? 1 : 0);
}

export function createGame() {
  const state = {
    scene: SCENE_LAMP,
    // Wren's feet, in logical pixels; she walks the floor line of each scene.
    wren: { x: 300, y: FIELD.floorY, facing: 1, walking: false, targetX: null },
    inventory: [],
    selected: null,
    oilFilled: false,
    lensClean: false,
    lampLit: false,
    hasStriker: false,
    talkedToMarlow: false,
    marlowStage: 0,
    dialogue: null,
    hint: null,
    minutes: STORY_START_MINUTES,
    clicks: 0,
    won: false,
    elapsed: 0,
    // The shot stager sets this so the renderer draws every hotspot's verb label at once.
    showAllLabels: false,
    // The last hotspot the pointer rested on; the renderer draws its verb label by the cursor.
    hovered: null,
  };

  function reset() {
    state.scene = SCENE_LAMP;
    state.wren.x = 300;
    state.wren.y = FIELD.floorY;
    state.wren.facing = 1;
    state.wren.walking = false;
    state.wren.targetX = null;
    state.inventory = [];
    state.selected = null;
    state.oilFilled = false;
    state.lensClean = false;
    state.lampLit = false;
    state.hasStriker = false;
    state.talkedToMarlow = false;
    state.marlowStage = 0;
    state.dialogue = null;
    state.hint = null;
    state.minutes = STORY_START_MINUTES;
    state.clicks = 0;
    state.won = false;
    state.elapsed = 0;
    state.showAllLabels = false;
    state.hovered = null;
  }

  function hasItem(id) {
    return state.inventory.includes(id);
  }

  function giveItem(id) {
    if (!hasItem(id)) state.inventory.push(id);
  }

  function takeItem(id) {
    const index = state.inventory.indexOf(id);
    if (index !== -1) state.inventory.splice(index, 1);
    if (state.selected === id) state.selected = null;
  }

  function swapItem(oldId, newId) {
    takeItem(oldId);
    giveItem(newId);
  }

  function say(speaker, text) {
    state.dialogue = { speaker, text };
    return EVENT_DIALOGUE;
  }

  function clearDialogue() {
    state.dialogue = null;
  }

  /** Marlow's memory: his stage follows what the keeper has actually finished. */
  function marlowStage() {
    if (state.lampLit) return 4;
    if (state.oilFilled && state.lensClean) return 3;
    if (state.oilFilled) return 1;
    if (state.lensClean) return 2;
    return 0;
  }

  /**
   * The act itself, once Wren has walked up to the hotspot. Returns event flags; the
   * dialogue text is left in state.dialogue for the renderer and the main loop.
   */
  function act(hotspot) {
    let events = 0;
    state.clicks += 1;
    const id = hotspot.id;
    const selected = state.selected;

    // Using a carried object on a hotspot: the puzzles live here, not in the renderer.
    if (selected) {
      events |= useItemOn(selected, id);
      return events;
    }

    if (id === 'marlow') {
      state.talkedToMarlow = true;
      state.marlowStage = marlowStage();
      events |= say('Marlow', marlowLine(state));
      if (state.marlowStage === 3 && !state.hasStriker) {
        state.hasStriker = true;
        giveItem(ITEM_STRIKER);
        events |= EVENT_PICKUP;
      }
      return events;
    }
    if (id === 'stairs-down') {
      state.scene = SCENE_GARDEN;
      state.wren.x = 980;
      state.wren.targetX = null;
      state.wren.walking = false;
      events |= EVENT_SCENE;
      return events;
    }
    if (id === 'door-up') {
      state.scene = SCENE_LAMP;
      state.wren.x = 210;
      state.wren.targetX = null;
      state.wren.walking = false;
      events |= EVENT_SCENE;
      return events;
    }
    if (id === 'oil-can') {
      giveItem(ITEM_OIL_CAN);
      events |= EVENT_PICKUP;
      return events | say('Wren', 'The brass oil can. Empty as a promise — the barrel by the lamp room door will fill it.');
    }
    if (id === 'drawer') {
      giveItem(ITEM_CLOTH);
      events |= EVENT_PICKUP;
      return events | say('Wren', "Marlow's polishing cloth, folded neat as a letter. Salt eats glass — I'll wet it in the rain barrel first.");
    }
    if (id === 'lamp') {
      if (state.lampLit) return events | say('Wren', 'The lamp burns steady. Twelve miles out, the ship will see it.');
      const missing = [];
      if (!state.oilFilled) missing.push('the tank is dry');
      if (!state.lensClean) missing.push('the lens wears a coat of salt');
      return events | say('Wren', `The great lamp, dark. ${missing.join(' and ')}. And no spark yet for the wick.`);
    }
    if (id === 'barrel') {
      return events | say('Wren', 'The oil barrel, black and patient. It smells of whales and winter.');
    }
    if (id === 'rain-barrel') {
      return events | say('Wren', "Rainwater, cold and clear. Marlow catches every drop — 'the sky owes us,' he says.");
    }
    if (id === 'flowerpot') {
      return events | say('Wren', 'Marigolds. Marlow waters them even in the rain. "Somebody has to keep the place cheerful," he says, "and it is not going to be the sea."');
    }
    if (id === 'window') {
      return events | say('Wren', 'Out there the sea is black glass, and somewhere in it the supply ship is counting on us.');
    }
    if (id === 'lens') {
      if (state.lensClean) return events | say('Wren', 'The lens is clear as a bell. It throws the light like a thrown stone.');
      return events | say('Wren', 'The lens is clouded white with salt. A dry cloth would only smear it — it needs a damp one.');
    }
    if (id === 'wick') {
      return events | say('Wren', 'The wick, trimmed and waiting. It wants a spark, and nothing else will do.');
    }
    return events;
  }

  /** One carried object used on one hotspot. The three puzzles, and their wrong answers. */
  function useItemOn(item, hotspotId) {
    let events = 0;
    // The lens is the middle of the lamp: oil and the striker mean the lamp, wherever
    // on the glass the player clicked.
    if (hotspotId === 'lens' && (item === ITEM_OIL_CAN_FULL || item === ITEM_STRIKER)) hotspotId = 'lamp';
    if (item === ITEM_OIL_CAN && hotspotId === 'barrel') {
      swapItem(ITEM_OIL_CAN, ITEM_OIL_CAN_FULL);
      return events | say('Wren', 'Full to the brim. The can is heavy now, and smells of whales.');
    }
    if (item === ITEM_OIL_CAN_FULL && hotspotId === 'lamp') {
      state.oilFilled = true;
      takeItem(ITEM_OIL_CAN_FULL);
      state.marlowStage = marlowStage();
      return EVENT_SOLVED | say('Wren', 'Oil glugs into the tank. One job down — the lamp can drink now.');
    }
    if (item === ITEM_CLOTH && hotspotId === 'rain-barrel') {
      swapItem(ITEM_CLOTH, ITEM_CLOTH_DAMP);
      return events | say('Wren', 'The cloth drinks the rainwater and goes dark and heavy. Now for the lens.');
    }
    if (item === ITEM_CLOTH_DAMP && hotspotId === 'lens') {
      state.lensClean = true;
      takeItem(ITEM_CLOTH_DAMP);
      state.marlowStage = marlowStage();
      return EVENT_SOLVED | say('Wren', 'Salt comes away in grey streaks, and suddenly the glass is a window again. Two jobs down.');
    }
    if (item === ITEM_STRIKER && hotspotId === 'lamp') {
      if (!state.oilFilled || !state.lensClean) {
        return events | say('Wren', 'Not yet — a spark in a dry tank, or behind a salted lens, would be a waste of a good striker. Marlow would notice.');
      }
      state.lampLit = true;
      state.won = true;
      state.marlowStage = marlowStage();
      return EVENT_WIN | say('Marlow', 'There she burns! Twelve miles out, the ship will see us. You did it, keeper — all three jobs, before midnight.');
    }
    const wrong = {
      'oil-can': 'The lamp does not drink from a dry can.',
      'oil-can-full': 'That would only make a mess here.',
      'cloth': 'A dry cloth would only smear the salt around.',
      'cloth-damp': 'That is for glass, not for this.',
      'striker': 'Nothing here wants striking.',
    };
    return events | say('Wren', wrong[item] ?? 'That does nothing here.');
  }

  /** Advance the walk and the story clock by one fixed step. */
  function step(dt) {
    state.elapsed += dt;
    if (!state.won) state.minutes += dt * 0.25;
    const wren = state.wren;
    if (wren.targetX === null) {
      wren.walking = false;
      return null;
    }
    const distance = wren.targetX - wren.x;
    const stepSize = WALK_SPEED * dt;
    if (Math.abs(distance) <= stepSize) {
      wren.x = wren.targetX;
      wren.targetX = null;
      wren.walking = false;
      return 'arrived';
    }
    wren.x += Math.sign(distance) * stepSize;
    wren.facing = distance > 0 ? 1 : -1;
    wren.walking = true;
    return null;
  }

  /** Point Wren at a floor position and let her walk there; returns the hotspot she is headed for. */
  function walkTo(x, hotspot) {
    state.wren.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
    state.wren.walking = true;
    return hotspot ?? null;
  }

  function clockText() {
    const hours = Math.floor(state.minutes / 60) % 24;
    const mins = Math.floor(state.minutes % 60);
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour12}:${String(mins).padStart(2, '0')} pm`;
  }

  reset();
  return { state, reset, hasItem, giveItem, takeItem, swapItem, say, clearDialogue, act, useItemOn, step, walkTo, clockText, marlowStage, lampJobs: () => lampJobs(state), jobsDone: () => jobsDone(state) };
}

/** What Marlow says, remembering exactly what the keeper has finished so far. */
export function marlowLine(state) {
  const stage = state.lampLit ? 4 : state.oilFilled && state.lensClean ? 3 : state.oilFilled ? 1 : state.lensClean ? 2 : 0;
  if (stage === 4) return 'There she burns! The ship will see us from twelve miles out. You did it, keeper — all three jobs, before midnight.';
  if (stage === 3) return 'Oil and glass, both done. Take my striker — four thousand strikes, and it has never once failed me. Light the wick, keeper.';
  if (stage === 1) return 'Oil in. Good hands. The lens still wears its salt — wet that cloth in the rain barrel, then wipe the glass clean.';
  if (stage === 2) return 'The lens is clear as a bell. Now the tank — the barrel by the door holds the oil. Fill the can, and pour.';
  return "You're the new keeper? Good. The lamp is dark, and the supply ship rounds the point at midnight. Three things: oil for the tank, a clean lens, a spark for the wick. The oil can hangs by the cottage door — and my cloth is in the shed drawer.";
}

/** The hint button's answer, fitted to the exact job still undone. */
export function hintLine(state) {
  if (state.lampLit) return 'The light is lit. Enjoy it — the ship is safe, and so are you.';
  if (state.oilFilled && state.lensClean) return 'Marlow is holding the answer: talk to him, and take his striker to the lamp.';
  if (!state.oilFilled && !state.lensClean) {
    if (!state.inventory.includes(ITEM_OIL_CAN) && !state.inventory.includes(ITEM_OIL_CAN_FULL)) return 'Down the stairs: the brass oil can hangs by the cottage door.';
    if (!state.inventory.includes(ITEM_CLOTH) && !state.inventory.includes(ITEM_CLOTH_DAMP)) return 'The shed drawer in the garden holds Marlow’s polishing cloth.';
    if (state.inventory.includes(ITEM_OIL_CAN)) return 'The oil can is empty — fill it at the barrel in the lamp room.';
    if (state.inventory.includes(ITEM_CLOTH)) return 'The cloth is dry — dip it in the rain barrel before you touch the lens.';
    return 'Oil can to the barrel, cloth to the rain barrel. Then bring both back up here.';
  }
  if (!state.oilFilled) return 'The tank is still dry: fill the oil can at the barrel, then pour it into the lamp.';
  return 'The lens still wears its salt: a damp cloth is the only thing that takes it off.';
}
