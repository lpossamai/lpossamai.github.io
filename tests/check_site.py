"""Check the static page and its local references without network access."""
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.targets = set()
        self.assets = set()
        self.sections = []
        self.navigation = []
        self.in_nav = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            name = attrs["id"]
            if name in self.ids:
                raise ValueError(f"Duplicate id: {name}")
            self.ids.add(name)
        for key in ("aria-labelledby", "aria-controls"):
            self.targets.update(attrs.get(key, "").split())
        if tag == "section":
            self.sections.append(attrs["id"])
        if tag == "nav":
            self.in_nav = True
        if tag == "a" and self.in_nav:
            self.navigation.append(attrs["href"])
        if tag == "img" and "alt" not in attrs:
            raise ValueError(f"Missing alt attribute: {attrs['src']}")
        for key in ("src", "href"):
            url = urlsplit(attrs.get(key, ""))
            if url.scheme or url.netloc:
                continue
            if url.path:
                self.assets.add(Path(url.path.lstrip("/")))
            elif url.fragment:
                self.targets.add(url.fragment)

    def handle_endtag(self, tag):
        if tag == "nav":
            self.in_nav = False


page = Page()
page.feed(Path("index.html").read_text(encoding="utf-8"))
page.close()
if not page.sections or page.navigation != ["#" + name for name in page.sections]:
    raise ValueError("Navigation must link to each section in document order")
if page.targets - page.ids:
    raise ValueError(f"Missing link or ARIA targets: {page.targets - page.ids}")

# Follow the site's relative module imports and CSS font/image URLs.
pending = list(page.assets)
while pending:
    path = pending.pop()
    if not path.is_file():
        raise FileNotFoundError(path)
    if path.suffix == ".svg":
        ElementTree.parse(path)
    elif path.suffix in {".js", ".css"}:
        source = path.read_text(encoding="utf-8")
        pattern = r"""from\s+['"](\.[^'"]+)['"]""" if path.suffix == ".js" else r"""url\(['"]?([^'")]+)"""
        for ref in re.findall(pattern, source):
            if urlsplit(ref).scheme or ref.startswith("#"):
                continue
            asset = path.parent / ref
            if asset not in page.assets:
                page.assets.add(asset)
                pending.append(asset)

print(f"Verified {len(page.sections)} sections, {len(page.assets)} local files and all internal targets")
