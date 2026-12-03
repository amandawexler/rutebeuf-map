// =====================================================================
// layers.js: builds the map layers. Used by both index.html (2D map)
// and scene.html (3D view), so the two always show the same data.
// =====================================================================

import {
  historicMaps,
  ordersCsvUrl,
  placesPortalItemId,
  poemMentionsCsvUrl,
  scenePageUrl,
  categoryColors,
  pinSizes
} from "./config.js";

// Load the SDK classes we need. $arcgis.import is provided by the CDN script.
const [MediaLayer, ImageElement, CSVLayer, FeatureLayer, Layer] = await $arcgis.import([
  "@arcgis/core/layers/MediaLayer.js",
  "@arcgis/core/layers/support/ImageElement.js",
  "@arcgis/core/layers/CSVLayer.js",
  "@arcgis/core/layers/FeatureLayer.js",
  "@arcgis/core/layers/Layer.js"
]);

// Turns a path like "images/x.png" into a full web address, so it works
// both on your computer and on GitHub Pages.
function fullUrl(path) {
  return new URL(path, document.baseURI).href;
}

// ---------------------------------------------------------------------
// Historic maps: one MediaLayer per entry in config.js
// ---------------------------------------------------------------------
export async function createHistoricMapLayers() {
  const layers = [];
  for (const entry of historicMaps) {
    // A map published from ArcGIS Pro: load it from ArcGIS Online by its ID
    if (entry.portalItemId) {
      const layer = await Layer.fromPortalItem({ portalItem: { id: entry.portalItemId } });
      layer.id = entry.id;
      layer.title = entry.title;
      layer.opacity = entry.opacity;
      layer.visible = entry.visible;
      layers.push(layer);
      continue; // skip the image steps below and go on to the next map
    }

    const imageUrl = fullUrl(entry.url);

    // A new map with no georeference yet is placed over central Paris
    const georeference = entry.georeference ?? (await placeOverParis(imageUrl));

    const imageElement = new ImageElement({
      image: imageUrl,
      georeference: georeference
    });

    layers.push(
      new MediaLayer({
        id: entry.id,
        title: entry.title,
        source: [imageElement],
        opacity: entry.opacity,
        visible: entry.visible
      })
    );
  }
  return layers;
}

// Starting position for a new image: about 3 km wide, centred on the
// Île de la Cité, not rotated. Use the align panel to fit it properly.
async function placeOverParis(imageUrl) {
  const image = new Image();
  image.src = imageUrl;
  await image.decode(); // wait until the browser knows the image's size
  const width = image.naturalWidth;
  const height = image.naturalHeight;

  const centre = { longitude: 2.347, latitude: 48.854 };
  const widthInDegrees = 0.04; // about 3 km of longitude in Paris
  // In Paris a degree of longitude is only 0.66 of a degree of latitude
  const heightInDegrees = widthInDegrees * (height / width) * 0.66;

  return {
    type: "control-points",
    width: width,
    height: height,
    controlPoints: [
      {
        sourcePoint: { x: 0, y: 0 }, // top-left corner of the image
        mapPoint: {
          x: centre.longitude - widthInDegrees / 2,
          y: centre.latitude + heightInDegrees / 2,
          spatialReference: { wkid: 4326 }
        }
      },
      {
        sourcePoint: { x: width, y: height }, // bottom-right corner
        mapPoint: {
          x: centre.longitude + widthInDegrees / 2,
          y: centre.latitude - heightInDegrees / 2,
          spatialReference: { wkid: 4326 }
        }
      }
    ]
  };
}

// ---------------------------------------------------------------------
// Poems: read poem-mentions.csv (one row per place per poem)
// ---------------------------------------------------------------------
let poemMentions = []; // filled in by loadPoemMentions()

async function loadPoemMentions() {
  // cache: "no-cache" makes the browser check for a newer file every time,
  // so your edits show up as soon as GitHub Pages has published them
  const response = await fetch(fullUrl(poemMentionsCsvUrl), { cache: "no-cache" });
  const text = await response.text();
  poemMentions = parseCsv(text);
  for (const row of poemMentions) row.mentions = Number(row.mentions) || 0;
}

