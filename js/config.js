// =====================================================================
// config.js: the settings you will edit most often.
// =====================================================================

// The CSV file with one row per place (pin) on the map.
export const ordersCsvUrl = "data/religious-orders.csv";

// OPTIONAL: once you have published the places from ArcGIS Pro to ArcGIS
// Online (see the guide), paste that layer's item ID here, between the
// quotes. The page will then read the places from ArcGIS Online, so edits
// you make in Pro or Map Viewer show up here. Leave it "" to keep using
// the CSV file above. The layer must keep the same column names.
export const placesPortalItemId = "";

// The CSV file with one row per place PER POEM: what each poem says
// about each place. Add rows here when you add a new poem.
export const poemMentionsCsvUrl = "data/poem-mentions.csv";

// ---------------------------------------------------------------------
// The poems shown in the "Read the poems" panel.
//
//   id        must be the same as the poem_id column in poem-mentions.csv
//   title     the name shown in the panel
//   textUrl   a plain text file with the poem: one line of verse per line,
//             a blank line between stanzas, and an optional stanza label on
//             a line that starts with "#" (e.g. "# III"). Labels and blank
//             lines are not counted, so line 1 is the first line of verse.
//   edition   which printed edition the text and line numbers come from
//   sourceUrl where to read it online
//
// The "lines" column of poem-mentions.csv must use the line numbers of
// THIS text, e.g. "85–96" or "13–16, 25–28".
// ---------------------------------------------------------------------
export const poems = [
  {
    id: "ordres-de-paris",
    title: "Les ordres de Paris",
    textUrl: "data/poems/ordres-de-paris.txt",
    edition: "Jubinal 1839, vol. 1, pp. 158–169",
    sourceUrl: "https://fr.wikisource.org/wiki/Rutebeuf_-_%C5%92uvres_compl%C3%A8tes,_1839/Les_ordres_de_Paris"
  },
  {
    id: "chanson-des-ordres",
    title: "La chanson des ordres",
    textUrl: "data/poems/chanson-des-ordres.txt",
    edition: "Jubinal 1839, vol. 1, pp. 170–174",
    sourceUrl: "https://fr.wikisource.org/wiki/Rutebeuf_-_%C5%92uvres_compl%C3%A8tes,_1839/Des_ordres"
  }
];

// The colour used to highlight places when you click a line or a place
// name in the poem panel.
export const highlightColor = "#ffb000"; // amber

// The 3D page that opens when a row has a model_url.
export const scenePageUrl = "scene.html";

