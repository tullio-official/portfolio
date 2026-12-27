// what every page shares: how big it is, the top bar, the special letters in the titles, and how one page turns into the next

const FRAME_WIDTH = 1440;
const FRAME_HEIGHT = 900;
const COMPACT_HEIGHT = 740;
const EMAIL = "tullio@tulliobordone.com";
const GITHUB = "https://github.com/tullio-official";
// GitHub's own mark, and an envelope drawn to go with it: both solid, on the same 16 × 16 grid
const GITHUB_MARK = `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>`;
const ENVELOPE = `<svg class="icon envelope" viewBox="0 0 16 16" aria-hidden="true"><mask id="envelope-flap"><rect width="16" height="16" fill="#fff"/><path d="M1.5 4 8 8.6 14.5 4" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></mask><rect x="0.5" y="2.25" width="15" height="11.5" rx="2" mask="url(#envelope-flap)"/></svg>`;
// the flags are as big as the envelope. Their red is written out, so it stays when the accent changes
const FLAGS = {
  en: `<svg class="icon flag" viewBox="0 0 16 16" aria-hidden="true"><clipPath id="flag-shape"><rect x="0.5" y="2.25" width="15" height="11.5" rx="2"/></clipPath><clipPath id="flag-turn"><path d="M8 8h7.5v5.75zM8 8v5.75H.5zM8 8H.5V2.25zM8 8V2.25h7.5z"/></clipPath><g clip-path="url(#flag-shape)"><path fill="#2347a5" d="M0 0h16v16H0z"/><path stroke="#ededed" stroke-width="2.3" d="m.5 2.25 15 11.5m0-11.5-15 11.5"/><path stroke="#f5333f" stroke-width="1.53" clip-path="url(#flag-turn)" d="m.5 2.25 15 11.5m0-11.5-15 11.5"/><path stroke="#ededed" stroke-width="3.83" d="M8 0v16M0 8h16"/><path stroke="#f5333f" stroke-width="2.3" d="M8 0v16M0 8h16"/></g></svg>`,
  it: `<svg class="icon flag" viewBox="0 0 16 16" aria-hidden="true"><path fill="#ededed" d="M4.5 2.25h7v11.5h-7z"/><path fill="#0b9a4f" d="M5.5 2.25v11.5h-3a2 2 0 0 1-2-2v-7.5a2 2 0 0 1 2-2z"/><path fill="#f5333f" d="M10.5 2.25h3a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-3z"/></svg>`,
};
const FONT_PATIENCE = 3000;
// the wall where the page scrolls over it: on phones a smaller focus under the finger, and room at the bottom for when the address bar slides away
const PHONE_LENS = 140;
const BAR_ROOM = 160;
// every step Chrome, Edge, Firefox and Safari zoom by
const ZOOM_LEVELS = [0.25, 0.3, 1 / 3, 0.5, 2 / 3, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.15, 1.2, 1.25, 4 / 3, 1.5, 1.7, 1.75, 2, 2.4, 2.5, 3, 4, 5];
const WINDOW_BORDER = 64;

// Safari keeps the same density at every zoom
const steadyDensity = navigator.vendor.startsWith("Apple");
const seen = { zoom: recall(), density: devicePixelRatio, inner: innerWidth, outer: outerWidth };

const root = new URL(".", document.currentScript.src).href;
// the Italian pages sit under it/, with the same addresses there as the English ones
const italian = document.documentElement.lang === "it";
const pages = italian ? `${root}it/` : root;
const stage = document.querySelector(".stage");
const topbar = document.querySelector(".topbar");
const stillness = matchMedia("(prefers-reduced-motion: reduce)");
// narrow windows, phones and computers zoomed in a lot get a normal page that scrolls instead of the fitted screen
const flow = matchMedia("(max-width: 1023px)");
const phone = matchMedia("(max-width: 720px)");
let windowScale = 1;
const layout = { scale: 1, width: FRAME_WIDTH, height: FRAME_HEIGHT, frameLeft: 0, fixed: false };

// --- language ---

/** Return the words for the language of this page. The pages have their own words in them; these are the ones the scripts add. */
function say(english, inItalian) {
  return italian ? inItalian : english;
}

/** On an Italian page, put what projects.js has in Italian in place of the English. */
function translateProjects() {
  if (italian) projects.forEach((project) => Object.assign(project, project.italian));
}

// --- math ---

/** Clamp a number into the 0 to 1 range. */
function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

