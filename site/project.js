// what only the project pages have: tags, links that wait for a public repo, the next project, the demo video, large pictures, a switch for the page's own background and a bar that comes back

const BAR_LIFT = 16;
const BAR_OUT = 120;

const here = projectAt(location.href);

/** Say what kind of project this is, under its title. */
function renderTags() {
  const list = document.querySelector(".tags");
  if (list && here?.tags) renderPills(list, here.tags);
}

/** Put the GitHub link under a project's one line once its repo is public, unless the page already has it written out. */
function renderCodeLink() {
  const lede = document.querySelector(".lede");
  if (!here?.repo || !here.public || !lede) return;
  let links = document.querySelector(".lead-links");
  if (links?.querySelector(`a[href="${here.repo}"]`)) return;
  if (!links) {
    links = Object.assign(document.createElement("nav"), { className: "lead-links", ariaLabel: say("Project links", "Link del progetto") });
    lede.after(links);
  }
  links.append(Object.assign(document.createElement("a"), { href: here.repo, target: "_blank", rel: "noopener", textContent: say("See the code on GitHub ↗", "Vedi il codice su GitHub ↗") }));
}

/** Start the end of the page with the project's repo, once it's public. */
function renderRepo() {
  const outro = document.querySelector(".outro");
  if (!here?.repo || !here.public || !outro) return;
  const name = new URL(here.repo).pathname.slice(1);
  outro.insertAdjacentHTML("afterbegin", `<div class="repo"><p class="kicker">GitHub</p><a href="${here.repo}" target="_blank" rel="noopener">${name} ↗</a></div>`);
}

/** Say what was on repeat while coding this, on a card that opens the song on Spotify. Nothing on it is loaded from Spotify. */
function renderSong() {
  const { title, artist, lang, link, cover } = here?.song || {};
  const next = document.querySelector(".next");
  if (!title || !artist || !link || !next) return;
  const picture = cover ? `<img class="cover" src="${root}${cover}" width="300" height="300" alt="" loading="lazy">` : `<span class="cover record"></span>`;
  next.insertAdjacentHTML("beforebegin", `<div class="song"><p class="kicker">${say("On repeat while coding", "On repeat mentre programmavo")}</p><a href="${link}" target="_blank" rel="noopener">${picture}<span class="words"><span class="track"></span><span class="artist"></span></span><span class="listen"><img src="${root}spotify.svg" width="88" height="24" alt="" loading="lazy"><span>${say("Listen on Spotify ↗", "Ascolta su Spotify ↗")}</span></span></a></div>`);
  const words = next.previousElementSibling.querySelector(".words");
  words.querySelector(".track").textContent = title;
  // a line can break between two artists, not inside a name
  words.querySelector(".artist").textContent = artist.replace(/(?<!,) /g, "\u00a0");
  words.lang = lang || "en";
}

/** End the page with the top of the next one: its title and the start of its picture. */
function renderNext() {
  const next = here && nextOf(here);
  const link = document.querySelector(".next");
  if (!next || !link) return;
  const { src, width, height } = next.picture;
  const closer = next.phone ? `<source media="${phone.media}" srcset="${root}${next.phone.src}" width="${next.phone.width}" height="${next.phone.height}">` : "";
  link.href = pages + next.page;
  const title = link.querySelector(".next-title");
  title.classList.add("drawn");
  title.dataset.drawn = next.display;
  title.replaceChildren(Object.assign(document.createElement("span"), { textContent: next.name }));
  link.insertAdjacentHTML("beforeend", `<div class="thumbnail"><picture>${closer}<img src="${root}${src}" width="${width}" height="${height}" alt="" loading="lazy"></picture></div>`);
}

/** Play the demo video by itself on phones, where it stands in for the tool, but only while it's on screen. With motion or data turned down it waits for a tap. */
function playDemos() {
  const seen = new Set();
  const update = (video) => {
    const moving = phone.matches && !stillness.matches && !navigator.connection?.saveData;
    video.controls = !moving;
    if (moving && seen.has(video)) video.play().catch(() => (video.controls = true));
    else video.pause();
  };
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) seen.add(target);
      else seen.delete(target);
      update(target);
    }
  });
  const videos = document.querySelectorAll("video.demo");
  videos.forEach((video) => watcher.observe(video));
  for (const query of [phone, stillness]) query.addEventListener("change", () => videos.forEach(update));
}

