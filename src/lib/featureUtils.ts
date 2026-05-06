import type { Feature } from "geojson";
import type { DashboardLayer, NetworkConfig, TopItem } from "../types";
import type { DetailStat, FeatureSummary, Filters, GeometryFilter, InteractiveListItem, LayerWithNetwork, SymbologyMode } from "../types/dashboard";
import { formatNumber, toNumber } from "./format";

/** Color palette shared by charts, map layers, and stable generated colors. */
export const palette = ["#13d5ff", "#ffe14d", "#79ff62", "#ff3b68", "#a875ff", "#ff9f1c", "#2ce6b5", "#4d96ff", "#f15bb5", "#00f5d4"];

/** Wider, high-contrast palette for feature-level symbology. */
export const featurePalette = ["#00d4ff", "#ffe14d", "#22c55e", "#ff4d7d", "#a855f7", "#fb923c", "#14b8a6", "#60a5fa", "#f472b6", "#c084fc", "#34d399", "#facc15", "#38bdf8", "#ef4444", "#84cc16", "#e879f9", "#2dd4bf", "#f97316"];

/** Semantic colors for map geometry-driven symbology. */
export const geometryPalette: Record<GeometryFilter, string> = {
  all: "#dbeafe",
  point: "#ffe14d",
  line: "#13d5ff",
  polygon: "#79ff62"
};

/** Reads the properties object from any GeoJSON feature safely. */
export function getFeatureProps(feature: Feature) {
  return (feature.properties || {}) as Record<string, unknown>;
}

/** Returns a human-friendly feature identifier used in popups and lists. */
export function getFeatureLabel(props: Record<string, unknown>) {
  return String(
    props.ID || props.Room_Id || props.Station_Id || props.Meter_Id || props.Code || props["اسم_القطاع"] || props["اسم_الحي"] || props["المرحلة"] || props.GlobalID || props.OBJECTID || props.__featureIndex || "بدون كود"
  );
}

/** Returns the best code-like value available for exact code filtering. */
export function getFeatureCode(props: Record<string, unknown>) {
  return String(props.ID || props.Room_Id || props.Station_Id || props.Meter_Id || props.Code || props.OBJECTID || "").trim();
}

/** Extracts the sector/district value from inconsistent source field names. */
export function getSectorValue(props: Record<string, unknown>) {
  return String(props.sectors || props["اسم_الحي"] || props["اسم_القطاع"] || props["المرحلة"] || props.Sector || "").trim();
}

/** Extracts status from road/sector progress fields where available. */
export function getStatusValue(props: Record<string, unknown>) {
  return String(props["موقف_التنفيذ"] || props.Statuse_Sector || props.Status || props.status || props.__status || "").trim();
}

/** Extracts asset type while falling back to status for progress layers. */
export function getTypeValue(props: Record<string, unknown>) {
  return String(props.__typeValue || props.Type || props.type || props["النوع"] || props["نوع"] || getStatusValue(props) || "").trim();
}

/** Extracts the visual feature category used for type/asset symbology. */
export function getFeatureSymbologyValue(props: Record<string, unknown>) {
  const type = getTypeValue(props);
  const asset = String(props.__assetName || props.__layerName || props.Layer || props.layer || "").trim();
  if (type && !isMeasurementLike(type)) return type;
  return String(asset || type || "").trim();
}

/** Picks deliberately separated semantic colors for common utility feature categories. */
export function getFeatureSymbologyColor(value: string, fallback = "#13d5ff") {
  const text = String(value || "").toLowerCase();
  if (!text) return fallback;
  if (includesAny(text, ["كشك", "kiosk"])) return "#facc15";
  if (includesAny(text, ["بيلر", "pillar"])) return "#fb923c";
  if (includesAny(text, ["كابل", "كابلات", "cable"])) return "#38bdf8";
  if (includesAny(text, ["خط", "خطوط", "line"])) return "#00d4ff";
  if (includesAny(text, ["غرفة", "غرف", "room", "chamber"])) return "#a855f7";
  if (includesAny(text, ["محبس", "محابس", "valve"])) return "#22c55e";
  if (includesAny(text, ["مطبق", "مطابق", "manhole"])) return "#ff4d7d";
  if (includesAny(text, ["بلاعة", "بلاعات", "drain"])) return "#14b8a6";
  if (includesAny(text, ["صنبور", "حريق", "hydrant"])) return "#ef4444";
  if (includesAny(text, ["كابينة", "كبينة", "cabinet"])) return "#c084fc";
  if (includesAny(text, ["بوكس", "box"])) return "#60a5fa";
  if (includesAny(text, ["وصلة", "توصيلة", "connection"])) return "#84cc16";
  if (includesAny(text, ["مخفض", "منظم", "regulator"])) return "#f97316";
  return stableFeatureColor(text, fallback);
}

