"""Write the site's address into every page, for link previews and search engines.

The address is kept here and nowhere else. Change it, then run: python set-address.py
An empty address takes it out of the pages again.
"""

import re
import sys
from pathlib import Path

ADDRESS = ""  # like "https://example.com"

SITE = Path(__file__).parent / "site"
IMAGE = re.compile(r'<meta property="og:image" content="[^"]*">')
ADDRESS_LINES = re.compile(r'<meta property="og:url" content="[^"]*">\n<link rel="canonical" href="[^"]*">\n')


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
        url = f"{address}/" if folder == "." else f"{address}/{folder}/"
        image = f'<meta property="og:image" content="{url if address else ""}preview.jpg">'
        lines = f'<meta property="og:url" content="{url}">\n<link rel="canonical" href="{url}">\n' if address else ""
        text = ADDRESS_LINES.sub("", text)
        text = IMAGE.sub(lambda _: lines + image, text)
        page.write_bytes(text.encode("utf-8"))
        print(url if address else f"{page.relative_to(SITE)}: no address")


main()
