// =====================================================================
// app.js: puts everything on the 2D map (index.html).
// =====================================================================

import { historicMaps, highlightColor } from "./config.js";
import { createHistoricMapLayers, createOrdersLayer, listPoems, showPoem } from "./layers.js";
import { setupPoemPanel } from "./poems.js";

// SDK classes for the highlight rings
const [Graphic, GraphicsLayer, HighlightOptions] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js",
  "@arcgis/core/views/support/HighlightOptions.js"
]);

// ---------------------------------------------------------------------
// 1. Find the map on the page and wait until it is ready
// ---------------------------------------------------------------------
const mapElement = document.querySelector("arcgis-map");
const layerList = document.querySelector("arcgis-layer-list");

// Add an opacity slider under every layer in the layer list.
// (Set this BEFORE the layers are added, so every item gets one.)
layerList.listItemCreatedFunction = addOpacitySlider;

// Wait until the map component has started up
await mapElement.componentOnReady();

// Open the legend and layer list at the start, except on a phone-sized
// screen, where they would cover the whole map
if (window.innerWidth >= 700) {
  for (const expand of document.querySelectorAll("arcgis-expand")) expand.expanded = true;
}

// Use the Esri basemap if you pasted an API key in index.html,
// otherwise fall back to OpenStreetMap, which needs no key.
const apiKey = window.esriConfig?.apiKey || "";
const hasApiKey = apiKey !== "" && !apiKey.startsWith("PASTE_");
mapElement.basemap = hasApiKey ? "arcgis/light-gray" : "osm";

await mapElement.viewOnReady();

// ---------------------------------------------------------------------
// 2. Add the layers. Order matters: first = bottom, last = top.
// ---------------------------------------------------------------------
const historicLayers = await createHistoricMapLayers();
const ordersLayer = await createOrdersLayer();

// A layer for the amber rings drawn around highlighted places.
// listMode "hide" keeps it out of the layer list.
const ringsLayer = new GraphicsLayer({ id: "highlight-rings", listMode: "hide" });

mapElement.map.addMany([...historicLayers, ringsLayer, ordersLayer]);

// ---------------------------------------------------------------------
// 2b. The "Poems" filter: show the places of one poem, or all of them
// ---------------------------------------------------------------------
const poemSelect = document.getElementById("poem-select");
for (const poem of listPoems()) {
  const option = document.createElement("option");
  option.value = poem.id;
  option.textContent = poem.title;
  poemSelect.appendChild(option);
}
poemSelect.addEventListener("change", () => showPoem(ordersLayer, poemSelect.value));

// ---------------------------------------------------------------------
// 2c. Highlighting places (used by the poem panel)
// ---------------------------------------------------------------------
// A named highlight style, in the colour set in config.js
mapElement.highlights.add(
  new HighlightOptions({ name: "poem", color: highlightColor, haloOpacity: 1, fillOpacity: 0.6 })
);
const ordersLayerView = await mapElement.view.whenLayerView(ordersLayer);
let currentHighlight = null; // so the next click can remove the last highlight

async function highlightPlaces(placeIds, poemId) {
  // Remove the previous highlight and rings
  currentHighlight?.remove();
  currentHighlight = null;
  ringsLayer.removeAll();
  if (placeIds.length === 0) return;

  // If the "Show places named in" filter is set to the OTHER poem, the
  // places might be hidden, so switch the filter to this poem.
  if (poemSelect.value !== "all" && poemSelect.value !== poemId) {
    poemSelect.value = poemId;
    showPoem(ordersLayer, poemId);
  }

  // Find the pins whose id is in the list
  const query = ordersLayer.createQuery();
  query.where = `id IN (${placeIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(",")})`;
  query.returnGeometry = true;
  const { features } = await ordersLayer.queryFeatures(query);
  if (features.length === 0) return;

  // Highlight the pins, and draw a big amber ring around each one
  currentHighlight = ordersLayerView.highlight(features, { name: "poem" });
  for (const feature of features) {
    ringsLayer.add(
      new Graphic({
        geometry: feature.geometry,
        symbol: {
          type: "simple-marker",
          style: "circle",
          size: 40,
          color: [255, 176, 0, 0.25],
          outline: { color: highlightColor, width: 3 }
        }
      })
    );
  }

  // Move the map to show them: one place = zoom in, several = fit them all
  mapElement.closePopup();
  const geometries = features.map((feature) => feature.geometry);
  const target = geometries.length === 1 ? { target: geometries[0], zoom: Math.max(mapElement.zoom, 16) } : geometries;
  // .catch: if you click again while the map is still moving, the first
  // move is cancelled; that is fine, so ignore the error it reports.
  await mapElement.goTo(target, { duration: 800 }).catch(() => {});
}

