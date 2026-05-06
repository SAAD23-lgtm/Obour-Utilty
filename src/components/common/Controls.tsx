import { BarChart3, Eye, EyeOff, Layers3, Route } from "lucide-react";
import type { Feature, FeatureCollection } from "geojson";
import { useMemo, type Dispatch, type SetStateAction } from "react";
import type { NetworkConfig, TopItem } from "../../types";
import type { Filters, LayerWithNetwork, Lang } from "../../types/dashboard";
import { formatNumber, formatSmart } from "../../lib/format";
import { buildFeatureSymbologyStats, featureMatches, featureMatchesSymbologyContext } from "../../lib/featureUtils";
import { localize, t } from "../../config/i18n";

/** Network selector used in overview/executive dashboards. */
export function NetworkSwitcher({ networks, filters, setFilters, lang, features = [] }: { networks: NetworkConfig[]; filters: Filters; setFilters: Dispatch<SetStateAction<Filters>>; lang: Lang; features?: Feature[] }) {
  const filtered = filters.networkId !== "all";
  const visibleNetworks = filtered ? networks.filter((network) => network.id === filters.networkId) : networks;
  const total = networks.reduce((sum, network) => sum + network.totals.features, 0);
  const featureSymbols = useMemo(() => (filtered ? buildFeatureSymbologyStats(features.filter((feature) => featureMatchesSymbologyContext(feature, filters))) : []), [features, filtered, filters]);

  function resetNetworks() {
    setFilters((old) => ({ ...old, networkId: "all", layerId: "all", featureCode: "all", sector: "all", typeValue: "all", implementer: "all" }));
  }

  function selectFeatureSymbol(name: string) {
    setFilters((old) => ({ ...old, typeValue: old.typeValue === name ? "all" : name, symbology: "type" }));
  }

  return (
    <div className={filtered ? "network-switcher filtered-network" : "network-switcher"}>
      <button className={filtered ? "network-reset" : "enabled"} onClick={resetNetworks} style={{ "--accent": "#13d5ff" } as React.CSSProperties}>
        <Layers3 size={17} />
        <span>{filtered ? t(lang, "عرض كل الشبكات", "Show all networks") : t(lang, "كل الشبكات", "All networks")}</span>
        <b>{formatNumber(total)}</b>
        {filtered ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
      {visibleNetworks.map((network) => {
        const active = filters.networkId === network.id;
        return (
          <button key={network.id} className={active ? "enabled" : ""} onClick={() => setFilters((old) => ({ ...old, networkId: active ? "all" : network.id, layerId: "all", featureCode: "all", sector: "all", typeValue: "all", implementer: "all" }))} style={{ "--accent": network.color } as React.CSSProperties}>
            <Layers3 size={17} />
            <span>{localize(network.name, lang)}</span>
            <b>{formatNumber(network.totals.features)}</b>
            {active ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
        );
      })}
      {filtered && (
        <>
          <div className="feature-symbols-title">
            <span>{t(lang, "سيمبولجي الفيتشرز", "Feature symbology")}</span>
            <b>{formatNumber(featureSymbols.reduce((sum, item) => sum + item.count, 0))}</b>
          </div>
          <div className="feature-symbol-list">
            {!featureSymbols.length ? <p>{t(lang, "لا توجد فيتشرز مطابقة", "No matching features")}</p> : featureSymbols.map((item) => (
              <button key={item.id} className={filters.typeValue === item.name ? "active" : ""} onClick={() => selectFeatureSymbol(item.name)} style={{ "--symbol": item.color || "#13d5ff" } as React.CSSProperties}>
                <i />
                <span>{localize(item.name, lang)}</span>
                <b>{formatNumber(item.count)}</b>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Layer selector used inside a single network dashboard. */
export function LayerControl({ layers, collections = {}, filters, setFilters, lang }: { layers: LayerWithNetwork[]; collections?: Record<string, FeatureCollection>; filters: Filters; setFilters: Dispatch<SetStateAction<Filters>>; lang: Lang }) {
  const selectLayer = (layerId: string) => setFilters((old) => ({ ...old, layerId: old.layerId === layerId ? "all" : layerId, featureCode: "all" }));
  const selectLengthClass = (item: LengthClassItem) => setFilters((old) => {
    const active = old.layerId === item.layerId && old.typeValue === item.typeValue;
    return { ...old, layerId: active ? "all" : item.layerId, typeValue: active ? "all" : item.typeValue, featureCode: "all", geometry: active ? old.geometry : "line", symbology: "type" };
  });

  return (
    <div className="layer-panel-stack">
      <div className="layer-control">
        <button className={filters.layerId === "all" ? "layer-card focused" : "layer-card"} onClick={() => setFilters((old) => ({ ...old, layerId: "all" }))}>
          <i />
          <span>{t(lang, "كل الطبقات", "All layers")}</span>
          <strong>{formatNumber(layers.reduce((sum, layer) => sum + layer.featureCount, 0))}</strong>
        </button>
        {layers.map((layer) => {
          const active = filters.layerId === layer.id;
          return (
            <button key={layer.id} className={active ? "layer-card focused" : "layer-card"} onClick={() => selectLayer(layer.id)}>
              <i style={{ "--accent": layer.networkColor || "#13d5ff" } as React.CSSProperties} />
              <span>{localize(layer.assetName, lang)}</span>
              <strong>{layer.geometryKind === "line" ? `${formatSmart(layer.totalLengthKm)} ${t(lang, "كم", "km")}` : formatNumber(layer.featureCount)}</strong>
              <small>{localize(layer.geometryKind, lang)}</small>
            </button>
          );
        })}
      </div>
      <LayerLengthDonut layers={layers} collections={collections} filters={filters} onSelect={selectLengthClass} lang={lang} />
    </div>
  );
}

type LengthClassItem = {
  id: string;
  layerId: string;
  typeValue: string;
  name: string;
  value: number;
  color: string;
};

function LayerLengthDonut({ layers, collections, filters, onSelect, lang }: { layers: LayerWithNetwork[]; collections: Record<string, FeatureCollection>; filters: Filters; onSelect: (item: LengthClassItem) => void; lang: Lang }) {
  const items = useMemo(() => getLayerLengthClassItems(layers, collections, filters, lang), [layers, collections, filters, lang]);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let cursor = 0;
  const gradient = items.map((item) => {
    const start = cursor;
    const end = cursor + (item.value / Math.max(total, 1)) * 100;
    cursor = end;
    return `${item.color} ${start}% ${end}%`;
  }).join(", ");

  return (
    <div className="layer-length-bars donut-mode">
      <div className="length-bars-title"><BarChart3 size={14} /><span>{t(lang, "أطوال الخطوط حسب النوع", "Line lengths by type")}</span><Route size={14} /></div>
      {!items.length ? <p>{t(lang, "لا توجد أطوال خطوط مطابقة للفلاتر الحالية", "No line lengths match the current filters")}</p> : (
        <>
          <div className="layer-length-donut" style={{ "--donut-gradient": gradient, "--accent": items[0]?.color || "#13d5ff" } as React.CSSProperties}>
            <div><strong>{formatSmart(total)}</strong><span>{t(lang, "كم", "km")}</span></div>
          </div>
          <div className="layer-length-legend">
            {items.map((item) => (
              <button key={item.id} className={filters.layerId === item.layerId && filters.typeValue === item.typeValue ? "active" : ""} onClick={() => onSelect(item)} style={{ "--bar": item.color } as React.CSSProperties}>
                <i />
                <span>{item.name}</span>
                <strong>{formatSmart(item.value)} {t(lang, "كم", "km")}</strong>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function getLayerLengthClassItems(layers: LayerWithNetwork[], collections: Record<string, FeatureCollection>, filters: Filters, lang: Lang): LengthClassItem[] {
  const grouped = new Map<string, LengthClassItem>();
  const hasFilterContext = hasLengthFilterContext(filters);

  layers
    .filter((layer) => layer.geometryKind === "line" && layer.totalLengthKm > 0)
    .forEach((layer, layerIndex) => {
      const features = (collections[layer.id]?.features || []).filter((feature) => featureMatches(feature, filters));

      features.forEach((feature) => {
        const props = (feature.properties || {}) as Record<string, unknown>;
        const typeValue = String(props.__typeValue ?? (layer.typeField ? props[layer.typeField] : "") ?? layer.assetName).trim();
        const lengthM = toFiniteNumber(props.__length_m ?? props.SHAPE_Length ?? props.Length);
        if (!typeValue || !lengthM) return;

        const key = `${layer.id}|${typeValue}`;
        const current = grouped.get(key) || {
          id: key,
          layerId: layer.id,
          typeValue,
          name: localize(typeValue, lang),
          value: 0,
          color: lengthClassColor(typeValue, grouped.size)
        };
        current.value += lengthM / 1000;
        grouped.set(key, current);
      });

      if (!features.length && !hasFilterContext) {
        const typeValue = layer.assetName;
        grouped.set(layer.id, {
          id: layer.id,
          layerId: layer.id,
          typeValue,
          name: localize(typeValue, lang),
          value: layer.totalLengthKm,
          color: lengthClassColor(typeValue, grouped.size)
        });
      }
    });

  return Array.from(grouped.values())
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

function hasLengthFilterContext(filters: Filters) {
  return filters.featureCode !== "all" ||
    filters.layerId !== "all" ||
    filters.sector !== "all" ||
    filters.typeValue !== "all" ||
    filters.implementer !== "all" ||
    filters.geometry !== "all" ||
    Boolean(filters.query.trim());
}

function toFiniteNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function lengthClassColor(name: string, index: number) {
  const text = name.toLowerCase();
  if (text.includes("متوسط") || text.includes("medium")) return "#ff9f43";
  if (text.includes("منخفض") || text.includes("low")) return "#fde047";
  if (text.includes("انارة") || text.includes("إنارة") || text.includes("light")) return "#38bdf8";
  if (text.includes("تغذية") || text.includes("feed")) return "#22c55e";
  const palette = ["#13d5ff", "#a78bfa", "#f472b6", "#2dd4bf", "#facc15", "#60a5fa", "#fb7185", "#34d399", "#c084fc", "#f97316"];
  return palette[index % palette.length];
}

/** Progress status selector for road execution dashboards. */
export function StatusSummary({ items, filters, setFilters, lang }: { items: TopItem[]; filters: Filters; setFilters: Dispatch<SetStateAction<Filters>>; lang: Lang }) {
  return <div className="status-summary">{items.map((item) => <button key={item.name} className={filters.typeValue === item.name ? "active" : ""} onClick={() => setFilters((old) => ({ ...old, typeValue: old.typeValue === item.name ? "all" : item.name, symbology: "status" }))}><i /><span>{localize(item.name, lang)}</span><strong>{formatSmart(Number(item.value || item.count || 0))}</strong></button>)}</div>;
}