function isMeasurementLike(value: string) {
  const text = String(value || "").trim().toLowerCase();
  return /^\d+(\.\d+)?\s*(مم|م|mm|m)?$/.test(text) || /^\d+\s*[-/]\s*\d+/.test(text);
}

function includesAny(text: string, needles: string[]) {
  return needles.some((needle) => text.includes(needle.toLowerCase()));
}

function stableFeatureColor(value: string, fallback = "#13d5ff") {
  if (!value) return fallback;
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = value.charCodeAt(i) + ((hash << 5) - hash);
  return featurePalette[Math.abs(hash) % featurePalette.length];
}

/** Extracts contractor / implementer from the most common field names. */
export function getImplementerValue(props: Record<string, unknown>) {
  return String(props.Implementing || props["الشركة_المنفذة"] || props["الشركة المنفذة"] || props.Contractor || props.contractor || "").trim();
}

/** Converts GeoJSON geometry type to the dashboard geometry filter vocabulary. */
export function geometryKindFromFeature(feature: Feature): GeometryFilter {
  const type = feature.geometry?.type || "";
  if (type.includes("Point")) return "point";
  if (type.includes("Line")) return "line";
  if (type.includes("Polygon")) return "polygon";
  return "all";
}

/** Prioritizes useful fields before showing raw remaining attributes. */
export function visiblePropertyKeys(props: Record<string, unknown>, limit = 18) {
  const priority = ["__assetName", "__layerName", "__typeValue", "ID", "Room_Id", "Station_Id", "Meter_Id", "Code", "اسم_القطاع", "اسم_الحي", "المرحلة", "sectors", "Implementing", "موقف_التنفيذ", "Statuse_Sector", "diameter", "Depth", "GL", "IL", "__length_m", "__area_m2", "OBJECTID"];
  const keys = new Set<string>();
  priority.forEach((key) => {
    const value = props[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") keys.add(key);
  });
  Object.keys(props).filter((key) => !key.startsWith("__") && !keys.has(key)).slice(0, Math.max(0, limit - keys.size)).forEach((key) => keys.add(key));
  return Array.from(keys).slice(0, limit);
}

/** Adds network metadata to every layer so generic components can filter and render consistently. */
export function decorateNetworkLayers(network: NetworkConfig): LayerWithNetwork[] {
  return network.layers.map((layer) => ({ ...layer, networkId: network.id, networkName: network.name, networkShortName: network.shortName, networkColor: network.color }));
}

/** Returns all features from loaded layer collections. */
export function collectLayerFeatures(layers: LayerWithNetwork[], collections: Record<string, { features: Feature[] }>) {
  return layers.flatMap((layer) => collections[layer.id]?.features || []);
}

/** Checks whether a single feature passes the active dashboard filters. */
export function featureMatches(feature: Feature, filters: Filters) {
  const props = getFeatureProps(feature);
  if (filters.networkId !== "all" && String(props.__networkId || "") !== filters.networkId) return false;
  if (filters.featureCode !== "all" && getFeatureCode(props) !== filters.featureCode && getFeatureLabel(props) !== filters.featureCode) return false;
  if (filters.layerId !== "all" && String(props.__layerId || "") !== filters.layerId) return false;
  if (filters.sector !== "all" && getSectorValue(props) !== filters.sector) return false;
  if (filters.typeValue !== "all" && getTypeValue(props) !== filters.typeValue && getFeatureSymbologyValue(props) !== filters.typeValue && getStatusValue(props) !== filters.typeValue) return false;
  if (filters.implementer !== "all" && getImplementerValue(props) !== filters.implementer) return false;
  if (filters.geometry !== "all" && geometryKindFromFeature(feature) !== filters.geometry) return false;
  const query = filters.query.trim().toLowerCase();
  if (query && !Object.values(props).join(" ").toLowerCase().includes(query)) return false;
  return true;
}

/** Matches the current context while intentionally ignoring typeValue for feature-symbol lists. */
export function featureMatchesSymbologyContext(feature: Feature, filters: Filters) {
  const props = getFeatureProps(feature);
  if (filters.networkId !== "all" && String(props.__networkId || "") !== filters.networkId) return false;
  if (filters.featureCode !== "all" && getFeatureCode(props) !== filters.featureCode && getFeatureLabel(props) !== filters.featureCode) return false;
  if (filters.layerId !== "all" && String(props.__layerId || "") !== filters.layerId) return false;
  if (filters.sector !== "all" && getSectorValue(props) !== filters.sector) return false;
  if (filters.implementer !== "all" && getImplementerValue(props) !== filters.implementer) return false;
  if (filters.geometry !== "all" && geometryKindFromFeature(feature) !== filters.geometry) return false;
  const query = filters.query.trim().toLowerCase();
  if (query && !Object.values(props).join(" ").toLowerCase().includes(query)) return false;
  return true;
}

/** Builds a stable summary for visible/filtered features. */
export function summarizeFeatures(features: Feature[]): FeatureSummary {
  let pointCount = 0, lineCount = 0, polygonCount = 0, lengthM = 0, areaM2 = 0;
  const sectors = new Set<string>(), implementers = new Set<string>(), layers = new Set<string>(), types = new Set<string>();
  features.forEach((feature) => {
    const props = getFeatureProps(feature);
    const kind = geometryKindFromFeature(feature);
    if (kind === "point") pointCount += 1;
    if (kind === "line") lineCount += 1;
    if (kind === "polygon") polygonCount += 1;
    lengthM += toNumber(props.__length_m ?? props.SHAPE_Length ?? props.Length);
    areaM2 += toNumber(props.__area_m2 ?? props.SHAPE_Area);
    const sector = getSectorValue(props), implementer = getImplementerValue(props), type = getTypeValue(props), layer = String(props.__layerId || "");
    if (sector) sectors.add(sector);
    if (implementer) implementers.add(implementer);
    if (type) types.add(type);
    if (layer) layers.add(layer);
  });
  return { count: features.length, pointCount, lineCount, polygonCount, lengthKm: lengthM / 1000, areaHa: areaM2 / 10000, sectorCount: sectors.size, implementerCount: implementers.size, layerCount: layers.size, typeCount: types.size };
}

/** Creates dropdown option objects with counts to make filters more informative. */
export function optionObjectsFromFeatures(features: Feature[], getter: (props: Record<string, unknown>) => string, limit = 160) {
  const counts = new Map<string, number>();
  features.forEach((feature) => {
    const value = getter(getFeatureProps(feature));
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  });
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar")).slice(0, limit).map(([value, count]) => ({ value, label: `${value} (${formatNumber(count)})` }));
}

/** Returns top items for charts and ranked lists. */
export function topItemsFromFeatures(features: Feature[], getter: (props: Record<string, unknown>) => string, limit = 9): TopItem[] {
  const counts = new Map<string, number>();
  features.forEach((feature) => {
    const value = getter(getFeatureProps(feature));
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  });
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, limit);
}

