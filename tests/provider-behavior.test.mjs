import test from "node:test";
import strict from "node:assert/strict";

global.window = { customCards: [] };

const registry = new Map();
global.customElements = {
  get: (name) => registry.get(name),
  define: (name, value) => registry.set(name, value),
};

global.HTMLElement = class {
  attachShadow() {
    this.shadowRoot = {
      innerHTML: "",
      querySelector: () => null,
      querySelectorAll: () => [],
    };
    return this.shadowRoot;
  }

  dispatchEvent(event) {
    this.lastEvent = event;
    return true;
  }
};

global.CustomEvent = class {
  constructor(type, options = {}) {
    this.type = type;
    Object.assign(this, options);
  }
};

await import(`file:///${process.cwd().replace(/\\/g, "/")}/river-wise-card.js`);

const RiverWiseCard = registry.get("river-wise-card");
const RiverWiseCardEditor = registry.get("river-wise-card-editor");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const station = {
  uuid: "a6ee8177-107b-47dd-bcfd-30960ccc6e9c",
  number: "2730010",
  shortname: "KÖLN",
  longname: "KÖLN",
  water: { shortname: "RHEIN", longname: "RHEIN" },
  timeseries: [
    {
      shortname: "Q",
      unit: "m³/s",
      currentMeasurement: { timestamp: "2026-07-31T15:00:00+02:00", value: 643 },
    },
    {
      shortname: "W",
      unit: "cm",
      currentMeasurement: {
        timestamp: "2026-07-31T15:15:00+02:00",
        value: 70,
        stateMnwMhw: "low",
        stateNswHsw: "normal",
      },
    },
  ],
};

{
  const card = new RiverWiseCard();
  card.config = {
    provider: "de_pegelonline",
    gauge: station.uuid,
    de_station: station.uuid,
    title: "Cologne Rhine",
    show_forecast: true,
  };
  const measurements = Array.from({ length: 400 }, (_, index) => ({
    timestamp: new Date(Date.UTC(2026, 6, 27, 0, index * 15)).toISOString(),
    value: index / 10,
  }));
  const requested = [];
  card.fetchJson = async (url) => {
    requested.push(url);
    return url.includes("measurements.json") ? measurements : station;
  };
  const debug = {
    fallbackBehavior: [],
    missingFields: [],
  };

  const model = await card.loadDePegelonline(debug);

  assert(requested.length === 2, "Germany provider should request station metadata and measurement history");
  assert(requested.some((url) => url.includes("start=P7D")), "Germany provider should request seven days of history");
  assert(model.provider === "de_pegelonline", "Germany provider should identify its normalized model");
  assert(model.id === "2730010", "Germany model should expose the public station number");
  assert(model.name === "KÖLN" && model.riverName === "RHEIN", "Germany model should preserve station and waterway names");
  assert(model.stage === 70 && model.stageUnit === "cm", "Germany model should use the current W measurement");
  assert(model.flow === 643 && model.flowUnit === "m³/s", "Germany model should expose current Q discharge when available");
  assert(model.category === "Low Water", "Germany model should map the official low-water state");
  assert(model.forecastPoints.length === 0 && model.crest === null, "Germany model should remain observed-only");
  assert(model.observedPoints.length <= 288, "Germany history should be downsampled for bounded rendering");
  assert(model.observedPoints.at(-1).stage === 39.9, "Germany history should preserve the newest measurement");
  assert(model.attribution.includes("PEGELONLINE"), "Germany model should include provider attribution");
}

{
  const card = new RiverWiseCard();
  card.config = { provider: "de_pegelonline" };
  assert(card.deWaterCategory({ stateMnwMhw: "high" }) === "High Water", "high official state should map to High Water");
  assert(card.deWaterCategory({ stateMnwMhw: "normal" }) === "Normal", "normal official state should map to Normal");
  assert(card.deWaterCategory({}) === "Unknown", "missing official state should map to Unknown");
  assert(card.pickDeTimeseries(station.timeseries, "W").unit === "cm", "water-level timeseries selection should use W");
  assert(card.pickDeTimeseries(station.timeseries, "Q").unit === "m³/s", "discharge timeseries selection should use Q");
}

{
  const editor = new RiverWiseCardEditor();
  editor.config = { provider: "de_pegelonline", gauge: station.uuid, de_station: station.uuid };
  editor.deStationOptions = [
    station,
    {
      uuid: "second-station",
      number: "1234567",
      shortname: "HAMBURG",
      longname: "HAMBURG",
      water: { longname: "ELBE" },
      timeseries: [{ shortname: "W", unit: "cm" }],
    },
  ];
  editor.deStationFilter = "rhein";
  editor.deStationLoading = false;
  editor.deStationError = "";

  assert(editor.hasUsableDeWaterLevel(station), "editor should accept PEGELONLINE stations with a W timeseries");
  assert(editor.filteredDeStationOptions().length === 1, "German station filter should match the waterway name");
  assert(editor.filteredDeStationOptions()[0].uuid === station.uuid, "German station filter should preserve the matching station");
  assert(editor.renderDeStationOptions().includes("2730010"), "German station selector should render the public station number");
  assert(editor.renderDeEditor().includes('data-key="de_station"'), "visual editor should render manual German station lookup");
}

