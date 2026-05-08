import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import L from "leaflet";
import type { Feature, FeatureCollection } from "geojson";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { MapPinned, Maximize2 } from "lucide-react";
import type { BaseMapId, Filters, LayerWithNetwork, Lang } from "../../types/dashboard";
import { brighten, featureMatches, getFeatureColor, getFeatureProps, getFeatureSymbologyValue, geometryKindFromFeature } from "../../lib/featureUtils";
import { featureBounds, featureCenter, featureHasValidCoordinates, featureIdentity } from "../../lib/geoUtils";
import { formatNumber } from "../../lib/format";
import { localize, t } from "../../config/i18n";
import { buildPopupHtml } from "./popupHtml";
import { MapLegend } from "./MapLegend";
import { usePreparedFeatures } from "../../hooks/usePreparedFeatures";

const popupOptions: L.PopupOptions = {
  maxWidth: 280,
  autoPan: true,
  keepInView: true,
  autoPanPaddingTopLeft: [18, 118],
  autoPanPaddingBottomRight: [18, 26],
  className: "dashboard-leaflet-popup"
};
const projectMapBounds: L.LatLngBoundsExpression = [[30.22, 31.45], [30.31, 31.62]];
const minProjectZoom = 12;
const basemaps: Record<BaseMapId, { label: string; short: string; url: string; attribution: string }> = {
  dark: { label: "Dark", short: "داكن", url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", attribution: "&copy; OpenStreetMap &copy; CARTO" },
  light: { label: "Light", short: "فاتح", url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", attribution: "&copy; OpenStreetMap &copy; CARTO" },
  streets: { label: "Streets", short: "طرق", url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: "&copy; OpenStreetMap" },
  voyager: { label: "Voyager", short: "تفصيلي", url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", attribution: "&copy; OpenStreetMap &copy; CARTO" },
  topo: { label: "Topo", short: "تضاريس", url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", attribution: "&copy; OpenStreetMap &copy; OpenTopoMap" },
  satellite: { label: "Imagery", short: "صور", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attribution: "Tiles &copy; Esri" }
};

/** Interactive GIS map optimized to keep the Leaflet map mounted while filters change. */
export const UtilityMap = memo(function UtilityMap({ name, layers, collections, loading, filters, selectedFeature, onFeatureSelect, toolbar, lang }: { name: string; layers: LayerWithNetwork[]; collections: Record<string, FeatureCollection>; loading?: boolean; filters: Filters; selectedFeature: Record<string, unknown> | null; onFeatureSelect?: (props: Record<string, unknown>) => void; toolbar?: ReactNode; lang: Lang }) {
  const [baseMap, setBaseMap] = useState<BaseMapId>("dark");
  const selectedKey = featureIdentity(selectedFeature);
  const { allFeatures } = usePreparedFeatures(layers, collections);
  const visibleFeatures = useMemo(() => allFeatures.filter((feature) => featureMatches(feature, filters)), [allFeatures, filters]);
  const visibleCount = visibleFeatures.length;
  const layerIndex = useMemo(() => Object.fromEntries(layers.map((layer, index) => [layer.id, index])), [layers.map((layer) => layer.id).join("|")]);

  return (
    <div className={`map-card ${toolbar ? "has-map-filters" : ""}`}>
      {toolbar && <div className="map-filter-overlay">{toolbar}</div>}
      <div className="map-toolbar">
        <div className="map-title"><MapPinned size={15} /><span>{name}</span><small>{formatNumber(visibleCount)} {t(lang, "عنصر ظاهر", "visible assets")}</small></div>
        <div className="map-actions">
          <div className="basemap-switch">{(Object.keys(basemaps) as BaseMapId[]).map((id) => <button key={id} className={baseMap === id ? "active" : ""} onClick={() => setBaseMap(id)}>{lang === "ar" ? basemaps[id].short : basemaps[id].label}</button>)}</div>
          <span className="symbology-pill">{localize(symbologyLabel(filters.symbology), lang)}</span>
          <Maximize2 size={14} />
        </div>
      </div>
      <MapContainer center={[30.265, 31.535]} zoom={14} minZoom={minProjectZoom} maxZoom={22} maxBounds={projectMapBounds} maxBoundsViscosity={0.75} scrollWheelZoom className="leaflet-map" zoomControl={false}>
        <TileLayer key={baseMap} attribution={basemaps[baseMap].attribution} url={basemaps[baseMap].url} maxZoom={22} minZoom={minProjectZoom} maxNativeZoom={baseMap === "satellite" ? 19 : baseMap === "topo" ? 17 : 20} noWrap />
        <MapSizeSync />
        <FastGeoJsonLayers layers={layers} collections={collections} filters={filters} selectedKey={selectedKey} layerIndex={layerIndex} lang={lang} onFeatureSelect={onFeatureSelect} />
        <InitialFeaturesFocus features={visibleFeatures} />
        <FilteredFeaturesFocus features={visibleFeatures} filters={filters} />
        <SelectedFeatureFocus layers={layers} collections={collections} filters={filters} selectedFeature={selectedFeature} lang={lang} />
      </MapContainer>
      <MapLegend layers={layers} features={visibleFeatures} filters={filters} lang={lang} />
      {loading && <div className="map-loading">{t(lang, "جاري تحميل الطبقات...", "Loading layers...")}</div>}
    </div>
  );
});

function MapSizeSync() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const resize = () => map.invalidateSize({ animate: false });
    resize();
    const id = window.setTimeout(resize, 120);
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => {
      window.clearTimeout(id);
      observer.disconnect();
    };
  }, [map]);

  return null;
}

function runWhenMapIsSized(map: L.Map, action: () => void) {
  let cancelled = false;
  let timer = 0;
  let attempts = 0;

  const tick = () => {
    if (cancelled) return;
    map.invalidateSize({ animate: false });
    const size = map.getSize();
    if (size.x >= 120 && size.y >= 120) {
      action();
      return;
    }
    if (attempts++ < 30) timer = window.setTimeout(tick, 80);
  };

  tick();
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}

function FastGeoJsonLayers({ layers, collections, filters, selectedKey, layerIndex, lang, onFeatureSelect }: { layers: LayerWithNetwork[]; collections: Record<string, FeatureCollection>; filters: Filters; selectedKey: string; layerIndex: Record<string, number>; lang: Lang; onFeatureSelect?: (props: Record<string, unknown>) => void }) {
  const map = useMap();
  const groupsRef = useRef<L.GeoJSON[]>([]);
  const layerKey = layers.map((layer) => layer.id).join("|");
  const canvasRenderer = useMemo(() => L.canvas({ padding: 0.7 }), [map]);

  useEffect(() => {
    groupsRef.current.forEach((group) => group.removeFrom(map));
    groupsRef.current = [];

    layers.forEach((layer) => {
      const collection = collections[layer.id];
      if (!collection) return;
      const layerOrder = layerIndex[layer.id] || 0;
      const group = L.geoJSON(collection as any, {
        filter: (feature) => featureMatches(feature as Feature, filters) && featureHasValidCoordinates(feature as Feature),
        style: (feature) => {
          const target = feature as Feature;
          const props = getFeatureProps(target);
          const color = getFeatureColor(target, layer, layerOrder, filters.symbology);
          const symbol = featureSymbolStyle(getFeatureSymbologyValue(props));
          const focused = selectedKey && featureIdentity(props) === selectedKey;
          const faded = Boolean(selectedKey) && !focused;
          const typeMode = filters.symbology === "type";
          const denseMode = filters.symbology === "network" || filters.symbology === "contractor";
          const lineWeight = denseMode ? 1.45 : typeMode ? 1.9 : 1.65;
          const outlineWeight = denseMode ? 0.85 : typeMode ? 1.1 : 0.95;
          const polygonFill = denseMode ? 0.16 : typeMode ? 0.22 : 0.2;
          return { renderer: canvasRenderer, color: focused ? brighten(color, 34) : color, weight: focused ? 3.4 : layer.geometryKind === "line" ? lineWeight + symbol.lineBoost : outlineWeight, opacity: faded ? 0.1 : focused ? 0.95 : denseMode ? 0.58 : 0.68, fillColor: color, fillOpacity: layer.geometryKind === "polygon" ? (focused ? 0.36 : faded ? 0.04 : polygonFill) : faded ? 0.08 : 0.42, dashArray: typeMode ? symbol.dashArray : undefined, lineCap: "round", lineJoin: "round" } as L.PathOptions;
        },
        pointToLayer: (feature, latlng) => {
          const target = feature as Feature;
          const props = getFeatureProps(target);
          const color = getFeatureColor(target, layer, layerOrder, filters.symbology);
          const symbol = featureSymbolStyle(getFeatureSymbologyValue(props));
          const focused = selectedKey && featureIdentity(props) === selectedKey;
          const faded = Boolean(selectedKey) && !focused;
          const typeMode = filters.symbology === "type";
          const denseMode = filters.symbology === "network" || filters.symbology === "contractor";
          return L.circleMarker(latlng, { renderer: canvasRenderer, radius: focused ? 5.8 : denseMode ? 2.25 : typeMode ? symbol.radius : 2.55, color: focused ? "#fff" : brighten(color, denseMode ? 8 : 14), fillColor: color, weight: focused ? 2 : denseMode ? 0.65 : symbol.pointWeight, opacity: faded ? 0.12 : focused ? 0.96 : denseMode ? 0.46 : 0.62, fillOpacity: faded ? 0.06 : focused ? 0.84 : typeMode ? symbol.fillOpacity : 0.52, dashArray: typeMode ? symbol.dashArray : undefined });
        },
        onEachFeature: (feature, leafletLayer: any) => {
          const props = getFeatureProps(feature as Feature);
          leafletLayer.bindPopup(buildPopupHtml(feature as Feature, layer, lang), popupOptions);
          leafletLayer.on("click", () => {
            onFeatureSelect?.(props);
            if (leafletLayer.bringToFront) leafletLayer.bringToFront();
          });
        }
      }).addTo(map);
      groupsRef.current.push(group);
    });

    return () => {
      groupsRef.current.forEach((group) => group.removeFrom(map));
      groupsRef.current = [];
    };
  }, [map, layerKey, collections, filters, selectedKey, lang, onFeatureSelect, layerIndex]);

  return null;
}

function featureSymbolStyle(value: string) {
  const text = String(value || "").toLowerCase();
  if (includesSymbol(text, ["كابل", "كابلات", "cable"])) return { radius: 2.2, pointWeight: 0.75, fillOpacity: 0.46, lineBoost: 0.2, dashArray: undefined };
  if (includesSymbol(text, ["خط", "خطوط", "line"])) return { radius: 2.15, pointWeight: 0.7, fillOpacity: 0.44, lineBoost: 0, dashArray: undefined };
  if (includesSymbol(text, ["كشك", "kiosk"])) return { radius: 4.1, pointWeight: 1.35, fillOpacity: 0.72, lineBoost: 0.35, dashArray: "1 4" };
  if (includesSymbol(text, ["بيلر", "pillar"])) return { radius: 3.7, pointWeight: 1.25, fillOpacity: 0.66, lineBoost: 0.25, dashArray: "5 4" };
  if (includesSymbol(text, ["غرفة", "غرف", "room", "chamber"])) return { radius: 3.5, pointWeight: 1.15, fillOpacity: 0.62, lineBoost: 0.25, dashArray: "7 4" };
  if (includesSymbol(text, ["محبس", "محابس", "valve"])) return { radius: 3.25, pointWeight: 1, fillOpacity: 0.58, lineBoost: 0.15, dashArray: "3 4" };
  if (includesSymbol(text, ["مطبق", "مطابق", "manhole"])) return { radius: 3.15, pointWeight: 1.05, fillOpacity: 0.6, lineBoost: 0.15, dashArray: "2 3" };
  if (includesSymbol(text, ["بلاعة", "بلاعات", "drain"])) return { radius: 2.95, pointWeight: 0.95, fillOpacity: 0.56, lineBoost: 0.1, dashArray: "6 3 1 3" };
  if (includesSymbol(text, ["صنبور", "حريق", "hydrant"])) return { radius: 3.85, pointWeight: 1.3, fillOpacity: 0.7, lineBoost: 0.25, dashArray: "1 3" };
  if (includesSymbol(text, ["كابينة", "كبينة", "cabinet", "box", "بوكس"])) return { radius: 3.65, pointWeight: 1.2, fillOpacity: 0.66, lineBoost: 0.25, dashArray: "4 3" };
  if (includesSymbol(text, ["وصلة", "توصيلة", "connection"])) return { radius: 2.75, pointWeight: 0.9, fillOpacity: 0.54, lineBoost: 0.1, dashArray: "2 5" };
  return { radius: 2.85, pointWeight: 0.9, fillOpacity: 0.55, lineBoost: 0.05, dashArray: undefined };
}

function includesSymbol(text: string, needles: string[]) {
  return needles.some((needle) => text.includes(needle.toLowerCase()));
}

function InitialFeaturesFocus({ features }: { features: Feature[] }) {
  const map = useMap();
  const didFit = useRef(false);

  useEffect(() => {
    if (didFit.current || !features.length) return;
    return runWhenMapIsSized(map, () => {
      if (didFit.current) return;
      const bounds = featureBounds(features);
      if (!bounds) return;
      didFit.current = true;
      map.fitBounds(bounds.pad(0.14), { maxZoom: features.length < 50 ? 16 : 15, animate: false });
    });
  }, [map, features]);

  return null;
}

/** Zooms closer to the filtered result set so filtering feels spatial, not just tabular. */
function FilteredFeaturesFocus({ features, filters }: { features: Feature[]; filters: Filters }) {
  const map = useMap();
  const filterKey = `${filters.networkId}|${filters.layerId}|${filters.featureCode}|${filters.sector}|${filters.typeValue}|${filters.implementer}|${filters.geometry}|${filters.query}`;

  useEffect(() => {
    const hasSpatialFilter = filters.networkId !== "all" || filters.layerId !== "all" || filters.featureCode !== "all" || filters.sector !== "all" || filters.typeValue !== "all" || filters.implementer !== "all" || filters.geometry !== "all" || filters.query.trim();
    if (!hasSpatialFilter || !features.length) return;

    return runWhenMapIsSized(map, () => {
      if (features.length === 1) {
        const center = featureCenter(features[0]);
        if (center) map.flyTo(center, 21, { duration: 0.45 });
        return;
      }

      const bounds = featureBounds(features);
      if (!bounds) return;
      map.flyToBounds(bounds.pad(0.16), { duration: 0.45, maxZoom: features.length < 30 ? 17 : features.length < 220 ? 16 : 15 });
    });
  }, [map, filterKey, features]);

  return null;
}

/** Moves only when the user explicitly selects a feature from the map or records. */
function SelectedFeatureFocus({ layers, collections, filters, selectedFeature, lang }: { layers: LayerWithNetwork[]; collections: Record<string, FeatureCollection>; filters: Filters; selectedFeature: Record<string, unknown> | null; lang: Lang }) {
  const map = useMap();
  const selectedKey = featureIdentity(selectedFeature);
  const layerKey = layers.map((layer) => layer.id).join("|");

  useEffect(() => {
    if (!selectedKey) return;
    for (const layer of layers) {
      const feature = collections[layer.id]?.features.find((item) => {
        const props = getFeatureProps(item);
        return featureIdentity(props) === selectedKey && featureMatches(item, filters);
      });
      if (!feature) continue;
      const center = featureCenter(feature);
      if (!center) return;
      return runWhenMapIsSized(map, () => {
        map.flyTo(center, Math.max(map.getZoom(), geometryKindFromFeature(feature) === "point" ? 17 : 16), { duration: 0.35 });
        L.popup({ ...popupOptions, closeButton: true }).setLatLng(center).setContent(buildPopupHtml(feature, layer, lang)).openOn(map);
      });
    }
  }, [map, selectedKey, layerKey, collections, filters, lang]);

  return null;
}

/** Arabic canonical labels for symbology modes. */
function symbologyLabel(mode: string) {
  return ({ layer: "حسب الطبقة", network: "حسب الشبكة", type: "حسب الفيتشر", status: "حسب الحالة", geometry: "حسب الشكل", contractor: "حسب الشركة" } as Record<string, string>)[mode] || mode;
}