/** Builds per-layer statistics from the currently visible feature set. */
export function buildLayerStats(layers: LayerWithNetwork[], features: Feature[]): DetailStat[] {
  const grouped = new Map<string, Feature[]>();
  features.forEach((feature) => {
    const layerId = String(getFeatureProps(feature).__layerId || "");
    if (!layerId) return;
    if (!grouped.has(layerId)) grouped.set(layerId, []);
    grouped.get(layerId)!.push(feature);
  });

  return layers.map((layer, index) => {
    const layerFeatures = grouped.get(layer.id) || [];
    const summary = summarizeFeatures(layerFeatures);
    return {
      id: layer.id,
      name: layer.assetName,
      count: summary.count,
      value: layer.geometryKind === "line" ? summary.lengthKm : summary.count,
      lengthKm: summary.lengthKm,
      areaHa: summary.areaHa,
      color: layer.networkColor || palette[index % palette.length],
      layerId: layer.id,
      geometry: (layer.geometryKind === "mixed" ? "all" : layer.geometryKind) as GeometryFilter
    };
  }).filter((stat) => stat.count > 0 || stat.lengthKm > 0 || stat.areaHa > 0);
}

/** Builds grouped asset-type statistics. */
export function buildTypeStats(features: Feature[], limit = 12): DetailStat[] {
  return buildGroupedStats(features, getFeatureSymbologyValue, limit);
}

