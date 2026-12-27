// the live totemik on its own page: "Try it" puts a terminal in place of the picture and runs the program in it.
// Until then the page only has this file. Python and totemik, 4.5 MB, are downloaded on the click

const LIVE_CAPTION = say(
  "The code from GitHub, running in the browser. Reloading the page brings back the example data",
  "Il codice preso da GitHub, in esecuzione nel browser. Ricaricando la pagina tornano i dati di esempio",
);
const BAR_WIDTH = 20;
// the totems' lines have up to 56 characters. Anything longer than this wraps instead of getting smaller
const WIDEST_LINE = 58;

/** Make an element with its attributes and its text. */
function make(tag, attributes = {}, text = "") {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.textContent = text;
  return element;
}

/** Get the terminal ready to take the place of a figure's picture. */
function prepareTerminal(button, figure, workerUrl) {
  const picture = figure.querySelector("picture");
  const terminal = make("div", { class: "terminal", tabindex: 0, role: "group", "aria-label": say("totemik, running", "totemik, in esecuzione") });
  const output = make("div", { role: "log" });
  const form = make("form", { hidden: "", autocomplete: "off", lang: "en" });
  const question = make("label", { for: "answer" });
  // the placeholder is a space, so the CSS can tell when nothing is typed yet
  const field = make("input", { id: "answer", placeholder: " ", spellcheck: "false", autocapitalize: "off", autocorrect: "off", enterkeyhint: "enter" });
  const touch = matchMedia("(pointer: coarse)");
  let worker = null;
  let block = null;
  let asking = false;

  form.append(question, field);
  terminal.append(output, form);

  const scrollDown = () => (terminal.scrollTop = terminal.scrollHeight);

  /** Show text the program printed. Everything between two questions is one block. */
  function print(text) {
    // totemik itself speaks English on every page
    block ??= output.appendChild(make("div", { lang: "en" }));
    block.append(text);
    keepColumns(block);
    scrollDown();
  }

  /** Give lines that only make sense in one piece, like the totems' bars, letters small enough to fit a phone. */
  function keepColumns(element) {
    const text = element.textContent;
    if (!/^- |\S {2,}\S/m.test(text)) return;
    const longest = Math.max(...text.split("\n").map((line) => line.length));
    element.className = "columns";
    element.style.setProperty("--columns", Math.min(longest, WIDEST_LINE));
  }

  /** Show a question and let the visitor type after it. */
  function ask(prompt) {
    const text = prompt.trimStart();
    if (text !== prompt) print(prompt.slice(0, -text.length));
    question.textContent = text;
    if (touch.matches) offerTaps(text);
    block = null;
    asking = true;
    // the keyboard goes to the terminal only if the visitor is still in it, and on a phone only once they tap
    const here = terminal.contains(document.activeElement);
    form.hidden = false;
    if (here && !touch.matches) field.focus({ preventScroll: true });
    scrollDown();
  }

  /** On a touch screen, let a tap choose from the menu, so most of totemik works without the keyboard. */
  function offerTaps(text) {
    const option = (label, value) => {
      const tap = make("button", { type: "button", class: "option" });
      // the number, or the whole line where there's none, takes the accent while it can be tapped
      const [key] = label.match(/^\d\./) || [label];
      tap.append(make("span", { class: "key" }, key), label.slice(key.length));
      tap.addEventListener("click", () => answer(value));
      return tap;
    };
    if (text.startsWith("Press Enter")) question.replaceChildren(option(text, ""));
    if (!text.startsWith("Choose") || !block) return;
    const lines = block.textContent.match(/.*\n|.+$/g);
    block.replaceChildren(...lines.map((line) => (/^\d\. /.test(line) ? option(line.trim(), line[0]) : line)));
  }

  /** Send an answer to the program and leave it in the terminal after its question. */
  function answer(text) {
    if (!asking) return;
    asking = false;
    const line = make("div", { lang: "en" }, question.textContent);
    line.append(make("span", { class: "typed" }, `${text}\n`));
    output.append(line);
    output.querySelectorAll(".option").forEach((option) => (option.disabled = true));
    question.textContent = "";
    field.value = "";
    worker.postMessage(text);
  }

  /** Draw how much has arrived, the way totemik draws a totem's points. */
  function showLoading(share) {
    const bar = "=".repeat(Math.floor(share * BAR_WIDTH)).padEnd(BAR_WIDTH);
    block ??= output.appendChild(make("div"));
    block.textContent = `${say("Loading", "Caricamento")}  [${bar}]  ${Math.floor(share * 100)}%`;
    keepColumns(block);
  }

  /** Stop asking, and offer one button to go on. */
  function pause(text, label, next) {
    const here = terminal.contains(document.activeElement);
    form.hidden = true;
    if (text) print(text);
    const go = make("button", { type: "button", class: "again" }, label);
    go.addEventListener("click", () => {
      terminal.focus({ preventScroll: true });
      go.remove();
      block = null;
      next();
    });
    output.append(go);
    if (here) go.focus({ preventScroll: true });
    scrollDown();
  }

  /** Download Python and totemik, and start. */
  function load() {
    worker?.terminate();
    output.replaceChildren();
    block = null;
    showLoading(0);
    let ready = false;
    let failed = false;
    const fail = () => {
      if (failed) return;
      failed = true;
      worker.terminate();
      output.replaceChildren();
      block = null;
      pause(`${say("totemik didn’t load.", "totemik non si è caricato.")}\n\n`, say("Try again", "Riprova"), load);
    };
    worker = new Worker(workerUrl, { type: "module" });
    worker.addEventListener("error", fail);
    worker.addEventListener("message", ({ data }) => {
      if (failed) return;
      if (data.type === "loading" && !ready) showLoading(data.share);
      if (data.type === "print") {
        if (!ready) {
          ready = true;
          output.replaceChildren();
          block = null;
        }
        // the menu starts with an empty line, which the top of the terminal doesn't need
        print(output.hasChildNodes() ? data.text : data.text.trimStart());
      }
      if (data.type === "ask") ask(data.prompt);
      if (data.type === "end") pause("\n", say("Start again", "Ricomincia"), () => worker.postMessage(""));
      if (data.type === "failed") fail();
    });
  }

  /** Bring the whole terminal into view. */
  function show() {
    const block = phone.matches ? "start" : figure.offsetHeight < innerHeight ? "nearest" : "end";
    (block === "end" ? terminal : figure).scrollIntoView({ block, behavior: stillness.matches ? "auto" : "smooth" });
    if (asking && !touch.matches) field.focus({ preventScroll: true });
    else terminal.focus({ preventScroll: true });
  }

  function start() {
    if (!worker) {
      picture.replaceWith(terminal);
      figure.querySelector("figcaption").textContent = LIVE_CAPTION;
      load();
    }
    show();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    answer(field.value);
  });
  // these keys do nothing in a field of one line, so here they scroll back through the terminal
  field.addEventListener("keydown", (event) => {
    const pages = { PageUp: -0.8, PageDown: 0.8 }[event.key];
    if (!pages) return;
    event.preventDefault();
    terminal.scrollTop += pages * terminal.clientHeight;
  });
  // a click anywhere in the terminal types, unless it selected some text or pressed a button
  terminal.addEventListener("click", (event) => {
    if (!event.target.closest("button") && !String(getSelection())) field.focus({ preventScroll: true });
  });
  button.addEventListener("click", start);
  picture.addEventListener("click", start);
}

prepareTerminal(document.querySelector("button.try"), document.querySelector(".shot.runs"), new URL("worker.mjs", document.currentScript.src));