/** Let a click show a picture as large as the window, for its small print. Phones already have pictures cut to be read, and a click on totemik's picture starts it. */
function enlargePictures() {
  if (phone.matches) return;
  const viewer = Object.assign(document.createElement("dialog"), { className: "viewer" });
  viewer.setAttribute("aria-label", say("Large picture", "Immagine ingrandita"));
  document.body.append(viewer);
  let small = null;
  /** Swap the small picture and the large one, growing one into the other where the browser can. */
  const swap = async (change, from, to) => {
    if (!document.startViewTransition || stillness.matches) {
      change();
      return;
    }
    from.style.viewTransitionName = "enlarged";
    const transition = document.startViewTransition(() => {
      from.style.viewTransitionName = "";
      change();
      to.style.viewTransitionName = "enlarged";
    });
    await transition.finished.catch(() => {});
    to.style.viewTransitionName = "";
  };
  const shut = () => {
    if (viewer.open) swap(() => viewer.close(), viewer.firstElementChild, small);
  };
  for (const image of document.querySelectorAll(".shot:not(.runs) img, .diagram img")) {
    const button = Object.assign(document.createElement("button"), { type: "button", className: "enlarge" });
    const turned = image.closest(".diagram") !== null;
    const holder = image.closest("picture, .sheet") || image;
    button.setAttribute("aria-label", `${say("See it larger", "Ingrandisci")}: ${image.alt}`);
    holder.replaceWith(button);
    button.append(holder);
    button.addEventListener("click", () => {
      const large = Object.assign(new Image(), { src: image.currentSrc || image.src, alt: image.alt, className: turned ? "turned" : "" });
      large.style.setProperty("--shape", image.width / image.height);
      small = image;
      viewer.replaceChildren(large);
      large
        .decode()
        .catch(() => {})
        .then(() => swap(() => viewer.showModal(), small, large));
    });
  }
  viewer.addEventListener("click", shut);
  viewer.addEventListener("cancel", (event) => {
    event.preventDefault();
    shut();
  });
}

/** Put the switch for the page's own background in its title: the O at its end becomes a letter of its own, with a dot in it. The title's data-switch says what the background is called. The page opens with the background on, unless the visitor wants no motion. */
function renderSwitch() {
  const title = document.querySelector("[data-switch]");
  if (!title) return;
  const { drawn, switch: label } = title.dataset;
  const on = !stillness.matches;
  title.setAttribute("aria-label", title.textContent);
  title.dataset.drawn = drawn.slice(0, -1);
  title.insertAdjacentHTML("beforeend", `<b class="ending"><b class="round drawn" data-drawn="${drawn.at(-1)}"></b><i class="hole"><button class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${label}"></button></i></b>`);
  document.documentElement.classList.toggle("background-on", on);
}

/** Let the switch turn the page's background on and off. A page brings its own: ready() returns once it can be shown, show() puts it up as the page opens and returns once it can be seen, and open() and close() get the switch, which it grows out of and goes back into, and close() also how many seconds of its way back it skips. */
async function switchBackground({ ready, show, open, close }) {
  // as the page opens, the background is already letting go
  const HEAD_START = 0.3;
  const control = document.querySelector(".switch");
  const hole = bringToLife(control);
  let touched = false;

  /** Return whether the background is on. */
  function isOn() {
    return control.getAttribute("aria-checked") === "true";
  }

  /** Turn the background on or off, some seconds into going off already if it has to be quick. */
  async function turn(on, ahead = 0) {
    control.setAttribute("aria-checked", on);
    document.documentElement.classList.toggle("background-on", on);
    if (on) await ready();
    // it may have been switched again in the meantime
    if (on !== isOn()) return;
    if (on) {
      hole.burst();
      open(control);
    } else {
      hole.swallow(ahead);
      close(control, ahead);
    }
  }

  control.addEventListener("click", () => {
    touched = true;
    turn(!isOn());
  });

  if (!isOn()) return;
  // the background is there as the page opens and goes straight into the O, so it's clear where it is and how to get it back
  await ready();
  if (touched) return;
  await show();
  if (!touched) turn(false, HEAD_START);
}

