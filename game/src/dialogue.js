// The dialogue box and the things Wren carries. Item names, their one-line descriptions,
// and the speaker colours live here so the renderer never hard-codes a word of the story.
// A dialogue line is a single {speaker, text} pair; the box shows it until the player
// clicks or presses Space, then it clears — nothing in the game ever makes the player wait.

import { ITEM_CLOTH, ITEM_CLOTH_DAMP, ITEM_OIL_CAN, ITEM_OIL_CAN_FULL, ITEM_STRIKER } from './state.js';

export const SPEAKERS = {
  Wren: { color: '#f2c94c', title: 'Wren, the new keeper' },
  Marlow: { color: '#ffb347', title: 'Marlow, the clockwork gardener' },
  Narrator: { color: '#9fb2c3', title: '' },
};

/** What the inventory strip shows for each thing Wren can carry. */
export const ITEMS = {
  [ITEM_OIL_CAN]: {
    name: 'Brass oil can',
    short: 'Oil can',
    blurb: 'Empty. The barrel in the lamp room will fill it.',
    color: '#c9a24b',
  },
  [ITEM_OIL_CAN_FULL]: {
    name: 'Brass oil can, full',
    short: 'Full oil can',
    blurb: 'Heavy with oil. Pour it into the lamp.',
    color: '#e8b64c',
  },
  [ITEM_CLOTH]: {
    name: 'Polishing cloth',
    short: 'Cloth',
    blurb: 'Dry. Salt eats glass — wet it in the rain barrel first.',
    color: '#d8cdb4',
  },
  [ITEM_CLOTH_DAMP]: {
    name: 'Damp polishing cloth',
    short: 'Damp cloth',
    blurb: 'Dark and heavy with rainwater. Ready for the lens.',
    color: '#8fa8b8',
  },
  [ITEM_STRIKER]: {
    name: "Marlow's flint striker",
    short: 'Flint striker',
    blurb: 'Four thousand strikes, never once failed. Light the wick.',
    color: '#e8e0c8',
  },
};

/** The verb the cursor promises when it rests on a hotspot. */
export function verbFor(hotspot, selectedItem) {
  if (selectedItem) return `Use ${ITEMS[selectedItem].short} on`;
  return hotspot.verb;
}

/** Split a dialogue line into wrapped rows that fit the dialogue box. */
export function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (context.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}