const earlier = "2026-10-01T01:00:00.000Z";
const later = "2026-10-01T02:00:00.000Z";
const debugData = () => ({ fallbackBehavior: [], missingFields: [] });

function usModel(card, status, data, forecast = []) {
  card.config = { gauge: "US1", show_forecast: true };
  return card.normalize(
    { lid: "US1", status: { observed: status } },
    { data, primaryUnits: "ft", secondaryUnits: "cfs" },
    { data: forecast },
    debugData(),
  );
}

test("NWPS sorts readings and forecasts and uses the newest dated observation", () => {
  const card = new RiverWiseCard();
  const data = [
    { validTime: later, primary: 0, secondary: 43 },
    { validTime: earlier, primary: 3, secondary: 99 },
  ];
  const model = usModel(card, { primary: 3, secondary: 99, validTime: earlier }, data, data);
  strict.equal(model.stage, 0);
  strict.equal(model.flow, 43);
  strict.equal(model.updated, later);
  strict.equal(model.debug.lastUpdateTime, later);
  strict.equal(model.trend.label, "falling");
  strict.equal(model.category, "Unknown");
  strict.deepEqual(model.observedPoints.map(p => p.stage), [3, 0]);
  strict.deepEqual(model.forecastPoints.map(p => p.stage), [3, 0]);
  strict.equal(model.crest.stage, 3);
  strict.equal(data[0].validTime, later);
});

test("an invalid status cannot lend its timestamp to a fallback stage", () => {
  const card = new RiverWiseCard();
  const series = [{ validTime: earlier, primary: 0, secondary: 0 }];
  for (const status of [
    { primary: -999, validTime: later },
    { primary: null, validTime: later },
    { primary: 9, validTime: "invalid" },
    { primary: 9 },
  ]) {
    const model = usModel(card, status, series);
    strict.equal(model.stage, 0);
    strict.equal(model.flow, 0);
    strict.equal(model.updated, earlier);
    strict.equal(model.trend.label, "Unavailable");
  }
  const undated = usModel(card, { primary: 8 }, []);
  strict.equal(undated.stage, 8);
  strict.equal(undated.updated, null);
  const missing = usModel(card, { validTime: later }, []);
  strict.equal(missing.updated, null);
  strict.equal(missing.stage, null);
});

test("NWPS current status wins ties, newer status contributes to trend", () => {
  const card = new RiverWiseCard();
  const data = [{ validTime: earlier, primary: 2 }];
  const model = usModel(card, { primary: 1, validTime: later }, data);
  strict.equal(model.stage, 1);
  strict.equal(model.updated, later);
  strict.equal(model.trend.label, "falling");
  const tied = usModel(card, { primary: 1, validTime: earlier }, data);
  strict.equal(tied.stage, 1);
  strict.equal(tied.trend.label, "Unavailable");
  strict.equal(card.categoryFor(1, { minor: { stage: 2 } }), "Normal");
  strict.equal(card.categoryFor(2, { minor: { stage: 2 } }), "Minor Flood");
});

test("malformed observations and duplicate timestamps do not manufacture a trend", () => {
  const card = new RiverWiseCard();
  const rows = [null, false, "invalid", { validTime: null, primary: 8 },
    { validTime: false, primary: 7 }, { validTime: "bad", primary: 1 },
    { validTime: earlier, primary: 1 }, { validTime: earlier, primary: 0 },
    { validTime: later, primary: -999 }];
  const model = usModel(card, {}, rows);
  strict.equal(model.observedPoints.length, 1);
  strict.equal(model.stage, 0);
  strict.equal(model.trend.label, "Unavailable");
  const graph = card.renderHydrograph(model);
  strict.equal((graph.match(/class="time-label"/g) || []).length, 1);
  strict.doesNotMatch(graph, /NaN|Invalid Date|forecast/i);
});

