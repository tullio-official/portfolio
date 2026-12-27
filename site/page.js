// the homepage: its three cards, the list of all projects and the changing line

const DOING_HOLD = 3400;
// rows change the preview at once, except the ones the mouse only crosses on its way to the preview: it's going fast (in pixels
// per millisecond, over its last moments) and roughly toward the links. As soon as it slows down on a row, that row counts
const TRAIL_TIME = 60;
const TRAVEL_SPEED = 0.2;
const AIM = Math.cos((35 * Math.PI) / 180);
const REST_DELAY = 80;
const ARRIVED_AFTER = 2500;

// the first one is in the page itself, and it's the only one visitors with motion turned off see
const doings = say(
  ["studying Applied AI", "building web tools", "automating my weekly groceries", "designing this site", "modelling my Steam library", "tinkering with Home Assistant", "avoiding overfitting"],
  ["studiando IA applicata", "creando web tools", "automatizzando la spesa settimanale", "progettando questo sito", "analizzando la mia libreria Steam", "smanettando con Home Assistant", "evitando l’overfitting"],
);

const home = document.querySelector(".home");
const list = document.querySelector(".list");
const cards = document.querySelector(".cards");
const rows = document.querySelector(".rows");
const preview = document.querySelector(".preview");
const allProjects = document.querySelector(".all-projects");
const nameLink = document.querySelector(".name");
const doing = document.querySelector(".doing");

let selected = null;
let opened = false;
let warmed = false;
let leftAt = 0;
let doingIndex = 0;
let restTimer = 0;
let trail = [];

// --- building ---

/** Make an element with a class and some text. */
function element(tag, className, text) {
  const made = document.createElement(tag);
  if (className) made.className = className;
  if (text) made.textContent = text;
  return made;
}

/** Make a project's title: its real name, with Cakra's special letters drawn over it by the stylesheet. */
function titleOf(project, tag) {
  const title = element(tag, "title trim drawn");
  title.dataset.drawn = project.display;
  title.append(element("span", "", project.name));
  return title;
}

/** Make a project's picture in its frame, in the version meant for small places if it has one. */
function thumbnailOf(project, tag, lazy) {
  const { src, width, height } = project.small || project.picture;
  const thumbnail = element(tag, "thumbnail");
  const image = element("img");
  // set first, so a picture that can wait really does
  if (lazy) image.loading = "lazy";
  Object.assign(image, { src: root + src, width, height, alt: project.alt });
  thumbnail.append(image);
  return thumbnail;
}

/** Make the arrow that says a click takes you somewhere. */
function arrowOf(project) {
  const arrow = element("span", "arrow trim", project.page ? "→" : "↗");
  arrow.setAttribute("aria-hidden", "true");
  return arrow;
}

