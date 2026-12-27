// every project, in the order of the list.
// name: the real name, written once in the page text. display: the same name with Cakra's special letters (change both together).
// card: the text on a homepage card, and on a phone's list. text: the text in "All my projects" on a computer.
// tags: what the project is at a glance, on its own page. Two to four fields, the broadest first; what it's made with goes under "Built with".
// stack: what it's made with, the languages first (websites always as HTML, CSS, JavaScript), for "All my projects".
// picture: the picture on top of the project's own page. The homepage, the list and the page before it show the same one, so it loads once and can move from page to page.
// ground: the colour behind that picture, where it isn't the page's own, so it carries on around it when the frame has another shape.
// phone: the closer cut of it that phones get on the project's page. small: a version with bigger labels, for the places where the picture is small.
// public: whether visitors can open the repo. While it's false, no page shows its GitHub link; true puts the link on the project's page, at the top and at the end, and in the list.
// hidden: true keeps a project in the code but off the site, and out of the count in the top bar.
// italian: what changes on the Italian pages, which are under it/. Everything it doesn't have stays the same there. Change the texts in both languages together.
// song: what was on repeat while coding it, for the end of its page; without one the page shows nothing. title and artist as Spotify writes them, link from its Share > Copy link to song without the ?si= part, lang when the words aren't English, so the letters and the screen reader's voice are right, and cover, the album's picture, whole and square. Delete the cover part (and its file) and the card shows a drawn record instead.
const projects = [
  {
    name: "Spriter Helper",
    display: "SpRiTer helper",
    card: "Web tools for people who draw sprites for Pokémon Infinite Fusion.",
    text: "Web tools for people who draw sprites for Pokémon Infinite Fusion, a fan game where any two Pokémon can be fused. They show which fusions nobody has drawn yet and which colours other spriters have used.",
    tags: ["Web development", "Automation"],
    stack: ["HTML", "CSS", "JavaScript"],
    site: "https://tullio-official.github.io/pif-spriter-helper/",
    repo: "https://github.com/tullio-official/pif-spriter-helper",
    public: true,
    picture: { src: "spriter-helper/unsprited-finder.webp", width: 1920, height: 1184 },
    phone: { src: "spriter-helper/tool-in-use-still.webp", width: 1088, height: 1360 },
    alt: "Spriter Helper’s Unsprited Finder: a grid of fusions nobody has drawn yet",
    home: true,
    page: "spriter-helper/",
    song: { title: "Pop Off Pop Off", artist: "KiiiKiii", link: "https://open.spotify.com/track/3iHzvU39BS03PD0zpNa19b", cover: "spriter-helper/cover.webp" },
    italian: {
      card: "Web tools per chi disegna sprite per Pokémon Infinite Fusion.",
      text: "Web tools per chi disegna sprite per Pokémon Infinite Fusion, un fan game in cui si possono fondere due Pokémon qualsiasi. Mostrano quali fusioni non ha ancora disegnato nessuno e quali colori hanno usato gli altri\u00a0spriter.",
      tags: ["Sviluppo web", "Automazione"],
      alt: "Unsprited Finder di Spriter Helper: una griglia di fusioni che non ha ancora disegnato nessuno",
    },
  },
  {
    name: "This portfolio",
    display: "this portfolio",
    card: "A modern and simple portfolio website with a page for each project and a background made of its own code.",
    text: "A modern and simple portfolio website with a page for each project and a background made of its own code.",
    tags: ["Web design", "Web development"],
    stack: ["HTML", "CSS", "JavaScript"],
    repo: "https://github.com/tullio-official/portfolio",
    public: true,
    picture: { src: "this-portfolio/homepage.webp", width: 1920, height: 1200 },
    phone: { src: "this-portfolio/homepage-phone.webp", width: 1290, height: 1350 },
    alt: "This site’s homepage, with its code wall behind the projects",
    home: true,
    page: "this-portfolio/",
    song: { title: "체포하겠어", artist: "ILLIT", lang: "ko", link: "https://open.spotify.com/track/30T1Q5lsYzCEKzifUWwFWM", cover: "this-portfolio/cover.webp" },
    italian: {
      name: "Questo portfolio",
      display: "questo portfolio",
      card: "Un sito portfolio moderno e semplice, con una pagina per ogni progetto e uno sfondo fatto con il suo stesso codice.",
      text: "Un sito portfolio moderno e semplice, con una pagina per ogni progetto e uno sfondo fatto con il suo stesso codice.",
      tags: ["Web design", "Sviluppo web"],
      picture: { src: "it/this-portfolio/homepage.webp", width: 1920, height: 1200 },
      phone: { src: "it/this-portfolio/homepage-phone.webp", width: 1290, height: 1350 },
      alt: "La homepage di questo sito, con il muro di codice dietro ai progetti",
    },
  },
  {
    name: "osmi workplace clusters",
    display: "osmi workplace clusters",
    card: "A study for HR teams. It clusters 1,146 tech employees into groups by their answers to a mental health survey.",
    text: "A study for HR teams. It clusters 1,146 tech employees into groups by their answers to a mental health survey. The place to start is the largest group: people who have a condition and don’t feel safe talking about it at work.",
    tags: ["AI", "Machine learning", "Unsupervised learning", "Clustering"],
    stack: ["Python", "pandas", "scikit-learn"],
    repo: "https://github.com/tullio-official/osmi-workplace-clusters",
    public: true,
    picture: { src: "osmi-workplace-clusters/groups.svg", width: 1920, height: 1280 },
    phone: { src: "osmi-workplace-clusters/groups-phone.svg", width: 1080, height: 1350 },
    small: { src: "osmi-workplace-clusters/groups-card.svg", width: 1440, height: 960 },
    alt: "Dot chart of tech employees in four coloured groups that touch",
    home: true,
    page: "osmi-workplace-clusters/",
    song: { title: "Know My Name", artist: "True Damage, League of Legends, Sofía Reyes, VIC MENSA, Coco Jones, SOYEON, i-dle", link: "https://open.spotify.com/track/3s2YCL5LHLzXWbw7ezQru3", cover: "osmi-workplace-clusters/cover.webp" },
    italian: {
      card: "Uno studio per i team HR. Divide in gruppi 1.146 dipendenti del settore tech in base alle loro risposte a un sondaggio sulla salute mentale.",
      text: "Uno studio per i team HR. Divide in gruppi 1.146 dipendenti del settore tech in base alle loro risposte a un sondaggio sulla salute mentale. Si parte dal gruppo più grande: chi ha un disturbo mentale e non si sente al sicuro a parlarne al lavoro.",
      tags: ["IA", "Machine learning", "Unsupervised learning", "Clustering"],
      picture: { src: "it/osmi-workplace-clusters/groups.svg", width: 1920, height: 1280 },
      phone: { src: "it/osmi-workplace-clusters/groups-phone.svg", width: 1080, height: 1350 },
      small: { src: "it/osmi-workplace-clusters/groups-card.svg", width: 1440, height: 960 },
      alt: "Grafico a punti di dipendenti del settore tech in quattro gruppi colorati che si toccano",
    },
  },
  {
    name: "fashion-mnist",
    display: "fashioN-mNist",
    card: "Two computer vision models that sort photos of clothes into categories, compared for online shops.",
    text: "Two computer vision models that sort photos of clothes into categories, compared for online shops.",
    tags: ["AI", "Machine learning", "Computer vision"],
    stack: ["Python", "Keras", "scikit-learn"],
    repo: "https://github.com/tullio-official/fashion-mnist",
    public: true,
    picture: { src: "fashion-mnist/misclassified-shirts.webp", width: 1920, height: 900 },
    phone: { src: "fashion-mnist/misclassified-shirts-phone.webp", width: 1080, height: 564 },
    alt: "10 small photos of shirts and what the network predicted for them",
    page: "fashion-mnist/",
    song: { title: "Une seule vie", artist: "Angèle", lang: "fr", link: "https://open.spotify.com/track/3m1TLSxcCwT2CfIqKfQWuG", cover: "fashion-mnist/cover.webp" },
    italian: {
      card: "Due modelli di computer vision che dividono foto di vestiti in categorie, messi a confronto per i negozi online.",
      text: "Due modelli di computer vision che dividono foto di vestiti in categorie, messi a confronto per i negozi online.",
      tags: ["IA", "Machine learning", "Computer vision"],
      alt: "10 piccole foto di camicie e cosa ha previsto la rete",
    },
  },
  {
    name: "spam detection",
    display: "spam detectioN",
    card: "A machine learning model that tells spam text messages from normal ones.",
    text: "A machine learning model that tells spam text messages from normal ones.",
    tags: ["AI", "Machine learning", "Natural language processing"],
    stack: ["Python", "spaCy", "scikit-learn"],
    repo: "https://github.com/tullio-official/spam-detection",
    public: true,
    picture: { src: "spam-detection/run.webp", width: 1920, height: 1280 },
    ground: "var(--terminal)",
    phone: { src: "spam-detection/run-phone.webp", width: 1080, height: 1528 },
    alt: "The end of a run of spam detection in the terminal: the scores of its two models, then two messages it labelled",
    page: "spam-detection/",
    song: { title: "Lost in Proof", artist: "HEART OF WOMAN", link: "https://open.spotify.com/track/0NUab1Hd5VSFickV3HOy9M", cover: "spam-detection/cover.webp" },
    italian: {
      card: "Un modello di machine learning che distingue gli SMS di spam da quelli normali.",
      text: "Un modello di machine learning che distingue gli SMS di spam da quelli normali.",
      tags: ["IA", "Machine learning", "Natural language processing"],
      alt: "La fine di un’esecuzione di spam detection nel terminale: i punteggi dei due modelli, poi due messaggi che ha etichettato",
    },
  },
  {
    name: "totemik",
    display: "TOTeMik",
    card: "A CLI habit tracker. Each habit category has an animal totem that gains levels as its habits get done.",
    text: "A CLI habit tracker with daily and weekly habits. It counts streaks, and five animal totems gain levels when their habits are completed and lose points when they go undone for too long.",
    tags: ["Command-line app", "Object-oriented programming"],
    stack: ["Python", "SQLite", "pytest"],
    repo: "https://github.com/tullio-official/totemik",
    public: true,
    picture: { src: "totemik/totems.webp", width: 1920, height: 1280 },
    ground: "var(--terminal)",
    phone: { src: "totemik/totems-phone.webp", width: 1080, height: 352 },
    alt: "totemik’s menu in the terminal, then its five totems with their levels and progress bars",
    page: "totemik/",
    song: { title: "mosi mosi?", artist: "楽音", lang: "ja", link: "https://open.spotify.com/track/76oCvJj6LRoed2754GybpH", cover: "totemik/cover.webp" },
    italian: {
      card: "Un habit tracker CLI. Ogni categoria di abitudini ha un totem di un animale che sale di livello quando le abitudini vengono completate.",
      text: "Un habit tracker CLI, con abitudini giornaliere e settimanali. Conta i giorni e le settimane di fila, e ha cinque totem di animali che salgono di livello quando le loro abitudini vengono completate e perdono punti quando vengono trascurate troppo a lungo.",
      tags: ["App CLI", "Programmazione a oggetti"],
      alt: "Il menu di totemik nel terminale, poi i suoi cinque totem con i livelli e le barre dei progressi",
    },
  },
  {
    name: "Ludenda",
    display: "LudeNda",
    card: "A web tool that suggests new games to play, based on your Steam activity.",
    text: "A web tool that suggests new games to play, based on your Steam activity.",
    stack: ["Python", "FastAPI", "Steam Web API"],
    public: false,
    picture: { src: "thumbnails/ludenda.webp", width: 1440, height: 960 },
    alt: "Ludenda’s start page, asking for a Steam profile link",
    wip: true,
    // back once it has a page
    hidden: true,
  },
];

// the projects visitors see; the count in the top bar is how many there are
const shownProjects = projects.filter((project) => !project.hidden);

/** Return a project's outside links that visitors can open: the live site, and GitHub once the repo is public. */
function linksOf(project) {
  const links = [];
  if (project.site) links.push(["Site", project.site]);
  if (project.repo && project.public) links.push(["GitHub", project.repo]);
  return links;
}