test("UK newest-first and missing readings have accurate summaries", async () => {
  const card = new RiverWiseCard();
  card.config = { provider: "uk_ea", gauge: "UK1" };
  const items = [{ dateTime: later, value: 3 }, { dateTime: earlier, value: 1 }, null];
  card.fetchJson = async url => url.includes("/readings") ? { items } : {
    items: { stationReference: "UK1", measures: [
      { "@id": "https://example.test/level", parameter: "level", unitName: "m" },
    ] },
  };
  const model = await card.loadUkEa(debugData());
  strict.equal(model.stage, 3);
  strict.equal(model.updated, later);
  strict.equal(model.trend.label, "rising");
  strict.equal(model.category, "Unknown");
  items.length = 1;
  strict.doesNotMatch(card.forecastSummary(await card.loadUkEa(debugData())), /steady|and Unavailable/);
  items.length = 0;
  const empty = await card.loadUkEa(debugData());
  strict.equal(empty.stage, null);
  strict.equal(empty.updated, null);
  strict.equal(empty.trend.label, "Unavailable");
  strict.doesNotMatch(card.forecastSummary(empty), /steady|--/);
});

test("PEGELONLINE fallback never borrows a timestamp or official state from another reading", async () => {
  const card = new RiverWiseCard();
  card.config = { provider: "de_pegelonline", gauge: "DE1" };
  for (const currentMeasurement of [
    { value: null, timestamp: later, stateMnwMhw: "normal" },
    { value: 5, timestamp: earlier, stateMnwMhw: "normal" },
  ]) {
    const timestamp = currentMeasurement.value === null ? earlier : later;
    card.fetchJson = async url => url.includes("measurements.json")
      ? [null, { timestamp, value: 77 }, { timestamp: null, value: 1 }]
      : { timeseries: [{ shortname: "W", currentMeasurement }] };
    const model = await card.loadDePegelonline(debugData());
    strict.equal(model.stage, 77);
    strict.equal(model.updated, timestamp);
    strict.equal(model.category, "Unknown");
    strict.equal(model.deWaterState, "unknown");
    strict.equal(model.trend.label, "Unavailable");
    strict.doesNotMatch(card.forecastSummary(model), /steady|and Unavailable|Official water state/);
  }
});

test("sparse forecast labels match the displayed series and preserve fractional thresholds", () => {
  const card = new RiverWiseCard();
  const model = usModel(card, {}, [], [
    { validTime: earlier, primary: 1 },
    { validTime: later, primary: 3.25 },
  ]);
  model.thresholds = { minor: { stage: 3.25 } };
  model.floodStage = 3.25;
  const graph = card.renderHydrograph(model);
  strict.match(graph, /aria-label="Forecast river stage hydrograph"/);
  strict.doesNotMatch(graph, /Observed/);
  strict.match(graph, /minor 3\.25 ft/);
  strict.match(graph, />2\.5<\/text>/);
  strict.match(card.forecastSummary(model), /at 3\.25 ft.*at flood stage/);
  model.floodStage = 3.26;
  strict.match(card.forecastSummary(model), /less than 0.1 ft below/);
});

test("provider errors identify the affected data source", () => {
  const card = new RiverWiseCard();
  card.config = { title: "Test gauge" };
  const container = {};
  card.attachShadow();
  card.shadowRoot.querySelector = () => container;
  for (const [provider, name] of [
    ["us_nwps", "NWPS"], ["uk_ea", "Environment Agency"], ["de_pegelonline", "PEGELONLINE"],
  ]) {
    card.renderError(new Error("offline"), { provider });
    strict.ok(container.innerHTML.includes(name + " gauge data"));
  }
});

test("UK flow uses the newest valid timestamp and accepts a single latest reading", async () => {
  const card = new RiverWiseCard();
  card.config = { provider: "uk_ea", gauge: "UK1" };
  for (const [items, expected] of [
    [[{ dateTime: later, value: 0 }, { dateTime: earlier, value: 8 }], 0],
    [[{ dateTime: earlier, value: 2 }, { dateTime: later, value: 4 }, null], 4],
    [{ dateTime: earlier, value: 3 }, 3],
    [[{ value: 5 }], 5],
    [[{ dateTime: null, value: 0 }], 0],
    [[{ dateTime: "invalid timestamp", value: 15 }], null],
    [[{ dateTime: "", value: 15 }], null],
    [[{ dateTime: 8.64e15 + 1, value: 15 }], null],
    [[{ value: Number.POSITIVE_INFINITY }], null],
    [[{ dateTime: later, value: Number.POSITIVE_INFINITY }], null],
    [[], null],
  ]) {
    card.fetchJson = async url => {
      if (url.endsWith("?latest")) return { items };
      if (url.includes("/readings")) return { items: { dateTime: later, value: 2 } };
      return { items: { stationReference: "UK1", measures: [
        { "@id": "https://example.test/level", parameter: "level", unitName: "m" },
        { "@id": "https://example.test/flow", parameter: "flow", unitName: "m³/s" },
      ] } };
    };
    const model = await card.loadUkEa(debugData());
    strict.equal(model.flow, expected);
    strict.equal(model.flowUnit, "m³/s");
    strict.equal(model.stage, 2);
    strict.equal(model.updated, later);
  }
});
