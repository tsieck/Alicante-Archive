#!/usr/bin/env python3
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARTICLES_JS = ROOT / "assets" / "articles.js"
ARTICLE_DIR = ROOT / "articles"

HIGHLIGHTS = [
    {
        "id": "LDH18810303.2.13",
        "slug": "alicante-mining-district-1881",
        "why": "One of the best early windows into how Alicante was being promoted as a mining district.",
    },
    {
        "id": "LDH18811104.2.26",
        "slug": "scarff-correspondence-1881",
        "why": "Alicante seen through E. N. Scarff's own mining correspondence before the later mystery.",
    },
    {
        "id": "LDH18820916.2.27",
        "slug": "scarff-foul-play-1882",
        "why": "The key Leadville Daily Herald report on the discovery of remains near Alicante.",
    },
    {
        "id": "WRC18820929-01.2.39",
        "slug": "scarff-register-call-1882",
        "why": "A Central City follow-up that adds biographical context and reproduces the Herald account.",
    },
    {
        "id": "CCL18840202-01.2.55",
        "slug": "giant-powder-explosion-1884",
        "why": "A vivid account of the hazards of winter mining work near Alicante.",
    },
    {
        "id": "LDH18840312.2.29",
        "slug": "beautiful-snow-1884",
        "why": "The Leadville version of the snowbound-train story, placing Alicante on a difficult winter rail corridor.",
    },
    {
        "id": "RMD18840314-01.2.111",
        "slug": "tough-on-travelers-1884",
        "why": "A Denver reprint of the same travel ordeal, useful for comparing newspaper retellings.",
    },
    {
        "id": "CCL18840315-01.2.142",
        "slug": "tough-trip-1884",
        "why": "A shorter Carbonate Chronicle version that follows the travelers who walked from Alicante toward Leadville.",
    },
    {
        "id": "RMD18841225-01.2.95",
        "slug": "perilous-walk-1884",
        "why": "A winter survival story from near Alicante to Leadville.",
    },
    {
        "id": "CCL18850228-01.2.26",
        "slug": "mail-by-snowshoe-1885",
        "why": "The clearest article placing Alicante on the snowshoe mail route toward Breckenridge.",
    },
    {
        "id": "CCL18850523-01.2.69",
        "slug": "mining-notes-boom-1885",
        "why": "A broad mining-notes column that describes renewed development and possible boom conditions around Alicante.",
    },
    {
        "id": "CCL18850606-01.2.54",
        "slug": "alicante-mine-ore-1885",
        "why": "A focused update on the Alicante Mine after the 1885 strike.",
    },
    {
        "id": "CCL18850829-01.2.55",
        "slug": "alicante-water-machinery-1885",
        "why": "A compact note connecting the Alicante Mine strike with machinery and water problems.",
    },
    {
        "id": "CCL18850926-01.2.74",
        "slug": "oriole-near-alicante-1885",
        "why": "A useful companion to the Alicante Mine story, showing other nearby claims attracting attention.",
    },
    {
        "id": "CCL18851024-01.2.79",
        "slug": "alicante-mine-shipments-1885",
        "why": "A later 1885 mine update that helps complete the season's arc.",
    },
]


def load_articles():
    raw = ARTICLES_JS.read_text()
    payload = raw.removeprefix("window.ALICANTE_ARTICLES = ").rstrip(";\n")
    return json.loads(payload)


