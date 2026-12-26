# Portfolio

A modern and simple portfolio website with a page for each project and a background made of its own code.

![The homepage: my name, two lines on what I do, and three project cards, with faint code behind everything](site/this-portfolio/homepage.webp)

It’s made with HTML, CSS and JavaScript, without a framework or a build step.

## The background

The code in the background is the function that draws it, `buildWall()` in `site/wall.js`. It reacts to the mouse, and near some clickable elements, the letters move and change to become part of the user interface.

![The background in three moments: grey code around the mouse, red code close to “All my projects”, and red letters in a ring around it](site/this-portfolio/code-wall.webp)

Three project pages have a background of their own:

- **Spriter Helper:** names of Pokémon fusions, with sprites I drew turned into letters
- **fashion-mnist:** a sheet of fabric printed with the names of clothes, which moves when the mouse pulls it
- **spam detection:** text messages, where the spam ones turn red near the mouse

## The terminal

totemik is a command-line app written in Python, and it runs on its own page of the site. It uses [Pyodide](https://github.com/pyodide/pyodide), which runs Python in the browser and only loads after a click on “Try it” or on the terminal itself.

## Run

The site only needs a local server, and Python 3 has one:

```bash
git clone https://github.com/tullio-official/portfolio.git
cd portfolio
python -m http.server 8766 --directory site
```

Then open http://localhost:8766. Opening `index.html` directly isn’t enough, because the links between pages need a server.

## Files

| File | What it does |
| --- | --- |
| `site/index.html`, `site/page.js` | The homepage and the list of all projects |
| `site/<project>/`, `site/project.js` | The project pages |
| `site/projects.js` | The names, texts, pictures and links of the projects |
| `site/site.js` | What every page shares, like the top bar and the transitions |
| `site/wall.js` | The background |
| `site/code.css`, `site/project.css` | The styles for the whole site and for the project pages |
| `set-address.py` | Writes the site’s address into every page, for link previews and search engines |

## Credits

- **Fonts:** Cakra, Plus Jakarta Sans and Source Code Pro, all under the SIL Open Font License. The licences are in `site/fonts/`.
- **Pyodide:** Mozilla Public License 2.0.
- Pokémon, the album covers and the Spotify logo belong to their owners.
