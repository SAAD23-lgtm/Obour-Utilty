import { ChevronDown, Download, Filter, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Feature } from "geojson";
import type { Filters, GeometryFilter, LayerWithNetwork, Lang, SymbologyMode } from "../../types/dashboard";
import { geometryKindFromFeature, getFeatureCode, getFeatureLabel, getFeatureProps, getFeatureSymbologyValue, getImplementerValue, getSectorValue, getStatusValue } from "../../lib/featureUtils";
import { localize, t } from "../../config/i18n";
import { formatNumber } from "../../lib/format";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

/** Compact map-first toolbar. Advanced filters stay available without crowding the main row. */
export function FilterToolbar({ filters, setFilters, layers, features, networkOptions = [], hideNetwork, onReset, onExport, exportDisabled, lang }: { filters: Filters; setFilters: Dispatch<SetStateAction<Filters>>; layers: LayerWithNetwork[]; features: Feature[]; networkOptions?: Array<{ value: string; label: string }>; hideNetwork?: boolean; onReset: () => void; onExport: () => void; exportDisabled: boolean; lang: Lang }) {
  const optionFilters = useDebouncedValue(filters, 150);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const activeLayerOptions = useMemo(() => layers.filter((layer) => filters.networkId === "all" || layer.networkId === filters.networkId).map((layer) => ({ value: layer.id, label: localize(layer.assetName, lang) })), [layers, filters.networkId, lang]);
  const { codeOptions, sectorOptions, typeOptions, implementerOptions } = useMemo(() => buildCascadingOptions(features, optionFilters), [features, optionFilters]);
  const advancedCount = Number(filters.featureCode !== "all") + Number(filters.implementer !== "all");

  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((old) => ({ ...old, [key]: value, ...(key === "networkId" ? { layerId: "all", featureCode: "all", sector: "all", typeValue: "all", implementer: "all" } : {}), ...(key === "layerId" ? { featureCode: "all", sector: "all", typeValue: "all", implementer: "all" } : {}), ...(key === "featureCode" ? { query: value === "all" ? old.query : "" } : {}) }));
  }

  return (
    <div className={`filter-toolbar simple-map-filters${showAdvanced ? " advanced-open" : ""}${hideNetwork ? " no-network-filter" : ""}`}>
      <div className="toolbar-title"><SlidersHorizontal size={16} /><div><strong>{t(lang, "فلاتر الخريطة", "Map Filters")}</strong><span>{t(lang, "اختيارات أقل وتأثير مباشر على الخريطة", "Fewer controls, direct map updates")}</span></div></div>
      <label className="search-box wide"><Search size={14} /><input value={filters.query} onChange={(event) => update("query", event.target.value)} placeholder={t(lang, "بحث سريع في بيانات الخريطة", "Quick map search")} /></label>
      {!hideNetwork && <SelectBox value={filters.networkId} onChange={(value) => update("networkId", value)} options={networkOptions} allLabel={t(lang, "كل الشبكات", "All networks")} />}
      <SelectBox value={filters.layerId} onChange={(value) => update("layerId", value)} options={activeLayerOptions} allLabel={t(lang, "كل الطبقات", "All layers")} />
      <SelectBox value={filters.sector} onChange={(value) => update("sector", value)} options={sectorOptions} allLabel={t(lang, "كل القطاعات", "All sectors")} />
      <SelectBox value={filters.typeValue} onChange={(value) => update("typeValue", value)} options={typeOptions} allLabel={t(lang, "كل الأنواع", "All types")} />
      <SelectBox value={filters.geometry} onChange={(value) => update("geometry", value as GeometryFilter)} options={[{ value: "point", label: t(lang, "نقاط", "Points") }, { value: "line", label: t(lang, "خطوط", "Lines") }, { value: "polygon", label: t(lang, "مساحات", "Areas") }]} allLabel={t(lang, "كل الأشكال", "All shapes")} />
      <button className={`toolbar-button advanced-toggle${showAdvanced ? " active" : ""}`} type="button" onClick={() => setShowAdvanced((current) => !current)}><Filter size={14} />{t(lang, "إضافي", "More")}{advancedCount > 0 && <span>{advancedCount}</span>}</button>
      {showAdvanced && <div className="advanced-filter-row">
        <SelectBox value={filters.featureCode} onChange={(value) => update("featureCode", value)} options={codeOptions} allLabel={t(lang, "كل الأكواد", "All codes")} />
        <SelectBox value={filters.implementer} onChange={(value) => update("implementer", value)} options={implementerOptions} allLabel={t(lang, "كل الشركات", "All contractors")} />
        <SelectBox value={filters.symbology} onChange={(value) => update("symbology", value as SymbologyMode)} options={["network", "layer", "type", "status", "geometry", "contractor"].map((mode) => ({ value: mode, label: localize(symbologyLabel(mode as SymbologyMode), lang) }))} />
      </div>}
      <button className="toolbar-button reset" onClick={onReset}><RefreshCw size={14} />{t(lang, "إعادة", "Reset")}</button>
      <button className="toolbar-button" onClick={onExport} disabled={exportDisabled}><Download size={14} />CSV</button>
    </div>
  );
}

