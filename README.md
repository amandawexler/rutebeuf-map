# Rutebeuf's Paris: the religious orders

A web map (ArcGIS Maps SDK for JavaScript 5.1) of the places named in Rutebeuf's
poems ("Les ordres de Paris", "La chanson des ordres"), over georeferenced historic
maps of Paris.

- `index.html`: the poem panel (left) and the 2D map (poem filter, layer list, opacity sliders, pins, align tool)
- `js/poems.js`: the poem panel: numbered lines, place buttons, click to highlight on the map
- `scene.html`: the 3D view, ready for building reconstructions
- `js/config.js`: historic maps, their alignment, pin colours and sizes, data file names
- `data/religious-orders.csv`: one row per place (pin): names, category, coordinates, links
- `data/poem-mentions.csv`: one row per place per poem: quote, lines, mentions, notes.
  Linked to the places by `place_id` = `id`. Dot sizes are the sum of `mentions`.
- `data/poems/*.txt`: the poem texts (Jubinal 1839), one line of verse per line.
  The `lines` column of `poem-mentions.csv` uses these line numbers.
- `data/control-points/*.csv`: landmarks used to align each historic map
  (pixel position in the image + real longitude/latitude), for ArcGIS Pro too
- `images/`: the historic map images

The data is kept in a Google Sheet with two tabs (`places`, `poem-mentions`).
After editing, download each tab with File > Download > CSV and save them over
the two files in `data/`. A new poem needs new rows, a text file in `data/poems/`, and one entry in the
`poems` list in `js/config.js`.

ArcGIS Pro is the editing hub: see the guide "End-of-semester: poems, highlights
and ArcGIS Pro". Layers published from Pro to ArcGIS Online can replace the CSV
(`placesPortalItemId` in `js/config.js`) or add historic maps (`portalItemId`).

Before publishing, paste your ArcGIS API key into `index.html` and `scene.html`
(look for `PASTE_YOUR_API_KEY_HERE`). Without a key the map falls back to OpenStreetMap.

Run locally with the VS Code "Live Server" extension; publish with GitHub Pages.