/** Ease a 0 to 1 value so it starts and ends softly. */
function smooth(value) {
  const clamped = clamp(value);
  return clamped * clamped * (3 - 2 * clamped);
}

/** Return the value a share of the way between two others. */
function mix(from, to, share) {
  return from + (to - from) * share;
}

/** Return a letter from some code to stand in for one that hasn't settled yet. It changes 24 times a second. */
function passingLetter(code, index, seconds) {
  return code[(index * 13 + Math.floor(seconds * 24)) % code.length];
}

// --- scale ---

/** Return how far the visitor has zoomed the browser, 1 when they haven't. */
function browserZoom() {
  if (self !== top || matchMedia("(pointer: coarse)").matches) return 1;
  const guess = guessZoom();
  if (guess !== 1 || steadyDensity) seen.zoom = guess;
  // the guess can't see zoom in Firefox or beside a docked panel, but zooming there still changes the density and not the window
  else if (devicePixelRatio !== seen.density && sameWindow()) seen.zoom = nearestLevel((seen.zoom * devicePixelRatio) / seen.density);
  Object.assign(seen, { density: devicePixelRatio, inner: innerWidth, outer: outerWidth });
  remember();
  return seen.zoom;
}

/** Work out the zoom from the window, which keeps its size when you zoom while the page inside it shrinks. */
function guessZoom() {
  const spare = (level) => outerWidth - innerWidth * level;
  const fitting = ZOOM_LEVELS.filter((level) => spare(level) >= -level - 1 && spare(level) <= WINDOW_BORDER && plausible(level));
  return fitting.sort((first, second) => Math.abs(spare(first)) - Math.abs(spare(second)))[0] || 1;
}

/** Return whether a zoom level leaves a pixel density screens really have, so a docked panel isn't taken for zoom. */
function plausible(level) {
  if (level === 1 || steadyDensity) return true;
  const quarters = (devicePixelRatio / level) * 4;
  return quarters > 3.9 && Math.abs(quarters - Math.round(quarters)) < 0.06;
}

/** Return whether the density changed without the window changing, so by zooming and not by moving to another screen. */
function sameWindow() {
  const change = devicePixelRatio / seen.density;
  const near = (first, second) => Math.abs(first - second) <= 0.02 * second;
  // Firefox counts the outside of the window in zoomed pixels too
  return near(innerWidth * change, seen.inner) && (near(outerWidth, seen.outer) || near(outerWidth * change, seen.outer));
}

/** Return the zoom step closest to a number. */
function nearestLevel(zoom) {
  return ZOOM_LEVELS.reduce((best, level) => (Math.abs(level - zoom) < Math.abs(best - zoom) ? level : best));
}

/** Keep the zoom for the next page of this visit. */
function remember() {
  try {
    sessionStorage.setItem("zoom", JSON.stringify([seen.density, seen.zoom]));
  } catch {
    // without storage the next page just starts from its own guess
  }
}

/** Return the zoom the last page left, if the screen is still the same. */
function recall() {
  try {
    const [density, zoom] = JSON.parse(sessionStorage.getItem("zoom"));
    return density === devicePixelRatio && ZOOM_LEVELS.includes(zoom) ? zoom : 1;
  } catch {
    return 1;
  }
}

/** Return the browser zoom and the scale that fits the 1440 × 900 frame to the window as it is without that zoom. */
function windowFit() {
  const zoom = browserZoom();
  const width = innerWidth * zoom;
  const height = innerHeight * zoom;
  let scale = Math.min(width / FRAME_WIDTH, height / FRAME_HEIGHT);
  // on short windows the gaps give way first, so the text stays readable
  if (scale < 1) scale = Math.min(1, width / FRAME_WIDTH, height / COMPACT_HEIGHT);
  return { zoom, scale };
}

/** Fit the page to the window, and return whether that changed how the wall lies behind it. */
function fit() {
  const before = JSON.stringify(layout);
  if (!stage) {
    // a project page only grows with the window, and never shrinks
    windowScale = Math.max(1, windowFit().scale);
    document.documentElement.style.setProperty("--bar-scale", windowScale);
    layStill(windowScale);
    return JSON.stringify(layout) !== before;
  }
  if (flow.matches) fitFlow();
  else fitFrame();
  return JSON.stringify(layout) !== before;
}

