"""Keep static navigation consistent, including on the generated article pages."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
CNAME = ROOT / "CNAME"
BASE_URL = (f"https://{CNAME.read_text().strip()}/" if CNAME.exists()
            else "https://tsieck.github.io/Alicante-Archive/")
PRIMARY = (
    ("index", "Home"), ("about", "History"), ("timeline", "Timeline"),
    ("stories", "Stories"), ("map", "Map"), ("photos", "Gallery"), ("reconstruction", "3D town"),
)
SECONDARY = (
    ("after-alicante", "After Alicante"), ("claims", "Mining claims"),
    ("post-office", "Post office"), ("wortman", "George C. Wortman"),
    ("buffehr", "Buffehr family"), ("indexes", "People &amp; mines"),
    ("library", "Newspaper library"), ("highlights", "Article highlights"),
    ("glossary", "Glossary"), ("sources", "Sources"),
    ("print", "Print handout"),
)


def prefix(page):
    return "../" if page == "articles" else ""


def public_url(path):
    return BASE_URL if path == "index.html" else BASE_URL + path


# Retain old bookmarks without generating navigation or a sitemap entry for redirects.
REDIRECTS = {"research.html"}


def write_sitemap():
    pages = sorted([*ROOT.glob("*.html"), *ROOT.glob("articles/*.html")])
    entries = [f'  <url><loc>{public_url(path.relative_to(ROOT).as_posix())}</loc></url>'
               for path in pages if path.name != "404.html" and path.name not in REDIRECTS]
    (ROOT / "sitemap.xml").write_text("\n".join([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        *entries, '</urlset>', ''
    ]), encoding="utf-8")


def head_links(page, title, description, path=None):
    """Reuse the HTML-escaped title and description from each page."""
    root = prefix(page)
    url = public_url(path or f"{page}.html")
    kind = "article" if page in ("articles", "buffehr", "after-alicante", "wortman") else "website"
    image, alt = "camp.webp", "Illustration of a mining settlement in the Colorado Rockies."
    if page == "reconstruction":
        image, alt = "model/winter-bend.webp", "3D reconstruction of seven engines stalled at Alicante."
    elif page == "after-alicante":
        image, alt = "collection/basin.webp", "An undated print of the valley, with trees and a road in the foreground."
    elif page == "wortman":
        image, alt = "postal/wortman-1906.jpg", "A letter postmarked Wortman, Colorado, November 27, 1906."
    elif page == "post-office":
        image, alt = "postal/loop.webp", "Sketch of the proposed post office inside the Alicante railroad loop, May 1881."
    elif page in ("claims", "map"):
        image, alt = "surveys/section-13.webp", "The rail curve, the Arkansas River and the claims around Alicante on the Section 13 sheet."
    elif page == "photos":
        image, alt = "collection/alicante-small.webp", "William Henry Jackson’s view of the snowshed and buildings at Alicante, Colorado."
    elif page == "buffehr":
        image, alt = "buffehr/minturn-page.webp", "The Buffehr households on the 1910 census sheet for Minturn, Colorado."
    elif page == "stories" or path in ("articles/beautiful-snow-1884.html",
                                       "articles/tough-on-travelers-1884.html",
                                       "articles/tough-trip-1884.html"):
        image, alt = "snowbound.webp", "Illustration of a passenger walking past a snowbound locomotive."
    return f'''    <link rel="icon" href="{root}assets/mark.svg" type="image/svg+xml">
    <link rel="preload" href="{root}assets/fonts/newsreader-normal.woff2" as="font" type="font/woff2" crossorigin>
    <meta name="theme-color" content="#f7f3e9">
    <link rel="canonical" href="{url}">
    <meta property="og:site_name" content="Alicante Archive">
    <meta property="og:type" content="{kind}">
    <meta property="og:url" content="{url}">
    <meta property="og:title" content="{title}">
    <meta property="og:description" content="{description}">
    <meta property="og:image" content="{BASE_URL}assets/{image}">
    <meta property="og:image:alt" content="{alt}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="stylesheet" href="{root}styles.css">'''


def links(page, pages):
    result = []
    for path, name in pages:
        current = ' aria-current="page"' if path == page else ''
        result.append(f'<a href="{prefix(page)}{path}.html"{current}>{name}</a>')
    return '\n          '.join(result)


def brand(page):
    root = prefix(page)
    return f'''<a class="brand" href="{root}index.html">
          <img src="{root}assets/mark.svg" width="66" height="43" alt="">
          Alicante Archive
        </a>'''


def header(page):
    return f'''    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="section-inner masthead">
        {brand(page)}
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary" aria-label="Menu" hidden>
          <span></span><span></span>
        </button>
        <nav class="site-nav" id="primary" aria-label="Primary">
          {links(page, PRIMARY)}
          <details class="more">
            <summary>More</summary>
            <div class="more-links">
          {links(page, SECONDARY)}
            </div>
          </details>
        </nav>
        <a class="search-link" href="{prefix(page)}library.html#catalog" aria-label="Search archive">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
          </svg>
          <span>Search archive</span>
        </a>
      </div>
    </header>'''


def footer(page):
    return f'''    <footer class="site-footer">
      <div class="section-inner">
        <div>
          {brand(page)}
          <p>Photographs, maps, and historical records of the mining camp of Alicante in Lake County, Colorado.</p>
        </div>
        <nav aria-label="Explore">
          {links(page, PRIMARY)}
        </nav>
        <nav aria-label="Research">
          {links(page, SECONDARY)}
        </nav>
      </div>
    </footer>'''


ANALYTICS_SNIPPET = """    <!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "66a7ea23546346b5a11ef4484f772ff7"}'></script><!-- End Cloudflare Web Analytics -->"""


def with_analytics(html):
    if "<!-- Cloudflare Web Analytics -->" in html:
        return html
    return html.replace("  </body>", ANALYTICS_SNIPPET + "\n  </body>", 1)


def refresh(path):
    page = path.stem
    text = path.read_text()
    title = re.search(r'<title>(.*?)</title>', text).group(1).replace('"', '&quot;')
    description = re.search(r'<meta name="description" content="([^"]*)"', text).group(1)
    text = re.sub(r'    (?:<link rel="icon".*?)?<link rel="stylesheet" href="styles.css">',
                  head_links(page, title, description), text, count=1, flags=re.S)
    text = re.sub(r'    (?:<a class="skip-link".*?)?<header class="site-header.*?</header>',
                  header(page), text, count=1, flags=re.S)
    text = re.sub(r'\n\n    <footer class="site-footer".*?</footer>', '', text, flags=re.S)
    text = text.replace('    </main>', '    </main>\n\n' + footer(page), 1)
    text = re.sub(r'<main(?! id=)', '<main id="main"', text, count=1)
    path.write_text(with_analytics(text))


if __name__ == "__main__":
    for path in ROOT.glob("*.html"):
        if path.name not in REDIRECTS:
            refresh(path)
    write_sitemap()