/** Builds feature-category symbols for the network sidebar and map legend. */
export function buildFeatureSymbologyStats(features: Feature[], limit = 18): InteractiveListItem[] {
  const counts = new Map<string, number>();
  features.forEach((feature) => {
    const value = getFeatureSymbologyValue(getFeatureProps(feature));
    if (!value) return;
    counts.set(value, (counts.get(value) || 0) + 1);
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"))
    .slice(0, limit)
    .map(([name, count]) => ({ id: `feature-symbol-${name}`, name, count, color: getFeatureSymbologyColor(name) }));
}

/** Builds grouped sector statistics. */
export function buildSectorStats(features: Feature[], limit = 12): DetailStat[] {
  return buildGroupedStats(features, getSectorValue, limit);
}

/** Builds grouped contractor/implementer statistics. */
export function buildImplementerStats(features: Feature[], limit = 12): DetailStat[] {
  return buildGroupedStats(features, getImplementerValue, limit);
}

/** Builds grouped statistics for an arbitrary source field. */
export function buildFieldStats(features: Feature[], field: string, limit = 12): InteractiveListItem[] {
  const counts = new Map<string, { count: number; value: number }>();
  features.forEach((feature) => {
    const props = getFeatureProps(feature);
    const raw = props[field];
    if (raw === undefined || raw === null || String(raw).trim() === "") return;
    const value = String(raw).trim();
    const current = counts.get(value) || { count: 0, value: 0 };
    current.count += 1;
    current.value += toNumber(props.__length_m ?? props.SHAPE_Length ?? props.Length);
    counts.set(value, current);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0], "ar"))
    .slice(0, limit)
    .map(([name, stat], index) => ({ id: `${field}-${name}`, name, count: stat.count, value: stat.value / 1000, subtitle: field, color: palette[index % palette.length] }));
}

/** Builds searchable code items from feature records. */
export function buildCodeItems(features: Feature[], limit = 160): InteractiveListItem[] {
  return features.slice(0, limit).map((feature, index) => {
    const props = getFeatureProps(feature);
    const name = getFeatureCode(props) || getFeatureLabel(props);
    return {
      id: `${name}-${props.__layerId || ""}-${index}`,
      name,
      count: 1,
      subtitle: String(props.__assetName || props.__layerName || getSectorValue(props) || getTypeValue(props) || ""),
      feature,
      color: stableColor(String(props.__layerId || name))
    };
  });
}

function buildGroupedStats(features: Feature[], getter: (props: Record<string, unknown>) => string, limit: number): DetailStat[] {
  const grouped = new Map<string, Feature[]>();
  features.forEach((feature) => {
    const value = getter(getFeatureProps(feature));
    if (!value) return;
    if (!grouped.has(value)) grouped.set(value, []);
    grouped.get(value)!.push(feature);
  });
  return Array.from(grouped.entries())
    .map(([name, items], index) => {
      const summary = summarizeFeatures(items);
      return { id: name, name, count: summary.count, value: summary.lengthKm || summary.count, lengthKm: summary.lengthKm, areaHa: summary.areaHa, color: stableColor(name, palette[index % palette.length]) };
    })
    .sort((a, b) => b.count - a.count || b.lengthKm - a.lengthKm || a.name.localeCompare(b.name, "ar"))
    .slice(0, limit);
}

/** Generates deterministic colors for arbitrary values. */
export function stableColor(value: string, fallback = "#13d5ff") {
  if (!value) return fallback;
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = value.charCodeAt(i) + ((hash << 5) - hash);
  return palette[Math.abs(hash) % palette.length];
}

/** Brightens a hex color for hover/focus states. */
export function brighten(hex: string, amount = 22) {
  const clean = hex.replace("#", "");
  const expanded = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(expanded, 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${(b | (g << 8) | (r << 16)).toString(16).padStart(6, "0")}`;
}

/** Chooses the main visual color for a feature according to the selected symbology mode. */
export function getFeatureColor(feature: Feature, layer: DashboardLayer & { networkColor?: string; networkShortName?: string }, layerOrder: number, mode: SymbologyMode) {
  const props = getFeatureProps(feature);
  if (mode === "network") return layer.networkColor || palette[layerOrder % palette.length];
  if (mode === "type") return getFeatureSymbologyColor(getFeatureSymbologyValue(props), layer.networkColor || "#13d5ff");
  if (mode === "status") return getStatusColor(getStatusValue(props));
  if (mode === "geometry") return geometryPalette[geometryKindFromFeature(feature)];
  if (mode === "contractor") return stableColor(getImplementerValue(props) || "بدون شركة", layer.networkColor || "#13d5ff");
  return palette[layerOrder % palette.length];
}

/** Status color logic used by road/progress dashboards. */
export function getStatusColor(status: string) {
  const text = String(status || "");
  if (text.includes("تم") || text.includes("منفذ") || text.includes("تسليم")) return "#79ff62";
  if (text.includes("ميد") || text.includes("جاري")) return "#ff9f1c";
  if (text.includes("مكتب")) return "#4d96ff";
  if (text.includes("متبقي") || text.includes("لم") || text.includes("غير")) return "#ff3b68";
  return "#13d5ff";
}
