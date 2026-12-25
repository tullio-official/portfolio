// this page's background is the homepage's wall, made of a sheet of fabric: the names of the ten kinds of clothes are printed on it, and the mouse pulls it
const garments = {
  plain: ["t-shirt", "trousers", "pullover", "dress", "coat", "sandal", "shirt", "sneaker", "bag", "ankle boot"],
  drape: hangCloth,
};

/** Hang the wall's letters on a cloth as large as the window, a net of threads held at its edges. Returns what moves it, tells where each spot of it is and draws it, or null in a browser that can't. */
function hangCloth(overlay, { width, height, ratio, glyphs, font, ink, room }) {
  const print = buildPrint(overlay, { ratio, glyphs, font, ink, room });
  if (!print) return null;
  const MESH = 20;
  const STEP = 1 / 60;
  const MOST_STEPS = 3;
  const ROUNDS = 6;
  const KEEPS = 0.93;
  const HOME = 0.0035;
  const FLATTEN = 0.006;
  const HAND = 150;
  const GRIP = 0.42;
  const LIFT = 0.55;
  const DRAUGHT = 0.13;
  const SHOVE = 70;
  const SHOVE_LIFT = 1.1;
  const PINNED = 45;
  const PIN_PULL = 0.15;
  const SLANT_PULL = 0.35;
  const THREAD_PULL = 0.9;
  const FLAT_LIGHT = 0.075;
  const FOLD_LIGHT = 2.1;
  const DARKEST = 0.035;
  const BRIGHTEST = 0.9;
  const STILL = 0.004;

  // two threads more than the window on every side, so its held edges stay out of sight
  const columns = Math.ceil(width / MESH) + 5;
  const rows = Math.ceil(height / MESH) + 5;
  const total = columns * rows;
  const slant = MESH * Math.SQRT2;
  const make = () => new Float32Array(total);
  const [homeAcross, homeDown, across, down, out, wasAcross, wasDown, wasOut, pins] = Array.from({ length: 9 }, make);
  const spot = { horizontal: 0, vertical: 0, light: 0 };
  const held = { horizontal: 0, vertical: 0, on: false };
  const cloth = { move, at, pin, moving: true, draw: print.draw, takeDown: print.takeDown };
  let clock = 0;
  let owed = 0;
  let share = 1;
  let draught = 1;

  for (let knot = 0; knot < total; knot++) {
    homeAcross[knot] = across[knot] = wasAcross[knot] = ((knot % columns) - 2) * MESH;
    homeDown[knot] = down[knot] = wasDown[knot] = (Math.floor(knot / columns) - 2) * MESH;
  }

  /** Hold the cloth flat around some boxes, so the letters of a link stay where the link looks for them. */
  function pin(boxes) {
    pins.fill(0);
    for (const { centerHorizontal, centerVertical, halfWidth, halfHeight } of boxes) {
      for (let knot = 0; knot < total; knot++) {
        const beside = Math.max(0, Math.abs(homeAcross[knot] - centerHorizontal) - halfWidth);
        const above = Math.max(0, Math.abs(homeDown[knot] - centerVertical) - halfHeight);
        pins[knot] = Math.max(pins[knot], 1 - smooth((Math.hypot(beside, above) - PINNED) / (2 * PINNED)));
      }
    }
  }

  /** Move the cloth on by the time that passed, in steps of the same length on every screen. The hand pulls it, a wave going through shoves it, and a light draught keeps it from ever being flat until it may rest. */
  function move(delta, hand, wave, resting) {
    owed = Math.min(owed + delta, MOST_STEPS * STEP);
    const steps = Math.floor(owed / STEP + 1e-6);
    owed = Math.max(0, owed - steps * STEP);
    share = Math.min(1, owed / STEP);
    if (!hand.strength) held.on = false;
    else if (!held.on) Object.assign(held, { horizontal: hand.horizontal, vertical: hand.vertical, on: true });
    const pullAcross = steps ? ((hand.horizontal - held.horizontal) / steps) * GRIP * hand.strength : 0;
    const pullDown = steps ? ((hand.vertical - held.vertical) / steps) * GRIP * hand.strength : 0;
    for (let step = 0; step < steps; step++) {
      clock += STEP;
      draught += ((resting ? 0 : 1) - draught) * 0.02;
      cloth.moving = fall() || !resting;
      if (hand.strength) drag(hand, pullAcross, pullDown);
      if (wave) shove(wave);
      for (let round = 0; round < ROUNDS; round++) tighten();
    }
    if (steps && held.on) Object.assign(held, { horizontal: hand.horizontal, vertical: hand.vertical });
  }

  /** Let every knot carry on the way it was going, a little slower, and lean back to its place. Returns whether any still moves. */
  function fall() {
    let fastest = 0;
    for (let knot = 0; knot < total; knot++) {
      const left = across[knot];
      const upper = down[knot];
      const depth = out[knot];
      const home = HOME + PIN_PULL * pins[knot];
      const push = DRAUGHT * draught * Math.sin(homeAcross[knot] * 0.011 + clock * 0.9 + 1.7 * Math.sin(homeDown[knot] * 0.006 + clock * 0.35));
      across[knot] += (left - wasAcross[knot]) * KEEPS + (homeAcross[knot] - left) * home;
      down[knot] += (upper - wasDown[knot]) * KEEPS + (homeDown[knot] - upper) * home;
      out[knot] += (depth - wasOut[knot]) * KEEPS - depth * (FLATTEN + PIN_PULL * pins[knot]) + push * (1 - pins[knot]);
      fastest = Math.max(fastest, Math.abs(left - wasAcross[knot]), Math.abs(upper - wasDown[knot]), Math.abs(depth - wasOut[knot]));
      wasAcross[knot] = left;
      wasDown[knot] = upper;
      wasOut[knot] = depth;
    }
    return fastest > STILL;
  }

  /** Pull the cloth along with the hand, most right under it. */
  function drag(hand, pullAcross, pullDown) {
    for (let knot = 0; knot < total; knot++) {
      const beside = across[knot] - hand.horizontal;
      const above = down[knot] - hand.vertical;
      const distance = beside * beside + above * above;
      if (distance > HAND * HAND) continue;
      const grip = smooth(1 - Math.sqrt(distance) / HAND);
      across[knot] += pullAcross * grip;
      down[knot] += pullDown * grip;
      out[knot] += LIFT * grip * hand.strength;
    }
  }

  /** Lift the cloth where the edge of a wave goes through it, so the wave leaves folds behind. */
  function shove({ horizontal, vertical, front }) {
    for (let knot = 0; knot < total; knot++) {
      const behind = Math.abs(Math.hypot(homeAcross[knot] - horizontal, homeDown[knot] - vertical) - front);
      if (behind < SHOVE) out[knot] += SHOVE_LIFT * smooth(1 - behind / SHOVE) * (1 - pins[knot]);
    }
  }

  /** Bring two knots back towards the length of the thread between them. */
  function thread(first, second, length, pull) {
    const beside = across[second] - across[first];
    const above = down[second] - down[first];
    const deep = out[second] - out[first];
    const distance = Math.sqrt(beside * beside + above * above + deep * deep) || 1;
    const share = ((distance - length) / distance) * 0.5 * pull;
    across[first] += beside * share;
    down[first] += above * share;
    out[first] += deep * share;
    across[second] -= beside * share;
    down[second] -= above * share;
    out[second] -= deep * share;
  }

  /** Go over every thread once, and put the edges back where they're held. */
  function tighten() {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const knot = row * columns + column;
        if (column + 1 < columns) thread(knot, knot + 1, MESH, THREAD_PULL);
        if (row + 1 === rows) continue;
        thread(knot, knot + columns, MESH, THREAD_PULL);
        if (column + 1 === columns) continue;
        thread(knot, knot + columns + 1, slant, SLANT_PULL);
        thread(knot + 1, knot + columns, slant, SLANT_PULL);
      }
    }
    for (let column = 0; column < columns; column++) {
      hold(column);
      hold((rows - 1) * columns + column);
    }
    for (let row = 0; row < rows; row++) {
      hold(row * columns);
      hold(row * columns + columns - 1);
    }
  }

  /** Put a knot back in its place. */
  function hold(knot) {
    across[knot] = homeAcross[knot];
    down[knot] = homeDown[knot];
    out[knot] = 0;
  }

  /** Return how far out a knot is, between the last step and this one. */
  function depthOf(knot) {
    return wasOut[knot] + (out[knot] - wasOut[knot]) * share;
  }

  /** Return a value for a spot between four knots, and between the last step and this one. */
  function between(now, was, knot, right, lower) {
    const next = knot + 1;
    const under = knot + columns;
    const last = under + 1;
    const upperSide = (was[knot] + (now[knot] - was[knot]) * share) * (1 - right) + (was[next] + (now[next] - was[next]) * share) * right;
    const lowerSide = (was[under] + (now[under] - was[under]) * share) * (1 - right) + (was[last] + (now[last] - was[last]) * share) * right;
    return upperSide * (1 - lower) + lowerSide * lower;
  }

  /** Return where a spot of the flat cloth is now, and how much light falls on it. The light comes from the upper left, so a fold has a bright side and a dark one. */
  function at(horizontal, vertical) {
    const column = Math.max(0, Math.min(columns - 2, Math.floor(horizontal / MESH) + 2));
    const row = Math.max(0, Math.min(rows - 2, Math.floor(vertical / MESH) + 2));
    const right = horizontal / MESH + 2 - column;
    const lower = vertical / MESH + 2 - row;
    const knot = row * columns + column;
    const next = knot + 1;
    const under = knot + columns;
    const last = under + 1;
    const here = depthOf(knot);
    const beside = depthOf(next);
    const below = depthOf(under);
    const far = depthOf(last);
    const slopeAcross = ((beside - here) * (1 - lower) + (far - below) * lower) / MESH;
    const slopeDown = ((below - here) * (1 - right) + (far - beside) * right) / MESH;
    const facing = (slopeAcross * 0.72 + slopeDown * 0.45) / Math.sqrt(1 + slopeAcross * slopeAcross + slopeDown * slopeDown);
    spot.horizontal = between(across, wasAcross, knot, right, lower);
    spot.vertical = between(down, wasDown, knot, right, lower);
    spot.light = Math.max(DARKEST, Math.min(BRIGHTEST, FLAT_LIGHT + facing * FOLD_LIGHT));
    return spot;
  }

  return cloth;
}

