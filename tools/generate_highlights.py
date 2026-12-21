#!/usr/bin/env python3
import json
import re
from html import escape
from pathlib import Path

from site_shell import footer, head_links, header, ANALYTICS_SNIPPET, write_sitemap

ROOT = Path(__file__).resolve().parents[1]
ARTICLES_JS = ROOT / "assets" / "articles.js"
READINGS_JS = ROOT / "assets" / "readings.js"
ARTICLE_DIR = ROOT / "articles"

HIGHLIGHTS = [
    {
        "id": "LDH18810303.2.13",
        "slug": "alicante-mining-district-1881",
        "why": "One of the best early windows into how Alicante was being promoted as a mining district.",
        "intro": "A prospector makes the case for a new town. Among the first people he hopes to recruit is a shopkeeper willing to double as postmaster.",
    },
    {
        "id": "LDH18811104.2.26",
        "slug": "scarff-correspondence-1881",
        "why": "Alicante seen through E. N. Scarff's own mining correspondence before the later mystery.",
        "intro": "E. N. Scarff traces a proposed rail line past his camp and introduces readers to Alicante’s postmaster, a mechanic and father of five.",
    },
    {
        "id": "LDH18820916.2.27",
        "slug": "scarff-foul-play-1882",
        "why": "The key Leadville Daily Herald report on the discovery of remains near Alicante.",
        "intro": "The Herald retraces a missing correspondent’s last visit to the Alicante post office. Scarff’s initials vary in this report. The Register-Call later names him as E. N. Scarff.",
    },
    {
        "id": "WRC18820929-01.2.39",
        "slug": "scarff-register-call-1882",
        "why": "A Central City follow-up that adds biographical context and reproduces the Herald account.",
        "intro": "The coroner’s inquest found that E. N. Scarff fell into a shaft by accident. The Register-Call remembers its former contributor and questions the verdict.",
    },
    {
        "id": "CCL18840202-01.2.55",
        "slug": "giant-powder-explosion-1884",
        "why": "A vivid account of the hazards of winter mining work near Alicante.",
        "intro": "A fellow miner describes the explosion that killed Allen L. Johnson as he tried to thaw frozen blasting powder in a cabin near Alicante.",
    },
    {
        "id": "LDH18840312.2.29",
        "slug": "beautiful-snow-1884",
        "why": "The Leadville version of the snowbound-train story, placing Alicante on a difficult winter rail corridor.",
        "intro": "Seven locomotives reached Alicante at five in the morning and could go no farther. Among the stranded passengers was a couple on their way to be married.",
    },
    {
        "id": "RMD18840314-01.2.111",
        "slug": "tough-on-travelers-1884",
        "why": "A Denver reprint of the same travel ordeal, useful for comparing newspaper retellings.",
        "intro": "Denver readers learned of passengers who tried to walk to Leadville. Three miles into the snow, the group turned back to Alicante.",
    },
    {
        "id": "CCL18840315-01.2.142",
        "slug": "tough-trip-1884",
        "why": "A shorter Carbonate Chronicle version that follows the travelers who walked from Alicante toward Leadville.",
        "intro": "After two nights in the stranded train, Mr. Harper and his bride-to-be set out for Leadville on foot. The Chronicle follows two couples who made the crossing.",
    },
    {
        "id": "RMD18841225-01.2.95",
        "slug": "perilous-walk-1884",
        "why": "A winter survival story from near Alicante to Leadville.",
        "intro": "Samuel McElhaney thought the walk from near Alicante would keep him warm. Wearing thin shoes and light socks, he found himself in drifts up to his neck.",
    },
    {
        "id": "CCL18850228-01.2.26",
        "slug": "mail-by-snowshoe-1885",
        "why": "The clearest article placing Alicante on the snowshoe mail route toward Breckenridge.",
        "intro": "That morning’s mail for Breckenridge would travel by snowshoe. Alicante was the first stop on the list, followed by Robinson and Kokomo.",
    },
    {
        "id": "CCL18850523-01.2.69",
        "slug": "mining-notes-boom-1885",
        "why": "A broad mining-notes column that describes renewed development and possible boom conditions around Alicante.",
        "intro": "A report of a four-foot vein of galena at the Alicante Mine brought fresh hopes of a boom. Nearby claim owners went back to work on their tunnels.",
    },
    {
        "id": "CCL18850606-01.2.54",
        "slug": "alicante-mine-ore-1885",
        "why": "A focused update on the Alicante Mine after the 1885 strike.",
        "intro": "Two weeks after reporting the strike, the Chronicle says the Alicante Mine was already sending ore to the smelter.",
    },
    {
        "id": "CCL18850829-01.2.55",
        "slug": "alicante-water-machinery-1885",
        "why": "A compact note connecting the Alicante Mine strike with machinery and water problems.",
        "intro": "Water halted work at the Alicante Mine. The operator was preparing to install machinery so the crew could keep digging.",
    },
    {
        "id": "CCL18850926-01.2.74",
        "slug": "oriole-near-alicante-1885",
        "why": "A useful companion to the Alicante Mine story, showing other nearby claims attracting attention.",
        "intro": "A new strike near Alicante exposed galena at the Oriole. The owners planned to send a test shipment to the mill the following week.",
    },
    {
        "id": "CCL18851024-01.2.79",
        "slug": "alicante-mine-shipments-1885",
        "why": "A later 1885 mine update that helps complete the season's arc.",
        "intro": "Water cost one group of miners their lease. By October a new operator had installed a steam concentrator and was shipping concentrates daily.",
    },
]