// Names for the place buttons in the poem panel: { "jacobins": "Jacobins", ... }
const placeNames = {};
const allPlaces = await ordersLayer.queryFeatures({ where: "1=1", outFields: ["id", "short_name"] });
for (const feature of allPlaces.features) {
  placeNames[feature.attributes.id] = feature.attributes.short_name;
}

await setupPoemPanel({ highlight: highlightPlaces, placeNames });

// ---------------------------------------------------------------------
// 3. The opacity slider
// ---------------------------------------------------------------------
function addOpacitySlider(event) {
  const item = event.item;
  const layer = item.layer;
  if (!layer) return;

  const wrapper = document.createElement("div");
  wrapper.className = "opacity-slider";

  const label = document.createElement("label");
  label.textContent = `Opacity: ${Math.round(layer.opacity * 100)}%`;

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "100";
  slider.value = String(Math.round(layer.opacity * 100));

  // Every time the slider moves, change the layer's opacity
  slider.addEventListener("input", () => {
    layer.opacity = Number(slider.value) / 100;
    label.textContent = `Opacity: ${slider.value}%`;
  });

  wrapper.append(label, slider);

  item.panel = {
    content: wrapper,
    icon: "transparency",
    title: "Opacity",
    open: layer.type === "media" // historic maps start with the slider showing
  };
}

// ---------------------------------------------------------------------
// 4. The "Align a historic map" panel
// ---------------------------------------------------------------------
const alignSelect = document.getElementById("align-select");
const alignTool = document.getElementById("align-tool");
const alignStart = document.getElementById("align-start");
const alignExport = document.getElementById("align-export");
const alignOutput = document.getElementById("align-output");

// Fill the drop-down with the historic maps from config.js
for (const entry of historicMaps) {
  const option = document.createElement("option");
  option.value = entry.id;
  option.textContent = entry.title;
  alignSelect.appendChild(option);
}

let activeLayerView = null; // the map being aligned right now (or null)

alignStart.addEventListener("click", async () => {
  if (activeLayerView) {
    stopAligning();
    return;
  }
  const layer = mapElement.map.findLayerById(alignSelect.value);
  layer.visible = true;

  const layerView = await mapElement.view.whenLayerView(layer);
  layerView.interactionOptions.tool = alignTool.value;
  layerView.interactive = true;
  layerView.selectedElement = layer.source.elements.at(0);

  mapElement.popupDisabled = true; // so clicks move the image instead of opening popups
  activeLayerView = layerView;
  alignStart.textContent = "Stop aligning";
  alignExport.disabled = false;
  alignSelect.disabled = true;
});

alignTool.addEventListener("change", () => {
  if (activeLayerView) activeLayerView.interactionOptions.tool = alignTool.value;
});

alignExport.addEventListener("click", () => {
  const layer = activeLayerView.layer;
  const element = layer.source.elements.at(0);
  const code = describeGeoreference(element.georeference);
  alignOutput.value = `georeference: ${JSON.stringify(code, null, 2)}`;
  alignOutput.select();
});

function stopAligning() {
  activeLayerView.interactive = false;
  activeLayerView.selectedElement = null;
  activeLayerView = null;
  mapElement.popupDisabled = false;
  alignStart.textContent = "Start aligning";
  alignSelect.disabled = false;
}

// Turns the image's current position into text you can paste into config.js
function describeGeoreference(georeference) {
  const lonLat = (point) => ({
    x: round(point.longitude),
    y: round(point.latitude),
    spatialReference: { wkid: 4326 }
  });

  if (georeference.type === "control-points") {
    return {
      type: "control-points",
      width: georeference.width,
      height: georeference.height,
      controlPoints: georeference.controlPoints.map((cp) => ({
        sourcePoint: { x: round(cp.sourcePoint.x), y: round(cp.sourcePoint.y) },
        mapPoint: lonLat(cp.mapPoint)
      }))
    };
  }
  if (georeference.type === "corners") {
    return {
      type: "corners",
      topLeft: lonLat(georeference.topLeft),
      topRight: lonLat(georeference.topRight),
      bottomRight: lonLat(georeference.bottomRight),
      bottomLeft: lonLat(georeference.bottomLeft)
    };
  }
  // "extent-and-rotation"
  return {
    type: "extent-and-rotation",
    extent: georeference.extent.toJSON(),
    rotation: georeference.rotation
  };
}

function round(value) {
  return Math.round(value * 1e6) / 1e6;
}
