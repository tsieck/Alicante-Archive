const currentPage = window.location.pathname.split("/").pop() || "index.html";
const navLinks = document.querySelectorAll(".site-nav a");
const nav = document.querySelector(".site-nav");
const navToggle = document.querySelector(".nav-toggle");

navLinks.forEach((link) => {
  if (link.getAttribute("href") === currentPage) {
    link.classList.add("active");
  }
});

if (navToggle && nav) {
  navToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

const searchInput = document.querySelector("#librarySearch");
const filterButtons = document.querySelectorAll(".filter-button");
const emptyState = document.querySelector("#emptyState");
const resultCount = document.querySelector("#resultCount");
const pageParams = new URLSearchParams(window.location.search);
let activeFilter = pageParams.get("filter") || "all";

if (searchInput && pageParams.get("q")) {
  searchInput.value = pageParams.get("q");
}

if (filterButtons.length) {
  const filterExists = [...filterButtons].some((button) => button.dataset.filter === activeFilter);
  filterButtons.forEach((button) => {
    button.classList.toggle("active", filterExists && button.dataset.filter === activeFilter);
  });
  if (!filterExists) {
    activeFilter = "all";
    const allFilterButton = document.querySelector('.filter-button[data-filter="all"]');
    if (allFilterButton) {
      allFilterButton.classList.add("active");
    }
  }
}

function escapeHTML(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function paragraphs(value) {
  return String(value || "")
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`)
    .join("");
}

function tagText(article) {
  const topicTags = article.topics.join(" ");
  const legalAlias = topicTags.includes("Law") ? "legal" : "";
  const incidentAlias = topicTags.includes("Crime") ? "incident" : "";
  const weatherAlias = topicTags.includes("Weather") ? "snowbound snow-bound snow bound" : "";
  return [
    "article",
    "chnc",
    "newspaper",
    article.title,
    article.newspaper,
    article.date,
    topicTags,
    legalAlias,
    incidentAlias,
    weatherAlias,
    article.summary,
  ]
    .join(" ")
    .toLowerCase();
}

function renderArticles() {
  const grid = document.querySelector("#articleGrid");
  const articles = window.ALICANTE_ARTICLES || [];

  if (!grid || !articles.length) return;

  grid.innerHTML = articles
    .map((article) => {
      const topics = article.topics
        .map((topic) => `<span>${escapeHTML(topic)}</span>`)
        .join("");
      const pdfLink = article.issuePdfUrl
        ? `<a href="${escapeHTML(article.issuePdfUrl)}" target="_blank" rel="noreferrer">Full issue PDF (${escapeHTML(article.issuePdfSize)})</a>`
        : "";

      return `
        <article class="article-card" data-tags="${escapeHTML(tagText(article))}">
          <div class="source-meta">
            <span>${escapeHTML(article.date)}</span>
            <span class="badge ocr">Newspaper OCR</span>
          </div>
          <p class="article-paper">${escapeHTML(article.newspaper)}</p>
          <h2>${escapeHTML(article.title)}</h2>
          <div class="topic-row">${topics}</div>
          <p class="article-summary">${escapeHTML(article.summary)}</p>
          <div class="article-actions">
            <a href="${escapeHTML(article.url)}" target="_blank" rel="noreferrer">Open article</a>
            ${pdfLink}
          </div>
          <details>
            <summary>Cleaned reading text</summary>
            <div class="article-text">${paragraphs(article.cleanText)}</div>
          </details>
          <details>
            <summary>Raw OCR from CHNC</summary>
            <div class="article-text raw">${paragraphs(article.rawOcr)}</div>
          </details>
        </article>
      `;
    })
    .join("");
}

function renderHighlights() {
  const grid = document.querySelector("#highlightGrid");
  const highlights = window.ALICANTE_HIGHLIGHTS || [];
  if (!grid || !highlights.length) return;

  grid.innerHTML = highlights
    .map((item) => {
      const topics = item.topics.map((topic) => `<span>${escapeHTML(topic)}</span>`).join("");
      return `
        <article class="highlight-card">
          <div class="source-meta">
            <span>${escapeHTML(item.date)}</span>
            <span class="badge ocr">Newspaper OCR</span>
          </div>
          <p class="article-paper">${escapeHTML(item.newspaper)}</p>
          <h2>${escapeHTML(item.title)}</h2>
          <div class="highlight-meta">${topics}</div>
          <p>${escapeHTML(item.why)}</p>
          <p>${escapeHTML(item.summary)}</p>
          <a href="${escapeHTML(item.href)}">Open detail page</a>
        </article>
      `;
    })
    .join("");
}

function filterLibrary() {
  const cards = document.querySelectorAll(".source-card, .article-card");
  if (!cards.length) return;

  const query = normalizeSearch((searchInput ? searchInput.value : "").trim());
  let visibleCount = 0;
  const totalCount = cards.length;

  cards.forEach((card) => {
    const tags = normalizeSearch(card.dataset.tags || "");
    const text = normalizeSearch(card.textContent);
    const matchesQuery = !query || text.includes(query) || tags.includes(query);
    const matchesFilter = activeFilter === "all" || tags.includes(activeFilter);
    const isVisible = matchesQuery && matchesFilter;

    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  if (emptyState) {
    emptyState.hidden = visibleCount !== 0;
  }

  if (resultCount) {
    const filterLabel = activeFilter === "all" ? "all categories" : activeFilter.toUpperCase();
    const queryLabel = query ? ` matching "${query}"` : "";
    resultCount.textContent = `Showing ${visibleCount} of ${totalCount} entries in ${filterLabel}${queryLabel}.`;
  }
}

function normalizeSearch(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function updateLibraryUrl() {
  if (!searchInput && !filterButtons.length) return;
  const params = new URLSearchParams();
  const query = (searchInput ? searchInput.value : "").trim();

  if (activeFilter !== "all") params.set("filter", activeFilter);
  if (query) params.set("q", query);

  const nextUrl = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
  window.history.replaceState({}, "", nextUrl);
}

renderArticles();
renderHighlights();
filterLibrary();

if ((pageParams.get("filter") || pageParams.get("q")) && document.querySelector(".library-tools")) {
  window.setTimeout(() => {
    document.querySelector(".library-tools").scrollIntoView({ behavior: "smooth", block: "start" });
  }, 100);
}

if (searchInput) {
  searchInput.addEventListener("input", () => {
    filterLibrary();
    updateLibraryUrl();
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.filter || "all";
    filterLibrary();
    updateLibraryUrl();
  });
});

const lightbox = document.querySelector("#lightbox");
const imageButtons = document.querySelectorAll(".image-button");

imageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (!lightbox) return;
    const image = button.querySelector("img");
    const targetImage = lightbox.querySelector("img");
    const caption = lightbox.querySelector("p");

    targetImage.src = image.src;
    targetImage.alt = image.alt;
    caption.textContent = button.dataset.caption || "";
    lightbox.hidden = false;
  });
});

const lightboxClose = document.querySelector(".lightbox-close");

if (lightboxClose) {
  lightboxClose.addEventListener("click", () => {
    if (lightbox) lightbox.hidden = true;
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && lightbox && !lightbox.hidden) {
    lightbox.hidden = true;
  }
});

const mapDetails = {
  alicante: {
    title: "Alicante",
    body: "Mindat places Alicante at 39.36350, -106.17783. Modern summaries connect it with the Alicante Mine, Summit station, Fremont Pass, and the Leadville district.",
    url: "https://www.google.com/maps?q=39.36350,-106.17783",
    label: "Open Alicante coordinates",
  },
  leadville: {
    title: "Leadville",
    body: "Leadville is the newspaper, county, smelter, and rail destination that gives Alicante much of its surviving context.",
    url: "library.html?q=Leadville",
    label: "Search Leadville mentions",
  },
  kokomo: {
    title: "Kokomo",
    body: "March 1884 snowbound-train stories begin with passengers leaving Kokomo for Leadville before the route stalls at Alicante.",
    url: "library.html?filter=weather&q=Kokomo",
    label: "Search Kokomo mentions",
  },
  robinson: {
    title: "Robinson",
    body: "Robinson appears in the February 1885 snowshoe mail route from Leadville toward Breckenridge, placing Alicante in a Summit County-facing winter corridor.",
    url: "library.html?filter=mail&q=Robinson",
    label: "Search Robinson mentions",
  },
  fremont: {
    title: "Fremont Pass / Summit",
    body: "USGS notes connect Summit station with Fremont Pass near Climax. Some locality references pair Alicante with Summit, which can make the geography feel blurred.",
    url: "sources.html",
    label: "Read source notes",
  },
  birdseye: {
    title: "Bird's Eye",
    body: "Newspaper snow-blockade stories mention Bird's Eye as a landmark between Alicante and Leadville, near engines, fuel shortages, and snow slides.",
    url: "library.html?filter=weather&q=Bird",
    label: "Search Bird's Eye mentions",
  },
  breckenridge: {
    title: "Breckenridge route",
    body: "The 1885 mail notice lists Alicante on a snowshoe route toward Breckenridge through Robinson, Kokomo, Wheeler, Frisco, Dillon, and Braddock.",
    url: "library.html?filter=mail&q=Breckenridge",
    label: "Search mail route mentions",
  },
};

document.querySelectorAll("[data-map-target]").forEach((pin) => {
  pin.addEventListener("click", () => {
    const target = mapDetails[pin.dataset.mapTarget];
    const panel = document.querySelector("#mapDetails");
    if (!target || !panel) return;

    panel.innerHTML = `
      <h2>${escapeHTML(target.title)}</h2>
      <p>${escapeHTML(target.body)}</p>
      <a href="${escapeHTML(target.url)}" ${target.url.startsWith("http") ? 'target="_blank" rel="noreferrer"' : ""}>${escapeHTML(target.label)}</a>
    `;
  });
});