/** Scale the 1440 × 900 frame to the window. Zoomed in, the page grows past the window and scrolls, like any other page. */
function fitFrame() {
  const { zoom, scale } = windowFit();
  const growth = Math.max(1, zoom);
  const width = (innerWidth * growth) / scale;
  const height = (innerHeight * growth) / scale;
  Object.assign(layout, { scale, width, height, frameLeft: (width - FRAME_WIDTH) / 2, fixed: false, lens: undefined });
  document.documentElement.classList.toggle("zoomed", growth > 1);
  stage.style.zoom = scale;
  stage.style.width = `${width}px`;
  stage.style.height = `${height}px`;
  stage.style.setProperty("--stage-height", `${height}px`);
}

/** Let the page run as tall as it is, with the wall standing still behind it. */
function fitFlow() {
  document.documentElement.classList.remove("zoomed");
  stage.removeAttribute("style");
  layStill(1);
}

/** Lay the wall as large as the window, for a page that scrolls over it. */
function layStill(scale) {
  const width = document.documentElement.clientWidth / scale;
  // a phone's address bar comes and goes while you scroll, and that alone shouldn't redraw anything
  const steady = layout.fixed && layout.scale === scale && layout.width === width && Math.abs(layout.height * scale - BAR_ROOM - innerHeight) < BAR_ROOM;
  if (steady) return;
  Object.assign(layout, { scale, width, height: (innerHeight + BAR_ROOM) / scale, frameLeft: 0, fixed: true, lens: phone.matches ? PHONE_LENS : undefined, reading: !stage });
}

// --- top bar ---

