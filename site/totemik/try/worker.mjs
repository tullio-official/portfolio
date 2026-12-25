// runs totemik's own Python files in the browser, away from the page, so the page never freezes while they work.
// The page sends what the visitor typed; this sends back what the program prints and asks.

const PYODIDE = "./pyodide-314.0.8/";
const FILES = ["__init__", "analytics", "category", "cli", "db", "habit", "seed", "tracker"];
// the two big files and their size in bytes, to show how much has arrived and to notice when one breaks off. Change it with the files
const SIZES = { "pyodide.asm.wasm": 9597892, "python_stdlib.zip": 804331 };
const DOWNLOAD = Object.values(SIZES).reduce((sum, size) => sum + size);

let resume = () => {};
onmessage = ({ data }) => resume(data);

/** Wait for the page's next message. */
const message = () => new Promise((resolve) => (resume = resolve));

/** Say that totemik can't start. */
function fail(error) {
  console.error(error);
  postMessage({ type: "failed" });
}

/** Tell the page how much of the download has arrived, or that it broke off: Pyodide itself would wait forever. */
function countDownload() {
  const download = self.fetch;
  let arrived = 0;
  const count = async ({ body, url }) => {
    const size = SIZES[url.split("/").pop()];
    if (!size) return;
    const reader = body.getReader();
    let length = 0;
    for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
      length += piece.value.length;
      arrived += piece.value.length;
      postMessage({ type: "loading", share: arrived / DOWNLOAD });
    }
    if (length !== size) throw new Error(`${url} broke off after ${length} bytes`);
  };
  self.fetch = async (...request) => {
    try {
      const response = await download(...request);
      if (!response.ok) throw new Error(`${response.status} ${response.url}`);
      count(response.clone()).catch(fail);
      return response;
    } catch (error) {
      fail(error);
      throw error;
    }
  };
}

/** Start Python and put totemik's files where it can import them. */
async function load() {
  countDownload();
  const { loadPyodide } = await import(`${PYODIDE}pyodide.mjs`);
  const [python, ...sources] = await Promise.all([
    loadPyodide({ indexURL: new URL(PYODIDE, import.meta.url).href }),
    ...FILES.map((name) => fetch(new URL(`app/${name}.py`, import.meta.url)).then((file) => file.text())),
  ]);
  python.FS.mkdirTree("/home/pyodide/totemik");
  FILES.forEach((name, index) => python.FS.writeFile(`/home/pyodide/totemik/${name}.py`, sources[index]));

  const decoder = new TextDecoder();
  const write = (bytes) => {
    postMessage({ type: "print", text: decoder.decode(bytes, { stream: true }) });
    return bytes.length;
  };
  python.setStdout({ write });
  python.globals.set("ask", (prompt) => {
    postMessage({ type: "ask", prompt });
    return message();
  });
  return python;
}

// totemik's files stay as they are on GitHub. A browser can't stop and wait for someone to type, so while cli.py is
// loaded, every input() becomes "await ask()", and so does every call to a function that leads to one
const PREPARE = `
import ast, sys, types
import totemik

tree = ast.parse(open("/home/pyodide/totemik/cli.py").read())
functions = {node.name: node for node in tree.body if isinstance(node, ast.FunctionDef)}
waits = {"input"}

def calls(node):
    return {call.func.id for call in ast.walk(node) if isinstance(call, ast.Call) and isinstance(call.func, ast.Name)}

while more := {name for name, node in functions.items() if name not in waits and calls(node) & waits}:
    waits |= more

class Waits(ast.NodeTransformer):
    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Name) and node.func.id in waits:
            return ast.copy_location(ast.Await(node), node)
        return node

    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        if node.name in waits:
            return ast.copy_location(ast.AsyncFunctionDef(**{field: getattr(node, field) for field in node._fields}), node)
        return node

async def wait_for_input(prompt=""):
    sys.stdout.flush()
    return await ask(prompt)

cli = types.ModuleType("totemik.cli")
cli.input = wait_for_input
exec(compile(Waits().visit(tree), "totemik/cli.py", "exec"), cli.__dict__)
`;

/** Run totemik until the visitor exits, then again each time they start it. Its database stays, like on a computer. */
async function run(python) {
  await python.runPythonAsync(PREPARE);
  for (;;) {
    try {
      await python.runPythonAsync("await cli.run()");
    } catch (error) {
      postMessage({ type: "print", text: `\n${error.message}` });
    }
    await python.runPythonAsync("sys.stdout.flush()");
    postMessage({ type: "end" });
    await message();
  }
}

load().then(run).catch(fail);