/** Set up a canvas that the graphics card stamps the letters on, all at once, because there are too many to write one by one. */
function buildPrint(overlay, { ratio, glyphs, font, ink, room }) {
  const canvas = Object.assign(document.createElement("canvas"), { className: "cloth" });
  // without a real graphics card a still wall is better than a cloth that stutters
  const gl = canvas.getContext("webgl2", { antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl || gl.isContextLost()) return null;
  canvas.width = overlay.width;
  canvas.height = overlay.height;
  canvas.style.width = overlay.style.width;
  canvas.style.height = overlay.style.height;
  overlay.before(canvas);

  // every letter the cloth uses once, side by side
  const letters = [...new Set(glyphs)];
  const size = Math.ceil(room * ratio);
  const type = document.createElement("canvas");
  type.width = size * letters.length;
  type.height = size;
  const typeContext = type.getContext("2d");
  typeContext.scale(ratio, ratio);
  Object.assign(typeContext, { font, textAlign: "center", textBaseline: "middle", fillStyle: ink });
  letters.forEach((letter, place) => typeContext.fillText(letter, ((place + 0.5) * size) / ratio, size / ratio / 2));

  const program = gl.createProgram();
  const stages = [
    [gl.VERTEX_SHADER, `#version 300 es
      in vec3 hung;
      in float place;
      uniform vec2 window;
      uniform float size;
      uniform float ratio;
      uniform float count;
      out vec2 spot;
      out float level;
      void main() {
        vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
        vec2 pixel = hung.xy * ratio + (corner - 0.5) * size;
        spot = vec2((place + corner.x) / count, corner.y);
        level = hung.z;
        gl_Position = vec4(pixel / window * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
      }`],
    [gl.FRAGMENT_SHADER, `#version 300 es
      precision mediump float;
      in vec2 spot;
      in float level;
      uniform sampler2D type;
      out vec4 ink;
      void main() { ink = texture(type, spot) * level; }`],
  ];
  for (const [kind, source] of stages) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(program, "window"), canvas.width, canvas.height);
  gl.uniform1f(gl.getUniformLocation(program, "size"), size);
  gl.uniform1f(gl.getUniformLocation(program, "ratio"), ratio);
  gl.uniform1f(gl.getUniformLocation(program, "count"), letters.length);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);

  /** Give each letter some numbers of its own to be drawn with, and return the memory they're in. */
  const deal = (name, numbers, data) => {
    const spot = gl.getAttribLocation(program, name);
    const memory = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, memory);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(spot);
    gl.vertexAttribPointer(spot, numbers, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(spot, 1);
    return memory;
  };
  deal("place", 1, Float32Array.from(glyphs, (glyph) => letters.indexOf(glyph)));
  deal("hung", 3, new Float32Array(glyphs.length * 3));

  /** Draw every letter where it hangs now: across, down and how bright. */
  function draw(hung) {
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, hung);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, glyphs.length);
  }

  /** Take the canvas off the page, and free what the graphics card kept for it. */
  function takeDown() {
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  // the graphics card can drop a canvas, and then the wall is built again
  canvas.addEventListener("webglcontextlost", () => canvas.isConnected && dispatchEvent(new Event("refit")));

  return { draw, takeDown };
}

startWall(true, garments);
