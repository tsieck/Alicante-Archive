"""Keep static navigation consistent, including on the generated article pages."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PRIMARY = (
    ("index", "Home"), ("about", "History"), ("timeline", "Timeline"),
    ("stories", "Stories"), ("map", "Map"), ("photos", "Gallery"), ("reconstruction", "3D town"),
)
SECONDARY = (
    ("library", "Newspaper library"), ("highlights", "Article highlights"),
    ("post-office", "Post office"), ("indexes", "People &amp; mines"),
    ("glossary", "Glossary"), ("research", "Research notes"),
    ("sources", "Sources"), ("print", "Print handout"),
)


def prefix(page):
    return "../" if page == "articles" else ""


def head_links(page):
    root = prefix(page)
    return f'''    <link rel="icon" href="{root}assets/mark.svg" type="image/svg+xml">
    <link rel="preload" href="{root}assets/fonts/newsreader-normal.woff2" as="font" type="font/woff2" crossorigin>
    <meta name="theme-color" content="#f7f3e9">
    <meta property="og:site_name" content="Alicante Archive">
    <meta property="og:image" content="{root}assets/camp.webp">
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
          <p>A family history project about the mining camp of Alicante in Lake County, Colorado.</p>
        </div>
        <nav aria-label="Explore">
          {links(page, PRIMARY)}
        </nav>
        <nav aria-label="Research">
          {links(page, SECONDARY)}
        </nav>
      </div>
    </footer>'''


def refresh(path):
    page = path.stem
    text = path.read_text()
    text = re.sub(r'    (?:<link rel="icon".*?)?<link rel="stylesheet" href="styles.css">',
                  head_links(page), text, count=1, flags=re.S)
    text = re.sub(r'    (?:<a class="skip-link".*?)?<header class="site-header.*?</header>',
                  header(page), text, count=1, flags=re.S)
    text = re.sub(r'\n\n    <footer class="site-footer".*?</footer>', '', text, flags=re.S)
    text = text.replace('    </main>', '    </main>\n\n' + footer(page), 1)
    text = re.sub(r'<main(?! id=)', '<main id="main"', text, count=1)
    path.write_text(text)


if __name__ == "__main__":
    for path in ROOT.glob("*.html"):
        refresh(path)
