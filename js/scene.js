// =====================================================================
// scene.js: the 3D view (scene.html). Shows the same layers as the
// 2D map, plus 3D models for any row of the CSV that has a model_url.
// =====================================================================

import { createHistoricMapLayers, createOrdersLayer } from "./layers.js";

const [Graphic, GraphicsLayer] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js"
]);

const sceneElement = document.querySelector("arcgis-scene");
await sceneElement.componentOnReady(); // wait until the 3D view component has started

const apiKey = window.esriConfig?.apiKey || "";
const hasApiKey = apiKey !== "" && !apiKey.startsWith("PASTE_");
sceneElement.basemap = hasApiKey ? "arcgis/light-gray" : "osm";

await sceneElement.viewOnReady();
if (hasApiKey) sceneElement.map.ground = "world-elevation"; // real terrain (needs the key)

// Same layers as the 2D map
const ordersLayer = await createOrdersLayer();
ordersLayer.elevationInfo = { mode: "relative-to-ground", offset: 5 }; // lift pins above the draped maps
const modelsLayer = new GraphicsLayer({ title: "3D reconstructions" });
const historicLayers = await createHistoricMapLayers();
sceneElement.map.addMany([...historicLayers, ordersLayer, modelsLayer]);

// Read every row of the CSV and place a 3D model where model_url is filled in.
// model_url must point to a .glb or .gltf file, for example "models/cordeliers.glb".
const { features } = await ordersLayer.queryFeatures({
  where: "1=1",
  outFields: ["*"],
  returnGeometry: true
});

for (const feature of features) {
  const a = feature.attributes;
  if (!a.model_url) continue;

  modelsLayer.add(
    new Graphic({
      geometry: feature.geometry,
      attributes: a,
      symbol: {
        type: "point-3d",
        symbolLayers: [
          {
            type: "object",
            resource: { href: new URL(a.model_url, document.baseURI).href },
            height: Number(a.model_height_m) || 20, // real-world height in metres
            heading: Number(a.model_heading) || 0, // rotation in degrees, clockwise from north
            anchor: "bottom"
          }
        ]
      },
      popupTemplate: ordersLayer.popupTemplate
    })
  );
}

// If the page was opened as scene.html?id=cordeliers, fly to that place
const wantedId = new URLSearchParams(location.search).get("id");
const wanted = features.find((f) => f.attributes.id === wantedId);
if (wanted) {
  await sceneElement.goTo({ target: wanted.geometry, zoom: 17, tilt: 60 });
}