/** Bring the O to life. Its dot is the background at rest: beside it a few words say what a click does, and when the whole background comes out it opens into a ring. */
function bringToLife(control) {
  const NAME = control.getAttribute("aria-label").toLowerCase();
  const TEXTS = { on: `${say("Turn off", "Spegni il")}\n${NAME}`, off: `${say("Turn on", "Accendi il")}\n${NAME}` };
  // where the arrow beside the words starts and where it turns, in its own drawing: just past the longer line, which is the name
  const START = 2.2 + 6.48 * NAME.length;
  const TURN = START + 6;
  const FORM_TIME = 0.5;
  const SHUFFLE_TIME = 0.4;
  // how many letters are still changing behind the first one
  const UNSETTLED = 5;
  // sizes of the dot, in the title's own size: at rest, under the mouse, and as wide as the O inside
  const DOT = 0.2;
  const NEAR = 0.24;
  const INSIDE = 0.476;
  const BURST_TIME = 0.34;
  // the background takes a while to come back: its first letters land after the first of these times, the last ones after the second
  const SWALLOW_AFTER = 0.45;
  const SWALLOW_TIME = 1.2;
  const GULP_TIME = 0.5;

  const canvas = Object.assign(document.createElement("canvas"), { className: "dot", width: 0, height: 0 });
  const context = canvas.getContext("2d");
  control.insertAdjacentHTML("beforeend", `<span class="hint" aria-hidden="true"><span class="words"></span><svg class="arrow left" viewBox="0 0 ${TURN + 0.5} 16.5"><path d="M3.35 10.85 0.7 13.5l2.65 2.65M0.7 13.5H${TURN}V1H${START}" /></svg><svg class="arrow down"><path d="M0 8.5H8.65" /><line x1="8" y1="8.5" x2="8" y2="100%" /><svg y="100%" overflow="visible"><path d="M4 -4 8 0l4 -4" /></svg></svg></span>`);
  const hint = control.querySelector(".hint");
  const words = hint.querySelector(".words");
  const code = String(bringToLife).replace(/\s+/g, "");
  // the page opens with the background out, and the dot with it
  let open = document.documentElement.classList.contains("background-on");
  const dot = open ? { size: INSIDE, hollow: 1 } : { size: DOT, hollow: 0 };

  // the middle of the O, on the canvas
  const middle = { x: 0, y: 0 };
  let em = 0;
  let form = 0;
  let seconds = 0;
  let last = 0;
  let awake = false;
  let near = false;
  let closeness = 0;
  // the words come as soon as the page's opening is over, and stay
  let written = false;
  let shuffled = -SHUFFLE_TIME;
  // what the dot is in the middle of, opening or closing: how long it has been at it, and what it was like before
  let move = null;

  /** Fit the dot to the O, which changes size with the window. */
  function measure() {
    em = parseFloat(getComputedStyle(control).fontSize) * devicePixelRatio;
    canvas.width = canvas.height = Math.ceil(em * 0.6);
    canvas.style.width = canvas.style.height = `${canvas.width / devicePixelRatio}px`;
    // on whole pixels, so what's drawn on it is where it should be
    canvas.style.margin = 0;
    const corner = canvas.getBoundingClientRect();
    const [across, down] = [corner.left * devicePixelRatio, corner.top * devicePixelRatio];
    const [left, top] = [across, down].map((place) => Math.round(place - canvas.width / 2));
    canvas.style.margin = `${(top - down) / devicePixelRatio}px 0 0 ${(left - across) / devicePixelRatio}px`;
    // the line that letters stand on is on a whole pixel too, and so are the tops of the letters on Windows, so the middle of the O is on a half one
    const rise = parseFloat(getComputedStyle(control.parentElement).verticalAlign) * devicePixelRatio;
    middle.x = across - left;
    middle.y = Math.round(down + rise) - Math.round(rise * 2) / 2 - top;
  }

  /** Get things moving again. */
  function stir() {
    if (awake) return;
    awake = true;
    last = 0;
    requestAnimationFrame(frame);
  }

  /** Move everything on by the time that passed, and stop once nothing moves. */
  function frame(time) {
    const delta = stillness.matches ? 60 : last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    seconds += delta;
    closeness = Math.min(1, Math.max(0, closeness + (near ? delta : -delta) / 0.2));
    moveDot(delta);
    written ||= !open && !move;
    if (written) form = Math.min(1, form + delta / FORM_TIME);
    drawDot();
    write();
    // closing may just have ended, and then it's the words' turn
    awake = Boolean(move) || form !== Number(written) || closeness !== Number(near) || seconds < shuffled + SHUFFLE_TIME;
    if (awake) requestAnimationFrame(frame);
  }

  /** Open the dot into a ring that runs into the O, or close it as the background lands in it, with a gulp at the end. In between, it's a little larger under the mouse. */
  function moveDot(delta) {
    if (move) move.age += delta;
    if (!move) {
      if (!open) dot.size = mix(DOT, NEAR, smooth(closeness));
    } else if (open) {
      const share = Math.min(1, move.age / BURST_TIME);
      dot.size = mix(move.size, INSIDE, 1 - (1 - share) ** 2.4);
      dot.hollow = mix(move.hollow, 1, share ** 0.8);
      if (share === 1) move = null;
    } else {
      const share = Math.min(1, Math.max(0, (move.age - SWALLOW_AFTER) / SWALLOW_TIME));
      const gulp = Math.min(1, Math.max(0, (move.age - SWALLOW_AFTER - SWALLOW_TIME) / GULP_TIME));
      dot.size = mix(move.size, DOT, share ** 1.6) * (1 + 0.45 * Math.sin(gulp * 2 * Math.PI) * (1 - gulp) ** 1.5);
      dot.hollow = mix(move.hollow, 0, share ** 2.2);
      if (gulp === 1) move = null;
    }
  }

  /** Draw the dot, or the ring it opens into: thinner and thinner until it reaches the O and is gone. */
  function drawDot() {
    const outer = (dot.size / 2) * em;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.translate(middle.x, middle.y);
    context.globalAlpha = Math.min(1, (1 - dot.hollow) * 20);
    context.fillStyle = getComputedStyle(control).color;
    context.beginPath();
    context.arc(0, 0, outer, 0, 2 * Math.PI);
    context.arc(0, 0, outer * dot.hollow, 0, 2 * Math.PI, true);
    context.fill();
  }

  /** Write the words letter by letter, starting at the O. Each one changes a few times before it settles, like the letters around the homepage's links. */
  function write() {
    const text = open ? TEXTS.on : TEXTS.off;
    const length = form * (text.length + UNSETTLED);
    const settled = Math.min(length - UNSETTLED, ((seconds - shuffled) / SHUFFLE_TIME) * text.length);
    const scrambled = [...text].map((letter, index) => (index < settled || letter.trim() === "" ? letter : passingLetter(code, index, seconds)));
    words.textContent = scrambled.slice(0, Math.ceil(length)).join("");
    hint.classList.toggle("out", form > 0);
  }

  /** Open the dot as the background comes out. */
  function burst() {
    open = written = true;
    shuffled = seconds;
    move = { age: 0, ...dot };
    stir();
  }

  /** Close it as the background comes back in. */
  function swallow(ahead) {
    open = near = false;
    shuffled = seconds;
    move = { age: ahead, ...dot };
    stir();
  }

  /** Fit the dot to the O again, before anyone sees it out of place. */
  function refit() {
    measure();
    drawDot();
    stir();
  }

  control.before(canvas);
  control.addEventListener("pointerenter", (event) => {
    // a finger switches it right away
    if (event.pointerType === "touch") return;
    near = true;
    stir();
  });
  control.addEventListener("focus", () => {
    if (!control.matches(":focus-visible")) return;
    near = true;
    stir();
  });
  for (const type of ["pointerleave", "blur"]) {
    control.addEventListener(type, () => {
      near = false;
      stir();
    });
  }
  new ResizeObserver(refit).observe(control);
  // the O may come later, with its font
  document.fonts.addEventListener("loadingdone", refit);

  return { burst, swallow };
}

/** Bring the top bar back when the visitor scrolls up, and put it away when they read on. */
function followScroll() {
  const page = document.documentElement.classList;
  let last = scrollY;
  const update = () => {
    const change = scrollY - last;
    last = scrollY;
    const lift = phone.matches ? 4 : BAR_LIFT * windowScale;
    if (scrollY <= lift) page.remove("bar-back", "bar-away");
    else if (change < 0 && scrollY > (page.contains("bar-away") ? 0 : BAR_OUT * windowScale)) {
      page.add("bar-back");
      page.remove("bar-away");
    } else if (change > 0 && page.contains("bar-back")) {
      page.add("bar-away");
      page.remove("bar-back");
    }
  };
  addEventListener("scroll", update, { passive: true });
}

renderTags();
renderSwitch();
renderCodeLink();
renderRepo();
renderSong();
renderNext();
hidePrivateRepos();
enlargePictures();
playDemos();
followScroll();