def load_articles():
    raw = ARTICLES_JS.read_text()
    payload = raw.removeprefix("window.ALICANTE_ARTICLES = ").rstrip(";\n")
    articles = json.loads(payload)
    raw = READINGS_JS.read_text(encoding="utf-8")
    readings = json.loads(raw.removeprefix("window.ALICANTE_READINGS = ").rstrip(";\n"))
    for article in articles:
        article["reading"] = readings.get(article["id"])
    return articles


def headline(article):
    # Subheadings appear in the restored reading. Keep the masthead short.
    title = (article["reading"] or {}).get("title") or article["title"]
    main = title.rstrip(",.").partition(". ")[0]
    if main.isupper():
        main = main.title().replace(" On ", " on ").replace(" By ", " by ")
    return main


def reader(article):
    reading = article["reading"]
    outputs = []
    if reading:
        edition = "Restored excerpt" if reading["excerpt"] else "Restored text"
        body = "\n".join(
            f"                <p>{escape(paragraph)}</p>"
            for paragraph in reading["text"].split("\n\n")
        )
        outputs.append(("restored", "Restored", f"""            <div class="clipping-restored">
              <p class="edition-note">{edition} · <a href="../sources.html#reading-notes">How to read the brackets</a></p>
              <div class="clipping-copy">
{body}
              </div>
            </div>"""))
    outputs.extend([
        ("clean", "Clean OCR", f"""            <div class="clipping-copy clipping-clean">
{reading_text(article["cleanText"])}
            </div>"""),
        ("raw", "Raw OCR", f'            <pre class="clipping-raw">{escape(article["rawOcr"])}</pre>'),
    ])
    controls = []
    for i, (key, label, _) in enumerate(outputs):
        checked = " checked" if i == 0 else ""
        controls.append(f'            <input type="radio" name="version" id="{key}"{checked}>')
        controls.append(f'            <label for="{key}">{label}</label>')
    return "\n".join(controls + [markup for _, _, markup in outputs])


def reading_text(text):
    # The import collapses most paragraph breaks. Add breathing room at likely
    # sentence endings without changing words, punctuation or the raw OCR.
    paragraphs = []
    for block in text.split("\n\n"):
        start = 0
        for match in re.finditer(r"(?<=[a-z][a-z][.!?]) (?=[A-Z])", block):
            if len(block) - match.end() < 200:
                break
            if match.start() - start >= 420:
                paragraphs.append(block[start:match.start()])
                start = match.end()
        paragraphs.append(block[start:])
    return "\n".join(f"              <p>{escape(p)}</p>" for p in paragraphs)


def adjacent_link(articles, position, direction):
    previous = direction == "prev"
    neighbor = position + (-1 if previous else 1)
    label = "← Previous" if previous else "Next →"
    if 0 <= neighbor < len(HIGHLIGHTS):
        entry = HIGHLIGHTS[neighbor]
        article = articles[entry["id"]]
        title = headline(article)
        url = f'{entry["slug"]}.html'
        date = f'\n          <small>{escape(article["date"])}</small>'
    else:
        title = "All highlights"
        url = "../highlights.html"
        date = ""
        label = "← Back to" if previous else "Return to →"
    return f"""        <a href="{escape(url)}">
          <span>{label}</span>
          <strong>{escape(title)}</strong>{date}
        </a>"""


