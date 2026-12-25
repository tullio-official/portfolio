/** The wall of code behind the homepage, and behind any page that wants it. The code it shows is this function's own text, so what you read is what draws it, unless a page brings its own words. */
function buildWall() {
  const CELL_HEIGHT = 15;
  const WALL_FONT = `11px "Source Code Pro", monospace`;
  const RING_FONT = `600 12px "Source Code Pro", monospace`;
  const WALL_ALPHA = 0.05;
  const LENS_ALPHA = 0.17;
  const LENS_RADIUS = 205;
  const WAVE_ALPHA = 0.3;
  const WAVE_WIDTH = 420;
  const WAVE_TIME = 2;
  const WAVE_SPARKS = 90;
  // coming from another page, that page's wall turns into this one, letter by letter
  const TURN_SPARKS = 700;
  const TURN_EDGE = 45;
  // switched off, the wall is pulled back into one point, and one letter in a few is seen flying there
  const PULL_TIME = 1.15;
  const FALL_TIME = 0.6;
  const FALL_SHARE = 0.16;
  const FALL_TWIST = 0.7;
  // a lifted finger leaves its light a moment before it fades
  const TOUCH_LINGER = 600;
  const CURSOR_SPREAD = 150;
  const CURSOR_RATE = 32;
  const FLICKER_LIFE = 0.9;
  const RING_BAND = 6;
  const BORROW_REACH = 48;
  const APPROACH_REACH = 260;
  const GLOW_REACH = 23;
  const GLOW_LEAN = 26;
  const GLOW_PEAK = 0.9;
  const REWRITE_RATE = 4;
  const REWRITE_LIFE = 1.6;
  const EASE_BACK = 0.67;
  const FORM_TIME = 0.6;
  const RELEASE_TIME = 0.5;
  const RING_SPEED = 16;
  const PILL_SIDE = 12;
  const PILL_TOP = 10;
  const MARGIN = 40;
  // a page's own words can hold some that get caught: they turn into the accent, letter by letter, when the cursor or the first wave finds them
  const CATCH_REACH = 0.4;
  const CATCH_SPEED = 130;
  const CATCH_HOLD = 0.9;
  const CATCH_COOL = 1.6;
  const CATCH_LIGHT = 0.85;
  const CATCH_EDGE = 3;
  const CATCH_EVERY = 6;
  const PIECE_GAP = " ";
  // a page can also bring pictures made of letters. They rest in the wall like the rest of it and get clearer near the cursor
  const PICTURE_REACH = 0.55;
  const PICTURE_SPEED = 34;
  const PICTURE_LIGHT = 0.5;
  const PICTURE_ROOM = 8;
  // no two copies of a piece lie closer than this
  const COPY_LINES = 26;
  const COPY_COLUMNS = 90;
  // behind the words of the page they stay dimmer
  const WORDS_LIGHT = 0.11;
  const WORDS_EDGE = 60;
  const REST_AFTER = 10;
  // the light under the cursor steps back while it is on the words of a page to read
  const READING_LIGHT = 0.4;
  const WORDS = "p, li, dt, dd, h2, h3, figcaption";
  const SETTLED = 0.0005;
  const MOST_PIXELS = 2 ** 25;
  // where the page scrolls over it the wall stands still, and two pixels per point are plenty for something this faint
  const FIXED_RATIO = 2;
  const MASK_STEP = 4;
  const PREPARE_WITHIN = 1500;

  const wallCanvas = document.querySelector(".wall");
  const overlay = document.querySelector(".overlay");
  const wallContext = wallCanvas.getContext("2d");
  const context = overlay.getContext("2d");
  const links = [...document.querySelectorAll(".reactive")];
  const pointer = { horizontal: -9999, vertical: -9999, present: false };
  const cursor = { horizontal: -9999, vertical: -9999 };
  const targets = [];
  const flickers = [];
  const strays = [];
  // the parts of the overlay the last frame drew on, so the next one only wipes those
  const marks = [];

  let layout = { scale: 1, width: 0, height: 0, frameLeft: 0, fixed: false };
  let lensRadius = LENS_RADIUS;
  let liftTimer = 0;
  let ratio = 1;
  let last = 0;
  let seconds = 0;
  let wake = 0;
  let hush = 0;
  let flickerBudget = 0;
  let randomState = 1;
  let grid = null;
  let wave = null;
  let preparing = 0;
  let words = [];
  let running = false;
  let awake = false;
  let stirredAt = 0;
  let content = null;
  let reading = false;
  let background = "";
  let darkChannels = [];
  let inkChannels = [];
  let accentChannels = [];
  let accentShades = [];
  let sparkShades = [];
  let glowShades = [];
  let bloomShades = [];

  // --- math ---

  /** Return a repeatable pseudo-random number between 0 and 1 for two whole numbers. */
  function hash(first, second) {
    let value = Math.imul(first | 0, 374761393) + Math.imul(second | 0, 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  }

  /** Return the next number from a small seeded generator. */
  function random() {
    randomState = (randomState + 0x6d2b79f5) | 0;
    let value = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  /** Return how far apart two fractions sit round a loop. */
  function loopDistance(first, second) {
    const apart = Math.abs(first - second) % 1;
    return Math.min(apart, 1 - apart);
  }

  // --- colour ---

  /** Read the background, the ink and the accent from the stylesheet. */
  function readColours() {
    const colours = getComputedStyle(document.documentElement);
    const channelsOf = (name) => {
      // a canvas gives any solid colour back as #rrggbb
      context.fillStyle = colours.getPropertyValue(name);
      return [1, 3, 5].map((start) => parseInt(context.fillStyle.slice(start, start + 2), 16));
    };
    darkChannels = channelsOf("--background");
    inkChannels = channelsOf("--text");
    accentChannels = channelsOf("--accent");
    background = `rgb(${darkChannels.join(", ")})`;
    accentShades = [];
    sparkShades = [];
    glowShades = [];
    bloomShades = [];
  }

  /** Return the accent blended into the background by an amount. */
  function tint(amount) {
    const bucket = Math.round(clamp(amount) * 32);
    if (!accentShades[bucket]) {
      const mixed = accentChannels.map((channel, index) => Math.round(mix(darkChannels[index], channel, bucket / 32)));
      accentShades[bucket] = `rgb(${mixed.join(", ")})`;
    }
    return accentShades[bucket];
  }

  /** Return the accent lifted toward white, for letters that have landed. */
  function spark(lift) {
    const bucket = Math.round(clamp(lift) * 32);
    if (!sparkShades[bucket]) {
      const mixed = accentChannels.map((channel, index) => Math.round(mix(channel, inkChannels[index], bucket / 32)));
      sparkShades[bucket] = `rgb(${mixed.join(", ")})`;
    }
    return sparkShades[bucket];
  }

  /** Return the accent, lifted a little toward white, at an opacity that grows with how lit a glyph is. */
  function glow(level) {
    const bucket = Math.round(clamp(level) * 32);
    if (!glowShades[bucket]) {
      const lifted = accentChannels.map((channel, index) => Math.round(mix(channel, inkChannels[index], 0.12)));
      glowShades[bucket] = `rgba(${lifted.join(", ")}, ${((bucket / 32) * GLOW_PEAK).toFixed(3)})`;
    }
    return glowShades[bucket];
  }

  /** Return the plain accent at an opacity, for the blurred light under glowing code. */
  function bloomShade(level) {
    const bucket = Math.round(clamp(level) * 32);
    if (!bloomShades[bucket]) bloomShades[bucket] = `rgba(${accentChannels.join(", ")}, ${(bucket / 32).toFixed(3)})`;
    return bloomShades[bucket];
  }

  /** Return near-white ink at an opacity. */
  function pale(alpha) {
    return `rgba(${inkChannels.join(", ")}, ${clamp(alpha).toFixed(3)})`;
  }

  // --- pill ---

  /** Return the signed distance to a rounded box centred on the origin. */
  function roundedBox(across, down, halfWidth, halfHeight, radius) {
    const outerAcross = Math.abs(across) - halfWidth + radius;
    const outerDown = Math.abs(down) - halfHeight + radius;
    return Math.hypot(Math.max(outerAcross, 0), Math.max(outerDown, 0)) + Math.min(Math.max(outerAcross, outerDown), 0) - radius;
  }

  /** Return the signed distance from a point to a link's pill, negative inside. */
  function pillDistance(target, horizontal, vertical) {
    const pill = target.pill;
    return roundedBox(horizontal - pill.centerHorizontal, vertical - pill.centerVertical, pill.halfWidth, pill.halfHeight, pill.halfHeight);
  }

  /** Package a point on a pill with its tangent and the outward normal that goes with it. */
  function pillPoint(horizontal, vertical, tangentHorizontal, tangentVertical) {
    return { horizontal, vertical, tangentHorizontal, tangentVertical, normalHorizontal: tangentVertical, normalVertical: -tangentHorizontal };
  }

  /** Return the point a fraction of the way round a pill, clockwise from its top left. */
  function pointOnPill(pill, fraction) {
    const radius = pill.halfHeight;
    const reach = pill.halfWidth - radius;
    const straight = 2 * reach;
    const bend = Math.PI * radius;
    let along = (((fraction % 1) + 1) % 1) * pill.perimeter;
    if (along < straight) return pillPoint(pill.centerHorizontal - reach + along, pill.centerVertical - radius, 1, 0);
    along -= straight;
    if (along < bend) {
      const angle = -Math.PI / 2 + along / radius;
      return pillPoint(pill.centerHorizontal + reach + radius * Math.cos(angle), pill.centerVertical + radius * Math.sin(angle), -Math.sin(angle), Math.cos(angle));
    }
    along -= bend;
    if (along < straight) return pillPoint(pill.centerHorizontal + reach - along, pill.centerVertical + radius, -1, 0);
    along -= straight;
    const angle = Math.PI / 2 + along / radius;
    return pillPoint(pill.centerHorizontal - reach + radius * Math.cos(angle), pill.centerVertical + radius * Math.sin(angle), -Math.sin(angle), Math.cos(angle));
  }

  /** Return how far round a pill the outline point nearest a page point sits, as a fraction. */
  function fractionOnPill(pill, horizontal, vertical) {
    const radius = pill.halfHeight;
    const reach = pill.halfWidth - radius;
    const straight = 2 * reach;
    const bend = Math.PI * radius;
    const across = horizontal - pill.centerHorizontal;
    const down = vertical - pill.centerVertical;
    let along;
    if (across > reach) along = straight + (Math.atan2(down, across - reach) + Math.PI / 2) * radius;
    else if (across < -reach) {
      let angle = Math.atan2(down, across + reach);
      if (angle < 0) angle += Math.PI * 2;
      along = 2 * straight + bend + (angle - Math.PI / 2) * radius;
    } else if (down < 0) along = across + reach;
    else along = straight + bend + (reach - across);
    return (((along / pill.perimeter) % 1) + 1) % 1;
  }

  // --- wall ---

  /** Lay this function's own code out as a grid of cells. */
  function buildGrid() {
    grid?.cloth?.drape.takeDown();
    context.font = WALL_FONT;
    // measured on a long run, because whole rows are written at once and have to land on the cells
    const cellWidth = context.measureText("M".repeat(64)).width / 64;
    // a line of code runs right through the middle of the links
    const label = atRest(() => toPage(document.querySelector(".all-projects .label").getBoundingClientRect()));
    const middle = (label.upper + label.lower) / 2;
    const originVertical = ((((middle - CELL_HEIGHT / 2) % CELL_HEIGHT) + CELL_HEIGHT) % CELL_HEIGHT) - CELL_HEIGHT;
    const originHorizontal = ((((layout.frameLeft + MARGIN) % cellWidth) + cellWidth) % cellWidth) - cellWidth;
    const columns = Math.ceil((layout.width - originHorizontal) / cellWidth);
    const rows = Math.ceil((layout.height - originVertical) / CELL_HEIGHT);
    const total = columns * rows;
    const { code, catches } = content ? dealPieces(total, columns) : { code: String(buildWall).replace(/\s+/g, " "), catches: [] };
    const letters = [...code.repeat(Math.ceil(total / code.length)).slice(0, total)];
    if (content?.pictures) catches.push(...hangPictures(letters, columns, rows, { cellWidth, originHorizontal }));
    const glyphs = letters.join("");
    const shades = shadesOf(columns, total);
    grid = { cellWidth, originHorizontal, originVertical, columns, rows, total, code, catches, wordAreas: wordAreas(), glyphs, shades, presence: new Float32Array(total).fill(1), shading: shadingOf(shades, columns, rows) };
    grid.lens = document.createElement("canvas");
    grid.lens.width = grid.lens.height = Math.ceil(2 * lensRadius * ratio) + 2;
    grid.lensContext = grid.lens.getContext("2d");
    grid.fade = fadeOf(grid.lens.width);
    grid.cloth = content?.drape && !stillness.matches ? hangCode() : null;
  }

  /** Hang the wall's letters on a page's own cloth, and return it with where each letter belongs. Null where a cloth can't be drawn. */
  function hangCode() {
    const cells = [...grid.glyphs].flatMap((glyph, index) => (glyph === " " ? [] : index));
    const glyphs = cells.map((index) => grid.glyphs[index]).join("");
    const drape = content.drape(overlay, { width: layout.width, height: layout.height, ratio, glyphs, font: WALL_FONT, ink: pale(1), room: CELL_HEIGHT });
    return drape && { drape, cells, glyphs, centres: cells.map(cellCenter), hung: new Float32Array(cells.length * 3) };
  }

  /** Give each cell its own shade, the same every time. */
  function shadesOf(columns, total) {
    const shades = new Float32Array(total);
    for (let index = 0; index < total; index++) shades[index] = 0.7 + 0.3 * hash(index % columns, Math.floor(index / columns));
    return shades;
  }

  /** Deal a page's own pieces of text over the wall in a random order, line by line so none runs on at the other side, with one to catch every few, and note where those lie. */
  function dealPieces(total, columns) {
    const { plain, caught = [] } = content;
    const catches = [];
    const placed = new Map();
    const pools = { plain: [], caught: [] };
    let code = "";
    /** Return whether a piece was already dealt close to where the next one goes. */
    const crowded = (piece) =>
      (placed.get(piece) || []).some((cell) => {
        const lines = Math.floor(code.length / columns) - Math.floor(cell / columns);
        return lines < COPY_LINES && Math.abs((code.length % columns) - (cell % columns)) < COPY_COLUMNS;
      });
    /** Take a piece out of a pool, filled again when it runs low, that has no copy of itself nearby. */
    const deal = (name, pieces) => {
      const pool = pools[name];
      if (pool.length <= pieces.length / 2) pool.push(...pieces);
      let pick = 0;
      for (let tries = 0; tries < 12; tries++) {
        pick = Math.floor(random() * pool.length);
        if (!crowded(pool[pick])) break;
      }
      const [piece] = pool.splice(pick, 1);
      placed.set(piece, [...(placed.get(piece) || []), code.length]);
      return piece;
    };
    let count = 0;
    for (let end = columns; end <= total; end += columns) {
      // a line starts somewhere inside its first piece and stops inside its last, as if both went on past the window
      let cut = random();
      while (code.length < end) {
        count++;
        const loud = caught.length > 0 && count % CATCH_EVERY === 0;
        const whole = loud ? deal("caught", caught) : deal("plain", plain);
        const piece = whole.slice(Math.floor(cut * whole.length));
        cut = 0;
        const first = code.length;
        const last = Math.min(end, first + piece.length) - 1;
        if (loud) catches.push({ first, last, from: first, spread: 0, heat: 0, until: 0, flared: false, steady: false });
        code = (code + piece + PIECE_GAP).slice(0, end);
      }
    }
    return { code, catches };
  }

  /** Hang a page's pictures in the wall, one under the other beside its text first and then behind it, and return them as pieces to catch. */
  function hangPictures(letters, columns, rows, { cellWidth, originHorizontal }) {
    const { pictures } = content;
    const widest = Math.max(...pictures.map((picture) => picture[0].length)) + PICTURE_ROOM;
    const text = layout.reading && document.querySelector("main");
    const area = text && toPage(text.getBoundingClientRect());
    const sides = area ? [area.left, area.right].map((edge) => Math.round((edge - originHorizontal) / cellWidth)) : [0, columns];
    const beside = sides[0] >= widest / 2;
    const strips = beside ? [[0, sides[0]], [sides[1], columns], sides] : [[0, columns]];
    const pieces = [];
    strips.forEach(([from, to], strip) => {
      const stacks = Math.max(1, Math.floor((to - from) / widest));
      const width = (to - from) / stacks;
      for (let stack = 0; stack < stacks; stack++) {
        // the stacks start at different heights, and their pictures lean left and right in turn, so they never stand in rows
        let line = (strip + stack) % 2 ? -6 : 7;
        for (let turn = strip + stack; line < rows - 4; turn++) {
          const picture = pictures[pieces.length % pictures.length];
          const lean = Math.max(0, (width - picture[0].length - PICTURE_ROOM) / 2) * (turn % 2 ? 1 : -1);
          pieces.push(hangPicture(letters, picture, Math.round(from + (stack + 0.5) * width + lean), line, columns, rows));
          line += picture.length + PICTURE_ROOM / 2;
        }
      }
    });
    return pieces;
  }

  /** Write one picture into the letters of the wall, with a little room around it. An underscore is a hole in it. */
  function hangPicture(letters, picture, middle, upper, columns, rows) {
    const cells = [];
    const left = middle - Math.round(picture[0].length / 2);
    const inside = (row, column) => row >= 0 && row < rows && column >= 0 && column < columns;
    const drawn = (row, column) => (picture[row]?.[column] || " ") !== " ";
    for (let row = -1; row <= picture.length; row++) {
      for (let column = -2; column <= picture[0].length + 1; column++) {
        const near = [[0, 0], [0, 1], [0, -1], [0, 2], [0, -2], [1, 0], [-1, 0]].some(([down, across]) => drawn(row + down, column + across));
        if (!near || !inside(upper + row, left + column)) continue;
        const index = (upper + row) * columns + left + column;
        const glyph = drawn(row, column) && picture[row][column] !== "_" ? picture[row][column] : " ";
        letters[index] = glyph;
        if (glyph !== " ") cells.push(index);
      }
    }
    return { cells, from: 0, spread: 0, heat: 0, until: 0, flared: false, steady: false };
  }

  /** Return where a page to read has its words, the column of text and the two ends of the top bar, so what lights up behind them can stay dim. */
  function wordAreas() {
    if (!layout.reading) return [];
    const measure = (selector) => [...document.querySelectorAll(selector)].map((element) => toPage(element.getBoundingClientRect()));
    // the page scrolls over the wall, so its column takes the whole height
    const columns = measure("main").map((area) => ({ ...area, upper: -Infinity, lower: Infinity }));
    return [...columns, ...atRest(() => measure(".topbar .who, .topbar .nav"))];
  }

  /** Make a tiny picture with one pixel per cell, which stretched over the code wipes every glyph down to its own shade at once. */
  function shadingOf(shades, columns, rows) {
    const shading = document.createElement("canvas");
    shading.width = columns;
    shading.height = rows;
    const shadingContext = shading.getContext("2d");
    const image = shadingContext.createImageData(columns, rows);
    shades.forEach((shade, index) => (image.data[index * 4 + 3] = Math.round((1 - shade) * 255)));
    shadingContext.putImageData(image, 0, 0);
    return shading;
  }

  /** Draw what gets wiped off the lens to fade it out towards its edge, once, because a gradient that size is slow to redo on every frame. */
  function fadeOf(size) {
    const fade = document.createElement("canvas");
    fade.width = fade.height = size;
    const fadeContext = fade.getContext("2d");
    const middle = size / 2;
    const gradient = fadeContext.createRadialGradient(middle, middle, 0, middle, middle, lensRadius * ratio);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    gradient.addColorStop(0.35, "rgba(0, 0, 0, 0.2)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 1)");
    fadeContext.fillStyle = gradient;
    fadeContext.fillRect(0, 0, size, size);
    return fade;
  }

  /** Write the code between two cells onto a canvas, a row at a time, each glyph in its own shade. */
  function writeCode(canvasContext, firstCell, lastCell) {
    const firstColumn = firstCell % grid.columns;
    const lastColumn = lastCell % grid.columns;
    canvasContext.globalCompositeOperation = "source-over";
    canvasContext.font = WALL_FONT;
    canvasContext.textBaseline = "middle";
    canvasContext.fillStyle = pale(1);
    for (let start = firstCell - firstColumn; start <= lastCell; start += grid.columns) {
      const corner = cellCorner(start + firstColumn);
      canvasContext.fillText(grid.glyphs.slice(start + firstColumn, start + lastColumn + 1), corner.horizontal, corner.vertical + CELL_HEIGHT / 2);
    }
    canvasContext.globalCompositeOperation = "destination-out";
    canvasContext.imageSmoothingEnabled = false;
    canvasContext.drawImage(grid.shading, grid.originHorizontal, grid.originVertical, grid.columns * grid.cellWidth, grid.rows * CELL_HEIGHT);
    canvasContext.globalCompositeOperation = "source-over";
  }

  /** Draw the whole wall on a canvas at half size, so stretching it back softens it like a slight blur without a filter. */
  function paintWall(canvasContext) {
    canvasContext.setTransform(1, 0, 0, 1, 0, 0);
    canvasContext.clearRect(0, 0, wallCanvas.width, wallCanvas.height);
    canvasContext.setTransform(ratio / 2, 0, 0, ratio / 2, 0, 0);
    writeCode(canvasContext, 0, grid.total - 1);
  }

  /** Leave the wall as it rests: whole, and faint. A cloth has a canvas of its own, so nothing stays under it. */
  function settleWall() {
    if (grid.cloth) {
      wallCanvas.style.opacity = 0;
      return;
    }
    paintWall(wallContext);
    wallCanvas.style.opacity = WALL_ALPHA;
  }

  // --- first light ---

  /** Get ready to uncover the wall with one wave of light that spreads out from an element. */
  function startWave(source) {
    const code = document.createElement("canvas");
    code.width = wallCanvas.width;
    code.height = wallCanvas.height;
    if (!grid.cloth) paintWall(code.getContext("2d"));
    wave = { source, code, age: 0, front: 1, crest: 1, closing: false };
    aimWave();
  }

  /** Keep the wave on the element it comes from, which moves when the page scrolls over a wall that stands still. */
  function aimWave() {
    const bounds = wave.source.getBoundingClientRect();
    const away = scrolled();
    wave.horizontal = ((bounds.left + bounds.right) / 2 + away.horizontal) / layout.scale;
    wave.vertical = ((bounds.top + bounds.bottom) / 2 + away.vertical) / layout.scale;
    wave.reach = Math.hypot(Math.max(wave.horizontal, layout.width - wave.horizontal), Math.max(wave.vertical, layout.height - wave.vertical));
  }

  /** Return what's needed to draw this wall again on the next page, as it lies in the window, and where the cursor was. */
  function snapshot() {
    if (!running || !grid || wave?.closing) return null;
    const { cellWidth, columns, rows, total, glyphs } = grid;
    const away = scrolled();
    const originHorizontal = grid.originHorizontal - away.horizontal / layout.scale;
    const originVertical = grid.originVertical - away.vertical / layout.scale;
    // a cloth is left with its folds: where each letter hangs and how bright it is
    const folds = grid.cloth && { letters: grid.cloth.glyphs, hung: Array.from(grid.cloth.hung, (value, index) => Math.round(value * (index % 3 === 2 ? 1000 : 10))) };
    return { scale: layout.scale, cursor: cursor.horizontal < 0 ? null : { ...cursor }, cellWidth, originHorizontal, originVertical, columns, rows, total, glyphs, folds };
  }

  /** Return whether a wall from another page says the same as this one, so there's nothing to turn. */
  function sameWords(before) {
    return before.glyphs.slice(0, 400) === grid.glyphs.slice(0, 400);
  }

  /** Paint another page's wall the way it lay in the window, on a canvas of its own. */
  function paintBefore(before) {
    const canvas = document.createElement("canvas");
    canvas.width = wallCanvas.width;
    canvas.height = wallCanvas.height;
    const canvasContext = canvas.getContext("2d");
    const share = ((ratio / 2) * before.scale) / layout.scale;
    canvasContext.setTransform(share, 0, 0, share, 0, 0);
    if (before.folds) {
      writeFolds(canvasContext, before.folds);
      return canvas;
    }
    const shades = shadesOf(before.columns, before.total);
    // the writing goes by the grid, so the old one stands in for a moment
    const now = grid;
    grid = { ...before, shading: shadingOf(shades, before.columns, before.rows) };
    writeCode(canvasContext, 0, grid.total - 1);
    grid = now;
    return canvas;
  }

  /** Write a cloth from another page the way it hung there, each letter as bright as it was. */
  function writeFolds(canvasContext, { letters, hung }) {
    canvasContext.font = WALL_FONT;
    canvasContext.textAlign = "center";
    canvasContext.textBaseline = "middle";
    canvasContext.fillStyle = pale(1);
    for (let index = 0; index < letters.length; index++) {
      const level = hung[index * 3 + 2] / 1000;
      if (!level) continue;
      canvasContext.globalAlpha = Math.min(1, level / WAVE_ALPHA);
      canvasContext.fillText(letters[index], hung[index * 3] / 10, hung[index * 3 + 1] / 10);
    }
  }

  /** Turn another page's wall into this one, in a wave from where the cursor was. */
  function turnFrom(before) {
    const spot = before.cursor || { horizontal: innerWidth / 2, vertical: innerHeight / 2 };
    startWave({ getBoundingClientRect: () => new DOMRect(spot.horizontal, spot.vertical) });
    wave.left = before;
    wave.before = paintBefore(before);
    drawWave(0);
  }

  /** Return how much of its way out the wave has done when its edge is this far from where it started. */
  function waveProgress(front) {
    return 1 - (1 - clamp((front - 1) / (wave.reach + WAVE_WIDTH))) ** (1 / 1.7);
  }

  /** Send the wave back to where it came from, from wherever it is now, some seconds into its way there if it has to be quick. */
  function turnWave(ahead) {
    wave.closing = true;
    wave.from = Math.min(wave.front, wave.reach);
    wave.age = ahead;
    wave.front = frontAfter(ahead / PULL_TIME);
  }

  /** Return how far out the edge still is after a share of its way back: slow to let go, then faster and faster. */
  function frontAfter(progress) {
    return wave.from * (1 - progress ** 1.8) + 1;
  }

  /** Move the wave on: ahead of it nothing shows yet, behind it the wall is left as it rests. Going back, it takes the wall with it. */
  function drawWave(delta) {
    aimWave();
    wave.age += delta;
    let progress = clamp(wave.age / (wave.closing ? PULL_TIME : WAVE_TIME));
    if (progress === 1 && !wave.closing) {
      wave = null;
      settleWall();
      return;
    }
    const before = wave.front;
    if (wave.closing) {
      wave.front = frontAfter(progress);
      if (progress < 1) shedLetters(wave.front, Math.min(before, wave.from), delta);
      progress = waveProgress(wave.front);
    } else wave.front = (1 - (1 - progress) ** 1.7) * (wave.reach + WAVE_WIDTH) + 1;
    const outer = wave.front;
    const rest = WALL_ALPHA / WAVE_ALPHA;
    // the wave dims as it spreads, down to the wall at rest
    const crest = rest + (1 - rest) * (1 - progress) ** 0.8;
    wave.crest = crest;
    wallCanvas.style.opacity = WAVE_ALPHA;
    const light = wallContext.createRadialGradient(wave.horizontal, wave.vertical, 0, wave.horizontal, wave.vertical, outer);
    // wiping off what stays dark is quicker than keeping what's lit, which makes the browser go over the whole canvas twice
    const ink = (behind, level) => light.addColorStop(clamp(1 - behind / outer), `rgba(0, 0, 0, ${(1 - level).toFixed(3)})`);
    ink(outer, rest);
    ink(WAVE_WIDTH, rest);
    ink(0.3 * WAVE_WIDTH, crest);
    ink(0, 0);
    wallContext.setTransform(1, 0, 0, 1, 0, 0);
    wallContext.globalCompositeOperation = "copy";
    wallContext.drawImage(wave.code, 0, 0);
    wallContext.globalCompositeOperation = "destination-out";
    wallContext.setTransform(ratio / 2, 0, 0, ratio / 2, 0, 0);
    wallContext.fillStyle = light;
    wallContext.fillRect(0, 0, layout.width, layout.height);
    wallContext.globalCompositeOperation = "source-over";
    if (wave.before) drawBefore(outer, rest);
    if (!wave.closing && wave.age > 0) sparkWave(outer, delta);
  }

  /** Keep the wall of the page before where the wave hasn't been yet. */
  function drawBefore(outer, rest) {
    wallContext.save();
    wallContext.beginPath();
    wallContext.rect(0, 0, layout.width, layout.height);
    wallContext.arc(wave.horizontal, wave.vertical, Math.max(0, outer - TURN_EDGE), 0, Math.PI * 2, true);
    wallContext.clip("evenodd");
    // a cloth has its light in it already
    wallContext.globalAlpha = wave.left.folds ? 1 : rest;
    wallContext.setTransform(1, 0, 0, 1, 0, 0);
    wallContext.drawImage(wave.before, 0, 0);
    wallContext.restore();
  }

  /** Let go of some of the letters the edge has just passed on its way back, so they fly ahead of it. No two leave at the very same time, or they would arrive in rings. */
  function shedLetters(inner, outer, delta) {
    const ring = Math.PI * (outer ** 2 - inner ** 2);
    for (let count = Math.floor((ring / (grid.cellWidth * CELL_HEIGHT)) * FALL_SHARE + random()); count > 0; count--) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(inner ** 2 + random() * (outer ** 2 - inner ** 2));
      const horizontal = wave.horizontal + Math.cos(angle) * distance;
      const vertical = wave.vertical + Math.sin(angle) * distance;
      if (horizontal < 0 || horizontal > layout.width || vertical < 0 || vertical > layout.height) continue;
      const glyph = grid.glyphs[cellAt(horizontal, vertical)];
      if (glyph !== " ") strays.push({ glyph, angle, distance, born: seconds - random() * delta, time: FALL_TIME * (0.8 + 0.4 * random()) });
    }
  }

  /** Draw the letters on their way back into the point they came from, warming into the accent as they get there. */
  function drawStrays() {
    if (!strays.length || !wave) return;
    mark(0, 0, overlay.width, overlay.height);
    context.textAlign = "center";
    for (const stray of strays) {
      const age = clamp((seconds - stray.born) / stray.time);
      const fall = age ** 2.2;
      const angle = stray.angle + FALL_TWIST * fall;
      const distance = stray.distance * (1 - fall);
      context.globalAlpha = Math.min(1, age * 5) * (0.3 + 0.6 * fall);
      context.fillStyle = spark(1 - fall);
      context.fillText(stray.glyph, wave.horizontal + Math.cos(angle) * distance, wave.vertical + Math.sin(angle) * distance);
    }
    context.globalAlpha = 1;
    context.textAlign = "left";
  }

  /** Let some glyphs rewrite themselves where the wave passes, and many more right at its edge when it turns one wall into another. */
  function sparkWave(outer, delta) {
    for (let count = Math.floor((wave.before ? TURN_SPARKS : WAVE_SPARKS) * delta + random()); count > 0; count--) {
      const radius = outer - (wave.before ? TURN_EDGE * 1.5 * random() : WAVE_WIDTH * 0.3);
      const angle = random() * Math.PI * 2;
      const horizontal = wave.horizontal + Math.cos(angle) * radius;
      const vertical = wave.vertical + Math.sin(angle) * radius;
      if (horizontal < 0 || horizontal > layout.width || vertical < 0 || vertical > layout.height) continue;
      flickers.push({ cell: cellAt(horizontal, vertical), glyph: randomGlyph(), born: seconds });
    }
  }

  /** Return the top left corner of a cell on the page. */
  function cellCorner(index) {
    const column = index % grid.columns;
    const line = (index - column) / grid.columns;
    return { horizontal: grid.originHorizontal + column * grid.cellWidth, vertical: grid.originVertical + line * CELL_HEIGHT };
  }

  /** Return the centre of a cell on the page. */
  function cellCenter(index) {
    const corner = cellCorner(index);
    return { horizontal: corner.horizontal + grid.cellWidth / 2, vertical: corner.vertical + CELL_HEIGHT / 2 };
  }

  /** Return the cell under a page point, kept inside the wall. */
  function cellAt(horizontal, vertical) {
    const column = Math.max(0, Math.min(grid.columns - 1, Math.floor((horizontal - grid.originHorizontal) / grid.cellWidth)));
    const line = Math.max(0, Math.min(grid.rows - 1, Math.floor((vertical - grid.originVertical) / CELL_HEIGHT)));
    return line * grid.columns + column;
  }

  /** Return a random character from the page's code. */
  function randomGlyph() {
    return grid.code[Math.floor(random() * grid.code.length)];
  }

  // --- links ---

  /** Return how far the wall has scrolled away: a zoomed page takes it along, but it stands still behind a page that scrolls over it. */
  function scrolled() {
    return layout.fixed ? { horizontal: 0, vertical: 0 } : { horizontal: scrollX, vertical: scrollY };
  }

  /** Convert a screen rectangle into the wall's own coordinates, as it lies before any scrolling. */
  function toPage(rect) {
    return { left: (rect.left + scrollX) / layout.scale, right: (rect.right + scrollX) / layout.scale, upper: (rect.top + scrollY) / layout.scale, lower: (rect.bottom + scrollY) / layout.scale };
  }

  /** Return whether a link is on a screen that's put away, like the list while it's closed. */
  function putAway(link) {
    return link.closest("[inert]") !== null;
  }

  /** Measure something in the top bar where it sits at the top of the page, even while it has come back further down a project page. */
  function atRest(measure) {
    const page = document.documentElement.classList;
    const moved = ["bar-back", "bar-away"].filter((name) => page.contains(name));
    if (!moved.length) return measure();
    const bar = document.querySelector(".topbar");
    // it's put back before the browser paints, and without a slide, so nobody sees it move
    bar.style.transition = "none";
    page.remove(...moved);
    const result = measure();
    page.add(...moved);
    bar.getBoundingClientRect();
    bar.style.transition = "";
    return result;
  }

  /** Find each link's label, the pill its ring will run round, and the words the glow keeps off. */
  function measureTargets() {
    const before = targets.splice(0);
    words = [];
    for (const link of links) {
      // a hidden link has no place, and one that's put away isn't quite in its place, so it keeps the one it had
      if (!link.offsetWidth) continue;
      if (putAway(link)) {
        targets.push(...before.filter((target) => target.element === link));
        continue;
      }
      const bounds = toPage(link.getBoundingClientRect());
      const label = link.querySelector(".label");
      const text = toPage(label.getBoundingClientRect());
      const left = bounds.left - PILL_SIDE;
      const right = bounds.right + PILL_SIDE;
      const halfWidth = (right - left) / 2;
      // the ring hugs the label, and the count chip still sits inside it
      const halfHeight = (text.lower - text.upper) / 2 + PILL_TOP;
      const pill = {
        centerHorizontal: (left + right) / 2,
        centerVertical: (text.upper + text.lower) / 2,
        halfWidth,
        halfHeight,
        perimeter: 4 * (halfWidth - halfHeight) + 2 * Math.PI * halfHeight,
      };
      const fontSize = parseFloat(getComputedStyle(link).fontSize);
      // the glow keeps off the words, fading out about half a letter around them; the label is trimmed at the baseline, so leave room for the tails of j, p and y
      words.push({ left: text.left, right: text.right, upper: text.upper, lower: text.lower + 0.22 * fontSize, across: 0.28 * fontSize, down: 0.18 * fontSize });
      const beside = link.querySelector(".count, .arrow");
      if (beside) {
        const chip = toPage(beside.getBoundingClientRect());
        words.push({ left: chip.left, right: chip.right, upper: chip.upper, lower: chip.lower, across: 0.28 * fontSize, down: 0.18 * fontSize });
      }
      targets.push({
        element: link,
        // innerText leaves out the hidden one of the long and short labels
        label: label.innerText.trim().toUpperCase(),
        pill,
        light: { horizontal: pill.centerHorizontal, vertical: pill.centerVertical },
        near: 0,
        form: 0,
        formingSince: 0,
        entry: 0,
        rewrites: new Map(),
        rewriteBudget: 0,
        focused: link.matches(":focus-visible"),
      });
    }
    // a link that hasn't moved, with the same words around it, carries on as it was, even halfway through its ring
    targets.forEach((target, position) => {
      target.place ??= placeOf(target);
      const same = before.find((other) => other.element === target.element && other.place === target.place);
      if (same) targets[position] = same;
    });
    for (const target of before) {
      if (!targets.includes(target)) for (const index of target.region) grid.presence[index] = 1;
    }
  }

  /** Describe where a link is and which words are around it, to tell whether anything there changed. */
  function placeOf({ label, pill }) {
    const reach = GLOW_REACH + GLOW_LEAN;
    const across = pill.halfWidth + reach;
    const down = pill.halfHeight + reach;
    const near = (box) => box.right > pill.centerHorizontal - across && box.left < pill.centerHorizontal + across && box.lower > pill.centerVertical - down && box.upper < pill.centerVertical + down;
    return [label, ...[pill, ...words.filter(near)].flatMap(Object.values).map((value) => typeof value === "number" && value.toFixed(1))].join(" ");
  }

  /** Return whether a page point sits right behind any link's words. */
  function behindWords(horizontal, vertical) {
    return words.some((box) => horizontal > box.left && horizontal < box.right && vertical > box.upper && vertical < box.lower);
  }

  /** Work out the code each link holds, where each ring letter comes from, and the patch of wall it redraws. */
  function prepareTargets() {
    for (const target of targets) {
      if (target.patch) continue;
      const pill = target.pill;
      const region = [];
      const zone = [];
      const glow = [];
      const reach = GLOW_REACH + GLOW_LEAN;
      const firstCell = cellAt(pill.centerHorizontal - pill.halfWidth - reach, pill.centerVertical - pill.halfHeight - reach);
      const lastCell = cellAt(pill.centerHorizontal + pill.halfWidth + reach, pill.centerVertical + pill.halfHeight + reach);
      for (let line = Math.floor(firstCell / grid.columns); line <= Math.floor(lastCell / grid.columns); line++) {
        for (let column = firstCell % grid.columns; column <= lastCell % grid.columns; column++) {
          const index = line * grid.columns + column;
          const centre = cellCenter(index);
          const distance = pillDistance(target, centre.horizontal, centre.vertical);
          if (distance < RING_BAND) region.push(index);
          if (distance < BORROW_REACH) zone.push(index);
          if (distance >= reach || grid.glyphs[index] === " ") continue;
          // nothing glows right behind the words
          if (behindWords(centre.horizontal, centre.vertical)) continue;
          const corner = cellCorner(index);
          glow.push({ index, distance, horizontal: centre.horizontal, vertical: centre.vertical, left: corner.horizontal, middle: corner.vertical + CELL_HEIGHT / 2, fraction: fractionOnPill(pill, centre.horizontal, centre.vertical), around: 0 });
        }
      }
      const inscription = `${target.label} > `;
      const count = Math.max(1, Math.round(pill.perimeter / (grid.cellWidth * 1.3) / inscription.length)) * inscription.length;
      const sources = region.filter((index) => grid.glyphs[index] !== " ");
      if (sources.length < count) {
        // borrow the nearest code just outside if the link's pill holds too little
        const nearby = zone
          .filter((index) => !region.includes(index) && grid.glyphs[index] !== " ")
          .map((index) => {
            const centre = cellCenter(index);
            return { index, distance: pillDistance(target, centre.horizontal, centre.vertical) };
          })
          .sort((first, second) => first.distance - second.distance);
        for (const entry of nearby.slice(0, count - sources.length)) {
          region.push(entry.index);
          sources.push(entry.index);
        }
      }
      const placed = sources.map((index) => ({ index, fraction: sourceFraction(target, index) }));
      placed.sort((first, second) => first.fraction - second.fraction);
      // each letter comes from a little behind its place, so the code drifts forward into the turn
      const lead = Math.min(40, pill.perimeter * 0.12) / pill.perimeter;
      let offset = 0;
      let closest = Infinity;
      placed.forEach((entry, position) => {
        const distance = loopDistance(entry.fraction, 1 - lead);
        if (distance < closest) {
          closest = distance;
          offset = position;
        }
      });
      const chosen = new Set();
      const slots = [];
      for (let slotIndex = 0; slotIndex < count; slotIndex++) {
        const entry = placed[(offset + Math.floor((slotIndex * placed.length) / count)) % placed.length];
        const fraction = slotIndex / count;
        chosen.add(entry.index);
        slots.push({
          letter: inscription[slotIndex % inscription.length],
          fraction,
          source: entry.index,
          sourceFraction: entry.fraction,
          curl: (hash(slotIndex, 41) - 0.5) * 2,
          clockwise: pointOnPill(pill, fraction).horizontal >= pill.centerHorizontal,
          progress: 0,
          landedAt: -1,
          around: 0,
        });
      }
      const extras = placed.filter((entry) => !chosen.has(entry.index)).map((entry) => ({ index: entry.index, fraction: entry.fraction, around: 0 }));
      Object.assign(target, { region, zone, glow, levels: new Float32Array(glow.length), layer: buildLayer(glow), slots, extras, patch: buildPatch(region) });
    }
  }

  /** Return where round the pill a cell's code leaves from; the middle line alternates up and down so letters leave evenly. */
  function sourceFraction(target, index) {
    const centre = cellCenter(index);
    let vertical = centre.vertical;
    if (Math.abs(vertical - target.pill.centerVertical) < CELL_HEIGHT * 0.34) vertical = target.pill.centerVertical + ((index % grid.columns) % 2 ? 0.5 : -0.5);
    return fractionOnPill(target.pill, centre.horizontal, vertical);
  }

  /** Set up the canvases a link's glow is drawn on: a layer it's wiped off the words on, and two smaller ones it's blurred on, so lit code blooms softly without a canvas filter. */
  function buildLayer(cells) {
    let left = Infinity;
    let upper = Infinity;
    let right = -Infinity;
    let lower = -Infinity;
    for (const cell of cells) {
      left = Math.min(left, cell.left);
      upper = Math.min(upper, cell.middle - CELL_HEIGHT / 2);
      right = Math.max(right, cell.left + grid.cellWidth);
      lower = Math.max(lower, cell.middle + CELL_HEIGHT / 2);
    }
    // padded so the blur has room to spread, and on whole pixels so the code stays as crisp as the rest
    const deviceLeft = Math.floor((left - 16) * ratio);
    const deviceUpper = Math.floor((upper - 16) * ratio);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil((right + 16) * ratio) - deviceLeft);
    canvas.height = Math.max(1, Math.ceil((lower + 16) * ratio) - deviceUpper);
    const small = document.createElement("canvas");
    small.width = Math.ceil(canvas.width / 8);
    small.height = Math.ceil(canvas.height / 8);
    const sharp = document.createElement("canvas");
    sharp.width = small.width * 4;
    sharp.height = small.height * 4;
    return {
      deviceLeft,
      deviceUpper,
      canvas,
      context: canvas.getContext("2d"),
      clear: wordsMask(deviceLeft, deviceUpper, canvas.width, canvas.height),
      sharp,
      sharpContext: sharp.getContext("2d"),
      small,
      smallContext: small.getContext("2d"),
    };
  }

  /** Draw a mask that's solid over every link's words and fades out about half a letter around them. It's soft, so it's worked out at a quarter of the size. */
  function wordsMask(deviceLeft, deviceUpper, width, height) {
    const mask = document.createElement("canvas");
    mask.width = Math.ceil(width / MASK_STEP);
    mask.height = Math.ceil(height / MASK_STEP);
    const maskContext = mask.getContext("2d");
    const image = maskContext.createImageData(mask.width, mask.height);
    for (let row = 0; row < mask.height; row++) {
      const vertical = (deviceUpper + (row + 0.5) * MASK_STEP) / ratio;
      for (let column = 0; column < mask.width; column++) {
        const horizontal = (deviceLeft + (column + 0.5) * MASK_STEP) / ratio;
        let cover = 0;
        for (const box of words) {
          const down = Math.max(0, box.upper - vertical, vertical - box.lower) / box.down;
          const across = Math.max(0, box.left - horizontal, horizontal - box.right) / box.across;
          cover = Math.max(cover, 1 - smooth(Math.hypot(across, down)));
        }
        image.data[(row * mask.width + column) * 4 + 3] = Math.round(cover * 255);
      }
    }
    maskContext.putImageData(image, 0, 0);
    return mask;
  }

  /** Set up the patch of wall a link redraws while its code is away, on even pixels so its softening lines up with the wall. */
  function buildPatch(region) {
    let left = Infinity;
    let upper = Infinity;
    let right = -Infinity;
    let lower = -Infinity;
    for (const index of region) {
      const corner = cellCorner(index);
      left = Math.min(left, corner.horizontal);
      upper = Math.min(upper, corner.vertical);
      right = Math.max(right, corner.horizontal + grid.cellWidth);
      lower = Math.max(lower, corner.vertical + CELL_HEIGHT);
    }
    // padded all round, so softened glyphs at its edge still have their neighbours
    const deviceLeft = Math.floor(((left - 2 * grid.cellWidth) * ratio) / 2) * 2;
    const deviceUpper = Math.floor(((upper - CELL_HEIGHT) * ratio) / 2) * 2;
    const deviceRight = Math.ceil(((right + 2 * grid.cellWidth) * ratio) / 2) * 2;
    const deviceLower = Math.ceil(((lower + CELL_HEIGHT) * ratio) / 2) * 2;
    const sharp = document.createElement("canvas");
    sharp.width = deviceRight - deviceLeft;
    sharp.height = deviceLower - deviceUpper;
    const soft = document.createElement("canvas");
    soft.width = sharp.width / 2;
    soft.height = sharp.height / 2;
    const cells = [];
    const firstCell = cellAt(deviceLeft / ratio - grid.cellWidth, deviceUpper / ratio - CELL_HEIGHT);
    const lastCell = cellAt(deviceRight / ratio + grid.cellWidth, deviceLower / ratio + CELL_HEIGHT);
    for (let line = Math.floor(firstCell / grid.columns); line <= Math.floor(lastCell / grid.columns); line++) {
      for (let column = firstCell % grid.columns; column <= lastCell % grid.columns; column++) {
        const index = line * grid.columns + column;
        if (grid.glyphs[index] !== " ") cells.push(index);
      }
    }
    return { deviceLeft, deviceUpper, sharp, soft, sharpContext: sharp.getContext("2d"), softContext: soft.getContext("2d"), cells };
  }

  // --- motion ---

  /** Move everything on by one step: the cursor's wake, the links and the flickering code. */
  function update(delta) {
    seconds += delta;
    // the light under the cursor goes out as the wall is pulled away
    const present = pointer.present && !wave?.closing;
    wake += ((present ? (reading ? READING_LIGHT : 1) : 0) - wake) * (1 - Math.exp(-delta * (present ? 5 : wave ? 12 : 5)));
    // only the nearer link answers, so you're never pulled two ways; a link reached with the keyboard answers first
    const focused = !wave?.closing && targets.find((target) => target.focused);
    let nearest = focused || null;
    let closest = Infinity;
    for (const target of targets) {
      if (focused || !present) break;
      if (putAway(target.element)) continue;
      const distance = pillDistance(target, pointer.horizontal, pointer.vertical);
      if (distance < closest) {
        closest = distance;
        nearest = target;
      }
    }
    // where the wall stands still the links scroll away from it, so they only answer at the top of the page
    if (layout.fixed && scrollY > 2) nearest = null;
    hush = 0;
    for (const target of targets) {
      updateTarget(target, delta, target === nearest);
      stirGlow(target, delta);
      // your own circle eases back as a link's glow takes over
      hush = Math.max(hush, EASE_BACK * target.near ** 1.1, 0.85 * target.form);
    }
    updateCatches(delta, present);
    if (grid.cloth) grid.cloth.drape.move(delta, { ...pointer, strength: present ? wake * (1 - hush) : 0 }, wave?.age > 0 ? wave : null, resting());
    else spawnFlickers(delta);
    for (let index = flickers.length - 1; index >= 0; index--) {
      if (seconds - flickers[index].born > FLICKER_LIFE) flickers.splice(index, 1);
    }
    for (let index = strays.length - 1; index >= 0; index--) {
      if (seconds - strays[index].born > strays[index].time) strays.splice(index, 1);
    }
  }

  /** Catch the pieces the cursor or the first wave has reached, let their colour run on, and cool the ones left behind. */
  function updateCatches(delta, present) {
    const crest = wave && !wave.closing ? wave.front - WAVE_WIDTH * 0.3 : 0;
    for (const piece of grid.catches) {
      let near = false;
      if (present && wake > 0.05) {
        const nearest = nearestCell(piece, pointer);
        near = nearest.distance < lensRadius * (piece.cells ? PICTURE_REACH : CATCH_REACH);
        if (near) catchPiece(piece, nearest.cell);
      }
      if (crest > 0 && !piece.flared) {
        const nearest = nearestCell(piece, wave);
        if (nearest.distance < crest) {
          piece.flared = true;
          catchPiece(piece, nearest.cell);
        }
      }
      if (!piece.heat && seconds >= piece.until) continue;
      const before = piece.heat;
      const hot = seconds < piece.until && !wave?.closing;
      piece.heat = clamp(piece.heat + (hot ? delta * 8 : -delta / CATCH_COOL));
      piece.spread = stillness.matches ? Infinity : piece.spread + (piece.cells ? PICTURE_SPEED : CATCH_SPEED) * delta;
      piece.steady = near && before === 1 && piece.spread > (piece.cells ? 60 : piece.last - piece.first) + CATCH_EDGE;
    }
  }

  /** Start a piece turning from the cell where it was found, or keep it lit if it already is. */
  function catchPiece(piece, cell) {
    if (!piece.heat && seconds >= piece.until) {
      piece.from = cell;
      piece.spread = 0;
    }
    piece.until = seconds + CATCH_HOLD;
  }

  /** Return the letter of a picture that lies nearest to a point, and how far away it is. */
  function nearestOf(cells, point) {
    let best = { cell: 0, distance: Infinity };
    if (!cells.length) return best;
    // far from the whole picture is far from each of its letters
    const middle = cellCenter(cells[cells.length >> 1]);
    const away = Math.hypot(middle.horizontal - point.horizontal, middle.vertical - point.vertical);
    if (away > 3 * lensRadius && !wave) return { cell: 0, distance: away };
    for (const cell of cells) {
      const centre = cellCenter(cell);
      const distance = Math.hypot(centre.horizontal - point.horizontal, centre.vertical - point.vertical);
      if (distance < best.distance) best = { cell, distance };
    }
    return best;
  }

  /** Return the cell of a piece that lies nearest to a point, and how far away it is. */
  function nearestCell(piece, point) {
    if (piece.cells) return nearestOf(piece.cells, point);
    const start = cellCenter(piece.first);
    const along = Math.max(0, Math.min(piece.last - piece.first, Math.round((point.horizontal - start.horizontal) / grid.cellWidth)));
    const distance = Math.hypot(start.horizontal + along * grid.cellWidth - point.horizontal, start.vertical - point.vertical);
    return { cell: piece.first + along, distance };
  }

  /** Ease how close the cursor is to a link, run its forming clock, and move its letters out of the code or back. */
  function updateTarget(target, delta, chosen) {
    let nearGoal = 0;
    let hovered = false;
    if (chosen) {
      const distance = pointer.present ? pillDistance(target, pointer.horizontal, pointer.vertical) : Infinity;
      hovered = distance <= 0 || target.focused;
      nearGoal = hovered ? 1 : smooth(1 - distance / APPROACH_REACH);
      if (pointer.present) {
        // the glow gathers on the part of the pill that faces you
        const facing = pointOnPill(target.pill, fractionOnPill(target.pill, pointer.horizontal, pointer.vertical));
        const follow = 1 - Math.exp(-delta * 12);
        target.light.horizontal += (facing.horizontal - target.light.horizontal) * follow;
        target.light.vertical += (facing.vertical - target.light.vertical) * follow;
      }
    }
    target.near += (nearGoal - target.near) * (1 - Math.exp(-delta * 10));
    if (hovered && target.form < 0.01) startForming(target);
    target.form = clamp(target.form + (hovered ? delta / FORM_TIME : -delta / RELEASE_TIME));
    for (const slot of target.slots) {
      slot.progress = smooth((target.form - slot.around * 0.45) / 0.55);
      const landed = slot.progress > 0.97;
      if (landed && slot.landedAt < 0) slot.landedAt = seconds;
      if (!landed) slot.landedAt = -1;
      grid.presence[slot.source] = slot.progress > 0.002 ? 0 : 1;
    }
    // the code the ring doesn't need just fades out on the same wave
    for (const extra of target.extras) grid.presence[extra.index] = 1 - smooth((target.form - extra.around * 0.45 - 0.05) / 0.45);
  }

  /** Start a ring turning from the side the cursor came in on. */
  function startForming(target) {
    target.formingSince = seconds;
    const from = pointer.present ? pointer : target.light;
    target.entry = fractionOnPill(target.pill, from.horizontal, from.vertical);
    for (const slot of target.slots) slot.around = loopDistance(slot.fraction, target.entry) * 2;
    for (const extra of target.extras) extra.around = loopDistance(extra.fraction, target.entry) * 2;
    for (const cell of target.glow) cell.around = loopDistance(cell.fraction, target.entry) * 2;
  }

  /** Let a few glyphs in a link's glow slowly rewrite themselves, more where it's brighter, and heal. */
  function stirGlow(target, delta) {
    for (const [cell, rewrite] of target.rewrites) {
      if (seconds - rewrite.born > REWRITE_LIFE) target.rewrites.delete(cell);
    }
    if (stillness.matches || (target.near < 0.01 && target.form < 0.001)) {
      target.rewriteBudget = 0;
      return;
    }
    target.rewriteBudget += delta * REWRITE_RATE;
    while (target.rewriteBudget >= 1) {
      target.rewriteBudget -= 1;
      const position = Math.floor(random() * target.glow.length);
      const cell = target.glow[position].index;
      if (random() < target.levels[position] && !target.rewrites.has(cell)) target.rewrites.set(cell, { glyph: randomGlyph(), born: seconds });
    }
  }

  /** Let a few glyphs rewrite themselves: now and then anywhere, and often around the cursor. */
  function spawnFlickers(delta) {
    if (resting()) return;
    const calm = 1 - hush;
    flickerBudget += delta * (6 + CURSOR_RATE * wake * calm);
    while (flickerBudget >= 1) {
      flickerBudget -= 1;
      let cell = Math.floor(random() * grid.total);
      if (pointer.present && wake > 0.3 && random() < 0.85 * calm) {
        const angle = random() * Math.PI * 2;
        const distance = Math.sqrt(random()) * CURSOR_SPREAD;
        cell = cellAt(pointer.horizontal + Math.cos(angle) * distance, pointer.vertical + Math.sin(angle) * distance);
      }
      flickers.push({ cell, glyph: randomGlyph(), born: seconds });
    }
  }

  // --- drawing ---

  /** Draw the moving layer over the wall: patches where code has left, the focus, the glow, the flickers and the rings. */
  function draw() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    for (const [left, upper, width, height] of marks) context.clearRect(left, upper, width, height);
    marks.length = 0;
    const active = targets.filter((target) => target.form > 0.0005);
    if (!grid.cloth) {
      active.forEach(drawPatch);
      drawLens(active);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.font = WALL_FONT;
    context.textBaseline = "middle";
    context.textAlign = "left";
    const lit = new Set();
    for (const target of targets) drawGlow(target, lit);
    if (grid.cloth) drawCloth(lit);
    drawCatches(lit);
    drawFlickers(lit);
    active.forEach(drawRing);
    drawStrays();
  }

  /** Draw a wall that hangs like a cloth, each letter where the cloth has carried it and in the light that falls there. */
  function drawCloth(lit) {
    const { drape, cells, centres, hung } = grid.cloth;
    for (let letter = 0; letter < cells.length; letter++) {
      const home = centres[letter];
      const spot = drape.at(home.horizontal, home.vertical);
      // behind the page's words a fold hardly shows
      let level = Math.max(Math.min(spot.light, WALL_ALPHA), spot.light * dimAt(spot)) * grid.presence[cells[letter]];
      if (wave) level = litByWave(level, Math.hypot(home.horizontal - wave.horizontal, home.vertical - wave.vertical));
      hung[letter * 3] = spot.horizontal;
      hung[letter * 3 + 1] = spot.vertical;
      hung[letter * 3 + 2] = lit.has(cells[letter]) ? 0 : level;
    }
    drape.draw(hung);
  }

  /** Return how bright a letter is this far from where the first wave started: dark ahead of it, brightest just behind its edge. */
  function litByWave(level, distance) {
    const behind = (wave.front - distance) / WAVE_WIDTH;
    if (behind <= 0) return 0;
    const extra = WAVE_ALPHA * wave.crest - WALL_ALPHA;
    return behind < 0.3 ? (behind / 0.3) * (level + extra) : level + extra * clamp((1 - behind) / 0.7);
  }

  /** Remember a part of the overlay that has been drawn on, in screen pixels. */
  function mark(left, upper, width, height) {
    marks.push([Math.floor(left) - 1, Math.floor(upper) - 1, Math.ceil(width) + 3, Math.ceil(height) + 3]);
  }

  /** Redraw the wall behind a link without the code that has left it, softened exactly like the rest. */
  function drawPatch(target) {
    const patch = target.patch;
    const sharpContext = patch.sharpContext;
    sharpContext.setTransform(1, 0, 0, 1, 0, 0);
    sharpContext.clearRect(0, 0, patch.sharp.width, patch.sharp.height);
    sharpContext.setTransform(ratio, 0, 0, ratio, -patch.deviceLeft, -patch.deviceUpper);
    sharpContext.font = WALL_FONT;
    sharpContext.textBaseline = "middle";
    for (const index of patch.cells) {
      const level = grid.shades[index] * grid.presence[index];
      if (level < 0.003) continue;
      const corner = cellCorner(index);
      sharpContext.fillStyle = pale(level);
      sharpContext.fillText(grid.glyphs[index], corner.horizontal, corner.vertical + CELL_HEIGHT / 2);
    }
    patch.softContext.clearRect(0, 0, patch.soft.width, patch.soft.height);
    patch.softContext.imageSmoothingQuality = "high";
    patch.softContext.drawImage(patch.sharp, 0, 0, patch.soft.width, patch.soft.height);
    context.setTransform(1, 0, 0, 1, 0, 0);
    mark(patch.deviceLeft, patch.deviceUpper, patch.sharp.width, patch.sharp.height);
    context.fillStyle = background;
    context.fillRect(patch.deviceLeft, patch.deviceUpper, patch.sharp.width, patch.sharp.height);
    context.globalAlpha = WALL_ALPHA;
    context.drawImage(patch.soft, patch.deviceLeft, patch.deviceUpper, patch.sharp.width, patch.sharp.height);
    context.globalAlpha = 1;
  }

  /** Bring the code around the cursor slightly into focus, centred right on it, using the redrawn patches where code has left. */
  function drawLens(active) {
    const strength = wake * (1 - hush);
    if (strength < 0.01) return;
    const lens = grid.lens;
    const lensContext = grid.lensContext;
    const size = lens.width;
    const left = Math.floor((pointer.horizontal - lensRadius) * ratio);
    const upper = Math.floor((pointer.vertical - lensRadius) * ratio);
    lensContext.setTransform(1, 0, 0, 1, 0, 0);
    lensContext.globalCompositeOperation = "source-over";
    lensContext.clearRect(0, 0, size, size);
    lensContext.setTransform(ratio, 0, 0, ratio, -left, -upper);
    writeCode(lensContext, cellAt(pointer.horizontal - lensRadius, pointer.vertical - lensRadius), cellAt(pointer.horizontal + lensRadius, pointer.vertical + lensRadius));
    lensContext.setTransform(1, 0, 0, 1, 0, 0);
    for (const target of active) {
      const patch = target.patch;
      lensContext.clearRect(patch.deviceLeft - left, patch.deviceUpper - upper, patch.sharp.width, patch.sharp.height);
      lensContext.drawImage(patch.sharp, patch.deviceLeft - left, patch.deviceUpper - upper);
    }
    lensContext.globalCompositeOperation = "destination-out";
    lensContext.drawImage(grid.fade, 0, 0);
    lensContext.globalCompositeOperation = "source-over";
    context.setTransform(1, 0, 0, 1, 0, 0);
    mark(left, upper, size, size);
    context.globalAlpha = LENS_ALPHA * strength;
    context.drawImage(lens, left, upper);
    context.globalAlpha = 1;
  }

  /** Draw the pieces that have been caught in the accent, with a few letters scrambling at the edge where the colour runs on. */
  function drawCatches(lit) {
    for (const piece of grid.catches) {
      if (piece.heat < 0.01) continue;
      if (piece.cells) {
        drawPicture(piece, lit);
        continue;
      }
      // letters in the same shade are written in one go
      let start = piece.first;
      let shade = "";
      const write = (end) => {
        if (!shade || end <= start) return;
        const corner = cellCorner(start);
        context.fillStyle = shade;
        context.fillText(grid.glyphs.slice(start, end), corner.horizontal, corner.vertical + CELL_HEIGHT / 2);
      };
      for (let index = piece.first; index <= piece.last; index++) {
        const ahead = piece.spread - Math.abs(index - piece.from);
        const level = ahead > 0 ? catchLevel(piece, index, lit) : 0;
        if (level > 0) lit.add(index);
        if (grid.glyphs[index] === " ") continue;
        const edge = level > 0 && ahead < CATCH_EDGE;
        const next = level > 0 && !edge ? glow(level) : "";
        if (next !== shade) {
          write(index);
          start = index;
          shade = next;
        }
        if (edge) paintCell(index, randomGlyph(), pale(level));
      }
      write(piece.last + 1);
      const corner = cellCorner(piece.first);
      mark(corner.horizontal * ratio, corner.vertical * ratio, (piece.last - piece.first + 1) * grid.cellWidth * ratio, CELL_HEIGHT * ratio);
    }
  }

  /** Draw a picture that has been found, clearing up from where the cursor met it. */
  function drawPicture(piece, lit) {
    const start = cellCorner(piece.from);
    // letters side by side in the same light are written in one go
    let run = null;
    const write = () => {
      if (!run) return;
      context.fillStyle = pale(run.level);
      context.fillText(run.letters, run.horizontal, run.vertical + CELL_HEIGHT / 2);
      mark(run.horizontal * ratio, run.vertical * ratio, run.letters.length * grid.cellWidth * ratio, CELL_HEIGHT * ratio);
      run = null;
    };
    for (const index of piece.cells) {
      const corner = cellCorner(index);
      const ahead = piece.spread - Math.hypot(corner.horizontal - start.horizontal, corner.vertical - start.vertical) / CELL_HEIGHT;
      const level = ahead > 0 ? Math.round(catchLevel(piece, index, lit) * (PICTURE_LIGHT / CATCH_LIGHT) * 64) / 64 : 0;
      if (level <= 0) continue;
      lit.add(index);
      const glyph = ahead < 1 ? randomGlyph() : grid.glyphs[index];
      if (run && run.next === index && run.level === level) {
        run.letters += glyph;
        run.next++;
        continue;
      }
      write();
      run = { ...corner, letters: glyph, level, next: index + 1 };
    }
    write();
  }

  /** Return how brightly a caught letter shows: dimmer behind the page's words and near a link, and not at all where a link holds it or there's no wall. */
  function catchLevel(piece, index, lit) {
    if (lit.has(index)) return 0;
    const centre = cellCenter(index);
    if (wave && Math.hypot(centre.horizontal - wave.horizontal, centre.vertical - wave.vertical) > wave.front) return 0;
    return CATCH_LIGHT * smooth(piece.heat) * (1 - hush) * grid.presence[index] * dimAt(centre);
  }

  /** Return how much light a point may have: all of it, or little behind the page's words. */
  function dimAt({ horizontal, vertical }) {
    let dim = 1;
    for (const area of grid.wordAreas) {
      const across = Math.max(area.left - horizontal, horizontal - area.right, 0);
      const down = Math.max(area.upper - vertical, vertical - area.lower, 0);
      dim = Math.min(dim, smooth(Math.hypot(across, down) / WORDS_EDGE));
    }
    return WORDS_LIGHT + (1 - WORDS_LIGHT) * dim;
  }

  /** Draw each glyph that's rewriting itself, fading as it heals and keeping clear of a formed ring and a link's glow. */
  function drawFlickers(lit) {
    const calm = 1 - hush;
    for (const flicker of flickers) {
      if (grid.presence[flicker.cell] < 1 || lit.has(flicker.cell)) continue;
      const shine = (1 - (seconds - flicker.born) / FLICKER_LIFE) ** 2;
      const centre = cellCenter(flicker.cell);
      // nothing lights up where there's no wall yet, or any more
      if (wave && Math.hypot(centre.horizontal - wave.horizontal, centre.vertical - wave.vertical) > wave.front) continue;
      const distance = Math.hypot(centre.horizontal - pointer.horizontal, centre.vertical - pointer.vertical);
      const level = (0.12 + 0.22 * wake * calm * smooth(1 - distance / lensRadius)) * shine * quietAt(centre);
      if (level >= 0.004) paintCell(flicker.cell, flicker.glyph, pale(level));
    }
  }

  /** Return how much may move at a point, low right around a ring that has formed. */
  function quietAt(centre) {
    let quiet = 1;
    for (const target of targets) {
      if (target.form <= 0.0005) continue;
      const distance = pillDistance(target, centre.horizontal, centre.vertical);
      quiet = Math.min(quiet, 1 - target.form * (1 - smooth((distance - RING_BAND) / 20)));
    }
    return quiet;
  }

  /** Blank a cell and draw a glyph in it. */
  function paintCell(index, glyph, color) {
    const corner = cellCorner(index);
    mark(corner.horizontal * ratio, corner.vertical * ratio, (grid.cellWidth + 0.5) * ratio, CELL_HEIGHT * ratio);
    context.fillStyle = background;
    context.fillRect(corner.horizontal, corner.vertical, grid.cellWidth + 0.5, CELL_HEIGHT);
    if (glyph === " ") return;
    context.fillStyle = color;
    context.fillText(glyph, corner.horizontal, corner.vertical + CELL_HEIGHT / 2);
  }

  /** Warm the code around a link into the accent from your side first as you close in, until the forming ring takes the glow in. */
  function drawGlow(target, lit) {
    const approach = target.near ** 1.1;
    const form = target.form;
    if (approach < 0.005 && form < 0.0005) return;
    const pill = target.pill;
    const light = target.light;
    const layer = target.layer;
    const sharpContext = layer.sharpContext;
    sharpContext.setTransform(1, 0, 0, 1, 0, 0);
    sharpContext.clearRect(0, 0, layer.sharp.width, layer.sharp.height);
    sharpContext.setTransform(ratio / 2, 0, 0, ratio / 2, -layer.deviceLeft / 2, -layer.deviceUpper / 2);
    sharpContext.font = WALL_FONT;
    sharpContext.textBaseline = "middle";
    // it starts on the side facing you and spreads round the closer you get
    const spread = 36 + target.near ** 2 * (2 * pill.halfWidth + 48);
    const shown = [];
    target.glow.forEach((cell, position) => {
      const presence = grid.presence[cell.index];
      let level = 0;
      if (presence > 0.01) {
        const toLight = Math.hypot(cell.horizontal - light.horizontal, cell.vertical - light.vertical);
        if (approach >= 0.005) {
          const reach = GLOW_REACH + GLOW_LEAN * target.near * smooth(1 - toLight / 66);
          const outside = cell.distance <= 0 ? 1 : 1 - smooth(cell.distance / reach);
          level = approach * outside * smooth(1 - toLight / spread) * drawnIn(cell, form);
        }
        level *= presence;
      }
      target.levels[position] = level;
      if (level < 0.06) return;
      shown.push(position);
      lit.add(cell.index);
      sharpContext.fillStyle = bloomShade(level);
      sharpContext.fillText(grid.glyphs[cell.index], cell.left, cell.middle);
    });
    if (!shown.length) return;
    const layerContext = layer.context;
    layerContext.setTransform(1, 0, 0, 1, 0, 0);
    layerContext.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
    // shrinking it and stretching it back blurs it, and adding it up makes it read as light
    layer.smallContext.clearRect(0, 0, layer.small.width, layer.small.height);
    layer.smallContext.imageSmoothingQuality = "high";
    layer.smallContext.drawImage(layer.sharp, 0, 0, layer.small.width, layer.small.height);
    layerContext.globalCompositeOperation = "lighter";
    layerContext.drawImage(layer.small, 0, 0, layer.small.width * 8, layer.small.height * 8);
    layerContext.globalCompositeOperation = "source-over";
    layerContext.setTransform(ratio, 0, 0, ratio, -layer.deviceLeft, -layer.deviceUpper);
    layerContext.font = WALL_FONT;
    layerContext.textBaseline = "middle";
    for (const position of shown) {
      const cell = target.glow[position];
      const level = target.levels[position];
      const rewrite = target.rewrites.get(cell.index);
      if (!rewrite) {
        layerContext.fillStyle = glow(level);
        layerContext.fillText(grid.glyphs[cell.index], cell.left, cell.middle);
        continue;
      }
      // the new glyph glints a touch brighter, then the old one heals back in under it
      const age = (seconds - rewrite.born) / REWRITE_LIFE;
      const heal = smooth((age - 0.3) / 0.7);
      if (heal > 0.02) {
        layerContext.fillStyle = glow(level * heal);
        layerContext.fillText(grid.glyphs[cell.index], cell.left, cell.middle);
      }
      layerContext.fillStyle = glow(level * (1.3 - 0.3 * age) * (1 - heal));
      layerContext.fillText(rewrite.glyph, cell.left, cell.middle);
    }
    // wipe it off the words, fading to nothing about half a letter around them
    layerContext.setTransform(1, 0, 0, 1, 0, 0);
    layerContext.globalCompositeOperation = "destination-out";
    layerContext.drawImage(layer.clear, 0, 0, layer.clear.width * MASK_STEP, layer.clear.height * MASK_STEP);
    layerContext.globalCompositeOperation = "source-over";
    context.setTransform(1, 0, 0, 1, 0, 0);
    mark(layer.deviceLeft, layer.deviceUpper, layer.canvas.width, layer.canvas.height);
    context.drawImage(layer.canvas, layer.deviceLeft, layer.deviceUpper);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /** Return how much of a cell's glow is left while the ring takes it in: it empties from the outside in toward the ring, on the same wave as the letters. */
  function drawnIn(cell, form) {
    const local = smooth((form - cell.around * 0.4) / 0.6);
    if (local <= 0) return 1;
    const outside = Math.max(0, cell.distance);
    const front = (GLOW_REACH + GLOW_LEAN + 12) * (1 - local) - 12;
    const remaining = 1 - smooth((outside - front) / 14);
    // the light bunches up a little at its edge as it's pulled in
    const crowd = 1 + 0.35 * local * (1 - smooth(Math.abs(outside - front) / 16));
    return remaining * crowd;
  }

  /** Fly each letter from where it sat in the code out to its place on the turning ring, scrambling until it lands. */
  function drawRing(target) {
    const pill = target.pill;
    const speed = stillness.matches ? 0 : RING_SPEED;
    const flow = ((seconds - target.formingSince) * speed) / pill.perimeter;
    const base = 0.8 * target.near ** 1.1;
    context.font = RING_FONT;
    context.textAlign = "center";
    let left = Infinity;
    let upper = Infinity;
    let right = -Infinity;
    let lower = -Infinity;
    target.slots.forEach((slot, index) => {
      const progress = slot.progress;
      if (progress <= 0.002) return;
      const start = cellCenter(slot.source);
      const exit = pointOnPill(pill, slot.sourceFraction);
      const place = pointOnPill(pill, slot.fraction + flow);
      const reach = Math.hypot(place.horizontal - start.horizontal, place.vertical - start.vertical);
      // out the way it faces first, then into the ring along its turn, with a little curl of its own
      const firstHorizontal = start.horizontal + (exit.normalHorizontal * 0.55 + exit.tangentHorizontal * slot.curl * 0.3) * reach;
      const firstVertical = start.vertical + (exit.normalVertical * 0.55 + exit.tangentVertical * slot.curl * 0.3) * reach;
      const secondHorizontal = place.horizontal - place.tangentHorizontal * reach * 0.45;
      const secondVertical = place.vertical - place.tangentVertical * reach * 0.45;
      const remain = 1 - progress;
      const horizontal = remain ** 3 * start.horizontal + 3 * remain * remain * progress * firstHorizontal + 3 * remain * progress * progress * secondHorizontal + progress ** 3 * place.horizontal;
      const vertical = remain ** 3 * start.vertical + 3 * remain * remain * progress * firstVertical + 3 * remain * progress * progress * secondVertical + progress ** 3 * place.vertical;
      let angle = Math.atan2(place.tangentVertical, place.tangentHorizontal);
      // letters on the right spin one way into place and letters on the left the other, so none flips mid-flight
      if (slot.clockwise && angle < -Math.PI / 2) angle += Math.PI * 2;
      if (!slot.clockwise && angle > Math.PI / 2) angle -= Math.PI * 2;
      angle *= progress;
      const landed = slot.landedAt >= 0;
      const glyph = landed ? slot.letter : passingLetter(grid.code, index, seconds);
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      // they leave in the glow's colour and come home fading into the wall if the glow has gone
      context.fillStyle = landed ? spark(0.25) : tint(base + (1 - base) * progress);
      context.setTransform(ratio * cosine, ratio * sine, -ratio * sine, ratio * cosine, horizontal * ratio, vertical * ratio);
      context.fillText(glyph, 0, 0);
      left = Math.min(left, horizontal);
      upper = Math.min(upper, vertical);
      right = Math.max(right, horizontal);
      lower = Math.max(lower, vertical);
    });
    if (left <= right) mark((left - CELL_HEIGHT) * ratio, (upper - CELL_HEIGHT) * ratio, (right - left + 2 * CELL_HEIGHT) * ratio, (lower - upper + 2 * CELL_HEIGHT) * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.textAlign = "left";
    context.font = WALL_FONT;
  }

  // --- loop ---

  /** Run one frame: move everything on by the time that passed, then draw it, and stop once nothing moves. */
  function frame(time) {
    if (!running) {
      awake = false;
      return;
    }
    const delta = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    const before = motion();
    last = time;
    update(delta);
    if (wave) drawWave(delta);
    draw();
    if (wave?.closing && wave.age >= PULL_TIME && !strays.length) {
      clearAway();
      awake = false;
      return;
    }
    const after = motion();
    awake = Boolean(wave) || !resting() || grid.cloth?.drape.moving || flickers.length > 0 || targets.some(restless) || grid.catches.some((piece) => piece.heat > 0 && !piece.steady) || after.some((value, index) => Math.abs(value - before[index]) > SETTLED);
    if (awake) requestAnimationFrame(frame);
  }

  /** Return everything that eases toward somewhere, to tell whether any of it is still on its way. */
  function motion() {
    return [wake, ...targets.flatMap((target) => [target.near, target.form, target.light.horizontal, target.light.vertical])];
  }

  /** Return whether the code has stopped flickering: a while after the last thing the visitor did, or always with motion off. */
  function resting() {
    return stillness.matches || seconds - stirredAt > REST_AFTER;
  }

  /** Return whether a link keeps moving by itself: its ring turns and its glow rewrites itself. */
  function restless(target) {
    return !stillness.matches && (target.form > 0 || target.near > 0.01);
  }

  /** Get the wall going again because something happened. */
  function stir() {
    stirredAt = seconds;
    if (awake || !running || !grid) return;
    awake = true;
    last = 0;
    requestAnimationFrame(frame);
  }

  // --- setup ---

  /** Size both canvases to the page: the overlay at full device resolution, or a little under when the page is zoomed in huge, and the wall at half of that. */
  function sizeCanvases() {
    ratio = Math.min(devicePixelRatio * layout.scale, Math.sqrt(MOST_PIXELS / (layout.width * layout.height)), layout.fixed ? FIXED_RATIO * layout.scale : Infinity);
    for (const [canvas, share] of [[wallCanvas, ratio / 2], [overlay, ratio]]) {
      canvas.width = Math.ceil(layout.width * share);
      canvas.height = Math.ceil(layout.height * share);
      // sized from its own pixels, so a rounded one doesn't stretch the code
      canvas.style.width = `${canvas.width / share}px`;
      canvas.style.height = `${canvas.height / share}px`;
    }
    marks.length = 0;
  }

  /** Rebuild the wall for the current layout, then get the links ready once the browser has nothing better to do. */
  function refit(next) {
    if (next) layout = next;
    if (!running || !layout.width || !layout.height) return;
    if (wave?.closing) {
      clearAway();
      return;
    }
    lensRadius = layout.lens || LENS_RADIUS;
    sizeCanvases();
    buildGrid();
    wave = null;
    settleWall();
    targets.length = 0;
    flickers.length = 0;
    prepareSoon();
    // where the cursor is on the wall depends on the wall's scale
    follow();
  }

  /** Measure the links and set up their glow and their rings in a quiet moment. */
  function prepareSoon() {
    const prepare = () => {
      if (!running) return;
      atRest(measureTargets);
      // the window just got wider than the wall: refit() is on its way, and comes back here
      const edge = grid.originHorizontal + grid.columns * grid.cellWidth;
      if (targets.some(({ pill }) => pill.centerHorizontal > edge)) targets.length = 0;
      prepareTargets();
      grid.cloth?.drape.pin(targets.map((target) => target.pill));
      stir();
    };
    if (!window.requestIdleCallback) {
      clearTimeout(preparing);
      preparing = setTimeout(prepare, 200);
      return;
    }
    cancelIdleCallback(preparing);
    preparing = requestIdleCallback(prepare, { timeout: PREPARE_WITHIN });
  }

  /** Put the wall up: behind a wave of light that spreads out from an element, or by fading in without one. A page can bring its own words, plain ones and ones to catch, a cloth to print them on, and the wall of the page before, which turns into this one. */
  function start(next, source, words, before) {
    if (wave?.closing) {
      // it was on its way out, so it turns round where it is
      wave.closing = false;
      wave.age = waveProgress(wave.front) * WAVE_TIME;
      return;
    }
    if (running) return;
    readColours();
    running = true;
    content = words || null;
    wake = 0;
    refit(next);
    if (stillness.matches) return;
    if (before) {
      if (!sameWords(before)) turnFrom(before);
    } else if (source) {
      startWave(source);
      drawWave(0);
    } else wallCanvas.animate([{ opacity: 0 }, { opacity: WALL_ALPHA }], { duration: 600, easing: "ease-out" });
  }

  /** Put up the wall of the page before just as it was, on a page that takes it down again right away. Without one, this page's own comes up. Returns once it's there. */
  async function hold(next, before) {
    start(next, undefined, undefined, before);
    if (wave) wave.age = -Infinity;
    const [fade] = wallCanvas.getAnimations();
    if (!fade) return;
    fade.playbackRate = 2;
    await fade.finished;
  }

  /** Turn another page's wall into this one when the browser brings this page back just as it was left. */
  function comeBack(before) {
    if (!running || !grid || stillness.matches || sameWords(before)) return;
    turnFrom(before);
    stir();
  }

  /** Take the wall down by pulling it back into an element, some seconds into it already if it has to be quick. */
  function stop(source, ahead = 0) {
    if (!running || wave?.closing) return;
    if (stillness.matches) {
      clearAway();
      return;
    }
    if (!wave || wave.age < 0) {
      const { left, before } = wave || {};
      startWave(source);
      if (left) wave.code = left.folds ? paintBefore({ ...left, folds: null }) : before;
      wave.front = Infinity;
    }
    turnWave(ahead);
    stir();
  }

  /** Leave nothing of the wall, not even the memory its canvases take. */
  function clearAway() {
    running = false;
    wave = null;
    grid?.cloth?.drape.takeDown();
    grid = null;
    targets.length = flickers.length = strays.length = marks.length = 0;
    wallCanvas.style.opacity = 0;
    wallCanvas.width = wallCanvas.height = overlay.width = overlay.height = 0;
  }

  /** Follow the cursor to where it is on the page. */
  function follow() {
    const { horizontal, vertical } = scrolled();
    pointer.horizontal = (cursor.horizontal + horizontal) / layout.scale;
    pointer.vertical = (cursor.vertical + vertical) / layout.scale;
    stir();
  }

  /** Notice whether the cursor is on words someone may be reading. */
  function noticeWords(element) {
    reading = Boolean(layout.reading && element.closest?.(WORDS));
  }

  /** Let go of the cursor when it leaves. */
  function leave() {
    pointer.present = false;
    stir();
  }

  addEventListener("pointermove", (event) => {
    // a finger is followed through its touches, which keep coming while the page scrolls under it
    if (event.pointerType === "touch") return;
    cursor.horizontal = event.clientX;
    cursor.vertical = event.clientY;
    pointer.present = true;
    noticeWords(event.target);
    follow();
  });

  /** Light the code up under a finger. The listeners are passive, so scrolling never waits for the wall. */
  function touch(event) {
    const finger = event.touches[0];
    if (!finger) return;
    clearTimeout(liftTimer);
    cursor.horizontal = finger.clientX;
    cursor.vertical = finger.clientY;
    pointer.present = true;
    noticeWords(event.target);
    follow();
  }

  /** Let the light fade a moment after the last finger lifts. */
  function lift(event) {
    if (event.touches.length) return;
    clearTimeout(liftTimer);
    liftTimer = setTimeout(leave, TOUCH_LINGER);
  }

  addEventListener("touchstart", touch, { passive: true });
  addEventListener("touchmove", touch, { passive: true });
  addEventListener("touchend", lift, { passive: true });
  addEventListener("touchcancel", lift, { passive: true });
  addEventListener("scroll", () => layout.fixed || follow(), { passive: true });
  document.documentElement.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") leave();
  });
  addEventListener("blur", leave);
  // with motion off a cloth is a plain wall
  stillness.addEventListener("change", () => (content?.drape ? refit() : stir()));

  for (const link of links) {
    link.addEventListener("focus", () => {
      const target = targets.find((entry) => entry.element === link);
      if (target) target.focused = link.matches(":focus-visible");
      stir();
    });
    link.addEventListener("blur", () => {
      const target = targets.find((entry) => entry.element === link);
      if (target) target.focused = false;
      stir();
    });
  }

  // a screen that has just come in is in its place now, and so are its links
  addEventListener("transitionend", ({ target, propertyName }) => {
    if (running && propertyName === "opacity" && links.some((link) => target !== link && target.contains(link) && !putAway(link))) prepareSoon();
  });

  // a font that lands late or a label that changes moves the links, so they're measured again
  const sizes = new ResizeObserver(() => running && prepareSoon());
  links.forEach((link) => sizes.observe(link));

  return { start, stop, refit, snapshot, comeBack, hold, fonts: [WALL_FONT, RING_FONT] };
}

