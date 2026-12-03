// =====================================================================
// poems.js: the "Read the poems" panel on the left of index.html.
//
// It shows the text of each poem from config.js with line numbers.
// Lines that poem-mentions.csv ties to a place are underlined and can be
// clicked; each stanza also lists its places as buttons. Clicking either
// one highlights those places on the map.
// =====================================================================

import { poems } from "./config.js";
import { getPoemMentions, parseLines } from "./layers.js";

// The parts of the panel, from index.html
const poemSelect = document.getElementById("poem-text-select");
const poemMeta = document.getElementById("poem-meta");
const poemText = document.getElementById("poem-text");
const highlightAllButton = document.getElementById("poem-highlight-all");
const clearButton = document.getElementById("poem-clear");
const status = document.getElementById("poem-status");

// Filled in by setupPoemPanel()
let highlightOnMap = async () => {}; // the function in app.js that highlights places
let placeNames = {}; // { "jacobins": "Jacobins", ... }

// What the panel is showing right now
let currentPoem = null; // one entry of the poems list in config.js
let linePlaces = new Map(); // line number -> list of place ids named there
let placeLines = new Map(); // place id -> list of line numbers in this poem

// ---------------------------------------------------------------------
// 1. Start-up: called once from app.js
// ---------------------------------------------------------------------
export async function setupPoemPanel(options) {
  highlightOnMap = options.highlight;
  placeNames = options.placeNames;

  // One choice in the drop-down per poem in config.js
  for (const poem of poems) {
    const option = document.createElement("option");
    option.value = poem.id;
    option.textContent = poem.title;
    poemSelect.appendChild(option);
  }

  poemSelect.addEventListener("change", () => showPoemText(poemSelect.value));
  highlightAllButton.addEventListener("click", () => selectPlaces([...placeLines.keys()], "every place in this poem"));
  clearButton.addEventListener("click", () => selectPlaces([], ""));

  // The "Show lines ... in the poem" button inside a map popup
  document.addEventListener("show-lines", async (event) => {
    const { poemId, placeId } = event.detail;
    if (currentPoem?.id !== poemId) {
      poemSelect.value = poemId;
      await showPoemText(poemId);
    }
    await selectPlaces([placeId], placeNames[placeId] || placeId);
  });

  if (poems.length > 0) await showPoemText(poems[0].id);
}

// ---------------------------------------------------------------------
// 2. Show one poem's text
// ---------------------------------------------------------------------
async function showPoemText(poemId) {
  currentPoem = poems.find((poem) => poem.id === poemId);
  buildLineIndex(poemId);

  // The edition and a link to the online text
  poemMeta.replaceChildren();
  poemMeta.append(`${currentPoem.edition} · `);
  const link = document.createElement("a");
  link.href = currentPoem.sourceUrl;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "read it online";
  poemMeta.append(link);

  // Read the text file and turn it into stanzas of numbered lines
  const response = await fetch(currentPoem.textUrl, { cache: "no-cache" }); // always check for a newer file
  const stanzas = splitIntoStanzas(await response.text());

  poemText.replaceChildren();
  for (const stanza of stanzas) poemText.appendChild(drawStanza(stanza));

  selectPlaces([], "");
}

// Works out which places each line names, from poem-mentions.csv
function buildLineIndex(poemId) {
  linePlaces = new Map();
  placeLines = new Map();
  for (const row of getPoemMentions()) {
    if (row.poem_id !== poemId) continue;
    const lines = parseLines(row.lines);
    placeLines.set(row.place_id, [...(placeLines.get(row.place_id) || []), ...lines]);
    for (const n of lines) {
      if (!linePlaces.has(n)) linePlaces.set(n, []);
      if (!linePlaces.get(n).includes(row.place_id)) linePlaces.get(n).push(row.place_id);
    }
  }
}

// Text file -> [{ label: "III", lines: [{ number: 25, text: "..." }, ...] }, ...]
// Blank lines start a new stanza; lines starting with "#" are labels.
function splitIntoStanzas(text) {
  const stanzas = [];
  let current = null;
  let number = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "") {
      current = null; // the next line of verse starts a new stanza
    } else if (line.startsWith("#")) {
      current = { label: line.slice(1).trim(), lines: [] };
      stanzas.push(current);
    } else {
      if (!current) {
        current = { label: "", lines: [] };
        stanzas.push(current);
      }
      number += 1;
      current.lines.push({ number, text: line });
    }
  }
  return stanzas;
}

// Builds the HTML for one stanza
function drawStanza(stanza) {
  const section = document.createElement("section");
  section.className = "stanza";

  if (stanza.label) {
    const heading = document.createElement("h3");
    heading.textContent = stanza.label;
    section.appendChild(heading);
  }

  // A button for each place named somewhere in this stanza
  const idsInStanza = [];
  for (const line of stanza.lines) {
    for (const id of linePlaces.get(line.number) || []) {
      if (!idsInStanza.includes(id)) idsInStanza.push(id);
    }
  }
  if (idsInStanza.length > 0) {
    const chips = document.createElement("div");
    chips.className = "place-chips";
    for (const id of idsInStanza) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "place-chip";
      chip.dataset.place = id;
      chip.textContent = placeNames[id] || id;
      chip.addEventListener("click", () => selectPlaces([id], placeNames[id] || id));
      chips.appendChild(chip);
    }
    section.appendChild(chips);
  }

  // The lines themselves
  for (const line of stanza.lines) {
    const row = document.createElement("div");
    row.className = "verse";
    row.dataset.line = line.number;

    const number = document.createElement("span");
    number.className = "line-number";
    number.textContent = line.number;

    const words = document.createElement("span");
    words.className = "line-text";
    words.textContent = line.text;
    row.append(number, words);

    // A line that names a place can be clicked (or reached with Tab + Enter)
    const ids = linePlaces.get(line.number);
    if (ids) {
      row.classList.add("cited");
      row.tabIndex = 0;
      row.setAttribute("role", "button");
      row.title = `Show on the map: ${ids.map((id) => placeNames[id] || id).join(", ")}`;
      const choose = () => selectPlaces(ids, ids.map((id) => placeNames[id] || id).join(", "));
      row.addEventListener("click", choose);
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          choose();
        }
      });
    }
    section.appendChild(row);
  }
  return section;
}

// ---------------------------------------------------------------------
// 3. Select places: mark their lines here and highlight them on the map
// ---------------------------------------------------------------------
async function selectPlaces(placeIds, description) {
  // Every line that names one of the chosen places
  const lines = new Set(placeIds.flatMap((id) => placeLines.get(id) || []));

  for (const row of poemText.querySelectorAll(".verse")) {
    row.classList.toggle("selected", lines.has(Number(row.dataset.line)));
  }
  for (const chip of poemText.querySelectorAll(".place-chip")) {
    chip.classList.toggle("selected", placeIds.includes(chip.dataset.place));
  }

  // Scroll to the first marked line, so it is in view
  const first = poemText.querySelector(".verse.selected");
  if (first) first.scrollIntoView({ block: "center", behavior: "smooth" });

  status.textContent = placeIds.length ? `Highlighted on the map: ${description}` : "";
  clearButton.hidden = placeIds.length === 0;

  await highlightOnMap(placeIds, currentPoem?.id);
}
