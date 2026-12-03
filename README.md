# Rutebeuf's Paris: the religious orders

**Live map: https://amandawexler.github.io/rutebeuf-map/**

An interactive map of the religious houses of 13th-century Paris that the poet
Rutebeuf names in two satirical poems, *Les ordres de Paris* and *La chanson des
ordres*. It is part of a project mapping the social geographies of Rutebeuf's work:
the places in his poems, the people one meets there, and what the poems say about
those spaces.

## What you can do on the map

- **Read the poems.** The left panel shows the full text of both poems with line
  numbers. Pick a poem from the drop-down.
- **Click a line or a place name.** Underlined lines name a place. Clicking one,
  or a red place button above a stanza, zooms the map to that place and rings it
  in amber. "Highlight every place in this poem" shows them all.
- **Click a pin.** The popup gives the order, its site, what each poem says about
  it (quote, people, interaction, environment) and a button that jumps to its lines.
- **Compare maps through time.** The layer list (top right) turns the historic maps
  on and off, with an opacity slider for each:
  - Religious houses of Paris c. 1300 (a modern reconstruction)
  - The *Plan de Bâle* by Truschet & Hoyau, c. 1550
- **Filter by poem.** "Show places named in" (top left) keeps only one poem's places.
  Dot size shows how often a place is mentioned.

A 3D view for building reconstructions is at `scene.html`.

## The texts

Both poems are shown in Achille Jubinal's edition, *Œuvres complètes de Rutebeuf*
(Paris: Pannier, 1839), vol. 1, pp. 158–174, which is in the public domain
([Les ordres de Paris](https://fr.wikisource.org/wiki/Rutebeuf_-_%C5%92uvres_compl%C3%A8tes,_1839/Les_ordres_de_Paris),
[Des ordres / La chanson des ordres](https://fr.wikisource.org/wiki/Rutebeuf_-_%C5%92uvres_compl%C3%A8tes,_1839/Des_ordres)
on Wikisource). Line numbers count lines of verse in that text. Where Michel Zink's
edition (Garnier, 1990) numbers lines differently, his numbers are given in the notes.

## How it is built

Plain HTML, CSS and JavaScript, using the
[ArcGIS Maps SDK for JavaScript](https://developers.arcgis.com/javascript/) 5.1,
hosted on GitHub Pages. There is no build step: edit a file, push, and the site updates.

| File | What it holds |
| --- | --- |
| `index.html` | The page: poem panel on the left, map on the right |
| `js/config.js` | **The settings you edit most:** historic maps and their alignment, the poems list, pin colours and sizes, optional ArcGIS Online item IDs |
| `js/app.js` | Puts the layers on the map; opacity sliders; highlighting; the "Align a historic map" tool |
| `js/layers.js` | Builds the layers and the pin popups; reads the CSV files |
| `js/poems.js` | The poem panel |
| `data/religious-orders.csv` | One row per place (pin): names, category, coordinates, how sure the position is |
| `data/poem-mentions.csv` | One row per place per poem: lines, quote, mentions, people, interaction, environment, notes. Linked to the places by `place_id` = `id` |
| `data/poems/*.txt` | The poem texts, one line of verse per line, a blank line between stanzas |
| `data/control-points/*.csv` | Landmarks used to align each historic map (pixel in the image + real longitude/latitude) |
| `images/` | The historic map images |

## Editing

- **Places and poem rows:** edit the two CSV files (or the Google Sheet they come
  from, then download each tab as CSV into `data/`), and push.
- **A new poem:** add its text file to `data/poems/`, an entry to `poems` in
  `js/config.js`, and its rows to `poem-mentions.csv`.
- **A new historic map:** put the image in `images/` and add an entry to
  `historicMaps` in `js/config.js`; align it with the "Align a historic map" panel.
- **ArcGIS Pro:** places and maps published from ArcGIS Pro to ArcGIS Online can
  replace the CSV (`placesPortalItemId`) or add a georeferenced map (`portalItemId`)
  in `js/config.js`.

To try changes before pushing, open the folder in VS Code and use the Live Server
extension (right-click `index.html` > Open with Live Server).

## Background map

Without an ArcGIS API key the map uses OpenStreetMap. To use Esri's basemap, create a
key in a free ArcGIS Location Platform account, restrict it to
`https://amandawexler.github.io`, and paste it into `index.html` and `scene.html`
in place of `PASTE_YOUR_API_KEY_HERE`.

## Credits

Research and mapping: Amanda Wexler. Map data © OpenStreetMap contributors and Esri.
