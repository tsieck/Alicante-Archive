const mapDetails = {
  alicante: {
    title: "Alicante",
    body: "Mindat places Alicante at 39.36350° N, 106.17783° W. The camp near the mine had its own post office by 1881.",
    url: "https://www.google.com/maps?q=39.36350,-106.17783",
    label: "Open Alicante coordinates",
  },
  leadville: {
    title: "Leadville",
    body: "Leadville was the county seat and a destination for ore and passengers. Its papers carried news from the camp.",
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
    body: "Robinson followed Alicante on the route to Breckenridge in the February 1885 snowshoe mail notice.",
    url: "library.html?filter=mail&q=Robinson",
    label: "Search Robinson mentions",
  },
  fremont: {
    title: "Fremont Pass / Summit",
    body: "Railroad records use the name Summit near Fremont Pass. The station’s exact relationship to the buildings at Alicante remains uncertain.",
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

const places = document.querySelectorAll('[data-map-target]');
const panel = document.querySelector('#mapDetails');
for (const pin of places) {
  pin.addEventListener('click', () => {
    const { title, body, url, label } = mapDetails[pin.dataset.mapTarget];
    for (const other of places) other.setAttribute('aria-pressed', String(other === pin));
    panel.querySelector('h2').textContent = title;
    panel.querySelector('p').textContent = body;
    const link = panel.querySelector('a');
    link.href = url;
    link.textContent = label;
    link.target = url.startsWith('https:') ? '_blank' : '_self';
  });
}