const wall = buildWall();

// --- on the page ---

const REFIT_DELAY = 150;
// a wall left behind longer ago than this isn't the one you just saw
const WALL_KEEPS = 10000;
let refitTimer = 0;

/** Return once the wall's font has come and the page has been painted, so the page never waits for the wall. A page the browser gets ready in advance waits until it's opened. */
async function wallReady() {
  if (document.prerendering) await new Promise((resolve) => document.addEventListener("prerenderingchange", resolve, { once: true }));
  const fonts = Promise.all(wall.fonts.map((face) => document.fonts.load(face))).catch(() => {});
  await Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE))]);
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
}

/** Put the wall up: out of the wall of the page before if there was one, and else with a wave of light from the name when it's asked for. A page can bring its own words. */
async function startWall(first, words) {
  await wallReady();
  wall.start(layout, first ? document.querySelector(".topbar .name") : undefined, words, takeWall());
}

/** Return the wall the page before left behind, once, and only if that was just now. */
function takeWall() {
  try {
    const left = JSON.parse(localStorage.getItem("wall"));
    localStorage.removeItem("wall");
    return left && Date.now() - left.at < WALL_KEEPS ? left : undefined;
  } catch {
    return undefined;
  }
}

snapshotWall = () => wall.snapshot();
addEventListener("pageshow", (event) => {
  const before = event.persisted && takeWall();
  if (before) wall.comeBack(before);
});

/** Rebuild the wall once the window has stopped changing size. */
function refitSoon() {
  clearTimeout(refitTimer);
  refitTimer = setTimeout(() => wall.refit(layout), REFIT_DELAY);
}

/** Rebuild the wall when the window moves to a screen with a different pixel density. */
function watchDensity() {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
    "change",
    () => {
      fit();
      wall.refit(layout);
      watchDensity();
    },
    { once: true },
  );
}

watchDensity();
addEventListener("refit", refitSoon);
