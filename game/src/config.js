// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The game is "The Lighthouse Keeper's Last Candle": one night, one dark lamp, one supply
// ship rounding the point at midnight, and three small jobs standing between them.

export const FIELD = { width: 1280, height: 720, floorY: 560 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How fast Wren walks when you click somewhere, in logical pixels per second. */
export const WALK_SPEED = 430;

/** The ship rounds the point at midnight; the story clock starts at 11:20 pm. */
export const STORY_START_MINUTES = 23 * 60 + 20;
export const STORY_DEADLINE_MINUTES = 24 * 60;

/** One in-game minute passes every this many real seconds while you play. */
export const MINUTES_PER_SECOND = 0.25;

export const PALETTE = {
  backdrop: '#0a1220',
  skyTop: '#0b1526',
  skyBottom: '#1d3a4d',
  moon: '#f4e8c8',
  sea: '#123043',
  seaLine: '#2b5a72',
  stone: '#3a3f4a',
  stoneDark: '#2b2f38',
  wood: '#6b4a2f',
  woodDark: '#4e3421',
  brass: '#c9a24b',
  brassDark: '#8a6d2f',
  lampGlass: '#f2c94c',
  lampGlow: '#ffd97a',
  wrenCoat: '#2e5d8a',
  wrenScarf: '#d94f3d',
  marlowBrass: '#b08d4f',
  marlowGlow: '#ffb347',
  panel: '#101a26',
  panelEdge: '#2e4256',
  text: '#f2ead8',
  muted: '#9fb2c3',
  accent: '#f2c94c',
  danger: '#e5534b',
  grass: '#2c4a34',
  grassLight: '#3d6b47',
  cottage: '#7a5a3c',
  cottageRoof: '#4a3226',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest) completion time is kept between visits (this browser only). */
export const BEST_KEY = 'last-candle.best-minutes';
