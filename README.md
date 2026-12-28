# Alicante Archive

A historical archive of the Colorado mining camp of Alicante near Leadville and Fremont Pass. The site is static. Open [index.html](index.html) directly, or serve the repository locally.

```sh
python3 -m http.server 8746 --bind 127.0.0.1
```

[Home](http://127.0.0.1:8746/) · [The Buffehr family](http://127.0.0.1:8746/buffehr.html) · [Gallery](http://127.0.0.1:8746/photos.html) · [Newspaper library](http://127.0.0.1:8746/library.html) · [Print handout](http://127.0.0.1:8746/print.html)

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

## Publishing

GitHub Pages serves the repository root from `main`. A root `CNAME` file selects the custom domain. Without it, the templates use the project address at `https://tsieck.github.io/Alicante-Archive/`. After a domain change, run the three commands above and commit the regenerated HTML and `sitemap.xml` together with the change. This keeps canonical links and shared previews on the published host.

## Collections and attribution

[Source notes](sources.html) distinguish the photograph of Alicante from later views, maps, and [modern illustrations](docs/illustrations.md). The photographed book page reproduces William Henry Jackson’s [Opposition Curves, Fremont Pass](https://digital.denverlibrary.org/nodes/view/1046160), Denver Public Library Special Collections, WHJ-757. The original book citation and some photographers are still unknown. The web copies omit embedded metadata. Only the book page from the first photo appears, excluding surrounding family paperwork.

The [Buffehr chapter](buffehr.html) follows postmaster Jacob Buffehr and mail messenger George Buffehr. The [postal records](sources.html#buffehr) confirm both names and jobs. Identifying the messenger as Jacob’s sixteen-year-old son remains an inference from family, census and directory records. The interactive strip on the [1910 census](buffehr.html#minturn) uses the original lines 19 and 22. If the crop changes, realign the highlights in `buffehr.css` and the three column centers in `buffehr.html`.

The [two postal applications and their maps](post-office.html#records) are local facsimiles of the [National Archives, RG 28, M1126, roll 76](https://catalog.archives.gov/id/68246447). The six JPEGs in `assets/postal/` retain the original scan dimensions. Catalog pages 942 and 943 (files 0946 and 0947) show Alicante in 1881. Pages 930 and 931 (files 0934 and 0935) show Climax in 1887. CSS coordinates in `postal.css` select details from those scans and feed the zoomable reader. The five-page PDF pairs a guide with the full sheets. The gallery adds both sides of the [1899 Wortman application](photos.html#wortman), images 864 and 865. Its separate map attachment is still unlocated.

The [three closure notices](post-office.html#robinson) come from the [Post Office Department bulletins](sources.html#postal-closure), issues 5525 (p. 1), 9428 (p. 1) and 20494 (p. 10). Each small `order-YEAR.png` opens the corresponding `bulletin-YEAR.webp` in the reader. The full-page width and height in `data-page` and the highlighted rectangle in `data-window` (left, top, width, height) are in pixels of the WebP. The highlight is a removable overlay. The list shows the effective dates of the closures. Dates under the clippings refer to publication.

Newsreader and Source Sans 3 are served locally with their SIL Open Font Licenses in [assets/fonts](assets/fonts).

[After Alicante](after-alicante.html) compares two railroad rosters and follows the mining district after 1888. [George C. Wortman](wortman.html) pairs the postal applications with eleven editions of the federal register, the 1901 collectors’ lists, the 1907 railroad patents and census records from 1910 and 1920. See the [source notes](sources.html#wortman-pay) for the uncertain identification of the 1898 lessee and later Denver records.

## Mining district

[Map](map.html) · [Six claims](claims.html) · [Alignment notes](sources.html#district-map) · [Recent discoveries](index.html#discoveries)

The map uses local imagery and a fixed 3,800 × 2,980 metre frame. Its origin is 398120 E, 4358150 N (NAD83 / UTM zone 13N). East is positive x and south is positive y. The USDA orthophoto was exported at one metre per pixel, the Sentinel-2 crop at ten. The undated Section 13 sheet was aligned by least squares against 23 points on the federal mineral survey grid. The matrix on the paper and its railroad and river tracings must match. The two placer shapes are estimates. Their original plats and the sheet establish the shared line and dimensions. Keep the dashed outlines and approximate-location notice.

For each claim, the same hash selects a record on the chapter and the district map. The gallery can open its viewer directly, for example [Survey 948](photos.html?open=1#survey-alicante). The full scans live in `assets/surveys/` and smaller detail views in `assets/atlas/`. No tile endpoint or key is required. Check the slider, map layers, selected claim, 3D links, regional routes and gallery in Chrome with the local server running.

```sh
playwright-cli open http://127.0.0.1:8746/map.html --browser=chrome
playwright-cli run-code --filename=tools/check_district.js
playwright-cli close
```

The Great Western shape follows BLM Survey 1937. Its image details come from Section 13. See [the directory comparison](claims.html#register) for the survey and mineral entry numbers. Keep the proposed 1881 reading in brackets until the type can be checked.

## Gallery

The catalog lives in [photos.html](photos.html). Each item has space-separated `data-topics`, a link to the full scan, an image description and a source credit. For multi-page items, add further sheets as links in `.sheets`. Use `data-region` for the optional entry highlight, given as left, top, width and height in percentages of the full first sheet. Use `data-turn="90"` for sideways pages such as Cain’s tables, with entry coordinates in the rotated reading order. The original file remains unchanged. Scans from the linked PDFs live in `assets/records/`. Small previews in `assets/thumbs/` keep the full pages out of the initial download.

With the local server running, check the filters, originals, sheet navigation and highlights in a browser.

```sh
playwright-cli open http://127.0.0.1:8746/photos.html --browser=chrome
playwright-cli run-code --filename=tools/check_gallery.js
playwright-cli run-code --filename=tools/check_chapters.js
playwright-cli close
```

## Interactive reconstruction

[Explore the model](http://127.0.0.1:8746/reconstruction.html) · [Winter 1884](http://127.0.0.1:8746/reconstruction.html?season=winter) · [Follow the stranded train](http://127.0.0.1:8746/reconstruction.html?season=winter&view=ride) · [Compare with Jackson](http://127.0.0.1:8746/reconstruction.html?view=compare) · [Ride the curve](http://127.0.0.1:8746/reconstruction.html?view=ride) · [Read the survey](http://127.0.0.1:8746/reconstruction.html#survey)

The model runs locally in WebGL 2. Drag or use the arrow keys to orbit, use the wheel, pinch or +/− to zoom, and use Home to reset. Escape exits the expanded view. The rail ride starts only when the visitor presses Play. The slider can be used independently. Browsers without WebGL 2 get seven still views per season, five mine views, a cabin scene, a sliding comparison and the survey tracings.

[See the loop](http://127.0.0.1:8746/reconstruction.html?view=loop) and [See the storefront](http://127.0.0.1:8746/reconstruction.html?view=post) pair two town cameras with excerpts from the 1881 sketch and WHJ-757. The dotted oval covers the approximate group of buildings inside the loop on the south bank. The 1881 house is a symbol. `assets/model/post.js` adds the second chimney and imagined postal furnishings only in the two study views, leaving the photographic comparison free of identifications. Both views retain the later two-railroad setting of the model.

Switch between the 1880 cabin, Jackson-era town and 1897 mine. The [cabin scene](reconstruction.html?view=cabin&evidence=1) interprets the square by the working tunnel on Survey 948. It belongs to the earlier mining claim. The Evidence switch identifies which features come from a record, which are estimates and which were imagined. Use [the plan view](reconstruction.html?view=plan&evidence=1) to compare building positions.

The **Winter 1884** switch keeps the free camera in place. Selecting **All seven** frames the entire train. **Along the train** moves the camera beside the stationary engines and coaches instead of down the occupied track. The small play/pause button beside the season switch controls snowfall and steam independently. Weather starts paused when reduced motion is requested.

The [John Reed Mine in 1897](http://127.0.0.1:8746/reconstruction.html?view=mine) is a separate scene. `assets/model/mine.js` uses the dimensions on [page 6 of Theodore E. Schwarz’s report](https://repository.mines.edu/server/api/core/bitstreams/39b21fb4-dd87-4225-9162-89f0bbed1cec/content#page=7) for the shaft house, two-story boarding house and bunkhouse. Survey 11682 A & B places the boarding house approximately 1,050 feet west-northwest of the shaft house. The model estimates this distance from the drawing. Bunkhouse placement and building details remain interpretive. The excerpt in `assets/model/wortmans.webp` comes from [USGS Bulletin 846-C, plate 23](https://pubs.usgs.gov/bul/0846c/plate-23.pdf), a later map showing the rail curve west of the mine.

- The March 12 [Leadville Daily Herald](articles/beautiful-snow-1884.html) supplies the vehicle counts, route and arrival hour. `assets/model/train.js` places a conjectural train along the inner curve. `assets/model/storm.js` adds the close-up camera path, atmospheric effects and lantern lighting.
- `assets/model/valley.js` builds both railways, the river, buildings and terrain in local model metres. The scene uses a fixed random seed. The [interactive profile](reconstruction.html#survey) and both Rio Grande track approaches share average grades calculated from the 1895 roster in `reconstruction.js`. The transition at Alicante and town curves are interpretive. The Section 13 sheet traces a single historic railroad and gives no complete track plan for the town. See [the evidence notes](reconstruction.html#evidence) for the interpretation and direct sources.
- `reconstruction.js` defines the cameras, accessibility controls, comparison and playback. The comparison uses the existing book page centered on x 48.0%, y 41.6%. The two reference points for future revisions are the three upper windows and the portal at the right end of the shed.
- [USGS Leadville sheet, October 1891, reprinted September 1901](https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/PDF/CO/125000/CO_Leadville_233581_1891_125000_geo.pdf) supplies the 1600 × 1000 survey extract. Render with `pdftoppm -singlefile -scale-to 14000 -x 6200 -y 3700 -W 1600 -H 1000 -png leadville.pdf detail` then `cwebp -q 93 -m 6 -sharp_yuv detail.png -o assets/model/leadville-1891.webp`. The two SVG paths in the page are hand tracings.
- `assets/model/three.min.js` is an offline bundle of Three.js r180 and OrbitControls, distributed with the [MIT license](assets/model/three-LICENSE.txt). Run `sh tools/build_renderer.sh` with npm available to rebuild it. No build step is required to serve the site.
- After changing the geometry or cameras, refresh the WebP stills from the rendered canvas at 1672 × 800 with the controls hidden. Use the seven static presets in each season (including both postal views) and the unobscured comparison camera for `jackson.webp`. Prefix the winter files with `winter-`. Use `cabin.webp` for the 1880 view. The five mine presets use `mine`, `shaft`, `boarding`, `bunk` and `plan`. Both Jackson stills are model renders. The historical image lives separately in `assets/collection/alicante.webp`.

To check the camera, winter tour, mine and mobile census reader in a browser with WebGL 2, run the following commands from the project root with the local server running and Playwright CLI installed.

```sh
playwright-cli open http://127.0.0.1:8746/reconstruction.html --browser=chrome
playwright-cli run-code "$(cat tools/check_reconstruction.js)"
playwright-cli close
```