/** Return the address of this same page in the other language. */
function otherLanguage() {
  const page = location.pathname.slice(new URL(root).pathname.length);
  return root + (italian ? page.replace(/^it\//, "") : `it/${page}`);
}

/** Fill in the top bar around the plain name link each page starts with. */
function renderBar() {
  const [code, language] = italian ? ["en", "English"] : ["it", "Italiano"];
  topbar.innerHTML = `
    <div class="who">
      <a class="name trim" href="${pages}">Tullio Bordone</a>
      <p class="ipa" lang="it-fonipa" title="${say("How to say my name", "Come si pronuncia il mio nome")}">[ˈtul.ljo borˈdoː.ne]</p>
    </div>
    <nav class="nav">
      <a class="reactive all-projects" href="${pages}#projects">
        <span class="label trim"><span class="long">${say("All my projects", "Tutti i progetti")}</span><span class="short">${say("Projects", "Progetti")}</span><span class="shut">${say("Close", "Chiudi")}</span></span>
        <span class="count" aria-label="${shownProjects.length} ${say("projects", "progetti")}"><span class="trim">${shownProjects.length}</span></span>
      </a>
      <a class="reactive" href="${GITHUB}" target="_blank" rel="noopener" title="GitHub"><span class="label">${GITHUB_MARK}<span class="unseen">GitHub</span></span></a>
      <a class="reactive" href="mailto:${EMAIL}" title="${EMAIL}"><span class="label">${ENVELOPE}<span class="unseen">Email</span></span></a>
      <a class="reactive language" href="${otherLanguage()}" hreflang="${code}" lang="${code}" title="${language}"><span class="label">${FLAGS[code]}<span class="unseen">${language}</span></span></a>
    </nav>`;
  // with the list open, the other language opens with it too
  const other = topbar.querySelector(".language");
  other.addEventListener("click", () => (other.hash = location.hash));
}

// --- titles ---

/** Draw the titles' special letters only while Cakra is there to draw them, else leave the normal names. */
function watchCakra() {
  const drawn = (ready) => document.documentElement.classList.toggle("cakra", ready);
  drawn(true);
  const late = setTimeout(() => drawn(false), FONT_PATIENCE);
  document.fonts
    .load('32px "Cakra"')
    .then((faces) => faces.length > 0, () => false)
    .then((ready) => {
      clearTimeout(late);
      drawn(ready);
    });
}

// --- links ---

/** Take away the GitHub links of repos visitors can't open yet, with the list item they sit in if that's all it holds. */
function hidePrivateRepos() {
  for (const project of projects) {
    if (!project.repo || project.public) continue;
    for (const link of document.querySelectorAll("a[href]")) {
      const url = link.href.replace(/\/+$/, "");
      if (url !== project.repo && !url.startsWith(`${project.repo}/`)) continue;
      const item = link.closest("li");
      if (item && item.textContent.trim() === link.textContent.trim()) item.remove();
      else link.remove();
    }
  }
}

/** Fill a list with pills, one for each name. */
function renderPills(list, names) {
  list.replaceChildren(...names.map((name) => Object.assign(document.createElement("li"), { textContent: name })));
}

// --- from one page to the next ---

/** Return the project whose page is at an address, in either language. */
function projectAt(address) {
  if (!address) return undefined;
  const { origin, pathname } = new URL(address, location.href);
  const page = pathname.replace(/index\.html$/, "").slice(new URL(root).pathname.length).replace(/^it\//, "");
  return origin === location.origin && page ? projects.find((project) => project.page === page) : undefined;
}

/** Return the project after this one in the list, coming round to the first after the last. */
function nextOf(project) {
  const shown = shownProjects.filter((other) => other.page && !other.wip);
  const index = shown.indexOf(project);
  return index < 0 || shown.length < 2 ? undefined : shown[(index + 1) % shown.length];
}

/** Return the project two pages have in common: the one you open, the one you leave, or the next project one of them ends with. */
function sharedProject(from, to) {
  if (!from || !to) return from || to;
  // the same page in the other language, so its title and picture stay where they are
  if (from === to) return to;
  if (nextOf(from) === to) return to;
  return nextOf(to) === from ? from : undefined;
}

/** Return the title and the picture a page shows a project with. The homepage adds its cards and its list to this. */
let piecesOf = (project) => {
  const find = (selector) => document.querySelector(selector);
  if (project === projectAt(location.href)) return { title: find(".study h1"), picture: [...document.querySelectorAll(".shot.lead img, .shot.lead video")].find((picture) => picture.offsetWidth) };
  return { title: find(".next-title"), picture: find(".next .thumbnail") };
};

/** Name the pieces that travel between two pages, only the ones you can see, and take the names away when they've arrived. */
function carry(transition, project) {
  if (!transition) return;
  const named = [];
  const name = (piece, label) => {
    if (!piece) return;
    const { top, bottom, width } = piece.getBoundingClientRect();
    if (!width || bottom <= 0 || top >= innerHeight) return;
    piece.style.viewTransitionName = label;
    named.push(piece);
  };
  // the two parts of the bar on their own, so each lands right whatever the width of the page
  for (const part of topbar.children) name(part, `bar-${part.className.split(" ")[0]}`);
  if (project) {
    const { title, picture } = piecesOf(project);
    name(title, "title");
    name(picture, "picture");
  }
  const clear = () => named.forEach((piece) => (piece.style.viewTransitionName = ""));
  transition.finished.then(clear, clear);
  // Safari can skip the journey when you go back, which is fine: the page just shows up
  transition.ready.catch(() => {});
}

/** Let Chrome and Edge get a page ready while the mouse rests on its link, so it's already there when you click. */
function prepareNextPages() {
  if (!HTMLScriptElement.supports?.("speculationrules")) return;
  const where = { and: [{ href_matches: `${new URL(root).pathname}*` }, { not: { selector_matches: "[target], [href*='#']" } }] };
  const rules = Object.assign(document.createElement("script"), { type: "speculationrules", textContent: JSON.stringify({ prerender: [{ where, eagerness: "moderate" }] }) });
  document.head.append(rules);
}

/** Return the wall of code or words behind this page. wall.js fills this in on the pages that have one. */
let snapshotWall = () => null;

/** Leave this page's wall for the next one, which turns it into its own. Without a wall here, there's nothing left to turn. */
function leaveWall() {
  try {
    const left = snapshotWall();
    // not in the session's storage: Firefox shows a page you go back to only what was in there when you left it
    if (left) localStorage.setItem("wall", JSON.stringify({ ...left, at: Date.now() }));
    else localStorage.removeItem("wall");
  } catch {
    // without storage the next page's wall just comes up by itself
  }
}

addEventListener("pagehide", leaveWall);

let clicked = "";
addEventListener("click", (event) => (clicked = event.target.closest?.("a[href]")?.href || ""), { capture: true });
addEventListener("pageswap", (event) => carry(event.viewTransition, sharedProject(projectAt(location.href), projectAt(event.activation?.entry?.url || clicked))));
addEventListener("pagereveal", (event) => carry(event.viewTransition, sharedProject(projectAt(window.navigation?.activation?.from?.url || document.referrer), projectAt(location.href))));

// --- start ---

fit();
translateProjects();
renderBar();
watchCakra();
prepareNextPages();
// a background that has to be drawn again listens for "refit"
addEventListener("resize", () => {
  if (fit()) dispatchEvent(new Event("refit"));
});
