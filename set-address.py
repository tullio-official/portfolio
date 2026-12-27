"""Write the site's address into every page, for link previews and search engines.

The address is kept here and nowhere else. Change it, then run: python set-address.py
An empty address takes it out of the pages again.
"""

import re
import sys
from pathlib import Path

ADDRESS = "https://tulliobordone.com"

SITE = Path(__file__).parent / "site"
IMAGE = re.compile(r'<meta property="og:image" content="[^"]*">')
ADDRESS_LINES = re.compile(
    r'<meta property="og:url" content="[^"]*">\n<link rel="canonical" href="[^"]*">\n(?:<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n)*'
)


def main():
    """Update every page that has a preview picture."""
    address = ADDRESS.strip().rstrip("/")
    # the 404 page finds its files from the top of the domain, so the site can't sit in a folder like example.com/portfolio
    if address and not re.fullmatch(r"https://[^/\s]+", address):
        sys.exit(f"The address should be https:// and the domain, nothing after it: {ADDRESS}")
    for page in sorted(SITE.rglob("index.html")):
        text = page.read_bytes().decode("utf-8")
        if not IMAGE.search(text):
            continue
        folder = page.parent.relative_to(SITE).as_posix()
        path = "" if folder == "." else f"{folder}/"
        url = f"{address}/{path}"
        # an Italian page whose picture would look the same as the English one has none of its own
        pictured = path if (page.parent / "preview.jpg").exists() else path.removeprefix("it/")
        image = f'<meta property="og:image" content="{f"{address}/{pictured}" if address else ""}preview.jpg">'
        lines = f'<meta property="og:url" content="{url}">\n<link rel="canonical" href="{url}">\n{languages(address, path)}' if address else ""
        text = ADDRESS_LINES.sub("", text)
        text = IMAGE.sub(lambda _: lines + image, text)
        page.write_bytes(text.encode("utf-8"))
        print(url if address else f"{page.relative_to(SITE)}: no address")


def languages(address, path):
    """Return the lines that tell search engines where a page is in each language, the same on both. English is for everyone else."""
    english = path.removeprefix("it/")
    if not (SITE / english / "index.html").exists() or not (SITE / "it" / english / "index.html").exists():
        return ""
    places = {"en": english, "it": f"it/{english}", "x-default": english}
    return "".join(f'<link rel="alternate" hreflang="{code}" href="{address}/{place}">\n' for code, place in places.items())


main()