/** Point a link at an outside address in a new tab. */
function outward(link, url) {
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

/** Point a link at the project's own page if it has one, else at its first link in a new tab. */
function toProject(link, project) {
  if (project.page) {
    link.href = project.page;
    return link;
  }
  return outward(link, linksOf(project)[0][1]);
}

/** Make a homepage card: title, picture and what the project is. */
function cardOf(project) {
  const card = toProject(element("a", "card"), project);
  const head = element("div", "head");
  head.append(titleOf(project, "h2"), arrowOf(project));
  card.append(head, thumbnailOf(project, "div"), element("p", "card-text", project.card));
  project.shownOn = card;
  return card;
}

/** Fill the homepage with its three cards, all the same size, and the way on that narrow screens get under them. */
function renderCards() {
  shownProjects
    .filter((project) => project.home)
    .forEach((project, index) => {
      if (index) cards.append(element("div", "divider"));
      cards.append(cardOf(project));
    });
  const onward = element("a", "onward", say("All my projects", "Tutti i progetti"));
  onward.href = "#projects";
  onward.append(arrowOf({ page: true }));
  onward.addEventListener("click", toggleList);
  cards.after(onward);
}

/** Fill the list with every project visitors see, each row previewing its project as you reach it. */
function renderRows() {
  shownProjects.forEach((project, index) => {
    const item = element("li");
    item.style.setProperty("--turn", index);
    const linked = Boolean(project.page) || linksOf(project).length > 0;
    const row = linked ? toProject(element("a", "row"), project) : element("div", "row");
    if (!linked) row.tabIndex = 0;
    const head = element("span", "head");
    head.append(titleOf(project, "span"));
    if (project.wip) {
      const chip = element("span", "chip");
      chip.append(element("span", "trim", "WIP"));
      head.append(chip);
    }
    if (linked) head.append(arrowOf(project));
    // on a narrow screen there's no preview, so each row shows its project
    const picture = thumbnailOf(project, "span", true);
    picture.classList.add("row-picture");
    picture.firstElementChild.alt = "";
    row.append(head, picture, element("span", "row-text", project.card));
    row.addEventListener("pointermove", (event) => {
      if (event.pointerType === "mouse") pointAt(project, event);
    });
    row.addEventListener("pointerdown", () => select(project));
    row.addEventListener("pointerleave", () => clearTimeout(restTimer));
    row.addEventListener("focus", () => select(project));
    project.row = row;
    item.append(row);
    rows.append(item);
  });
}

/** Show the project under the mouse at once, or once the mouse slows down there if it's on its way to the preview. */
function pointAt(project, event) {
  clearTimeout(restTimer);
  const crossing = headsForPreview(event);
  if (selected === project) return;
  if (crossing) restTimer = setTimeout(() => select(project), REST_DELAY);
  else select(project);
}

/** Return whether the mouse is travelling to the preview: fast, and either mostly sideways or toward its links. */
function headsForPreview({ clientX, clientY, timeStamp }) {
  trail = trail.filter((point) => timeStamp - point.timeStamp < TRAIL_TIME);
  trail.push({ clientX, clientY, timeStamp });
  const across = clientX - trail[0].clientX;
  const down = clientY - trail[0].clientY;
  const distance = Math.hypot(across, down);
  if (across >= 0 || distance < TRAVEL_SPEED * (timeStamp - trail[0].timeStamp)) return false;
  if (-across > Math.abs(down)) return true;
  const links = preview.querySelector(".links");
  if (!links.offsetWidth) return false;
  const { left, right, top, bottom } = links.getBoundingClientRect();
  const linksAcross = (left + right) / 2 - clientX;
  const linksDown = (top + bottom) / 2 - clientY;
  return across * linksAcross + down * linksDown > AIM * distance * Math.hypot(linksAcross, linksDown);
}

// --- preview ---

/** Make the preview's two links once, before the wall looks for the links its code answers to. Every project then uses the same two. */
function renderPreviewLinks() {
  for (const [name, label] of [["Site", say("Site", "Sito")], ["GitHub", "GitHub"]]) {
    const link = element("a", "reactive");
    link.append(element("span", "label trim", label), arrowOf({}));
    link.dataset.name = name;
    link.hidden = true;
    preview.querySelector(".links").append(link);
  }
}

/** Point the preview's links at a project, and hide the ones it doesn't have. */
function showLinks(project) {
  const addresses = Object.fromEntries(linksOf(project));
  for (const link of preview.querySelector(".links").children) {
    const address = addresses[link.dataset.name];
    link.hidden = !address;
    if (address) outward(link, address);
    else link.removeAttribute("href");
  }
}

/** Show a project on the left of the list. */
function select(project) {
  clearTimeout(restTimer);
  if (selected === project) return;
  selected = project;
  for (const other of shownProjects) other.row.classList.toggle("active", other === project);
  const peek = preview.querySelector(".peek");
  if (project.page) peek.href = project.page;
  else peek.removeAttribute("href");
  preview.querySelector(".title").replaceWith(titleOf(project, "h2"));
  preview.querySelector(".text").textContent = project.text;
  renderPills(preview.querySelector(".stack"), project.stack);
  showLinks(project);
  if (!flow.matches) swapImage(project);
}

/** Fade the new picture in over the old one, then drop the old one. */
function swapImage(project) {
  const holder = preview.querySelector(".thumbnail");
  const image = thumbnailOf(project, "div").firstElementChild;
  // the picture brings its own background, or the old one would show in its empty sides until the fade is over
  image.style.background = project.ground || "var(--background)";
  const quiet = !holder.children.length || stillness.matches;
  if (!quiet) image.classList.add("entering");
  holder.append(image);
  const settle = () => {
    while (holder.firstElementChild && holder.firstElementChild !== image) holder.firstElementChild.remove();
    image.classList.remove("entering", "shown");
  };
  if (quiet) {
    settle();
    return;
  }
  image
    .decode()
    .catch(() => {})
    .then(() => {
      image.addEventListener("transitionend", settle, { once: true });
      requestAnimationFrame(() => image.classList.add("shown"));
    });
}

/** Fetch the preview's pictures when the mouse heads for the list or it opens, so going over the rows never waits for one. */
function warmPictures() {
  if (flow.matches || warmed) return;
  warmed = true;
  for (const project of shownProjects) new Image().src = root + (project.small || project.picture).src;
}

// --- screens ---

/** Swap the homepage for the list, starting from the project whose page you were just on. */
function open() {
  if (opened) return;
  opened = true;
  leftAt = scrollY;
  warmPictures();
  if (!selected) select(shownProjects.find((project) => project === projectAt(document.referrer)) || shownProjects[0]);
  home.classList.add("away");
  home.inert = true;
  list.classList.add("shown");
  list.inert = false;
  allProjects.setAttribute("aria-expanded", "true");
  rows.scrollTop = 0;
  if (flow.matches) scrollTo(0, 0);
  // the list as a whole, so the keyboard carries on from here without a box around the first row
  list.focus({ preventScroll: true });
}

/** Swap the list back for the homepage, where you left it. */
function close() {
  if (!opened) return;
  opened = false;
  list.classList.remove("shown");
  list.inert = true;
  home.classList.remove("away");
  home.inert = false;
  allProjects.setAttribute("aria-expanded", "false");
  if (flow.matches) scrollTo(0, leftAt);
  if (list.contains(document.activeElement) || document.activeElement === document.body) allProjects.focus({ preventScroll: true });
}

/** Open the list and give it a place in the history, so going back closes it. */
function openWithHistory() {
  if (opened) return;
  history.pushState({ list: true }, "", "#projects");
  open();
}

/** Close the list the way it was opened. */
function closeWithHistory() {
  if (!opened) return;
  if (history.state && history.state.list) {
    history.back();
    return;
  }
  history.replaceState(null, "", location.pathname + location.search);
  close();
}

/** Open the list from a link, or close it if it's open. */
function toggleList(event) {
  event.preventDefault();
  if (opened) closeWithHistory();
  else openWithHistory();
}

/** Go one row up or down the list, starting from the one the preview shows. */
function step(change) {
  const order = shownProjects.map((project) => project.row);
  const position = order.indexOf(document.activeElement);
  const next = position < 0 ? order.indexOf(selected.row) : position + change;
  order[Math.max(0, Math.min(order.length - 1, next))].focus();
}

// --- now ---

/** Change what I'm doing right now, softly, now and then, unless the visitor turned motion off. */
function cycle() {
  setTimeout(async () => {
    if (!opened && !document.hidden && !stillness.matches) await nextDoing();
    cycle();
  }, DOING_HOLD);
}

/** Lift the current doing away and bring the next one up in its place. */
async function nextDoing() {
  doingIndex = (doingIndex + 1) % doings.length;
  const leaving = doing.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 320, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" });
  await leaving.finished;
  doing.textContent = doings[doingIndex];
  const arriving = doing.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 560, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
  leaving.cancel();
  await arriving.finished;
}

// --- first visit ---

/** Return whether the site has just been opened, and remember it for the rest of the visit. */
function justOpened() {
  try {
    const first = !sessionStorage.getItem("seen") && !projectAt(document.referrer);
    sessionStorage.setItem("seen", "yes");
    return first;
  } catch {
    return false;
  }
}

// --- start ---

// a project travels to its own page, and back, from its card or from the list
piecesOf = (project) => {
  const holder = opened ? (flow.matches ? project.row : project === selected && preview) : project.shownOn;
  return { title: holder?.querySelector?.(".title"), picture: holder?.querySelector?.(".thumbnail") };
};

allProjects.addEventListener("click", toggleList);
allProjects.addEventListener("pointerenter", warmPictures);
allProjects.setAttribute("aria-expanded", "false");
allProjects.setAttribute("aria-controls", "list");

nameLink.addEventListener("click", (event) => {
  event.preventDefault();
  if (opened) closeWithHistory();
  else scrollTo({ top: 0, behavior: stillness.matches ? "auto" : "smooth" });
});

// the preview gets no pictures while the window is narrow, so it catches up when the window grows
flow.addEventListener("change", () => {
  if (selected && !flow.matches) swapImage(selected);
});

addEventListener("popstate", () => {
  if (location.hash === "#projects") open();
  else close();
});

addEventListener("keydown", (event) => {
  if (!opened) return;
  if (event.key === "Escape") closeWithHistory();
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  step(event.key === "ArrowDown" ? 1 : -1);
  event.preventDefault();
});

const first = justOpened() && location.hash !== "#projects";
if (first) {
  document.documentElement.classList.add("first");
  setTimeout(() => document.documentElement.classList.remove("first"), ARRIVED_AFTER);
}

renderCards();
renderRows();
renderPreviewLinks();
hidePrivateRepos();
if (location.hash === "#projects") open();
cycle();
// wall.js comes after the first paint, so it's waited for here
addEventListener("DOMContentLoaded", () => startWall(first));