def related_links(slug):
    if slug == "alicante-mining-district-1881":
        links = [
            ("library.html#id=LDH18810304.2.23", "Continue with Part II, March 4"),
            ("library.html#id=LWH18810305-01.2.34", "Read the weekly reprint"),
        ]
    elif slug in ("beautiful-snow-1884", "tough-on-travelers-1884", "tough-trip-1884"):
        links = [("stories.html#snowbound", "Compare the three reports")]
    elif slug.startswith("scarff-"):
        links = [("stories.html#scarff", "Follow the Scarff case")]
    elif slug == "mail-by-snowshoe-1885":
        links = [("post-office.html", "Explore the post office")]
    elif slug == "giant-powder-explosion-1884":
        links = [("library.html#id=LDH18840126.2.9", "Read the January 26 report")]
    else:
        links = [("indexes.html", "Look up people and mines")]
    return "\n".join(f'            <a href="../{url}">{label}</a>' for url, label in links)


def page(articles, position):
    highlight = HIGHLIGHTS[position]
    article = articles[highlight["id"]]
    title = headline(article)
    paper = escape(article["newspaper"])
    date = escape(article["date"])
    page_title = f"{escape(title)} · {paper}, {date} | Alicante Archive"
    description = escape(highlight["why"])
    path = f'articles/{highlight["slug"]}.html'
    issue = escape(article["issueDetail"])
    mobile_issue = f'\n            <span>{issue}</span>' if issue else ""
    pdf = ""
    if article.get("issuePdfUrl"):
        size = f' ({escape(article["issuePdfSize"])})' if article.get("issuePdfSize") else ""
        pdf = f'<a href="{escape(article["issuePdfUrl"])}" target="_blank" rel="noreferrer">Full issue PDF{size}</a>'

    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{page_title}</title>
    <meta name="description" content="{description}">
{head_links("articles", page_title, description, path)}
    <link rel="stylesheet" href="../article.css">
  </head>
  <body>
{header("articles")}

    <main id="main" class="section-inner clipping">
      <div class="clipping-index">
        <a href="../highlights.html">← All highlights</a>
        <span>Highlight {position + 1:02d} of {len(HIGHLIGHTS):02d}</span>
      </div>

      <article>
        <header class="clipping-head">
          <p class="clipping-publication">
            <cite>{paper}</cite>
            <time datetime="{escape(article["dateIso"])}">{date}</time>{mobile_issue}
          </p>
          <h1>{escape(title)}</h1>
          <p class="clipping-intro">{escape(highlight["intro"])}</p>
        </header>

        <div class="clipping-columns">
          <aside class="clipping-source" aria-label="Original issue">
            <h2>Original issue</h2>
            <p><cite>{paper}</cite><br>{issue + "<br>" if issue else ""}{date}</p>
            <div class="clipping-links">
              <a href="{escape(article["url"])}" target="_blank" rel="noreferrer">View <span class="clipping-kind">newspaper </span>scan <span aria-hidden="true">↗</span></a>
              {pdf}
            </div>
            <p class="clipping-note">This reading uses the machine transcription. Check names and quotations against the original scan in the Colorado Historic Newspapers Collection.</p>
          </aside>

          <fieldset class="clipping-reader">
            <legend>Newspaper text</legend>
{reader(article)}
          </fieldset>

          <div class="clipping-topics">
            <h2>Indexed topics</h2>
            <p>{escape(" · ".join(article["topics"]))}</p>
{related_links(highlight["slug"])}
          </div>
        </div>
      </article>

      <nav class="clipping-paging" aria-label="Browse highlights">
{adjacent_link(articles, position, "prev")}
{adjacent_link(articles, position, "next")}
      </nav>
    </main>

{footer("articles")}

    <script src="../script.js"></script>
{ANALYTICS_SNIPPET}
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
        fields = ("title", "date", "newspaper", "summary", "topics")
        manifest.append({
            **highlight,
            **{key: article[key] for key in fields},
            "headline": headline(article),
            "href": f'articles/{highlight["slug"]}.html',
        })

    for position, item in enumerate(manifest):
        (ROOT / item["href"]).write_text(page(articles, position), encoding="utf-8")

    (ROOT / "assets" / "highlights.js").write_text("window.ALICANTE_HIGHLIGHTS = " + json.dumps(manifest, indent=2, ensure_ascii=True) + ";\n")
    write_sitemap()
    print(f"Wrote {len(manifest)} detail pages and assets/highlights.js")


if __name__ == "__main__":
    main()