def esc(value):
    value = ascii_text(value)
    return (
        str(value or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def ascii_text(value):
    value = str(value or "")
    replacements = {
        "\u00b7": "-",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
        "\u00a0": " ",
        "\u00a6": " ",
        "\u00ab": '"',
        "\u00bb": '"',
    }
    for bad, good in replacements.items():
        value = value.replace(bad, good)
    value = unicodedata.normalize("NFKD", value)
    return value.encode("ascii", "ignore").decode("ascii")


def paragraphs(value):
    parts = [part.strip() for part in re.split(r"\n{2,}", value or "") if part.strip()]
    return "\n".join(f"            <p>{esc(part)}</p>" for part in parts)


def page(article, highlight):
    title = esc(article["title"])
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{title} | Alicante Archive</title>
    <meta name="description" content="Highlighted Colorado Historic Newspapers article for the Alicante Archive.">
    <link rel="stylesheet" href="../styles.css">
  </head>
  <body>
    <header class="site-header">
      <a class="brand" href="../index.html" aria-label="Alicante home">
        <span class="brand-mark" aria-hidden="true">A</span>
        <span>Alicante Archive</span>
      </a>
      <button class="nav-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
      <nav class="site-nav" aria-label="Primary navigation">
        <a href="../index.html">Home</a>
        <a href="../about.html">About</a>
        <a href="../post-office.html">Post Office</a>
        <a href="../stories.html">Stories</a>
        <a href="../highlights.html">Highlights</a>
        <a href="../map.html">Map</a>
        <a href="../timeline.html">Timeline</a>
        <a href="../indexes.html">Indexes</a>
        <a href="../glossary.html">Glossary</a>
        <a href="../library.html">Library</a>
        <a href="../photos.html">Photos</a>
        <a href="../research.html">Research</a>
        <a href="../sources.html">Sources</a>
      </nav>
    </header>

    <main>
      <section class="page-hero compact">
        <div class="section-inner">
          <p class="eyebrow">Highlighted article</p>
          <h1>{title}</h1>
          <p class="lead">{esc(article["date"])} - {esc(article["newspaper"])}</p>
        </div>
      </section>

      <section class="section-inner article-detail">
        <aside class="sidebar">
          <div class="sidebar-block">
            <span class="fact-label">Why it matters</span>
            <p>{esc(highlight["why"])}</p>
          </div>
          <div class="sidebar-block">
            <span class="fact-label">Reliability</span>
            <p>Newspaper OCR, lightly cleaned. Compare against the CHNC scan for exact wording.</p>
          </div>
          <div class="sidebar-block">
            <span class="fact-label">Topics</span>
            <p>{esc(", ".join(article["topics"]))}</p>
          </div>
          <div class="sidebar-block">
            <a href="{esc(article["url"])}" target="_blank" rel="noreferrer">Open CHNC article</a>
            <a href="{esc(article["issuePdfUrl"])}" target="_blank" rel="noreferrer">Open full issue PDF</a>
          </div>
        </aside>

        <article class="prose">
          <h2>Cleaned reading text</h2>
{paragraphs(article["cleanText"])}
          <details class="raw-detail">
            <summary>Raw OCR from CHNC</summary>
            <div class="article-text raw">
{paragraphs(article["rawOcr"])}
            </div>
          </details>
        </article>
      </section>
    </main>

    <footer class="site-footer">
      <p>Highlighted article from the Alicante Archive.</p>
      <a href="../highlights.html">Back to highlights</a>
    </footer>

    <script src="../script.js"></script>
  </body>
</html>
"""


def main():
    articles = {article["id"]: article for article in load_articles()}
    ARTICLE_DIR.mkdir(exist_ok=True)
    manifest = []

    for highlight in HIGHLIGHTS:
        article = articles.get(highlight["id"])
        if not article:
            raise SystemExit(f"Missing article {highlight['id']}")
        filename = f"{highlight['slug']}.html"
        (ARTICLE_DIR / filename).write_text(page(article, highlight))
        manifest.append({**highlight, "title": article["title"], "date": article["date"], "newspaper": article["newspaper"], "summary": article["summary"], "topics": article["topics"], "href": f"articles/{filename}"})

    (ROOT / "assets" / "highlights.js").write_text("window.ALICANTE_HIGHLIGHTS = " + json.dumps(manifest, indent=2, ensure_ascii=True) + ";\n")
    print(f"Wrote {len(manifest)} detail pages and assets/highlights.js")


if __name__ == "__main__":
    main()