// ---------------------------------------------------------------------
// Historic map images.
// Each entry becomes one layer you can switch on/off and fade.
//
//   id       a short unique name, no spaces
//   title    the name shown in the layer list
//   url      the image file inside the images/ folder
//   opacity  starting transparency: 0 = invisible, 1 = solid
//   visible  true = shown when the page opens
//   georeference  WHERE the image sits on the modern map.
//
// "control-points" georeference: each control point ties one pixel of
// the image (sourcePoint, x = pixels from the left edge, y = pixels from
// the top edge) to a real place (mapPoint, x = longitude, y = latitude).
//   2 points = move + scale + rotate
//   3 points = also skew (best for most old maps)
//   4 points = also perspective (good for bird's-eye views)
// width and height are the image's size in pixels.
//
// You can also get this block from the "Align a historic map" panel:
// drag the image into place, click "Show alignment code", and paste.
//
// ADDING A NEW IMAGE: put the file in images/, type a comma after the
// last map's closing "}" below, and paste a block like this after it:
//   {
//     id: "my-new-map",
//     title: "Name shown in the layer list",
//     url: "images/my-new-map.jpg",
//     opacity: 0.7,
//     visible: true
//   }
// With no georeference, the image appears over the centre of Paris.
// Align it with the panel, then paste the code it gives you into the block.
//
// A MAP YOU GEOREFERENCED IN ArcGIS PRO and published to ArcGIS Online
// (as a tile layer or imagery layer) is added by its item ID instead of
// a url. The ID is the long code at the end of the item page's address,
// after "id=". No georeference block is needed: Pro already placed it.
//   {
//     id: "plan-de-bale-pro",
//     title: "Plan de Bâle (georeferenced in ArcGIS Pro)",
//     portalItemId: "PASTE_THE_ITEM_ID_HERE",
//     opacity: 0.7,
//     visible: true
//   }
// ---------------------------------------------------------------------
export const historicMaps = [
  {
    id: "convents",
    title: "Religious houses of Paris, c. 1300 (modern reconstruction)",
    url: "images/convents-map.png",
    opacity: 0.75,
    visible: true,
    georeference: {
      type: "control-points",
      width: 1328,
      height: 1422,
      // Best fit through 14 landmarks that appear on this map (Dec 2026).
      // The three points below are drawn from that fit: each sits within
      // 30–60 m of its real landmark, and the whole map is off by about
      // 50 m on average (it was about 130 m with the old 3 points).
      // The 14 landmarks are listed in data/control-points/convents-map.csv.
      controlPoints: [
        // The medieval Louvre (west part of today's Cour Carrée)
        { sourcePoint: { x: 205, y: 530 }, mapPoint: { x: 2.33718, y: 48.8603, spatialReference: { wkid: 4326 } } },
        // The Bastille (west side of today's Place de la Bastille)
        { sourcePoint: { x: 1290, y: 935 }, mapPoint: { x: 2.36828, y: 48.85335, spatialReference: { wkid: 4326 } } },
        // Tour de la Tournelle, where Philippe Auguste's wall met the Seine (Pont de la Tournelle)
        { sourcePoint: { x: 850, y: 1100 }, mapPoint: { x: 2.35612, y: 48.8501, spatialReference: { wkid: 4326 } } }
      ]
    }
  },
  {
    id: "plan-de-bale",
    title: "Plan de Bâle (Truschet & Hoyau), c. 1550",
    url: "images/plan-de-bale-c1550.jpg",
    opacity: 0.6,
    visible: false,
    georeference: {
      type: "control-points",
      width: 1470,
      height: 2048,
      // This old map is a bird's-eye view, drawn out of proportion (the
      // Left Bank is drawn about twice too deep), so no single stretch can
      // make it line up everywhere. These 3 points fit the centre (Cité,
      // Louvre, Marais) to within about 60 m and most of the Left Bank to
      // within about 170 m, but the far west (Saint-Germain-des-Prés) is
      // about 750 m off. In Dec 2026 we tested best fits through 10
      // landmarks (3- and 4-point): they were worse in the centre and
      // warped the Left Bank, so we kept these. The real fix is to
      // georeference it in ArcGIS Pro with many points and the "Spline"
      // method (see the guide). A starter list of landmarks is in
      // data/control-points/plan-de-bale.csv.
      controlPoints: [
        // The Louvre (labelled "LE LOVVRE", north bank)
        { sourcePoint: { x: 390, y: 975 }, mapPoint: { x: 2.3378, y: 48.8603, spatialReference: { wkid: 4326 } } },
        // Notre-Dame, west front with its two towers
        { sourcePoint: { x: 818, y: 1222 }, mapPoint: { x: 2.349, y: 48.853, spatialReference: { wkid: 4326 } } },
        // The Bastille (labelled "LA BASTILLE", end of rue Saint-Antoine)
        { sourcePoint: { x: 1290, y: 865 }, mapPoint: { x: 2.369, y: 48.8532, spatialReference: { wkid: 4326 } } }
      ]
    }
  }
];

// ---------------------------------------------------------------------
// Pin colours, one per value of the "category" column in the CSV.
// To add a category: add a line here ("Name": "#colour",) and type the
// same Name, spelled exactly the same, in the category column of the CSV.
// Colours are hex codes; pick one at https://htmlcolorcodes.com
// ---------------------------------------------------------------------
export const categoryColors = {
  "Religious orders": "#d62728", // red
  "University of Paris": "#1f6fd1", // blue
  "Specific places": "#2ca02c" // green
};

// ---------------------------------------------------------------------
// Pin sizes, from the "mentions" column of poem-mentions.csv, added up
// over all poems (or over the one poem chosen in the "Poems" filter).
// A place named fewestMentions times or fewer gets the
// smallest dot; mostMentions times or more gets the largest; in between
// grows smoothly. Raise mostMentions as your counts grow.
// ---------------------------------------------------------------------
export const pinSizes = {
  fewestMentions: 1,
  mostMentions: 10,
  smallestDot: 8, // in pixels
  largestDot: 30
};
