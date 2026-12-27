const RIVER_WISE_STATE_BBOXES = {
  AL: [-88.6, 30.1, -84.8, 35.1],
  AK: [-179.2, 51.2, -129.9, 71.5],
  AZ: [-114.9, 31.2, -109.0, 37.1],
  AR: [-94.7, 33.0, -89.6, 36.6],
  CA: [-124.5, 32.5, -114.1, 42.1],
  CO: [-109.1, 36.9, -102.0, 41.1],
  CT: [-73.8, 40.9, -71.7, 42.1],
  DE: [-75.8, 38.4, -75.0, 39.9],
  DC: [-77.2, 38.8, -76.9, 39.0],
  FL: [-87.7, 24.4, -80.0, 31.1],
  GA: [-85.7, 30.3, -80.8, 35.1],
  HI: [-160.3, 18.8, -154.7, 22.3],
  ID: [-117.3, 42.0, -111.0, 49.1],
  IL: [-91.6, 36.9, -87.0, 42.6],
  IN: [-88.2, 37.7, -84.7, 41.8],
  IA: [-96.7, 40.3, -90.1, 43.6],
  KS: [-102.1, 36.9, -94.6, 40.1],
  KY: [-89.7, 36.4, -81.9, 39.2],
  LA: [-94.1, 28.8, -88.8, 33.1],
  ME: [-71.1, 43.0, -66.8, 47.5],
  MD: [-79.6, 37.8, -75.0, 39.8],
  MA: [-73.6, 41.2, -69.8, 42.9],
  MI: [-90.5, 41.6, -82.1, 48.4],
  MN: [-97.3, 43.4, -89.5, 49.4],
  MS: [-91.7, 30.1, -88.1, 35.1],
  MO: [-95.8, 35.9, -89.0, 40.7],
  MT: [-116.1, 44.3, -104.0, 49.1],
  NE: [-104.1, 39.9, -95.2, 43.1],
  NV: [-120.1, 35.0, -114.0, 42.1],
  NH: [-72.6, 42.6, -70.6, 45.4],
  NJ: [-75.6, 38.9, -73.9, 41.4],
  NM: [-109.1, 31.3, -103.0, 37.1],
  NY: [-79.8, 40.4, -71.8, 45.1],
  NC: [-84.4, 33.8, -75.4, 36.7],
  ND: [-104.1, 45.9, -96.5, 49.1],
  OH: [-84.9, 38.3, -80.5, 41.9],
  OK: [-103.1, 33.6, -94.4, 37.1],
  OR: [-124.7, 41.9, -116.4, 46.4],
  PA: [-80.6, 39.6, -74.6, 42.6],
  RI: [-71.9, 41.1, -71.1, 42.1],
  SC: [-83.4, 32.0, -78.5, 35.3],
  SD: [-104.1, 42.4, -96.4, 45.9],
  TN: [-90.4, 34.9, -81.6, 36.7],
  TX: [-106.7, 25.8, -93.5, 36.6],
  UT: [-114.1, 36.9, -109.0, 42.1],
  VT: [-73.5, 42.7, -71.4, 45.1],
  VA: [-83.8, 36.5, -75.2, 39.5],
  WA: [-124.9, 45.5, -116.9, 49.1],
  WV: [-82.7, 37.2, -77.6, 40.7],
  WI: [-92.9, 42.4, -86.8, 47.1],
  WY: [-111.1, 40.9, -104.0, 45.1],
};

const RIVER_WISE_STATE_NAMES = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "District of Columbia",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

const RIVER_WISE_PEGELONLINE_BASE = "https://www.pegelonline.wsv.de/webservices/rest-api/v2";
// Match TideWise's provider refresh cadence.
const RIVER_WISE_REFRESH_INTERVAL = 15 * 60 * 1000;
const RIVER_WISE_REQUEST_TIMEOUT = 30_000;

class RiverWiseCard extends HTMLElement {
  setConfig(config) {
    if (!config || !config.gauge) {
      throw new Error("RiverWise requires a gauge id");
    }

    this.cancelLoad();
    this.config = {
      provider: "us_nwps",
      de_station: "",
      title: "RiverWise",
      units: "english",
      show_forecast: true,
      show_impacts: true,
      debug: false,
      ...config,
    };

    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
    }