// The list of poems, in the order they first appear in the file:
// [{ id: "ordres-de-paris", title: "Les ordres de Paris" }, ...]
export function listPoems() {
  const poems = [];
  for (const row of poemMentions) {
    if (!poems.some((poem) => poem.id === row.poem_id)) {
      poems.push({ id: row.poem_id, title: row.poem_title });
    }
  }
  return poems;
}

// How many times each place is mentioned: { "beguines": 5, ... }
// poemId "all" adds up every poem; otherwise only that poem counts.
function countMentions(poemId) {
  const counts = {};
  for (const row of poemMentions) {
    if (poemId !== "all" && row.poem_id !== poemId) continue;
    counts[row.place_id] = (counts[row.place_id] || 0) + row.mentions;
  }
  return counts;
}

// Every row of poem-mentions.csv (used by the poem panel)
export function getPoemMentions() {
  return poemMentions;
}

// Turns the text of a "lines" cell into a list of line numbers:
// "13–16, 25" becomes [13, 14, 15, 16, 25]. Words such as
// "(and the refrain)" are ignored. Both - and – work as dashes.
export function parseLines(text) {
  const numbers = [];
  const pattern = /(\d+)\s*(?:[-–—]\s*(\d+))?/g;
  for (const match of (text || "").matchAll(pattern)) {
    const first = Number(match[1]);
    const last = match[2] ? Number(match[2]) : first;
    for (let n = first; n <= last; n++) numbers.push(n);
  }
  return numbers;
}

// Show only the places in one poem ("all" = every place), and size the
// dots by how often THAT poem mentions them.
export function showPoem(layer, poemId) {
  const counts = countMentions(poemId);
  const ids = Object.keys(counts).map((id) => `'${id.replace(/'/g, "''")}'`);
  layer.definitionExpression = poemId === "all" ? null : `id IN (${ids.join(",") || "''"})`;

  const renderer = layer.renderer.clone();
  renderer.visualVariables[0].valueExpression = mentionsExpression(counts);
  layer.renderer = renderer;
}

// A short Arcade expression (Esri's formula language) that looks up each
// pin's count by its id, because the count lives in the other CSV file.
function mentionsExpression(counts) {
  return `var counts = ${JSON.stringify(counts)};
return IIf(HasKey(counts, $feature.id), counts[$feature.id], 0);`;
}

// ---------------------------------------------------------------------
// Pins: the places, read from religious-orders.csv
// ---------------------------------------------------------------------
export async function createOrdersLayer() {
  await loadPoemMentions();

  // One coloured circle per category
  const uniqueValueInfos = Object.entries(categoryColors).map(([category, color]) => ({
    value: category,
    label: category,
    symbol: {
      type: "simple-marker",
      style: "circle",
      size: 13,
      color: color,
      outline: { color: "white", width: 1.5 }
    }
  }));

  // Settings shared by both kinds of layer (CSV file or ArcGIS Online)
  const settings = {
    id: "orders",
    title: "Places in Rutebeuf's poems",
    outFields: ["*"],
    renderer: {
      type: "unique-value",
      field: "category",
      uniqueValueInfos: uniqueValueInfos,
      defaultLabel: "Other",
      defaultSymbol: {
        type: "simple-marker",
        size: 11,
        color: "#777777",
        outline: { color: "white", width: 1 }
      },
      // Bigger dots for places mentioned more often (added up from poem-mentions.csv)
      visualVariables: [
        {
          type: "size",
          valueExpression: mentionsExpression(countMentions("all")),
          valueExpressionTitle: "Times mentioned",
          minDataValue: pinSizes.fewestMentions,
          maxDataValue: pinSizes.mostMentions,
          minSize: pinSizes.smallestDot,
          maxSize: pinSizes.largestDot,
          legendOptions: { title: "Times mentioned" }
        }
      ]
    },
    // Small text labels next to each pin
    labelingInfo: [
      {
        labelExpressionInfo: { expression: "$feature.short_name" },
        labelPlacement: "above-center",
        minScale: 40000,
        symbol: {
          type: "text",
          color: "#3b2a14",
          haloColor: "white",
          haloSize: 1.5,
          font: { size: 11, weight: "bold" }
        }
      }
    ],
    popupTemplate: {
      title: "{name_fr}",
      outFields: ["*"],
      content: buildPopupContent
    }
  };

  // If config.js has an item ID, read the places from ArcGIS Online
  if (placesPortalItemId) {
    return new FeatureLayer({ ...settings, portalItem: { id: placesPortalItemId } });
  }
  // Otherwise read them from the CSV file
  return new CSVLayer({
    ...settings,
    url: fullUrl(ordersCsvUrl),
    latitudeField: "latitude",
    longitudeField: "longitude"
  });
}

