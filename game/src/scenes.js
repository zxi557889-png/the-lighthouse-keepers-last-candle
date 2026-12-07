// The two rooms and everything clickable in them. Each hotspot names its place, its size,
// the verb the cursor promises, the floor spot Wren walks to before she acts, and what
// happens when she looks at it. Scenes are data here; the painting of them lives in render.js.
// The lamp room is the focal scene — the great lens in the middle, Marlow beside it, the
// barrel and the stairs at the edges. The garden is the second room, down the stairs.

import { FIELD } from './config.js';
import { createRandom, range } from './random.js';
import { ITEM_CLOTH, ITEM_CLOTH_DAMP, ITEM_OIL_CAN, ITEM_OIL_CAN_FULL, SCENE_GARDEN, SCENE_LAMP } from './state.js';

/**
 * A hotspot: { id, x, y, r, verb, walkX, label, when } — `when` hides it once its job is
 * done (the oil can leaves its hook once taken, the drawer once emptied).
 */
export const SCENES = {
  [SCENE_LAMP]: {
    name: 'The Lamp Room',
    floorY: FIELD.floorY,
    hotspots: [
      { id: 'lamp', x: 640, y: 300, r: 130, verb: 'Look at the lamp', walkX: 640, label: 'The great lamp' },
      { id: 'lens', x: 640, y: 300, r: 70, verb: 'Wipe the lens', walkX: 640, label: 'The lens' },
      { id: 'marlow', x: 400, y: 430, r: 70, verb: 'Talk to Marlow', walkX: 470, label: 'Marlow' },
      { id: 'barrel', x: 1050, y: 470, r: 60, verb: 'Look at the oil barrel', walkX: 990, label: 'Oil barrel' },
      { id: 'stairs-down', x: 150, y: 470, r: 60, verb: 'Go down to the garden', walkX: 150, label: 'Stairs down' },
      { id: 'window', x: 1060, y: 220, r: 70, verb: 'Look out to sea', walkX: 990, label: 'Round window' },
    ],
  },
  [SCENE_GARDEN]: {
    name: "The Keeper's Garden",
    floorY: FIELD.floorY,
    hotspots: [
      { id: 'oil-can', x: 330, y: 400, r: 46, verb: 'Take the oil can', walkX: 330, label: 'Brass oil can',
        when: (s) => !s.inventory.includes(ITEM_OIL_CAN) && !s.inventory.includes(ITEM_OIL_CAN_FULL) && !s.oilFilled },
      { id: 'drawer', x: 880, y: 430, r: 56, verb: 'Open the shed drawer', walkX: 880, label: 'Tool shed drawer',
        when: (s) => !s.inventory.includes(ITEM_CLOTH) && !s.inventory.includes(ITEM_CLOTH_DAMP) && !s.lensClean },
      { id: 'rain-barrel', x: 1090, y: 460, r: 56, verb: 'Look at the rain barrel', walkX: 1030, label: 'Rain barrel' },
      { id: 'flowerpot', x: 560, y: 500, r: 44, verb: 'Look at the marigolds', walkX: 560, label: 'Marigolds' },
      { id: 'door-up', x: 120, y: 420, r: 66, verb: 'Climb back to the lamp room', walkX: 120, label: 'Lighthouse door' },
    ],
  },
};

/** The hotspots actually on show in this scene right now (taken things leave their hooks). */
export function visibleHotspots(sceneId, state) {
  return SCENES[sceneId].hotspots.filter((h) => !h.when || h.when(state));
}

/** The hotspot under a logical point, or null. The lens sits inside the lamp, so the lens wins. */
export function hotspotAt(sceneId, state, x, y) {
  const list = visibleHotspots(sceneId, state);
  let best = null;
  let bestR = Infinity;
  for (const hotspot of list) {
    const dx = x - hotspot.x;
    const dy = y - hotspot.y;
    if (dx * dx + dy * dy <= hotspot.r * hotspot.r && hotspot.r < bestR) {
      best = hotspot;
      bestR = hotspot.r;
    }
  }
  return best;
}

/**
 * The painted sky, sea and garden, seeded once at boot: star positions, wave phases and
 * firefly homes. The same seed paints the same night every time, which is what the
 * screenshot stager relies on.
 */
export function createScenery(seed) {
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: range(random, 0, FIELD.width), y: range(random, 0, 330), r: range(random, 0.6, 2.1), tw: range(random, 0, Math.PI * 2) });
  }
  const waves = [];
  for (let i = 0; i < 7; i += 1) {
    waves.push({ y: 470 + i * 14, phase: range(random, 0, Math.PI * 2), speed: range(random, 0.2, 0.6) });
  }
  const fireflies = [];
  for (let i = 0; i < 14; i += 1) {
    fireflies.push({ x: range(random, 40, FIELD.width - 40), y: range(random, 380, 540), phase: range(random, 0, Math.PI * 2), speed: range(random, 0.5, 1.4) });
  }
  const grass = [];
  for (let i = 0; i < 60; i += 1) {
    grass.push({ x: range(random, 0, FIELD.width), y: range(random, FIELD.floorY - 8, FIELD.height - 130), h: range(random, 8, 22) });
  }
  return { stars, waves, fireflies, grass };
}
