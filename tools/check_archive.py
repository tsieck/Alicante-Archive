"""Offline checks for local links, article data, and generated editions."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from xml.etree import ElementTree

from generate_highlights import HIGHLIGHTS, ROOT, load_articles, page
from site_shell import BASE_URL, REDIRECTS, public_url


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.links = []
        self.views = set()
        self.notes = set()
        self.headings = 0
        self.footers = 0
        self.canonical = []
        self.preview = {}
        self.feed(path.read_text(encoding="utf-8"))
        self.close()
        assert self.footers == 1, f"{path} has {self.footers} site footers"
        assert self.headings == 1, f"{path} has {self.headings} page titles"

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical.append(attrs["href"])
        if tag == "meta" and attrs.get("property", "").startswith("og:"):
            self.preview[attrs["property"]] = attrs["content"]
        if tag == "footer" and attrs.get("class") == "site-footer":
            self.footers += 1
        if tag == "h1":
            self.headings += 1
        if tag == "button" and "data-view" in attrs:
            self.views.add(attrs["data-view"])
        if "data-note" in attrs:
            self.notes.add(attrs["data-note"])
        if "id" in attrs:
            assert attrs["id"] not in self.ids, f"{self.path} repeats {attrs['id']}"
            self.ids.add(attrs["id"])
        for attr in ("href", "src"):
            if attr in attrs:
                self.links.append(urlsplit(attrs[attr]))
        if tag == "img":
            assert "alt" in attrs, f"Missing alt text in {self.path}"


def check_reconstruction(documents):
    model = documents[ROOT / "reconstruction.html"]
    chapter = documents[ROOT / "buffehr.html"]
    assert any(u.path == "reconstruction.html" and parse_qs(u.query).get("view") == ["mine"]
               for u in chapter.links), "Buffehr chapter needs a link to the 1897 mine"
    assert {"jacob", "george", "campbird", "minturn", "sheet-view"} <= chapter.ids, "Missing family records"
    assert "john-reed" in model.ids and "mine-toggle" in model.ids, "Missing 1897 evidence or switch"
    postal = documents[ROOT / "post-office.html"]
    assert {"records", "move-records", "postal-reader", "climax", "wortman", "robinson", "postmarks"} <= postal.ids
    assert {"postal-records", "postal-closure", "postmark-sources"} <= documents[ROOT / "sources.html"].ids
    for year in (1898, 1911, 1965):
        for name, signature in ((f"order-{year}.png", b"\x89PNG"), (f"bulletin-{year}.webp", b"WEBP")):
            file = ROOT / "assets" / "postal" / name
            with file.open("rb") as image:
                assert signature in image.read(12), file.name
            assert any(u.path == file.relative_to(ROOT).as_posix() for u in postal.links), file.name
    assert "postal-study" in model.ids, "Missing map evidence in the town"
    for name in ("alicante-1881", "alicante-map-1881", "climax-1887", "climax-map-1887"):
        file = ROOT / "assets" / "postal" / f"{name}.jpg"
        assert file.read_bytes()[:3] == b"\xff\xd8\xff", file.name
        assert any(u.path == file.relative_to(ROOT).as_posix() for u in postal.links), file.name
    assert (ROOT / "assets/postal/postal-records.pdf").read_bytes().startswith(b"%PDF-")
    town = {"overlook", "buildings", "shed", "grades", "bend", "post", "loop"}
    mine = {"mine", "cabin", "shaft", "boarding", "bunk", "plan"}
    expected = town | mine | {"ride"}
    assert expected <= model.views, f"Missing viewpoints {expected - model.views}"
    assert expected <= model.notes, f"Missing viewpoint notes {expected - model.notes}"
    # Only the Jackson-era scenes have a winter version.
    for prefix, views in (("", town | mine | {"jackson"}), ("winter-", town | {"jackson"})):
        for name in views:
            still = ROOT / "assets" / "model" / f"{prefix}{name}.webp"
            assert still.read_bytes()[8:12] == b"WEBP", f"Invalid fallback image {still.name}"


def main():
    articles = load_articles()
    by_id = {item["id"]: item for item in articles}
    assert len(by_id) == len(articles), "Repeated newspaper ID"
    data = (ROOT / "assets/readings.js").read_text(encoding="utf-8")
    editions = json.loads(data.split(" = ", 1)[1].rstrip(";\n"))
    assert editions.keys() == by_id.keys(), "Source and reading IDs differ"
    for key, article in by_id.items():
        assert re.fullmatch(r"[A-Za-z0-9.-]+", key), key
        assert article["url"].endswith("&d=" + key), key
        assert article["rawOcr"] and article["cleanText"], key
        reading = article["reading"]
        assert reading["text"].strip() and isinstance(reading["excerpt"], bool), key

    paths = [*ROOT.glob("*.html"), *ROOT.glob("articles/*.html")]
    for redirect in REDIRECTS:
        text = (ROOT / redirect).read_text(encoding="utf-8")
        assert 'name="robots" content="noindex"' in text and 'location.replace(' in text
        assert '<main' not in text, f"{redirect} should only forward old bookmarks"
    paths = [path for path in paths if path.name not in REDIRECTS]
    documents = {path: Document(path) for path in paths}
    locations = [node.text for node in ElementTree.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc")]
    assert sorted(locations) == sorted(public_url(path.relative_to(ROOT).as_posix())
                                       for path in paths if path.name != "404.html"), "Regenerate sitemap"
    check_reconstruction(documents)
    for path, doc in documents.items():
        address = public_url(path.relative_to(ROOT).as_posix())
        assert doc.canonical == [address] and doc.preview["og:url"] == address, path
        assert doc.preview["og:title"] and doc.preview["og:description"], path
        image = doc.preview["og:image"]
        assert image.startswith(BASE_URL) and (ROOT / image.removeprefix(BASE_URL)).is_file(), path
        for url in doc.links:
            if url.scheme or url.netloc:
                continue
            target = (path.parent / url.path).resolve() if url.path else path
            assert target.name not in REDIRECTS, f"{path.name} uses the retired URL {url.path}"
            assert target.is_file(), f"{path.name} links to missing {url.path}"
            if url.fragment.startswith("id=") and target == ROOT / "library.html":
                assert url.fragment[3:] in by_id, url.fragment
            elif url.fragment:
                assert url.fragment in documents[target].ids, f"{path.name} links to missing {url.fragment}"

    manifest = (ROOT / "assets/highlights.js").read_text(encoding="utf-8")
    highlights = json.loads(manifest.split(" = ", 1)[1].rstrip(";\n"))
    assert len(highlights) == len(HIGHLIGHTS)
    for position, entry in enumerate(highlights):
        source = HIGHLIGHTS[position]
        assert source["id"] == entry["id"] and source["intro"] == entry["intro"]
        path = ROOT / entry["href"]
        assert path.read_text(encoding="utf-8") == page(by_id, position), f"Regenerate {path}"
    count = sum(item["excerpt"] for item in editions.values())
    print(f"Passed {len(documents)} pages, {len(articles)} readings ({count} excerpts), "
          f"{len(highlights)} generated highlights and all local links.")


if __name__ == "__main__":
    main()
