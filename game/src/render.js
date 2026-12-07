// Drawing only: the game's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is painted in code — gradients, arcs and polygons — so the game ships
// no images at all. The lamp room is the focal scene: the great Fresnel lens in the middle,
// Marlow the brass gardener beside it, the barrel and the stairs at the edges. The garden is
// the second room: cottage, shed, rain barrel and marigolds under the same night sky.

import { FIELD, FONT, PALETTE, UI_FONT } from './config.js';
import { ITEMS, SPEAKERS, wrapText, verbFor } from './dialogue.js';
import { SCENES, visibleHotspots } from './scenes.js';
import { ITEM_CLOTH, ITEM_CLOTH_DAMP, ITEM_OIL_CAN, ITEM_OIL_CAN_FULL, ITEM_STRIKER } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

const DIALOGUE = { x: 190, y: 512, width: 900, height: 112 };
const INVENTORY = { x: 0, y: 636, height: 84, slot: 72, gap: 12 };
const HINT_BUTTON = { x: 1130, y: 16, width: 126, height: 36 };

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas, scenery) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Map a client point to logical playfield coordinates. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const deviceX = (clientX - rect.left) * (canvas.width / rect.width);
    const deviceY = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (deviceX - view.x) / view.scale, y: (deviceY - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}:${font ?? FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font ?? FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function skyGradient(top, bottom) {
    const gradient = context.createLinearGradient(0, 0, 0, 420);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    return gradient;
  }

  function drawStars(t) {
    for (const star of scenery.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(t * 1.4 + star.tw);
      context.globalAlpha = twinkle;
      circle(star.x, star.y, star.r, '#e8eef5');
    }
    context.globalAlpha = 1;
  }

  function drawMoon(x, y) {
    circle(x, y, 42, PALETTE.moon);
    circle(x - 14, y - 8, 9, '#d9cba6');
    circle(x + 10, y + 12, 6, '#d9cba6');
    circle(x + 16, y - 16, 5, '#e2d5b0');
  }

  // ---- the two characters, drawn to read by silhouette ----

  function drawWren(state, t) {
    const wren = state.wren;
    const bob = wren.walking ? Math.abs(Math.sin(t * 11)) * 3 : Math.sin(t * 2) * 1.2;
    const x = wren.x;
    const y = wren.y - bob;
    const f = wren.facing;
    // Legs, walking.
    context.strokeStyle = '#1d2a38';
    context.lineWidth = 5;
    context.lineCap = 'round';
    const swing = wren.walking ? Math.sin(t * 11) * 7 : 0;
    context.beginPath();
    context.moveTo(x, y - 22);
    context.lineTo(x - 6 + swing, y);
    context.moveTo(x, y - 22);
    context.lineTo(x + 6 - swing, y);
    context.stroke();
    // Coat: a blue bell shape, the silhouette that says "keeper".
    context.fillStyle = PALETTE.wrenCoat;
    context.beginPath();
    context.moveTo(x - 13, y - 22);
    context.quadraticCurveTo(x - 15, y - 46, x, y - 48);
    context.quadraticCurveTo(x + 15, y - 46, x + 13, y - 22);
    context.closePath();
    context.fill();
    // The red scarf, flying a little behind her.
    context.fillStyle = PALETTE.wrenScarf;
    context.beginPath();
    context.moveTo(x - 8 * f, y - 46);
    context.quadraticCurveTo(x - 26 * f, y - 52 - bob, x - 30 * f, y - 42);
    context.quadraticCurveTo(x - 18 * f, y - 40, x - 8 * f, y - 40);
    context.closePath();
    context.fill();
    context.fillRect(x - 9, y - 48, 18, 5);
    // Head and hair.
    circle(x, y - 56, 10, '#f0c8a0');
    context.fillStyle = '#3a2a1c';
    context.beginPath();
    context.arc(x, y - 58, 10.5, Math.PI, 0);
    context.fill();
    context.fillRect(x - 10.5, y - 60, 21, 5);
    // Her lamp — a small warm glow she carries through the dark rooms.
    const glow = context.createRadialGradient(x + 16 * f, y - 30, 2, x + 16 * f, y - 30, 26);
    glow.addColorStop(0, 'rgba(255, 217, 122, 0.55)');
    glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
    context.fillStyle = glow;
    context.fillRect(x + 16 * f - 26, y - 56, 52, 52);
    circle(x + 16 * f, y - 30, 4, PALETTE.lampGlow);
  }

  function drawMarlow(t) {
    const x = 400;
    const y = FIELD.floorY;
    const breathe = Math.sin(t * 1.8) * 1.5;
    // Little brass legs.
    context.strokeStyle = PALETTE.marlowBrass;
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 10, y - 34);
    context.lineTo(x - 12, y);
    context.moveTo(x + 10, y - 34);
    context.lineTo(x + 12, y);
    context.stroke();
    // Round body, riveted.
    context.fillStyle = PALETTE.marlowBrass;
    context.beginPath();
    context.ellipse(x, y - 62 + breathe, 30, 32, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.brassDark;
    for (const [rx, ry] of [[-20, -78], [20, -78], [-24, -56], [24, -56], [0, -88]]) {
      circle(x + rx, y + ry + breathe, 2.5, PALETTE.brassDark);
    }
    // A round window in his chest, glowing warm.
    circle(x, y - 62 + breathe, 11, PALETTE.marlowGlow);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y - 62 + breathe, 11, 0, Math.PI * 2);
    context.stroke();
    // Arms: one holds his watering can.
    context.strokeStyle = PALETTE.marlowBrass;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x - 28, y - 66 + breathe);
    context.lineTo(x - 48, y - 40);
    context.moveTo(x + 28, y - 66 + breathe);
    context.lineTo(x + 46, y - 44);
    context.stroke();
    // The watering can.
    context.fillStyle = '#7d9b6a';
    context.fillRect(x + 40, y - 52, 22, 16);
    context.beginPath();
    context.moveTo(x + 62, y - 50);
    context.lineTo(x + 74, y - 58);
    context.lineTo(x + 74, y - 52);
    context.lineTo(x + 62, y - 44);
    context.closePath();
    context.fill();
    // Round head, glowing amber eyes, and the wind-up key on his back.
    circle(x, y - 112 + breathe, 24, PALETTE.marlowBrass);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y - 112 + breathe, 24, 0, Math.PI * 2);
    context.stroke();
    circle(x - 9, y - 114 + breathe, 4.5, PALETTE.marlowGlow);
    circle(x + 9, y - 114 + breathe, 4.5, PALETTE.marlowGlow);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y - 100 + breathe, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - 24, y - 112 + breathe);
    context.lineTo(x - 34, y - 112 + breathe);
    context.moveTo(x - 34, y - 122 + breathe);
    context.lineTo(x - 34, y - 102 + breathe);
    context.stroke();
    // His little brass top hat, because a gardener should be properly dressed.
    rect(x - 14, y - 142 + breathe, 28, 8, '#5a4632');
    rect(x - 10, y - 156 + breathe, 20, 15, '#5a4632');
  }

  // ---- the lamp itself, the focal point of the whole game ----

  function drawLamp(state, t) {
    const x = 640;
    const y = 300;
    const lit = state.lampLit;
    // The beam, sweeping slow, only once the lamp burns.
    if (lit) {
      const angle = -0.5 + Math.sin(t * 0.25) * 0.45;
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      const beam = context.createLinearGradient(0, 0, 620, 0);
      beam.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
      beam.addColorStop(1, 'rgba(255, 217, 122, 0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, -14);
      context.lineTo(620, -90);
      context.lineTo(620, 90);
      context.lineTo(0, 14);
      context.closePath();
      context.fill();
      context.restore();
    }
    // The halo behind the glass.
    if (lit) {
      const halo = context.createRadialGradient(x, y, 10, x, y, 190);
      halo.addColorStop(0, 'rgba(255, 217, 122, 0.55)');
      halo.addColorStop(1, 'rgba(255, 217, 122, 0)');
      context.fillStyle = halo;
      context.fillRect(x - 190, y - 190, 380, 380);
    }
    // Brass housing and the Fresnel rings.
    circle(x, y, 96, PALETTE.brassDark);
    circle(x, y, 88, PALETTE.brass);
    const glass = state.lensClean ? (lit ? '#ffe9a8' : '#cfe3e8') : '#9aa5a0';
    circle(x, y, 76, glass);
    context.strokeStyle = lit ? '#fff3c4' : '#7d8a86';
    context.lineWidth = 3;
    for (const r of [58, 40, 24]) {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.stroke();
    }
    // The wick and its flame.
    context.fillStyle = '#3a2a1c';
    context.fillRect(x - 3, y + 30, 6, 26);
    if (lit) {
      const flicker = 1 + Math.sin(t * 9) * 0.12;
      context.fillStyle = '#ff9d2e';
      context.beginPath();
      context.ellipse(x, y + 8, 10 * flicker, 20 * flicker, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.ellipse(x, y + 12, 5, 10, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Salt crust while the lens is still clouded.
    if (!state.lensClean) {
      context.fillStyle = 'rgba(230, 235, 230, 0.5)';
      for (const [sx, sy, sr] of [[-40, -30, 12], [30, -44, 9], [44, 20, 11], [-30, 44, 8], [8, -58, 7]]) {
        circle(x + sx, y + sy, sr, 'rgba(230, 235, 230, 0.5)');
      }
    }
    // The stand and the oil tank beneath.
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(x - 10, y + 88, 20, 66);
    context.fillStyle = PALETTE.brass;
    context.fillRect(x - 34, y + 150, 68, 34);
    context.fillStyle = state.oilFilled ? '#2e4a3a' : '#20262e';
    context.fillRect(x - 26, y + 156, 52, 10);
    text(state.oilFilled ? 'OIL' : 'DRY', x, y + 178, 12, state.oilFilled ? '#9fd6b0' : '#8b93a3', 'center', UI_FONT);
  }

  // ---- the two rooms ----

  function drawLampRoom(state, t) {
    // An interior: stone walls all round, the sea only through the round window.
    rect(0, 0, FIELD.width, 460, '#232a36');
    rect(0, 0, 90, 460, PALETTE.stone);
    rect(FIELD.width - 90, 0, 90, 460, PALETTE.stone);
    circle(1060, 220, 92, PALETTE.brassDark);
    context.save();
    context.beginPath();
    context.arc(1060, 220, 82, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = skyGradient('#0d1f33', '#1d3a4d');
    context.fillRect(978, 138, 164, 164);
    drawMoon(1030, 178);
    context.fillStyle = PALETTE.sea;
    context.fillRect(978, 250, 164, 52);
    context.strokeStyle = PALETTE.seaLine;
    context.lineWidth = 2;
    context.beginPath();
    for (let x = 978; x <= 1142; x += 12) {
      const y = 262 + Math.sin(x / 40 + t * 0.6) * 2;
      if (x === 978) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    context.fillStyle = '#0a1826';
    context.fillRect(1010, 258, 44, 8);
    context.fillRect(1028, 246, 4, 12);
    context.restore();
    // The wooden floor and the rug under the lamp.
    rect(0, 460, FIELD.width, 176, PALETTE.woodDark);
    context.fillStyle = PALETTE.wood;
    for (let y = 470; y < 636; y += 22) {
      context.fillRect(0, y, FIELD.width, 2);
    }
    context.fillStyle = '#7a2e2e';
    context.beginPath();
    context.ellipse(640, 585, 190, 26, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9a24b';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(640, 585, 170, 20, 0, 0, Math.PI * 2);
    context.stroke();
    // The stairs down, left, and the oil barrel, right.
    context.fillStyle = '#1a1210';
    context.fillRect(96, 330, 108, 130);
    context.fillStyle = PALETTE.wood;
    for (let i = 0; i < 5; i += 1) {
      context.fillRect(104, 440 - i * 20, 92, 12);
    }
    context.fillStyle = PALETTE.brass;
    context.fillRect(88, 322, 124, 10);
    context.fillStyle = '#4a3423';
    context.beginPath();
    context.ellipse(1050, 540, 52, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#5d4128';
    context.fillRect(1000, 440, 100, 100);
    context.fillStyle = '#4a3423';
    context.fillRect(1000, 470, 100, 8);
    context.fillRect(1000, 510, 100, 8);
    drawLamp(state, t);
    drawMarlow(t);
    drawWren(state, t);
  }

  function drawGarden(state, t) {
    context.fillStyle = skyGradient(PALETTE.skyTop, PALETTE.skyBottom);
    context.fillRect(0, 0, FIELD.width, 470);
    drawStars(t);
    drawMoon(1120, 90);
    // A band of distant sea on the horizon, then the garden ground underfoot.
    context.fillStyle = PALETTE.sea;
    context.fillRect(0, 430, FIELD.width, 40);
    context.strokeStyle = PALETTE.seaLine;
    context.lineWidth = 2;
    context.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = 448 + Math.sin(x / 90 + t * 0.5) * 2;
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    // The supply ship, far out, its lantern blinking as it rounds the point.
    context.fillStyle = '#0a1826';
    context.fillRect(1010, 440, 44, 8);
    context.fillRect(1028, 428, 4, 12);
    if (Math.sin(t * 2.4) > 0) circle(1030, 426, 3, PALETTE.lampGlow);
    rect(0, 470, FIELD.width, 166, '#1d2b22');
    // The lighthouse tower, rising at the left.
    context.fillStyle = '#cfd6dd';
    context.beginPath();
    context.moveTo(60, 560);
    context.lineTo(90, 120);
    context.lineTo(170, 120);
    context.lineTo(200, 560);
    context.closePath();
    context.fill();
    context.fillStyle = '#b03a2e';
    context.fillRect(82, 300, 96, 42);
    context.fillRect(72, 200, 116, 42);
    context.fillStyle = '#232a36';
    context.fillRect(86, 92, 88, 30);
    circle(130, 84, 22, state.lampLit ? PALETTE.lampGlow : '#3a4552');
    if (state.lampLit) {
      const halo = context.createRadialGradient(130, 84, 4, 130, 84, 90);
      halo.addColorStop(0, 'rgba(255, 217, 122, 0.6)');
      halo.addColorStop(1, 'rgba(255, 217, 122, 0)');
      context.fillStyle = halo;
      context.fillRect(40, -6, 180, 180);
    }
    // The cottage, right of the tower, with its warm door.
    rect(300, 300, 260, 260, PALETTE.cottage);
    context.fillStyle = PALETTE.cottageRoof;
    context.beginPath();
    context.moveTo(280, 300);
    context.lineTo(430, 210);
    context.lineTo(580, 300);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffd97a';
    context.fillRect(330, 350, 54, 54);
    context.fillStyle = '#232a36';
    context.fillRect(344, 350, 4, 54);
    context.fillRect(330, 374, 54, 4);
    context.fillStyle = '#4a3226';
    context.fillRect(450, 380, 64, 180);
    circle(502, 470, 4, PALETTE.brass);
    // The brass oil can on its hook by the door.
    if (!state.inventory.includes(ITEM_OIL_CAN) && !state.inventory.includes(ITEM_OIL_CAN_FULL) && !state.oilFilled) {
      drawItemIcon(ITEM_OIL_CAN, 330, 400, 44);
    }
    // The tool shed and its drawer.
    context.fillStyle = '#5a4632';
    context.fillRect(820, 380, 160, 180);
    context.fillStyle = '#3a2c20';
    context.beginPath();
    context.moveTo(810, 380);
    context.lineTo(900, 330);
    context.lineTo(990, 380);
    context.closePath();
    context.fill();
    context.fillStyle = '#6b4a2f';
    context.fillRect(848, 420, 104, 60);
    context.fillStyle = PALETTE.brass;
    circle(900, 450, 6, PALETTE.brass);
    // The rain barrel, catching the sky.
    context.fillStyle = '#4a3423';
    context.beginPath();
    context.ellipse(1090, 540, 48, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#5d4128';
    context.fillRect(1044, 440, 92, 100);
    context.fillStyle = '#3d6b8a';
    context.fillRect(1044, 440, 92, 14);
    context.fillStyle = '#4a3423';
    context.fillRect(1044, 480, 92, 6);
    context.fillRect(1044, 512, 92, 6);
    // Marigolds in their pot, and the garden path.
    context.fillStyle = '#8a5a3c';
    context.beginPath();
    context.moveTo(530, 500);
    context.lineTo(590, 500);
    context.lineTo(580, 540);
    context.lineTo(540, 540);
    context.closePath();
    context.fill();
    for (const [fx, fy] of [[548, 486], [566, 478], [580, 490]]) {
      circle(fx, fy, 9, '#e8912d');
      circle(fx, fy, 4, '#7a2e2e');
    }
    context.fillStyle = '#c9b18a';
    context.beginPath();
    context.ellipse(640, 600, 130, 14, 0, 0, Math.PI * 2);
    context.fill();
    // Grass and fireflies.
    for (const tuft of scenery.grass) {
      context.strokeStyle = PALETTE.grassLight;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(tuft.x, tuft.y);
      context.lineTo(tuft.x - 3, tuft.y - tuft.h);
      context.moveTo(tuft.x + 4, tuft.y);
      context.lineTo(tuft.x + 7, tuft.y - tuft.h * 0.8);
      context.stroke();
    }
    for (const fly of scenery.fireflies) {
      const fy = fly.y + Math.sin(t * fly.speed + fly.phase) * 10;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(t * fly.speed + fly.phase));
      context.globalAlpha = glow;
      circle(fly.x, fy, 3, '#d8f79a');
      context.globalAlpha = 1;
    }
    drawWren(state, t);
  }

  // ---- the small icons in the inventory strip ----

  function drawItemIcon(id, x, y, size) {
    const s = size / 44;
    context.save();
    context.translate(x, y);
    context.scale(s, s);
    if (id === ITEM_OIL_CAN || id === ITEM_OIL_CAN_FULL) {
      context.fillStyle = id === ITEM_OIL_CAN_FULL ? '#e8b64c' : '#c9a24b';
      context.beginPath();
      context.ellipse(0, 6, 16, 12, 0, 0, Math.PI * 2);
      context.fill();
      context.fillRect(-14, -8, 28, 14);
      context.beginPath();
      context.moveTo(12, -6);
      context.lineTo(22, -16);
      context.lineTo(22, -8);
      context.closePath();
      context.fill();
      context.strokeStyle = '#8a6d2f';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(-16, 2, 8, Math.PI * 0.5, Math.PI * 1.5);
      context.stroke();
    } else if (id === ITEM_CLOTH || id === ITEM_CLOTH_DAMP) {
      context.fillStyle = id === ITEM_CLOTH_DAMP ? '#8fa8b8' : '#d8cdb4';
      context.beginPath();
      context.moveTo(-14, -10);
      context.lineTo(14, -6);
      context.lineTo(10, 12);
      context.lineTo(-12, 10);
      context.closePath();
      context.fill();
      context.strokeStyle = '#8a8272';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(-10, 0);
      context.lineTo(10, 2);
      context.stroke();
    } else if (id === ITEM_STRIKER) {
      context.fillStyle = '#8a8f96';
      context.fillRect(-14, -4, 20, 8);
      context.fillStyle = '#e8e0c8';
      context.beginPath();
      context.moveTo(8, -12);
      context.lineTo(18, 0);
      context.lineTo(8, 12);
      context.lineTo(2, 0);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffb347';
      circle(14, -14, 3, '#ffb347');
    }
    context.restore();
  }

  // ---- hotspots, dialogue, inventory, HUD ----

  function drawHotspots(state, hovered) {
    const t = state.elapsed;
    for (const hotspot of visibleHotspots(state.scene, state)) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + hotspot.x);
      const isHover = hovered === hotspot;
      const showLabel = state.showAllLabels || isHover;
      context.globalAlpha = 0.55 + 0.45 * pulse;
      context.strokeStyle = isHover ? PALETTE.lampGlow : '#e8eef5';
      context.lineWidth = isHover ? 3 : 2;
      context.beginPath();
      context.arc(hotspot.x, hotspot.y, 14 + pulse * 4, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
      circle(hotspot.x, hotspot.y, 4, isHover ? PALETTE.lampGlow : '#ffffff');
      if (showLabel) {
        const label = verbFor(hotspot, state.selected);
        context.font = `600 15px ${UI_FONT}`;
        const w = context.measureText(label).width + 20;
        const lx = Math.max(8, Math.min(FIELD.width - w - 8, hotspot.x - w / 2));
        // The jobs checklist lives in the top-right corner: a label that would land
        // under it drops below its hotspot instead.
        let ly = hotspot.y - hotspot.r - 34;
        if (lx + w > FIELD.width - 240 && ly < 170) ly = hotspot.y + hotspot.r + 10;
        context.fillStyle = 'rgba(16, 26, 38, 0.92)';
        context.beginPath();
        context.roundRect(lx, ly, w, 26, 13);
        context.fill();
        context.strokeStyle = PALETTE.panelEdge;
        context.lineWidth = 1;
        context.stroke();
        text(label, lx + w / 2, ly + 18, 15, PALETTE.text, 'center', UI_FONT);
      }
    }
  }

  function drawDialogue(state) {
    const dialogue = state.dialogue;
    if (!dialogue) return;
    const speaker = SPEAKERS[dialogue.speaker] ?? SPEAKERS.Narrator;
    context.fillStyle = 'rgba(16, 26, 38, 0.94)';
    context.beginPath();
    context.roundRect(DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 12);
    context.fill();
    context.strokeStyle = speaker.color;
    context.lineWidth = 2;
    context.stroke();
    const name = speaker.title ? `${dialogue.speaker} — ${speaker.title}` : dialogue.speaker;
    text(name, DIALOGUE.x + 24, DIALOGUE.y + 28, 16, speaker.color, 'left', UI_FONT);
    context.font = `18px ${FONT}`;
    const lines = wrapText(context, dialogue.text, DIALOGUE.width - 48);
    lines.slice(0, 2).forEach((line, i) => {
      text(line, DIALOGUE.x + 24, DIALOGUE.y + 56 + i * 24, 18, PALETTE.text, 'left');
    });
    text('click to continue ▸', DIALOGUE.x + DIALOGUE.width - 24, DIALOGUE.y + DIALOGUE.height - 12, 13, PALETTE.muted, 'right', UI_FONT);
  }

  function drawInventory(state, hoveredSlot) {
    rect(INVENTORY.x, INVENTORY.y, FIELD.width, INVENTORY.height, '#0d1622');
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, INVENTORY.y, FIELD.width, 2);
    text('Pockets', 24, INVENTORY.y + 34, 15, PALETTE.muted, 'left', UI_FONT);
    state.inventory.forEach((id, index) => {
      const sx = 130 + index * (INVENTORY.slot + INVENTORY.gap);
      const sy = INVENTORY.y + 6;
      const isSelected = state.selected === id;
      const isHover = hoveredSlot === index;
      context.fillStyle = isSelected ? '#3a2c12' : '#18222e';
      context.beginPath();
      context.roundRect(sx, sy, INVENTORY.slot, INVENTORY.slot, 10);
      context.fill();
      context.strokeStyle = isSelected ? PALETTE.lampGlow : (isHover ? '#5a7288' : PALETTE.panelEdge);
      context.lineWidth = isSelected ? 3 : 1.5;
      context.stroke();
      drawItemIcon(id, sx + INVENTORY.slot / 2, sy + 30, 40);
      text(ITEMS[id].short, sx + INVENTORY.slot / 2, sy + INVENTORY.slot - 8, 12, PALETTE.text, 'center', UI_FONT);
    });
    if (state.inventory.length === 0) {
      text('Nothing yet — the garden below holds what you need.', 130, INVENTORY.y + 34, 15, PALETTE.muted, 'left', UI_FONT);
    }
    // The hint, on the right of the strip.
    text('H — hint', FIELD.width - 24, INVENTORY.y + 34, 15, PALETTE.muted, 'right', UI_FONT);
    if (state.selected) {
      text(`Using: ${ITEMS[state.selected].name} — click a hotspot, or right-click to put it away.`, FIELD.width - 24, INVENTORY.y + 58, 13, PALETTE.lampGlow, 'right', UI_FONT);
    }
  }

  function drawHud(state, screen) {
    // Scene name and the story clock, top left and top centre.
    text(SCENES[state.scene].name, 24, 40, 20, PALETTE.text, 'left', UI_FONT);
    const minutesLeft = Math.max(0, Math.floor(24 * 60 - state.minutes));
    const clock = `11:${String(Math.floor(state.minutes % 60)).padStart(2, '0')} pm — the ship rounds the point in ${minutesLeft} minutes`;
    text(clock, FIELD.width / 2, 40, 16, PALETTE.muted, 'center', UI_FONT);
    // The three jobs, top right, with their ticks.
    const jobs = [
      { label: 'Oil in the tank', done: state.oilFilled },
      { label: 'Lens wiped clear', done: state.lensClean },
      { label: 'Wick lit', done: state.lampLit },
    ];
    const panelW = 210;
    const panelH = 30 + jobs.length * 24;
    context.fillStyle = 'rgba(16, 26, 38, 0.88)';
    context.beginPath();
    context.roundRect(FIELD.width - panelW - 16, 56, panelW, panelH, 10);
    context.fill();
    text('The lamp — three jobs', FIELD.width - panelW + 4, 80, 14, PALETTE.accent, 'left', UI_FONT);
    jobs.forEach((job, i) => {
      text(`${job.done ? '✓' : '○'}  ${job.label}`, FIELD.width - panelW + 4, 104 + i * 24, 14, job.done ? '#9fd6b0' : PALETTE.muted, 'left', UI_FONT);
    });
    // The hint button, top right corner.
    context.fillStyle = '#18222e';
    context.beginPath();
    context.roundRect(HINT_BUTTON.x, HINT_BUTTON.y, HINT_BUTTON.width, HINT_BUTTON.height, 8);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
    text('💡 Hint  (H)', HINT_BUTTON.x + HINT_BUTTON.width / 2, HINT_BUTTON.y + 24, 15, PALETTE.text, 'center', UI_FONT);
    if (screen === SCREEN_WIN) return;
    if (state.hint) {
      context.fillStyle = 'rgba(16, 26, 38, 0.94)';
      context.beginPath();
      context.roundRect(190, 330, 900, 52, 10);
      context.fill();
      context.strokeStyle = PALETTE.accent;
      context.lineWidth = 1.5;
      context.stroke();
      text(`💡 ${state.hint}`, 640, 363, 17, PALETTE.text, 'center');
    }
  }

  function drawTitle(state, best) {
    drawLampRoom(state, state.elapsed);
    context.fillStyle = 'rgba(8, 14, 24, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('THE LIGHTHOUSE KEEPER’S', FIELD.width / 2, 190, 30, PALETTE.muted, 'center', UI_FONT);
    text('Last Candle', FIELD.width / 2, 268, 84, PALETTE.lampGlow, 'center');
    text('A point-and-click night at Emberwick Light', FIELD.width / 2, 318, 22, PALETTE.text, 'center');
    const lines = [
      'The lamp is dark. The supply ship rounds the point at midnight.',
      'Three jobs stand between the dark and the dawn: oil, a clean lens, a spark.',
      'Click a glowing ring to walk there. Click a pocket to carry it. Talk to Marlow —',
      'he remembers everything you have done.',
    ];
    lines.forEach((line, i) => text(line, FIELD.width / 2, 380 + i * 30, 19, PALETTE.muted, 'center'));
    text('Click anywhere to begin', FIELD.width / 2, 540, 22, PALETTE.lampGlow, 'center', UI_FONT);
    text('Mouse to play · H for a hint · M to mute', FIELD.width / 2, 578, 15, PALETTE.muted, 'center', UI_FONT);
    if (best > 0) {
      text(`Your fastest lighting: ${best} minutes before midnight`, FIELD.width / 2, 614, 15, '#9fd6b0', 'center', UI_FONT);
    }
  }

  function drawWin(state) {
    drawLampRoom(state, state.elapsed);
    context.fillStyle = 'rgba(8, 14, 24, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // A low banner, so the lit lamp, its sweeping beam and both characters stay in frame.
    const panelW = 900;
    const panelH = 150;
    const px = (FIELD.width - panelW) / 2;
    const py = FIELD.height - panelH - 14;
    context.fillStyle = 'rgba(16, 26, 38, 0.96)';
    context.beginPath();
    context.roundRect(px, py, panelW, panelH, 14);
    context.fill();
    context.strokeStyle = PALETTE.lampGlow;
    context.lineWidth = 3;
    context.stroke();
    text('THE LIGHT IS LIT', FIELD.width / 2, py + 56, 42, PALETTE.lampGlow, 'center');
    text('The beam sweeps the black water, and twelve miles out the supply ship turns toward the light.', FIELD.width / 2, py + 94, 18, PALETTE.text, 'center');
    const minutesUsed = Math.round(state.minutes - 23 * 60 - 20);
    const minutesLeft = Math.max(0, 24 * 60 - Math.floor(state.minutes));
    text(`Lit with ${minutesLeft} minutes to spare · ${minutesUsed} minutes of work · ${state.clicks} clicks · Press R to keep the light another night`, FIELD.width / 2, py + 126, 15, PALETTE.muted, 'center', UI_FONT);
  }

  /** Paint one frame: the room, then the HUD, the hotspots, the dialogue and the pockets. */
  function draw(state, screen, viewState) {
    const t = state.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    canvas.style.cursor = viewState.hovered ? 'pointer' : 'default';

    if (screen === SCREEN_TITLE) {
      drawTitle(state, viewState.best);
      return;
    }
    if (state.scene === 'lamp') drawLampRoom(state, t);
    else drawGarden(state, t);
    if (screen === SCREEN_WIN) {
      drawWin(state);
      return;
    }
    drawHud(state, screen);
    drawHotspots(state, viewState.hovered);
    drawDialogue(state);
    drawInventory(state, viewState.hoveredSlot);
    // The cursor's promise, drawn beside the pointer so the player always knows the verb.
    if (viewState.hovered && viewState.pointer && viewState.pointer.inside) {
      const label = verbFor(viewState.hovered, state.selected);
      context.font = `600 14px ${UI_FONT}`;
      const w = context.measureText(label).width + 18;
      const lx = Math.min(FIELD.width - w - 6, viewState.pointer.x + 16);
      const ly = Math.max(6, viewState.pointer.y - 30);
      context.fillStyle = 'rgba(16, 26, 38, 0.92)';
      context.beginPath();
      context.roundRect(lx, ly, w, 24, 12);
      context.fill();
      text(label, lx + 9, ly + 17, 14, PALETTE.lampGlow, 'left', UI_FONT);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical, HINT_BUTTON, INVENTORY };
}