// ---------------------------------------------------------------------
// What appears when you click a pin
// ---------------------------------------------------------------------
function buildPopupContent(event) {
  const a = event.graphic.attributes;
  const box = document.createElement("div");
  box.className = "order-popup";

  addParagraph(box, a.name_en, "strong");
  addParagraph(box, `${a.category}${a.subcategory ? ` · ${a.subcategory}` : ""}`);
  addParagraph(box, `${a.site} (location: ${a.location_certainty})`);
  if (a.position_note) addParagraph(box, `Position: ${a.position_note}`);
  if (a.notes) addParagraph(box, a.notes);

  // One section per poem that mentions this place
  const rows = poemMentions.filter((row) => row.place_id === a.id);
  const total = rows.reduce((sum, row) => sum + row.mentions, 0);
  addParagraph(box, `Mentioned ${total} time${total === 1 ? "" : "s"} in ${rows.length} poem${rows.length === 1 ? "" : "s"}`, "strong");

  for (const row of rows) {
    const section = document.createElement("section");
    section.className = "poem-mention";
    addParagraph(section, row.poem_title, "strong");
    addParagraph(section, [row.edition, row.lines && `lines ${row.lines}`, `${row.mentions}×`].filter(Boolean).join(" · "));
    if (row.lines) addPoemButton(section, row.poem_id, a.id, `Show lines ${row.lines} in the poem`);
    if (row.poem_quote) {
      const quote = document.createElement("blockquote");
      quote.textContent = row.poem_quote;
      section.appendChild(quote);
    }
    addParagraph(section, `People: ${row.people || "–"}`);
    addParagraph(section, `Interaction: ${row.interaction || "–"}`);
    addParagraph(section, `Environment: ${row.environment || "–"}`);
    if (row.notes) addParagraph(section, row.notes);
    addLink(section, row.poem_url, `Read the poem: ${row.poem_title}`);
    box.appendChild(section);
  }

  addLink(box, a.order_url, "About this religious order");
  if (a.model_url) {
    addLink(box, `${scenePageUrl}?id=${encodeURIComponent(a.id)}`, "View 3D reconstruction");
  }
  return box;
}

function addParagraph(parent, text, tag = "span") {
  if (!text) return;
  const p = document.createElement("p");
  const inner = document.createElement(tag);
  inner.textContent = text;
  p.appendChild(inner);
  parent.appendChild(p);
}

// A button that opens the poem panel at this place's lines.
// It sends a "show-lines" message that poems.js listens for.
function addPoemButton(parent, poemId, placeId, text) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "show-lines";
  button.textContent = text;
  button.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("show-lines", { detail: { poemId, placeId } }));
  });
  parent.appendChild(button);
}

function addLink(parent, href, text) {
  if (!href) return;
  const p = document.createElement("p");
  const link = document.createElement("a");
  link.href = href;
  link.textContent = text;
  link.target = "_blank";
  link.rel = "noopener";
  p.appendChild(link);
  parent.appendChild(p);
}

// ---------------------------------------------------------------------
// Reads CSV text (as saved by Google Sheets or Excel) into a list of
// rows, e.g. [{ place_id: "barres", poem_id: "ordres-de-paris", ... }].
// Handles commas, quotes and line breaks inside "quoted" cells.
// ---------------------------------------------------------------------
function parseCsv(text) {
  const table = [[]];
  let cell = "";
  let inQuotes = false;
  if (text.charCodeAt(0) === 65279) text = text.slice(1); // drop the invisible mark Excel adds
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { table.at(-1).push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      table.at(-1).push(cell); cell = "";
      table.push([]);
    } else cell += ch;
  }
  table.at(-1).push(cell);

  const [header, ...lines] = table;
  return lines
    .filter((line) => line.some((value) => value.trim() !== ""))
    .map((line) => Object.fromEntries(header.map((name, i) => [name.trim(), (line[i] ?? "").trim()])));
}