    this.renderShell();
    this.load();
  }

  connectedCallback() {
    if (this._refreshInterval != null) return;
    this._refreshInterval = setInterval(() => this.load(), RIVER_WISE_REFRESH_INTERVAL);
    this.load();
  }

  disconnectedCallback() {
    clearInterval(this._refreshInterval);
    this._refreshInterval = null;
    this.cancelLoad();
  }

  cancelLoad() {
    if (this._loadController) this._loadController.abort();
  }

  set hass(value) {
    this._hass = value;
  }

  getCardSize() {
    return 5;
  }

  static getConfigElement() {
    return document.createElement("river-wise-card-editor");
  }

  static getStubConfig() {
    return {
      provider: "us_nwps",
      title: "Ohio River at Meldahl Dam",
      gauge: "MELO1",
      gauge_state: "OH",
      units: "english",
      show_forecast: true,
      show_impacts: true,
    };
  }

  endpoint(path = "") {
    return `https://api.water.noaa.gov/nwps/v1/gauges/${encodeURIComponent(this.config.gauge)}${path}`;
  }

  async load() {
    if (!this.isConnected || !this.config || this._loadController) return;
    const config = this.config;
    const controller = new AbortController();
    this._loadController = controller;
    const { signal } = controller;
    const isCurrent = () => this.isConnected && this.config === config && !signal.aborted;
    const debug = {
      provider: this.config.provider || "us_nwps",
      endpoint: this.endpoint(),
      gaugeMetadataReceived: false,
      observedDataCount: 0,
      forecastDataCount: 0,
      floodThresholds: null,
      lastUpdateTime: null,
      missingFields: [],
      fallbackBehavior: [],
    };

    try {
      if (this.config.provider === "uk_ea") {
        const model = await this.loadUkEa(debug, config, signal);
        if (isCurrent()) this.render(model);
        return;
      }
      if (this.config.provider === "de_pegelonline") {
        const model = await this.loadDePegelonline(debug, config, signal);
        if (isCurrent()) this.render(model);
        return;
      }

      const metadataPromise = this.fetchJson(this.endpoint(), signal);
      const observedPromise = this.fetchJson(this.endpoint("/stageflow/observed"), signal);
      const forecastPromise = this.config.show_forecast
        ? this.fetchJson(this.endpoint("/stageflow/forecast"), signal).catch((error) => {
            debug.fallbackBehavior.push(`Forecast unavailable: ${error.message}`);
            return null;
          })
        : Promise.resolve(null);

      const [metadata, observed, forecast] = await this.settleRequests([
        metadataPromise,
        observedPromise,
        forecastPromise,
      ]);

      if (isCurrent()) {
        const model = this.normalize(metadata, observed, forecast, debug);
        this.render(model);
      }
    } catch (error) {
      if (isCurrent()) this.renderError(error, debug);
    } finally {
      this._loadController = null;
      // A removal/reconfiguration aborts this batch. If already reconnected,
      // fetch the latest configuration once the old requests have settled.
      if (signal.aborted) this.load();
    }
  }

  async settleRequests(requests) {
    // Keep the batch in flight until every request settles, even on failure.
    const results = await Promise.allSettled(requests);
    const failed = results.find((result) => result.status === "rejected");
    if (failed) throw failed.reason;
    return results.map((result) => result.value);
  }

  async fetchJson(url, signal) {
    signal?.throwIfAborted();
    // Keep deadlines local to each request. Aborting the whole batch would
    // discard usable observations and trigger an immediate reload in load().
    const request = new AbortController();
    let timer, cancel;
    const cancelled = new Promise((_, reject) => {
      const stop = (reason) => {
        clearTimeout(timer);
        reject(reason);
        request.abort(reason);
      };
      cancel = () => stop(signal.reason);
      signal?.addEventListener("abort", cancel, { once: true });
      timer = setTimeout(() => {
        stop(new Error(`Request timed out after ${RIVER_WISE_REQUEST_TIMEOUT / 1000} seconds.`));
      }, RIVER_WISE_REQUEST_TIMEOUT);
    });
    const read = async () => {
      const response = await fetch(url, { mode: "cors", signal: request.signal });
      request.signal.throwIfAborted();
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response.json();
    };
    try {
      // Include the response body and release the lock even if a fetch
      // implementation ignores abort or never settles its JSON promise.
      return await Promise.race([read(), cancelled]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }

  async loadUkEa(debug, config = this.config, signal) {
    const stationId = String(config.uk_station || config.gauge || "").trim();
    if (!stationId) {
      throw new Error("RiverWise UK provider requires a station reference");
    }

    const stationUrl = `https://environment.data.gov.uk/flood-monitoring/id/stations/${encodeURIComponent(stationId)}?_view=full`;
    debug.endpoint = stationUrl;

    const stationData = await this.fetchJson(stationUrl, signal);
    const station = stationData && stationData.items ? stationData.items : {};
    const measures = this.eaMeasures(station);
    const levelMeasure = this.pickEaMeasure(measures, "level");
    const flowMeasure = this.pickEaMeasure(measures, "flow");

    if (!levelMeasure || !levelMeasure["@id"]) {
      throw new Error(`No Environment Agency level measure found for ${stationId}`);
    }

    const readingsUrl = `${this.httpsUrl(levelMeasure["@id"])}/readings?_sorted&_limit=288`;
    const readingsData = await this.fetchJson(readingsUrl, signal);
    const observedPoints = this.normalizeEaReadings(readingsData && readingsData.items);
    const latest = observedPoints.at(-1);

    let flow = null;
    let flowUnit = "";
    if (flowMeasure && flowMeasure["@id"]) {
      try {
        const flowData = await this.fetchJson(`${this.httpsUrl(flowMeasure["@id"])}/readings?latest`, signal);
        const flowItems = Array.isArray(flowData?.items) ? flowData.items : [flowData?.items];
        const latestFlow = this.normalizeEaReadings(flowItems).at(-1);
        // The latest endpoint may supply a single undated value. Multiple
        // readings require timestamps to determine which one is current.
        const undatedFlow = flowItems.length === 1 && flowItems[0]?.dateTime == null ? flowItems[0] : null;
        flow = latestFlow?.stage ?? this.validNumber(undatedFlow?.value);
        flowUnit = flowMeasure.unitName || "";
      } catch (error) {
        debug.fallbackBehavior.push(`UK flow unavailable: ${error.message}`);
      }
    }

    const thresholds = {};
    const typicalHigh = this.validNumber(station.stageScale && station.stageScale.typicalRangeHigh);
    if (typicalHigh !== null) {
      thresholds.action = { stage: typicalHigh, flow: null };
    }

    debug.gaugeMetadataReceived = Boolean(station.stationReference || station.notation);
    debug.observedDataCount = observedPoints.length;
    debug.forecastDataCount = 0;
    debug.floodThresholds = thresholds;
    debug.lastUpdateTime = latest ? latest.time.toISOString() : null;
    debug.fallbackBehavior.push("UK Environment Agency provider currently renders observed readings only; NWPS-style forecast crest data is not available from this API.");

    if (!observedPoints.length) debug.missingFields.push("readings.items");

    return {
      provider: "uk_ea",
      metadata: station,
      observed: readingsData,
      forecast: null,
      debug,
      name: station.label || config.title || stationId,
      id: station.stationReference || station.notation || stationId,
      stage: latest ? latest.stage : null,
      stageUnit: levelMeasure.unitName || "m",
      flow,
      flowUnit,
      updated: latest ? latest.time.toISOString() : null,
      trend: this.seriesTrend(observedPoints),
      category: this.categoryFor(latest ? latest.stage : null, thresholds),
      thresholds,
      floodStage: null,
      observedPoints,
      forecastPoints: [],
      crest: null,
      impacts: [],
      attribution: "This uses Environment Agency flood and river level data from the real-time data API (Beta).",
      riverName: station.riverName || "",
      typicalRangeHigh: typicalHigh,
    };
  }

  async loadDePegelonline(debug, config = this.config, signal) {
    const stationId = String(config.de_station || config.gauge || "").trim();
    if (!stationId) {
      throw new Error("RiverWise Germany provider requires a PEGELONLINE station");
    }

    const stationUrl = `${RIVER_WISE_PEGELONLINE_BASE}/stations/${encodeURIComponent(stationId)}.json?includeTimeseries=true&includeCurrentMeasurement=true&includeCharacteristicValues=true`;
    const measurementsUrl = `${RIVER_WISE_PEGELONLINE_BASE}/stations/${encodeURIComponent(stationId)}/W/measurements.json?start=P7D`;
    debug.endpoint = stationUrl;

    const [station, measurements] = await this.settleRequests([
      this.fetchJson(stationUrl, signal),
      this.fetchJson(measurementsUrl, signal),
    ]);
    const waterLevel = this.pickDeTimeseries(station && station.timeseries, "W");
    if (!waterLevel) {
      throw new Error(`No PEGELONLINE water-level timeseries found for ${stationId}`);
    }

    const discharge = this.pickDeTimeseries(station && station.timeseries, "Q");
    const observedPoints = this.normalizeDeMeasurements(measurements);
    const current = waterLevel.currentMeasurement;
    const { stage: currentStage, updated, fromStatus } = this.selectStage(
      observedPoints, current?.value, current?.timestamp,
    );
    // The published state only applies to the measurement it accompanied.
    const official = fromStatus ? current : null;

    debug.gaugeMetadataReceived = Boolean(station && station.uuid);
    debug.observedDataCount = observedPoints.length;
    debug.forecastDataCount = 0;
    debug.floodThresholds = {};
    debug.lastUpdateTime = updated;
    debug.fallbackBehavior.push("PEGELONLINE currently renders observed readings only; a forecast series is not provided by this API.");
    if (!observedPoints.length) debug.missingFields.push("measurements");
    if (currentStage === null) debug.missingFields.push("timeseries.W.currentMeasurement.value");

    return {
      provider: "de_pegelonline",
      metadata: station,
      observed: measurements,
      forecast: null,
      debug,
      name: station.longname || station.shortname || config.title || stationId,
      id: station.number || station.uuid || stationId,
      stage: currentStage,
      stageUnit: waterLevel.unit || "cm",
      flow: this.validNumber(discharge && discharge.currentMeasurement && discharge.currentMeasurement.value),
      flowUnit: discharge && discharge.unit ? discharge.unit : "",
      updated,
      trend: this.seriesTrend(observedPoints, currentStage, updated),
      category: this.deWaterCategory(official),
      thresholds: {},
      floodStage: null,
      observedPoints,
      forecastPoints: [],
      crest: null,
      impacts: [],
      attribution: "Water-level data: Wasserstraßen- und Schifffahrtsverwaltung des Bundes (WSV), PEGELONLINE.",
      riverName: station.water && (station.water.longname || station.water.shortname) || "",
      deWaterState: this.deWaterStateLabel(official),
    };
  }

  deTimeseries(timeseries) {
    if (Array.isArray(timeseries)) return timeseries;
    if (timeseries && typeof timeseries === "object") return [timeseries];
    return [];
  }

  pickDeTimeseries(timeseries, shortname) {
    const target = String(shortname || "").toUpperCase();
    return this.deTimeseries(timeseries).find((series) => String(series && series.shortname || "").toUpperCase() === target) || null;
  }

  normalizeDeMeasurements(items, limit = 288) {
    const points = this.normalizeSeries(items, "timestamp", "value");

    if (points.length <= limit) return points;
    const sampled = [];
    const lastIndex = points.length - 1;
    for (let index = 0; index < limit; index += 1) {
      const point = points[Math.round((index * lastIndex) / (limit - 1))];
      if (!sampled.length || sampled[sampled.length - 1] !== point) sampled.push(point);
    }
    return sampled;
  }

  deWaterStateLabel(measurement) {
    const navigationState = String(measurement && measurement.stateNswHsw || "").toLowerCase();
    const hydrologyState = String(measurement && measurement.stateMnwMhw || "").toLowerCase();
    if (navigationState === "high" || hydrologyState === "high") return "high water";
    if (navigationState === "low" || hydrologyState === "low") return "low water";
    if (navigationState === "normal" || hydrologyState === "normal") return "normal";
    return "unknown";
  }

  deWaterCategory(measurement) {
    const state = this.deWaterStateLabel(measurement);
    if (state === "high water") return "High Water";
    if (state === "low water") return "Low Water";
    if (state === "normal") return "Normal";
    return "Unknown";
  }

  httpsUrl(url) {
    return String(url || "").replace(/^http:/, "https:");
  }

  pickEaMeasure(measures, parameter) {
    const matching = this.eaMeasures({ measures }).filter((measure) => measure && measure.parameter === parameter);
    return matching
      .sort((a, b) => this.eaMeasureScore(b) - this.eaMeasureScore(a))[0]
      || null;
  }

  eaMeasures(station) {
    const measures = station && station.measures;
    if (Array.isArray(measures)) return measures;
    if (measures && typeof measures === "object") return [measures];
    return [];
  }

  eaMeasureScore(measure) {
    if (!measure) return -1;
    const qualifier = String(measure.qualifier || "").toLowerCase();
    const unitName = String(measure.unitName || "").trim();
    const latestReading = measure.latestReading;
    let score = 0;
    if (latestReading && typeof latestReading === "object" && this.validNumber(latestReading.value) !== null) score += 100;
    if (unitName && unitName !== "---") score += 40;
    if (qualifier === "stage") score += 30;
    else if (qualifier.includes("stage")) score += 15;
    if (unitName === "mASD" || unitName === "m") score += 10;
    if (measure.period && Number(measure.period) <= 900) score += 5;
    return score;
  }

  hasUsableEaLevelMeasure(station) {
    const measure = this.pickEaMeasure(this.eaMeasures(station), "level");
    if (!measure) return false;
    const unitName = String(measure.unitName || "").trim();
    return Boolean(
      measure["@id"]
      && unitName
      && unitName !== "---"
    );
  }

  normalizeEaReadings(items) {
    return this.normalizeSeries(Array.isArray(items) ? items : [items], "dateTime", "value");
  }

  normalize(metadata, observed, forecast, debug) {
    const observedPoints = this.normalizePoints(observed && observed.data);
    const forecastPoints = this.normalizePoints(forecast && forecast.data);
    const observedStatus = metadata && metadata.status && metadata.status.observed
      ? metadata.status.observed
      : {};
    const thresholds = metadata && metadata.flood && metadata.flood.categories
      ? metadata.flood.categories
      : {};

    const { stage: currentStage, updated, fromStatus } = this.selectStage(
      observedPoints, observedStatus.primary, observedStatus.validTime,
    );
    const latest = observedPoints.at(-1);
    const statusFlow = this.validNumber(observedStatus.secondary);
    const sameTime = latest && latest.time.getTime() === this.readTime(observedStatus.validTime)?.getTime();
    const historyFlow = !fromStatus || sameTime ? latest?.flow ?? null : null;
    const useStatusFlow = statusFlow !== null && (fromStatus || !latest || (sameTime && historyFlow === null));
    const currentFlow = useStatusFlow ? statusFlow : historyFlow;
    const stageUnit = (fromStatus ? observedStatus.primaryUnit : observed?.primaryUnits)
      || observedStatus.primaryUnit || observed?.primaryUnits || "ft";
    const flowUnit = (useStatusFlow ? observedStatus.secondaryUnit : observed?.secondaryUnits)
      || observedStatus.secondaryUnit || observed?.secondaryUnits || "";
    const floodStage = this.validNumber(thresholds.minor && thresholds.minor.stage);
    const crest = this.findForecastCrest(forecastPoints);

    debug.gaugeMetadataReceived = Boolean(metadata && metadata.lid);
    debug.observedDataCount = observedPoints.length;
    debug.forecastDataCount = forecastPoints.length;
    debug.floodThresholds = thresholds;
    debug.lastUpdateTime = updated;

    if (!metadata || !metadata.lid) debug.missingFields.push("metadata.lid");
    if (currentStage === null) debug.missingFields.push("metadata.status.observed.primary");
    if (floodStage === null) debug.missingFields.push("flood.categories.minor.stage");
    if (!observedPoints.length) debug.missingFields.push("observed.data");
    if (this.config.show_forecast && !forecastPoints.length) {
      debug.fallbackBehavior.push("Forecast series missing or empty; rendering observed-only hydrograph.");
    }

    return {
      metadata,
      observed,
      forecast,
      debug,
      name: (metadata && metadata.name) || this.config.title,
      id: (metadata && metadata.lid) || this.config.gauge,
      stage: currentStage,
      stageUnit,
      flow: currentFlow,
      flowUnit,
      updated,
      trend: observed?.primaryUnits && observed.primaryUnits !== stageUnit
        ? this.trend(null, null)
        : this.seriesTrend(observedPoints, currentStage, updated),
      category: this.categoryFor(currentStage, thresholds),
      thresholds,
      floodStage,
      observedPoints,
      forecastPoints,
      crest,
      impacts: metadata && metadata.flood && Array.isArray(metadata.flood.impacts)
        ? metadata.flood.impacts
        : [],
    };
  }

  normalizePoints(data) {
    return this.normalizeSeries(data, "validTime", "primary", "secondary", "generatedTime");
  }

  readTime(value) {
    // Date(null) and Date(false) would silently create observations in 1970.
    if (typeof value !== "string" && !Number.isFinite(value)) return null;
    const time = new Date(value);
    return Number.isFinite(time.getTime()) ? time : null;
  }

  normalizeSeries(items, timeKey, stageKey, flowKey, generatedKey = timeKey) {
    if (!Array.isArray(items)) return [];
    const points = new Map();
    for (const item of items) {
      const stage = this.validNumber(item?.[stageKey]);
      const time = this.readTime(item?.[timeKey]);
      if (stage === null || !time) continue;
      // Keep the last valid row at each instant, even across differing UTC offsets.
      points.set(time.getTime(), {
        time,
        stage,
        flow: flowKey ? this.validNumber(item[flowKey]) : null,
        generatedTime: item[generatedKey],
      });
    }
    return Array.from(points.values()).sort((a, b) => a.time - b.time);
  }

  selectStage(points, value, timestamp) {
    const latest = points.at(-1);
    const stage = this.validNumber(value);
    const time = this.readTime(timestamp);
    // Metadata and history can refresh independently. Prefer a dated value and
    // keep its timestamp with it. On a tie, use the provider's current status.
    if (stage !== null && (!latest || (time && time >= latest.time))) {
      return { stage, updated: time?.toISOString() ?? null, fromStatus: true };
    }
    return { stage: latest?.stage ?? null, updated: latest?.time.toISOString() ?? null, fromStatus: false };
  }

  seriesTrend(points, stage = points.at(-1)?.stage, updated) {
    const last = points.at(-1);
    const appended = updated && last && new Date(updated) > last.time;
    // Compare four intervals back where available, otherwise one interval.
    const length = points.length + (appended ? 1 : 0);
    const previous = length >= 5 ? points[length - 5] : points[length - 2];
    return this.trend({ stage }, previous);
  }

  validNumber(value) {
    return typeof value === "number" && Number.isFinite(value) && value > -900
      ? value
      : null;
  }

  trend(latest, previous) {
    if (!latest || !previous) {
      return { label: "Unavailable", delta: null };
    }

    const delta = latest.stage - previous.stage;
    if (delta > 0.05) return { label: "rising", delta };
    if (delta < -0.05) return { label: "falling", delta };
    return { label: "steady", delta };
  }

  categoryFor(stage, categories) {
    if (stage === null || stage === undefined) return "Unknown";

    const major = this.validNumber(categories && categories.major && categories.major.stage);
    const moderate = this.validNumber(categories && categories.moderate && categories.moderate.stage);
    const minor = this.validNumber(categories && categories.minor && categories.minor.stage);
    const action = this.validNumber(categories && categories.action && categories.action.stage);

    if (major !== null && stage >= major) return "Major Flood";
    if (moderate !== null && stage >= moderate) return "Moderate Flood";
    if (minor !== null && stage >= minor) return "Minor Flood";
    if (action !== null && stage >= action) return "Action";
    return [major, moderate, minor, action].every(stage => stage === null) ? "Unknown" : "Normal";
  }

  findForecastCrest(points) {
    if (!points.length) return null;
    return points.reduce((crest, point) => {
      if (!crest || point.stage > crest.stage) return point;
      return crest;
    }, null);
  }

  forecastSummary(model) {
    const trend = model.trend?.delta != null ? ` and ${model.trend.label}` : "";
    if (model.provider === "uk_ea") {
      if (model.stage === null) return "No Environment Agency level reading available.";
      const typical = model.typicalRangeHigh !== null && model.typicalRangeHigh !== undefined
        ? ` Typical high is ${this.formatNumber(model.typicalRangeHigh, 2)} ${model.stageUnit}.`
        : "";
      return `Latest Environment Agency reading is ${this.formatNumber(model.stage, 2)} ${model.stageUnit}${trend}.${typical}`;
    }
    if (model.provider === "de_pegelonline") {
      if (model.stage === null) return "No PEGELONLINE water level reading available.";
      const river = model.riverName ? ` on the ${model.riverName}` : "";
      const state = model.deWaterState && model.deWaterState !== "unknown" ? ` Official water state: ${model.deWaterState}.` : "";
      return `Latest PEGELONLINE reading${river} is ${this.formatNumber(model.stage, 2)} ${model.stageUnit}${trend}.${state}`;
    }

    if (!model.crest) {
      return "Forecast data is not available for this gauge.";
    }

    const crestText = `${this.formatNumber(model.crest.stage, 2)} ${model.stageUnit}`;
    const crestTime = this.formatTime(model.crest.time);

    if (model.floodStage === null) {
      return `Crest expected ${crestTime} at ${crestText}. Flood stage was not provided by NWPS metadata.`;
    }

    const distance = model.floodStage - model.crest.stage;
    const relation = distance > 0 ? "below" : "above";
    const crestCategory = this.categoryFor(model.crest.stage, model.thresholds);
    const lead = crestCategory === "Normal" ? "Below flood stage" : `${crestCategory} forecast`;

    const difference = Math.abs(distance) < 0.05 ? "less than 0.1" : Math.abs(distance).toFixed(1);
    const comparison = distance === 0 ? "at" : `${difference} ${model.stageUnit} ${relation}`;
    return `${lead}. Crest expected ${crestTime} at ${crestText}. Forecast crest is ${comparison} flood stage.`;
  }

  formatTime(value) {
    if (!value) return "Unknown";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown";

    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  formatNumber(value, digits = 1) {
    return value === null || value === undefined || Number.isNaN(Number(value))
      ? "--"
      : Number(value).toFixed(digits);
  }

  renderShell() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --river-wise-normal: var(--river-wise-color-normal, var(--primary-color, #1d7f76));
          --river-wise-forecast: var(--river-wise-color-forecast, var(--info-color, #2f6fba));
          --river-wise-action: var(--river-wise-color-action, #d7a414);
          --river-wise-minor: var(--river-wise-color-minor, #e57a22);
          --river-wise-moderate: var(--river-wise-color-moderate, #c73535);
          --river-wise-major: var(--river-wise-color-major, #7f4bc4);
          --river-wise-surface: var(--ha-card-background, var(--card-background-color, #fff));
          --river-wise-soft: color-mix(in srgb, var(--primary-text-color) 4%, transparent);
          --river-wise-border: color-mix(in srgb, var(--primary-text-color) 14%, transparent);
        }

        ha-card {
          position: relative;
          overflow: hidden;
          color: var(--primary-text-color);
          background: var(--river-wise-surface);
          border-radius: var(--ha-card-border-radius, 12px);
        }

        ha-card::before {
          content: "";
          display: block;
          height: 4px;
          background: linear-gradient(90deg, var(--river-wise-normal), var(--river-wise-forecast));
        }

        .wrap {
          container-type: inline-size;
          overflow-wrap: anywhere;
          padding: 18px;
          display: grid;
          gap: 16px;
        }

        .header {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: flex-start;
        }

        h2 {
          margin: 0;
          font-size: 19px;
          line-height: 1.2;
          font-weight: 700;
        }

        .subtle {
          color: var(--secondary-text-color);
          font-size: 12px;
        }

        .stage {
          font-size: 46px;
          font-weight: 700;
          line-height: 1;
          color: var(--river-wise-normal);
        }

        .unit {
          font-size: 16px;
          color: var(--secondary-text-color);
        }

        .pill {
          border-radius: 999px;
          padding: 7px 11px;
          font-size: 12px;
          font-weight: 700;
          background: color-mix(in srgb, var(--river-wise-normal) 16%, transparent);
          color: var(--river-wise-normal);
          white-space: nowrap;
        }

        .pill.unknown {
          color: var(--secondary-text-color);
          background: var(--river-wise-soft);
        }

        .pill.action {
          background: color-mix(in srgb, var(--river-wise-action) 20%, transparent);
          color: var(--river-wise-action);
        }

        .pill.minor {
          background: color-mix(in srgb, var(--river-wise-minor) 20%, transparent);
          color: var(--river-wise-minor);
        }

        .pill.moderate {
          background: color-mix(in srgb, var(--river-wise-moderate) 18%, transparent);
          color: var(--river-wise-moderate);
        }

        .pill.major {
          background: color-mix(in srgb, var(--river-wise-major) 18%, transparent);
          color: var(--river-wise-major);
        }

        .pill.high-water {
          background: color-mix(in srgb, var(--river-wise-minor) 20%, transparent);
          color: var(--river-wise-minor);
        }

        .pill.low-water {
          background: color-mix(in srgb, var(--river-wise-forecast) 16%, transparent);
          color: var(--river-wise-forecast);
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .stat {
          border: 1px solid var(--river-wise-border);
          border-radius: 8px;
          background: var(--river-wise-soft);
          padding: 11px;
          min-width: 0;
        }

        .label {
          color: var(--secondary-text-color);
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: .04em;
        }

        .value {
          margin-top: 3px;
          font-size: 14px;
          font-weight: 650;
          overflow-wrap: anywhere;
        }

        .legend {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          color: var(--secondary-text-color);
          font-size: 12px;
          align-items: center;
        }

        .legend-item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .legend-swatch {
          width: 22px;
          height: 0;
          border-top: 3px solid var(--river-wise-normal);
        }

        .legend-swatch.forecast-line {
          border-top-color: var(--river-wise-forecast);
          border-top-style: dashed;
        }

        svg {
          display: block;
          width: 100%;
          height: auto;
          max-height: 260px;
          overflow: visible;
        }

        .threshold-key {
          display: none;
        }

        /* The SVG uses a 640-unit viewBox. Keep small dashboard columns
           legible and move threshold text away from closely spaced lines. */
        @container (max-width: 500px) {
          svg .axis-label, svg .time-label {
            font-size: clamp(14px, 32px - 3.6cqi, 23px);
          }

          svg path, svg .threshold {
            vector-effect: non-scaling-stroke;
          }

          svg .threshold-label {
            display: none;
          }

          .threshold-key {
            display: flex;
            flex-wrap: wrap;
            gap: 6px 12px;
            font-size: 12px;
          }
        }

        .axis,
        .grid {
          stroke: var(--river-wise-border);
          stroke-width: 1;
        }

        .threshold {
          stroke-width: 1.4;
          stroke-dasharray: 4 4;
        }

        .threshold.out-of-range {
          opacity: .9;
        }

        .axis-label {
          fill: var(--secondary-text-color);
          font-size: 10px;
        }

        .observed {
          fill: none;
          stroke: var(--river-wise-normal);
          stroke-width: 2.4;
        }

        .forecast {
          fill: none;
          stroke: var(--river-wise-forecast);
          stroke-width: 2.4;
          stroke-dasharray: 7 5;
        }

        .summary {
          border-left: 4px solid var(--river-wise-forecast);
          background: color-mix(in srgb, var(--river-wise-forecast) 8%, transparent);
          border-radius: 0 8px 8px 0;
          padding: 10px 12px;
          line-height: 1.35;
        }

        details {
          border-top: 1px solid var(--river-wise-border);
          padding-top: 10px;
        }

        summary {
          cursor: pointer;
          font-weight: 650;
        }

        .impact {
          margin-top: 8px;
          font-size: 13px;
          line-height: 1.35;
        }

        @media (max-width: 420px) {
          .stats {
            grid-template-columns: 1fr;
          }

          .stage {
            font-size: 36px;
          }
        }
      </style>
      <ha-card>
        <div class="wrap">Loading river gauge...</div>
      </ha-card>
    `;
  }

  render(model) {
    this._riverWiseDebug = model.debug;
    if (this.config.debug) {
      console.debug("RiverWise debug", model.debug);
    }

    const categoryClass = model.category.toLowerCase().replace(" flood", "").replace(/\s+/g, "-");
    const flowText = model.flow === null
      ? "Unavailable"
      : `${this.formatNumber(model.flow, 0)} ${model.flowUnit}`;

    this.shadowRoot.querySelector(".wrap").innerHTML = `
      <div class="header">
        <div>
          <h2>${this.escape(this.config.title || model.name)}</h2>
          <div class="subtle">${this.escape(model.name)} &middot; ${this.escape(model.id)}</div>
        </div>
        <div class="pill ${this.escape(categoryClass)}">${this.escape(model.category)}</div>
      </div>

      <div>
        <span class="stage">${this.formatNumber(model.stage, 2)}</span>
        <span class="unit">${this.escape(model.stageUnit)}</span>
      </div>

      <div class="stats">
        <div class="stat">
          <div class="label">Flow</div>
          <div class="value">${this.escape(flowText)}</div>
        </div>
        <div class="stat">
          <div class="label">Trend</div>
          <div class="value">${this.escape(model.trend.label)}</div>
        </div>
        <div class="stat">
          <div class="label">Updated</div>
          <div class="value">${this.escape(this.formatTime(model.updated))}</div>
        </div>
      </div>

      ${this.renderHydrograph(model)}
      <div class="summary">${this.escape(this.forecastSummary(model))}</div>
      ${model.attribution ? `<div class="subtle">${this.escape(model.attribution)}</div>` : ""}
      ${this.renderImpacts(model)}
    `;
  }

  renderHydrograph(model) {
    const observed = model.observedPoints.slice(Math.max(0, model.observedPoints.length - 288));
    const forecast = model.forecastPoints;
    const points = observed.concat(forecast);

    if (!points.length) {
      return `<div class="subtle">No hydrograph data available.</div>`;
    }

    const width = 640;
    const height = 260;
    const pad = { left: 58, right: 18, top: 18, bottom: 40 };
    const thresholds = this.thresholdList(model.thresholds);
    const stages = points.map((point) => point.stage);
    const minStage = Math.floor(Math.min(...stages) - 1);
    const maxStage = Math.ceil(Math.max(...stages) + 1);
    const minTime = Math.min(...points.map((point) => point.time.getTime()));
    const maxTime = Math.max(...points.map((point) => point.time.getTime()));
    const innerWidth = width - pad.left - pad.right;
    const innerHeight = height - pad.top - pad.bottom;

    const x = (time) => pad.left + ((time.getTime() - minTime) / (maxTime - minTime || 1)) * innerWidth;
    const y = (stage) => height - pad.bottom - ((stage - minStage) / (maxStage - minStage || 1)) * innerHeight;
    const path = (series) => series
      .map((point, index) => `${index ? "L" : "M"}${x(point.time).toFixed(1)} ${y(point.stage).toFixed(1)}`)
      .join(" ");

    const current = observed.length ? observed[observed.length - 1] : null;
    const crest = model.crest;
    const duration = maxTime - minTime;
    const shortSeries = duration < 24 * 60 * 60 * 1000;
    const tickTimes = minTime === maxTime ? [minTime] : [minTime, maxTime];
    if (duration >= (shortSeries ? 2 * 60 * 1000 : 48 * 60 * 60 * 1000)) {
      tickTimes.splice(1, 0, (minTime + maxTime) / 2);
    }
    const timeFormat = new Intl.DateTimeFormat(undefined, shortSeries
      ? { hour: "numeric", minute: "2-digit" }
      : { month: "short", day: "numeric" });
    const seriesLabel = observed.length
      ? (forecast.length ? "Observed and forecast" : "Observed")
      : "Forecast";
    const yTicks = [maxStage, (minStage + maxStage) / 2, minStage];
    const thresholdColor = {
      action: "#d7a414",
      minor: "#e57a22",
      moderate: "#c73535",
      major: "#7f4bc4",
    };
    const aboveThresholds = thresholds
      .filter((item) => item.stage > maxStage)
      .sort((a, b) => b.stage - a.stage);
    const belowThresholds = thresholds
      .filter((item) => item.stage < minStage)
      .sort((a, b) => a.stage - b.stage);
    const thresholdY = (item) => {
      if (item.stage > maxStage) {
        return pad.top + aboveThresholds.findIndex((threshold) => threshold.key === item.key) * 14;
      }
      if (item.stage < minStage) {
        return height - pad.bottom - belowThresholds.findIndex((threshold) => threshold.key === item.key) * 14;
      }
      return y(item.stage);
    };
    const thresholdLabel = (item) => {
      const suffix = item.stage > maxStage ? " above view" : item.stage < minStage ? " below view" : "";
      return `${item.key} ${item.stage} ${model.stageUnit}${suffix}`;
    };
    const renderedThresholds = thresholds
      .map((item) => ({
        ...item,
        lineY: thresholdY(item),
        outOfRange: item.stage > maxStage || item.stage < minStage,
      }))
      .sort((a, b) => a.lineY - b.lineY);

    return `
      <div class="legend">
        ${observed.length ? `<span class="legend-item"><span class="legend-swatch"></span>Observed</span>` : ""}
        ${forecast.length ? `<span class="legend-item"><span class="legend-swatch forecast-line"></span>Forecast</span>` : ""}
      </div>
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${seriesLabel} river stage hydrograph">
        ${[0, 0.5, 1].map((n) => {
          const lineY = pad.top + n * innerHeight;
          return `<line class="grid" x1="${pad.left}" x2="${width - pad.right}" y1="${lineY}" y2="${lineY}"></line>`;
        }).join("")}
        ${yTicks.map((tick) => `
          <text class="axis-label" x="${pad.left - 7}" y="${y(tick) + 3}" text-anchor="end">${tick}</text>
        `).join("")}

        ${renderedThresholds.map((item) => {
          return `
          <line class="threshold ${item.outOfRange ? "out-of-range" : ""}" x1="${pad.left}" x2="${width - pad.right}" y1="${item.lineY}" y2="${item.lineY}" stroke="${thresholdColor[item.key]}"></line>
          <text class="threshold-label" x="${width - pad.right - 4}" y="${item.lineY - 4}" text-anchor="end" font-size="10" fill="${thresholdColor[item.key]}">${this.escape(thresholdLabel(item))}</text>
          `;
        }).join("")}

        ${observed.length ? `<path class="observed" d="${path(observed)}"></path>` : ""}
        ${forecast.length ? `<path class="forecast" d="${path(forecast)}"></path>` : ""}
        ${current ? `<circle cx="${x(current.time)}" cy="${y(current.stage)}" r="4" fill="#14786f"></circle>` : ""}
        ${crest ? `<circle cx="${x(crest.time)}" cy="${y(crest.stage)}" r="4" fill="#2f6fba" stroke="white" stroke-width="2"></circle>` : ""}

        <line class="axis" x1="${pad.left}" x2="${width - pad.right}" y1="${height - pad.bottom}" y2="${height - pad.bottom}"></line>
        ${tickTimes.map((time, index) => `
          <text class="time-label" x="${x(new Date(time))}" y="${height - 8}" text-anchor="${index === 0 ? "start" : index === tickTimes.length - 1 ? "end" : "middle"}" font-size="10" fill="currentColor">${this.escape(timeFormat.format(time))}</text>
        `).join("")}
      </svg>
      ${renderedThresholds.length ? `
        <div class="threshold-key">
          ${renderedThresholds.map((item) => `
            <span class="legend-item">
              <span class="legend-swatch" style="border-top: 2px dashed ${thresholdColor[item.key]}"></span>
              ${this.escape(thresholdLabel(item))}
            </span>
          `).join("")}
        </div>` : ""}
    `;
  }

  thresholdList(thresholds) {
    return ["action", "minor", "moderate", "major"]
      .map((key) => ({
        key,
        stage: this.validNumber(thresholds && thresholds[key] && thresholds[key].stage),
      }))
      .filter((item) => item.stage !== null);
  }

  renderImpacts(model) {
    if (!this.config.show_impacts || !model.impacts.length) {
      return "";
    }

    return `
      <details>
        <summary>Flood impacts</summary>
        ${model.impacts.map((impact) => `
          <div class="impact">
            <strong>At ${this.formatNumber(impact.stage, 0)} ${this.escape(model.stageUnit)}:</strong>
            ${this.escape(impact.statement)}
          </div>
        `).join("")}
      </details>
    `;
  }

  renderDebug(debug) {
    this._riverWiseDebug = debug;
    if (this.config.debug) {
      console.debug("RiverWise debug", debug);
    }
    return "";
  }

  renderError(error, debug) {
    this._riverWiseDebug = debug;
    if (this.config.debug) {
      console.debug("RiverWise debug", debug);
    }

    const provider = debug.provider === "uk_ea" ? "Environment Agency"
      : debug.provider === "de_pegelonline" ? "PEGELONLINE" : "NWPS";
    this.shadowRoot.querySelector(".wrap").innerHTML = `
      <div class="header">
        <h2>${this.escape(this.config.title)}</h2>
      </div>
      <div>Unable to load ${provider} gauge data. ${this.escape(error.message)}</div>
    `;
  }

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[char]));
  }
}

class RiverWiseCardEditor extends HTMLElement {
  setConfig(config) {
    this.config = {
      provider: "us_nwps",
      title: "Ohio River at Meldahl Dam",
      gauge: "MELO1",
      gauge_state: "OH",
      uk_station: "",
      uk_search: "",
      de_station: "",
      de_search: "",
      units: "english",
      show_forecast: true,
      show_impacts: true,
      ...config,
    };

    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
    }

    if (typeof this.lookupLoading !== "boolean") this.lookupLoading = false;
    if (typeof this.lookupError !== "string") this.lookupError = "";
    if (typeof this.lookupName !== "string") this.lookupName = "";
    if (!Array.isArray(this.stateGaugeOptions)) this.stateGaugeOptions = [];
    if (typeof this.stateGaugeLoading !== "boolean") this.stateGaugeLoading = false;
    if (typeof this.stateGaugeError !== "string") this.stateGaugeError = "";
    if (!Array.isArray(this.ukStationOptions)) this.ukStationOptions = [];
    if (typeof this.ukStationLoading !== "boolean") this.ukStationLoading = false;
    if (typeof this.ukStationError !== "string") this.ukStationError = "";
    if (typeof this.ukStationFilter !== "string") this.ukStationFilter = this.config.uk_search || "";
    if (typeof this.ukStationLoadedOnce !== "boolean") this.ukStationLoadedOnce = false;
    if (!Array.isArray(this.deStationOptions)) this.deStationOptions = [];
    if (typeof this.deStationLoading !== "boolean") this.deStationLoading = false;
    if (typeof this.deStationError !== "string") this.deStationError = "";
    if (typeof this.deStationFilter !== "string") this.deStationFilter = this.config.de_search || "";
    if (typeof this.deStationLoadedOnce !== "boolean") this.deStationLoadedOnce = false;
    this.render();
    if (this.config.gauge_state && this.lastStateLoaded !== this.config.gauge_state && !this.stateGaugeLoading) {
      this.loadStateGaugeOptions(this.config.gauge_state);
    }
    if (this.config.provider === "uk_ea" && !this.ukStationLoadedOnce && !this.ukStationLoading) {
      this.loadUkStationOptions();
    }
    if (this.config.provider === "de_pegelonline" && !this.deStationLoadedOnce && !this.deStationLoading) {
      this.loadDeStationOptions();
    }
  }

  set hass(value) {
    this._hass = value;
  }

  stateGaugeUrl(state) {
    const bbox = RIVER_WISE_STATE_BBOXES[state];
    if (!bbox) return "";
    const params = new URLSearchParams({
      "bbox.xmin": bbox[0],
      "bbox.ymin": bbox[1],
      "bbox.xmax": bbox[2],
      "bbox.ymax": bbox[3],
      srid: "EPSG_4326",
    });
    return `https://api.water.noaa.gov/nwps/v1/gauges?${params.toString()}`;
  }

  eaMeasures(station) {
    const measures = station && station.measures;
    if (Array.isArray(measures)) return measures;
    if (measures && typeof measures === "object") return [measures];
    return [];
  }

  validNumber(value) {
    return typeof value === "number" && Number.isFinite(value) && value > -900
      ? value
      : null;
  }

  eaMeasureScore(measure) {
    if (!measure) return -1;
    const qualifier = String(measure.qualifier || "").toLowerCase();
    const unitName = String(measure.unitName || "").trim();
    const latestReading = measure.latestReading;
    let score = 0;
    if (latestReading && typeof latestReading === "object" && this.validNumber(latestReading.value) !== null) score += 100;
    if (unitName && unitName !== "---") score += 40;
    if (qualifier === "stage") score += 30;
    else if (qualifier.includes("stage")) score += 15;
    if (unitName === "mASD" || unitName === "m") score += 10;
    if (measure.period && Number(measure.period) <= 900) score += 5;
    return score;
  }

  pickEaMeasure(measures, parameter) {
    const matching = this.eaMeasures({ measures }).filter((measure) => measure && measure.parameter === parameter);
    return matching
      .sort((a, b) => this.eaMeasureScore(b) - this.eaMeasureScore(a))[0]
      || null;
  }

  hasUsableEaLevelMeasure(station) {
    const measure = this.pickEaMeasure(this.eaMeasures(station), "level");
    if (!measure) return false;
    const unitName = String(measure.unitName || "").trim();
    return Boolean(
      measure["@id"]
      && unitName
      && unitName !== "---"
    );
  }

  async loadStateGaugeOptions(state) {
    const selectedState = String(state || "").toUpperCase();
    if (!selectedState || !RIVER_WISE_STATE_BBOXES[selectedState]) return;

    this.stateGaugeLoading = true;
    this.stateGaugeError = "";
    this.lastStateLoaded = selectedState;
    this.render();

    try {
      const response = await fetch(this.stateGaugeUrl(selectedState), { mode: "cors" });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const gauges = Array.isArray(data.gauges) ? data.gauges : [];
      this.stateGaugeOptions = gauges
        .filter((gauge) => gauge && gauge.lid && gauge.name)
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    } catch (error) {
      this.stateGaugeOptions = [];
      this.stateGaugeError = error.message;
    } finally {
      this.stateGaugeLoading = false;
      this.render();
    }
  }

  async loadUkStationOptions(query = "") {
    const search = String(query || "").trim();

    this.ukStationLoading = true;
    this.ukStationError = "";
    this.render();

    try {
      const params = new URLSearchParams({
        parameter: "level",
        _limit: search ? "100" : "5000",
        _view: "full",
      });
      if (search) {
        params.set("search", search);
      }
      const response = await fetch(`https://environment.data.gov.uk/flood-monitoring/id/stations?${params.toString()}`, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const stations = Array.isArray(data.items) ? data.items : [];
      this.ukStationOptions = stations
        .filter((station) => station && (station.stationReference || station.notation) && station.label && this.hasUsableEaLevelMeasure(station))
        .sort((a, b) => String(a.label).localeCompare(String(b.label)));
      this.ukStationLoadedOnce = true;
    } catch (error) {
      this.ukStationOptions = [];
      this.ukStationError = error.message;
    } finally {
      this.ukStationLoading = false;
      this.render();
    }
  }

  async searchUkStations(query) {
    this.ukStationFilter = String(query || "").trim();
    if (!this.ukStationLoadedOnce || !this.ukStationOptions.length) {
      await this.loadUkStationOptions(this.ukStationFilter);
      return;
    }
    this.updateUkStationDropdown();
  }

  deTimeseries(station) {
    const timeseries = station && station.timeseries;
    if (Array.isArray(timeseries)) return timeseries;
    if (timeseries && typeof timeseries === "object") return [timeseries];
    return [];
  }

  hasUsableDeWaterLevel(station) {
    return this.deTimeseries(station).some((series) => (
      String(series && series.shortname || "").toUpperCase() === "W"
      && series.unit
    ));
  }

  deStationName(station) {
    const name = station && (station.longname || station.shortname) || "";
    const water = station && station.water && (station.water.longname || station.water.shortname) || "";
    return water && !name.toUpperCase().includes(water.toUpperCase()) ? `${name} - ${water}` : name;
  }

  async loadDeStationOptions() {
    this.deStationLoading = true;
    this.deStationError = "";
    this.render();

    try {
      const url = `${RIVER_WISE_PEGELONLINE_BASE}/stations.json?includeTimeseries=true&includeCurrentMeasurement=true`;
      const response = await fetch(url, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      this.deStationOptions = (Array.isArray(data) ? data : [])
        .filter((station) => station && station.uuid && (station.longname || station.shortname) && this.hasUsableDeWaterLevel(station))
        .sort((a, b) => this.deStationName(a).localeCompare(this.deStationName(b), "de"));
      this.deStationLoadedOnce = true;
    } catch (error) {
      this.deStationOptions = [];
      this.deStationError = error.message;
    } finally {
      this.deStationLoading = false;
      this.render();
    }
  }

  async searchDeStations(query) {
    this.deStationFilter = String(query || "").trim();
    if (!this.deStationLoadedOnce || !this.deStationOptions.length) {
      await this.loadDeStationOptions();
      return;
    }
    this.updateDeStationDropdown();
  }

  async lookupGaugeName(gaugeId) {
    const id = String(gaugeId || "").trim().toUpperCase();
    if (!id) return;

    this.lookupLoading = true;
    this.lookupError = "";
    this.lookupName = "";
    this.render();

    try {
      const response = await fetch(`https://api.water.noaa.gov/nwps/v1/gauges/${encodeURIComponent(id)}`, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      const metadata = await response.json();
      this.lookupName = metadata && metadata.name ? metadata.name : "";

      if (this.lookupName) {
        this.commitConfig({
          ...this.config,
          gauge: id,
          title: this.lookupName,
          gauge_state: metadata && metadata.state && metadata.state.abbreviation
            ? metadata.state.abbreviation
            : this.config.gauge_state,
        }, false);
      }
    } catch (error) {
      this.lookupError = error.message;
    } finally {
      this.lookupLoading = false;
      this.render();
    }
  }

  async lookupUkStationName(stationId) {
    const id = String(stationId || "").trim();
    if (!id) return;

    this.lookupLoading = true;
    this.lookupError = "";
    this.lookupName = "";
    this.render();

    try {
      const response = await fetch(`https://environment.data.gov.uk/flood-monitoring/id/stations/${encodeURIComponent(id)}?_view=full`, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const station = data && data.items ? data.items : {};
      this.lookupName = station.label || "";
      if (this.lookupName) {
        this.commitConfig({
          ...this.config,
          provider: "uk_ea",
          uk_station: station.stationReference || station.notation || id,
          gauge: station.stationReference || station.notation || id,
          title: this.lookupName,
        }, false);
      }
    } catch (error) {
      this.lookupError = error.message;
    } finally {
      this.lookupLoading = false;
      this.render();
    }
  }

  async lookupDeStationName(stationId) {
    const id = String(stationId || "").trim();
    if (!id) return;

    this.lookupLoading = true;
    this.lookupError = "";
    this.lookupName = "";
    this.render();

    try {
      const url = `${RIVER_WISE_PEGELONLINE_BASE}/stations/${encodeURIComponent(id)}.json?includeTimeseries=true&includeCurrentMeasurement=true`;
      const response = await fetch(url, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      const station = await response.json();
      if (!this.hasUsableDeWaterLevel(station)) {
        throw new Error("Station has no PEGELONLINE water-level timeseries");
      }
      this.lookupName = this.deStationName(station);
      const resolvedId = station.uuid || id;
      this.commitConfig({
        ...this.config,
        provider: "de_pegelonline",
        de_station: resolvedId,
        gauge: resolvedId,
        title: this.lookupName || this.config.title,
        units: "metric",
      }, false);
    } catch (error) {
      this.lookupError = error.message;
    } finally {
      this.lookupLoading = false;
      this.render();
    }
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .editor {
          display: grid;
          gap: 14px;
          padding: 4px 0;
        }

        .row {
          display: grid;
          gap: 6px;
        }

        label {
          color: var(--secondary-text-color);
          font-size: 12px;
          font-weight: 500;
        }

        input,
        select {
          box-sizing: border-box;
          width: 100%;
          border: 1px solid var(--divider-color);
          border-radius: 6px;
          background: var(--card-background-color);
          color: var(--primary-text-color);
          font: inherit;
          padding: 10px;
        }

        .toggle {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          border-top: 1px solid var(--divider-color);
          padding-top: 10px;
        }

        .toggle span {
          font-weight: 500;
        }

        input[type="checkbox"] {
          width: 20px;
          height: 20px;
          accent-color: var(--primary-color);
        }

        button {
          border: 0;
          border-radius: 6px;
          background: var(--primary-color);
          color: var(--text-primary-color);
          font: inherit;
          font-weight: 600;
          padding: 10px 12px;
          cursor: pointer;
        }

        button:disabled {
          opacity: .55;
          cursor: default;
        }

        .hint {
          color: var(--secondary-text-color);
          font-size: 12px;
          line-height: 1.35;
        }

        .hint-block {
          color: var(--secondary-text-color);
          font-size: 12px;
          line-height: 1.35;
          margin-top: 2px;
        }

        .error {
          color: var(--error-color, #db4437);
        }

      </style>

      <div class="editor">
        <div class="row">
          <label for="title">Title</label>
          <input id="title" data-key="title" value="${this.escape(this.config.title)}" placeholder="Ohio River at Meldahl Dam">
        </div>

        <div class="row">
          <label for="provider">Data source</label>
          <select id="provider" data-key="provider">
            <option value="us_nwps" ${this.config.provider === "us_nwps" ? "selected" : ""}>US NOAA/NWS NWPS</option>
            <option value="uk_ea" ${this.config.provider === "uk_ea" ? "selected" : ""}>UK Environment Agency</option>
            <option value="de_pegelonline" ${this.config.provider === "de_pegelonline" ? "selected" : ""}>Germany PEGELONLINE</option>
          </select>
        </div>

        ${this.config.provider === "uk_ea" ? this.renderUkEditor() : this.config.provider === "de_pegelonline" ? this.renderDeEditor() : this.renderUsEditor()}

        <div class="row">
          <label for="units">Units</label>
          <select id="units" data-key="units">
            <option value="english" ${this.config.units === "english" ? "selected" : ""}>English</option>
            <option value="metric" ${this.config.units === "metric" ? "selected" : ""}>Metric</option>
          </select>
        </div>

        ${this.renderToggle("show_forecast", "Show forecast hydrograph")}
        ${this.renderToggle("show_impacts", "Show flood impacts")}
      </div>
    `;

    this.shadowRoot.querySelectorAll("select[data-key], input[type='checkbox'][data-key]").forEach((input) => {
      input.addEventListener("change", (event) => this.valueChanged(event));
    });

    this.shadowRoot.querySelectorAll("input[data-key]:not([type='checkbox'])").forEach((input) => {
      input.addEventListener("change", (event) => this.valueChanged(event));
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      });
    });

    const lookupButton = this.shadowRoot.querySelector("#lookup-gauge");
    if (lookupButton) {
      lookupButton.addEventListener("click", () => {
        if (this.config.provider === "uk_ea") {
          this.lookupUkStationName(this.config.uk_station || this.config.gauge);
        } else if (this.config.provider === "de_pegelonline") {
          this.lookupDeStationName(this.config.de_station || this.config.gauge);
        } else {
          this.lookupGaugeName(this.config.gauge);
        }
      });
    }

    const ukFilterInput = this.shadowRoot.querySelector("#uk-station-filter");
    if (ukFilterInput) {
      ukFilterInput.addEventListener("input", (event) => {
        this.ukStationFilter = event.currentTarget.value;
        this.updateUkStationDropdown();
      });
      ukFilterInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          this.searchUkStations(event.currentTarget.value);
        }
      });
    }

    const ukSearchButton = this.shadowRoot.querySelector("#search-uk-stations");
    if (ukSearchButton) {
      ukSearchButton.addEventListener("click", () => {
        const input = this.shadowRoot.querySelector("#uk-station-filter");
        this.searchUkStations(input ? input.value : this.ukStationFilter);
      });
    }

    const ukReloadButton = this.shadowRoot.querySelector("#reload-uk-stations");
    if (ukReloadButton) {
      ukReloadButton.addEventListener("click", () => {
        const input = this.shadowRoot.querySelector("#uk-station-filter");
        this.loadUkStationOptions(input ? input.value : this.ukStationFilter);
      });
    }

    const ukUseButton = this.shadowRoot.querySelector("#use-uk-station");
    if (ukUseButton) {
      ukUseButton.addEventListener("click", () => this.useSelectedUkStation());
    }

    const deFilterInput = this.shadowRoot.querySelector("#de-station-filter");
    if (deFilterInput) {
      deFilterInput.addEventListener("input", (event) => {
        this.deStationFilter = event.currentTarget.value;
        this.updateDeStationDropdown();
      });
      deFilterInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          this.searchDeStations(event.currentTarget.value);
        }
      });
    }

    const deSearchButton = this.shadowRoot.querySelector("#search-de-stations");
    if (deSearchButton) {
      deSearchButton.addEventListener("click", () => {
        const input = this.shadowRoot.querySelector("#de-station-filter");
        this.searchDeStations(input ? input.value : this.deStationFilter);
      });
    }

    const deReloadButton = this.shadowRoot.querySelector("#reload-de-stations");
    if (deReloadButton) {
      deReloadButton.addEventListener("click", () => this.loadDeStationOptions());
    }

    const deUseButton = this.shadowRoot.querySelector("#use-de-station");
    if (deUseButton) {
      deUseButton.addEventListener("click", () => this.useSelectedDeStation());
    }
  }

  renderUsEditor() {
    return `
      <div class="row">
          <label for="gauge-state">State</label>
          <select id="gauge-state" data-key="gauge_state">
            ${this.renderStateOptions()}
          </select>
          <div class="hint-block">Choose a state to load NOAA/NWS gauges for that state.</div>
        </div>

        <div class="row">
          <label for="gauge-select">Gauge</label>
          <select id="gauge-select" data-key="gauge_select" ${this.stateGaugeLoading ? "disabled" : ""}>
            ${this.renderGaugeOptions()}
          </select>
          <div class="hint-block">
            ${this.stateGaugeLoading ? "Loading gauges..." : `${this.stateGaugeOptions.length} gauges loaded.`}
            ${this.stateGaugeError ? `<br><span class="error">Gauge list failed: ${this.escape(this.stateGaugeError)}</span>` : ""}
          </div>
        </div>

        <div class="row">
          <label for="gauge">Manual gauge code</label>
          <input id="gauge" data-key="gauge" value="${this.escape(this.config.gauge)}" placeholder="MELO1">
          <button type="button" id="lookup-gauge" ${this.lookupLoading ? "disabled" : ""}>${this.lookupLoading ? "Looking up..." : "Look up code"}</button>
          <div class="hint-block">
            Optional: paste a known NWPS code here. The title will update from NOAA when the code is found.
            ${this.lookupName ? `<br>Found: ${this.escape(this.lookupName)}` : ""}
            ${this.lookupError ? `<br><span class="error">Gauge lookup failed: ${this.escape(this.lookupError)}</span>` : ""}
          </div>
        </div>
    `;
  }

  renderUkEditor() {
    return `
      <div class="row">
        <label for="uk-station-filter">Filter UK stations</label>
        <input id="uk-station-filter" value="${this.escape(this.ukStationFilter || "")}" placeholder="London, Thames, York, Oxford, 1029TH">
        <button type="button" id="search-uk-stations" ${this.ukStationLoading ? "disabled" : ""}>${this.ukStationLoading ? "Loading..." : "Apply filter"}</button>
        <button type="button" id="reload-uk-stations" ${this.ukStationLoading ? "disabled" : ""}>Reload station list</button>
        <div class="hint-block">Loads Environment Agency level stations, then filters by station name, river, town, or code.</div>
      </div>

      <div class="row">
        <label for="uk-station-select">Station</label>
        <select id="uk-station-select" data-key="uk_station_select" ${this.ukStationLoading ? "disabled" : ""}>
          ${this.renderUkStationOptions()}
        </select>
        <button type="button" id="use-uk-station" ${this.ukStationLoading || !this.filteredUkStationOptions().length ? "disabled" : ""}>Use selected station</button>
        <div id="uk-station-count" class="hint-block">
          ${this.renderUkStationCountText()}
          ${this.ukStationError ? `<br><span class="error">Station search failed: ${this.escape(this.ukStationError)}</span>` : ""}
        </div>
      </div>

      <div class="row">
        <label for="uk-station">Manual station reference</label>
        <input id="uk-station" data-key="uk_station" value="${this.escape(this.config.uk_station || this.config.gauge || "")}" placeholder="1029TH">
        <button type="button" id="lookup-gauge" ${this.lookupLoading ? "disabled" : ""}>${this.lookupLoading ? "Looking up..." : "Look up station"}</button>
        <div class="hint-block">
          Optional: paste a known Environment Agency station reference.
          ${this.lookupName ? `<br>Found: ${this.escape(this.lookupName)}` : ""}
          ${this.lookupError ? `<br><span class="error">Station lookup failed: ${this.escape(this.lookupError)}</span>` : ""}
        </div>
      </div>
    `;
  }

  renderDeEditor() {
    return `
      <div class="row">
        <label for="de-station-filter">Filter German stations</label>
        <input id="de-station-filter" value="${this.escape(this.deStationFilter || "")}" placeholder="Köln, Rhein, Hamburg, 2730010">
        <button type="button" id="search-de-stations" ${this.deStationLoading ? "disabled" : ""}>Apply filter</button>
        <button type="button" id="reload-de-stations" ${this.deStationLoading ? "disabled" : ""}>${this.deStationLoading ? "Loading..." : "Reload station list"}</button>
        <div class="hint-block">Loads federal-waterway gauges from PEGELONLINE, then filters by station, waterway, station number, or UUID.</div>
      </div>

      <div class="row">
        <label for="de-station-select">Station</label>
        <select id="de-station-select" data-key="de_station_select" ${this.deStationLoading ? "disabled" : ""}>
          ${this.renderDeStationOptions()}
        </select>
        <button type="button" id="use-de-station" ${this.deStationLoading || !this.filteredDeStationOptions().length ? "disabled" : ""}>Use selected station</button>
        <div id="de-station-count" class="hint-block">
          ${this.renderDeStationCountText()}
          ${this.deStationError ? `<br><span class="error">Station load failed: ${this.escape(this.deStationError)}</span>` : ""}
        </div>
      </div>

      <div class="row">
        <label for="de-station">Manual station identifier</label>
        <input id="de-station" data-key="de_station" value="${this.escape(this.config.de_station || this.config.gauge || "")}" placeholder="Station UUID or number">
        <button type="button" id="lookup-gauge" ${this.lookupLoading ? "disabled" : ""}>${this.lookupLoading ? "Looking up..." : "Look up station"}</button>
        <div class="hint-block">
          Optional: paste a PEGELONLINE station UUID, station number, or short name. Germany readings use the source unit, normally centimeters.
          ${this.lookupName ? `<br>Found: ${this.escape(this.lookupName)}` : ""}
          ${this.lookupError ? `<br><span class="error">Station lookup failed: ${this.escape(this.lookupError)}</span>` : ""}
        </div>
      </div>
    `;
  }

  renderStateOptions() {
    const selected = String(this.config.gauge_state || "").toUpperCase();
    return Object.keys(RIVER_WISE_STATE_NAMES)
      .map((state) => `
        <option value="${this.escape(state)}" ${state === selected ? "selected" : ""}>
          ${this.escape(RIVER_WISE_STATE_NAMES[state])}
        </option>
      `)
      .join("");
  }

  renderGaugeOptions() {
    const selectedGauge = String(this.config.gauge || "").toUpperCase();
    const hasSelected = this.stateGaugeOptions.some((gauge) => String(gauge.lid).toUpperCase() === selectedGauge);
    const options = [];

    if (!hasSelected && selectedGauge) {
      options.push(`<option value="${this.escape(selectedGauge)}" selected>${this.escape(selectedGauge)} - current gauge</option>`);
    }

    if (!this.stateGaugeOptions.length) {
      options.push(`<option value="${this.escape(selectedGauge)}" selected>${this.stateGaugeLoading ? "Loading gauges..." : "Choose a state first"}</option>`);
    }

    this.stateGaugeOptions.forEach((gauge) => {
      const lid = String(gauge.lid).toUpperCase();
      const selected = lid === selectedGauge ? "selected" : "";
      options.push(`
        <option value="${this.escape(lid)}" data-name="${this.escape(gauge.name)}" ${selected}>
          ${this.escape(gauge.name)} (${this.escape(lid)})
        </option>
      `);
    });

    return options.join("");
  }

  renderUkStationOptions() {
    const selectedStation = String(this.config.uk_station || this.config.gauge || "");
    const stations = this.filteredUkStationOptions();
    const hasSelected = this.ukStationOptions.some((station) => String(station.stationReference || station.notation) === selectedStation);
    const options = [];

    if (!hasSelected && selectedStation) {
      options.push(`<option value="${this.escape(selectedStation)}" ${stations.length ? "" : "selected"}>${this.escape(selectedStation)} - current station</option>`);
    }

    if (!this.ukStationOptions.length) {
      options.push(`<option value="" ${selectedStation ? "" : "selected"} disabled>${this.ukStationLoading ? "Loading stations..." : "Use Reload station list"}</option>`);
    } else if (!stations.length) {
      options.push(`<option value="" ${selectedStation ? "" : "selected"} disabled>No matching stations</option>`);
    }

    stations.forEach((station) => {
      const id = String(station.stationReference || station.notation);
      const selected = id === selectedStation ? "selected" : "";
      const parts = [station.riverName, station.town].filter(Boolean);
      const detail = parts.length ? ` - ${parts.join(", ")}` : "";
      options.push(`
        <option value="${this.escape(id)}" data-name="${this.escape(station.label)}" ${selected}>
          ${this.escape(station.label)} (${this.escape(id)})${this.escape(detail)}
        </option>
      `);
    });

    return options.join("");
  }

  renderDeStationOptions() {
    const selectedStation = String(this.config.de_station || this.config.gauge || "");
    const stations = this.filteredDeStationOptions();
    const hasSelected = this.deStationOptions.some((station) => String(station.uuid) === selectedStation);
    const options = [];

    if (!hasSelected && selectedStation) {
      options.push(`<option value="${this.escape(selectedStation)}" ${stations.length ? "" : "selected"}>${this.escape(selectedStation)} - current station</option>`);
    }

    if (!this.deStationOptions.length) {
      options.push(`<option value="" ${selectedStation ? "" : "selected"} disabled>${this.deStationLoading ? "Loading stations..." : "Use Reload station list"}</option>`);
    } else if (!stations.length) {
      options.push(`<option value="" ${selectedStation ? "" : "selected"} disabled>No matching stations</option>`);
    }

    stations.forEach((station) => {
      const id = String(station.uuid);
      const selected = id === selectedStation ? "selected" : "";
      const name = this.deStationName(station);
      options.push(`
        <option value="${this.escape(id)}" data-name="${this.escape(name)}" ${selected}>
          ${this.escape(name)} (${this.escape(station.number || id)})
        </option>
      `);
    });

    return options.join("");
  }

  filteredUkStationOptions() {
    const filter = String(this.ukStationFilter || "").trim().toLowerCase();
    if (!filter) return this.ukStationOptions;
    return this.ukStationOptions.filter((station) => {
      const haystack = [
        station.label,
        station.stationReference,
        station.notation,
        station.riverName,
        station.town,
      ].filter(Boolean).join(" ").toLowerCase();
      return haystack.includes(filter);
    });
  }

  filteredDeStationOptions() {
    const filter = String(this.deStationFilter || "").trim().toLocaleLowerCase("de");
    if (!filter) return this.deStationOptions;
    return this.deStationOptions.filter((station) => {
      const haystack = [
        station.shortname,
        station.longname,
        station.number,
        station.uuid,
        station.water && station.water.shortname,
        station.water && station.water.longname,
      ].filter(Boolean).join(" ").toLocaleLowerCase("de");
      return haystack.includes(filter);
    });
  }

  renderUkStationCountText() {
    if (this.ukStationLoading) return "Loading UK Environment Agency stations...";
    if (!this.ukStationOptions.length) return "Load the UK Environment Agency station list, then choose a station.";
    const filteredCount = this.filteredUkStationOptions().length;
    const filter = String(this.ukStationFilter || "").trim();
    if (filter) {
      return `${filteredCount} matching stations from ${this.ukStationOptions.length} loaded.`;
    }
    return `${this.ukStationOptions.length} stations loaded.`;
  }

  renderDeStationCountText() {
    if (this.deStationLoading) return "Loading PEGELONLINE water-level stations...";
    if (!this.deStationOptions.length) return "Load the PEGELONLINE station list, then choose a station.";
    const filteredCount = this.filteredDeStationOptions().length;
    const filter = String(this.deStationFilter || "").trim();
    if (filter) {
      return `${filteredCount} matching stations from ${this.deStationOptions.length} loaded.`;
    }
    return `${this.deStationOptions.length} water-level stations loaded.`;
  }

  updateUkStationDropdown() {
    const select = this.shadowRoot && this.shadowRoot.querySelector("#uk-station-select");
    const count = this.shadowRoot && this.shadowRoot.querySelector("#uk-station-count");
    const useButton = this.shadowRoot && this.shadowRoot.querySelector("#use-uk-station");
    if (select) {
      select.innerHTML = this.renderUkStationOptions();
    }
    if (useButton) {
      useButton.disabled = this.ukStationLoading || !this.filteredUkStationOptions().length;
    }
    if (count) {
      count.innerHTML = `
        ${this.renderUkStationCountText()}
        ${this.ukStationError ? `<br><span class="error">Station search failed: ${this.escape(this.ukStationError)}</span>` : ""}
      `;
    }
  }

  updateDeStationDropdown() {
    const select = this.shadowRoot && this.shadowRoot.querySelector("#de-station-select");
    const count = this.shadowRoot && this.shadowRoot.querySelector("#de-station-count");
    const useButton = this.shadowRoot && this.shadowRoot.querySelector("#use-de-station");
    if (select) select.innerHTML = this.renderDeStationOptions();
    if (useButton) useButton.disabled = this.deStationLoading || !this.filteredDeStationOptions().length;
    if (count) {
      count.innerHTML = `
        ${this.renderDeStationCountText()}
        ${this.deStationError ? `<br><span class="error">Station load failed: ${this.escape(this.deStationError)}</span>` : ""}
      `;
    }
  }

  useSelectedUkStation() {
    const select = this.shadowRoot && this.shadowRoot.querySelector("#uk-station-select");
    const value = select ? String(select.value || "").trim() : "";
    if (!value) return;

    const selectedOption = select.selectedOptions && select.selectedOptions[0];
    const selectedName = selectedOption ? selectedOption.dataset.name : "";
    this.commitConfig({
      ...this.config,
      provider: "uk_ea",
      uk_station: value,
      gauge: value,
      title: selectedName || this.config.title,
    });
  }

  useSelectedDeStation() {
    const select = this.shadowRoot && this.shadowRoot.querySelector("#de-station-select");
    const value = select ? String(select.value || "").trim() : "";
    if (!value) return;

    const selectedOption = select.selectedOptions && select.selectedOptions[0];
    const selectedName = selectedOption ? selectedOption.dataset.name : "";
    this.commitConfig({
      ...this.config,
      provider: "de_pegelonline",
      de_station: value,
      gauge: value,
      title: selectedName || this.config.title,
      units: "metric",
    });
  }

  renderToggle(key, label) {
    return `
      <label class="toggle">
        <span>${this.escape(label)}</span>
        <input type="checkbox" data-key="${this.escape(key)}" ${this.config[key] ? "checked" : ""}>
      </label>
    `;
  }

  valueChanged(event) {
    const target = event.currentTarget;
    const key = target.dataset.key;
    const value = target.type === "checkbox" ? target.checked : target.value;
    const config = { ...this.config };

    if (key === "gauge") {
      config.gauge = String(value).trim().toUpperCase();
    } else if (key === "uk_station") {
      config.provider = "uk_ea";
      config.uk_station = String(value).trim();
      config.gauge = config.uk_station;
    } else if (key === "de_station") {
      config.provider = "de_pegelonline";
      config.de_station = String(value).trim();
      config.gauge = config.de_station;
      config.units = "metric";
    } else if (key === "gauge_state") {
      config.gauge_state = String(value).trim().toUpperCase();
    } else if (key === "gauge_select") {
      config.provider = "us_nwps";
      config.gauge = String(value).trim().toUpperCase();
      const selectedOption = target.selectedOptions && target.selectedOptions[0];
      const selectedName = selectedOption ? selectedOption.dataset.name : "";
      if (selectedName) {
        config.title = selectedName;
      }
    } else if (key === "uk_station_select") {
      if (!value) return;
      config.provider = "uk_ea";
      config.uk_station = String(value).trim();
      config.gauge = config.uk_station;
      const selectedOption = target.selectedOptions && target.selectedOptions[0];
      const selectedName = selectedOption ? selectedOption.dataset.name : "";
      if (selectedName) {
        config.title = selectedName;
      }
    } else if (key === "de_station_select") {
      if (!value) return;
      config.provider = "de_pegelonline";
      config.de_station = String(value).trim();
      config.gauge = config.de_station;
      config.units = "metric";
      const selectedOption = target.selectedOptions && target.selectedOptions[0];
      const selectedName = selectedOption ? selectedOption.dataset.name : "";
      if (selectedName) {
        config.title = selectedName;
      }
    } else if (key === "provider") {
      config.provider = value;
      if (value === "uk_ea") {
        config.gauge = config.uk_station || config.gauge || "";
      } else if (value === "de_pegelonline") {
        config.gauge = config.de_station || config.gauge || "";
        config.units = "metric";
      }
    } else {
      config[key] = value;
    }

    this.commitConfig(config);
    if (key === "gauge") {
      this.lookupGaugeName(config.gauge);
    } else if (key === "uk_station") {
      this.lookupUkStationName(config.uk_station);
    } else if (key === "de_station") {
      this.lookupDeStationName(config.de_station);
    } else if (key === "gauge_state") {
      this.stateGaugeOptions = [];
      this.loadStateGaugeOptions(config.gauge_state);
    } else if (key === "provider" && config.provider === "uk_ea" && !this.ukStationLoadedOnce) {
      this.loadUkStationOptions();
    } else if (key === "provider" && config.provider === "de_pegelonline" && !this.deStationLoadedOnce) {
      this.loadDeStationOptions();
    }
  }

  commitConfig(config, rerender = true) {
    this.config = config;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config },
      bubbles: true,
      composed: true,
    }));
    if (rerender) {
      this.render();
    }
  }

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[char]));
  }
}

if (!customElements.get("river-wise-card")) {
  customElements.define("river-wise-card", RiverWiseCard);
}

if (!customElements.get("river-wise-card-editor")) {
  customElements.define("river-wise-card-editor", RiverWiseCardEditor);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "river-wise-card",
  name: "RiverWise Card",
  description: "US, UK, and Germany river, lake, reservoir, and flood gauge card",
  preview: true,
});
