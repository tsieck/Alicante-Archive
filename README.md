# Alicante Archive

A family history of a Colorado mining camp near Leadville and Fremont Pass. The site is static. Open [index.html](index.html) directly, or serve the repository locally.

```sh
python3 -m http.server 8746 --bind 127.0.0.1
```

[Home](http://127.0.0.1:8746/) · [Family collection](http://127.0.0.1:8746/photos.html) · [Newspaper library](http://127.0.0.1:8746/library.html) · [Print handout](http://127.0.0.1:8746/print.html)

## Working with the archive

- `assets/articles.js` holds the imported machine text, earlier automated cleanup, and source links. The optional importer takes the path to a separately maintained CHNC Markdown export and replaces this file. The original export is outside this repository.
- `assets/readings.js` holds period-language restorations keyed by the newspaper article ID. Retain raw OCR separately. Flag selections with `excerpt: true`, use `[unclear]` for unresolved words and `[…]` for gaps. Check names and quotations against the original scans. The 71 search results include 29 full readings and 42 selections.
- Link directly to a reading with `library.html#id=RMD18810715-01.2.99`. Search results support `q`, `filter`, `year`, `sort`, and `view` in the URL.
- The 15 standalone pages and highlight list come from `tools/generate_highlights.py`. Edit the generator and the reading data before regenerating them. Navigation and the footer come from `tools/site_shell.py`. Other page content lives in the root HTML files.

Run these commands after editing templates or newspaper data. Use Python 3.9 or newer.

```sh
python3 tools/site_shell.py
python3 tools/generate_highlights.py
python3 tools/check_archive.py
```

## Collections and attribution

[Source notes](sources.html) distinguish the photograph of Alicante from later views, maps, and [modern illustrations](docs/illustrations.md). The family book page reproduces William Henry Jackson’s [Opposition Curves, Fremont Pass](https://digital.denverlibrary.org/nodes/view/1046160), Denver Public Library Special Collections, WHJ-757. The original book citation and some photographers are still unknown. The web copies omit embedded metadata. Only the book page from the first photo appears, excluding surrounding family paperwork.

Newsreader and Source Sans 3 are served locally with their SIL Open Font Licenses in [assets/fonts](assets/fonts).