function buildCascadingOptions(features: Feature[], filters: Filters) {
  const codeCounts = new Map<string, number>();
  const sectorCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  const implementerCounts = new Map<string, number>();
  const query = filters.query.trim().toLowerCase();

  features.forEach((feature) => {
    const props = getFeatureProps(feature);
    if (filters.networkId !== "all" && String(props.__networkId || "") !== filters.networkId) return;
    if (filters.layerId !== "all" && String(props.__layerId || "") !== filters.layerId) return;
    if (filters.geometry !== "all" && geometryKindFromFeature(feature) !== filters.geometry) return;
    if (query && !Object.values(props).join(" ").toLowerCase().includes(query)) return;

    const code = getFeatureCode(props) || getFeatureLabel(props);
    const sector = getSectorValue(props);
    const type = getFeatureSymbologyValue(props);
    const status = getStatusValue(props);
    const implementer = getImplementerValue(props);
    const codeMatches = filters.featureCode === "all" || code === filters.featureCode || getFeatureLabel(props) === filters.featureCode;
    const sectorMatches = filters.sector === "all" || sector === filters.sector;
    const typeMatches = filters.typeValue === "all" || type === filters.typeValue || status === filters.typeValue;
    const implementerMatches = filters.implementer === "all" || implementer === filters.implementer;

    if (code && sectorMatches && typeMatches && implementerMatches) increment(codeCounts, code);
    if (sector && codeMatches && typeMatches && implementerMatches) increment(sectorCounts, sector);
    if (type && codeMatches && sectorMatches && implementerMatches) increment(typeCounts, type);
    if (implementer && codeMatches && sectorMatches && typeMatches) increment(implementerCounts, implementer);
  });

  return {
    codeOptions: toOptions(codeCounts, 200),
    sectorOptions: toOptions(sectorCounts),
    typeOptions: toOptions(typeCounts),
    implementerOptions: toOptions(implementerCounts)
  };
}

function increment(counts: Map<string, number>, value: string) {
  counts.set(value, (counts.get(value) || 0) + 1);
}

function toOptions(counts: Map<string, number>, limit = 160) {
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"))
    .slice(0, limit)
    .map(([value, count]) => ({ value, label: `${value} (${formatNumber(count)})` }));
}

/** Compact custom dropdown with consistent Arabic rendering. */
function SelectBox({ value, onChange, options, allLabel }: { value: string; onChange: (value: string) => void; options: Array<string | { value: string; label: string }>; allLabel?: string }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const normalizedOptions = useMemo(() => {
    const mapped = options.map((item) => (typeof item === "string" ? { value: item, label: item } : item));
    return allLabel ? [{ value: "all", label: allLabel }, ...mapped] : mapped;
  }, [allLabel, options]);
  const selected = normalizedOptions.find((option) => option.value === value) || normalizedOptions[0];

  useEffect(() => {
    function closeOnOutside(event: PointerEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, []);

  function pick(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
  }

  return (
    <div className={open ? "select-box open" : "select-box"} ref={boxRef}>
      <button className="select-trigger" type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        <span>{selected?.label || ""}</span>
        <ChevronDown size={13} />
      </button>
      {open && (
        <div className="select-menu" role="listbox">
          {normalizedOptions.map((option) => {
            const parts = splitCountLabel(option.label);
            return (
              <button key={option.value} type="button" role="option" aria-selected={option.value === value} className={option.value === value ? "active" : ""} onClick={() => pick(option.value)}>
                <span>{parts.label}</span>
                {parts.count && <b>{parts.count}</b>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function splitCountLabel(label: string) {
  const match = label.match(/^(.*)\s\(([^()]+)\)$/);
  return match ? { label: match[1], count: match[2] } : { label, count: "" };
}

/** Returns Arabic canonical symbology labels before localization. */
function symbologyLabel(mode: SymbologyMode) {
  return ({ layer: "حسب الطبقة", network: "حسب الشبكة", type: "حسب النوع", status: "حسب الحالة", geometry: "حسب الشكل", contractor: "حسب الشركة" } as Record<SymbologyMode, string>)[mode];
}
