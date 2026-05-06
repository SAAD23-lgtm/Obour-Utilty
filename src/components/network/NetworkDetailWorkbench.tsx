import { Binary, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { Feature } from "geojson";
import type { NetworkConfig } from "../../types";
import type { DetailStat, Filters, InteractiveListItem, Lang, LayerWithNetwork, MetricCard, NetworkDetailTab } from "../../types/dashboard";
import { localize, t } from "../../config/i18n";
import { formatNumber, formatSmart } from "../../lib/format";
import { buildOperationalIndicators } from "../../lib/businessIndicators";
import {
  buildCodeItems,
  buildFieldStats,
  buildImplementerStats,
  buildLayerStats,
  buildSectorStats,
  buildTypeStats,
  getFeatureCode,
  getFeatureProps,
  getTypeValue,
  summarizeFeatures
} from "../../lib/featureUtils";
import { BarChartBox, DonutBox, RankList } from "../common/Charts";

type Props = {
  network: NetworkConfig;
  layers: LayerWithNetwork[];
  allFeatures: Feature[];
  filteredFeatures: Feature[];
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
  setSelectedFeature: (props: Record<string, unknown>) => void;
  lang: Lang;
};

const tabs: Array<{ id: NetworkDetailTab; ar: string; en: string }> = [
  { id: "summary", ar: "ملخص الشبكة", en: "Summary" },
  { id: "layers", ar: "الطبقات", en: "Layers" },
  { id: "assets", ar: "الأكواد/الأصول", en: "Codes / assets" },
  { id: "stakeholders", ar: "الشركات والقطاعات", en: "Contractors & sectors" },
  { id: "measures", ar: "الأطوال/الأقطار", en: "Measures" }
];

/** Rich, tabbed, interactive detail surface for one utility network. */
export function NetworkDetailWorkbench({ network, layers, allFeatures, filteredFeatures, filters, setFilters, setSelectedFeature, lang }: Props) {
  const [activeTab, setActiveTab] = useState<NetworkDetailTab>("summary");
  const [search, setSearch] = useState("");
  const source = filteredFeatures;
  const layerStats = useMemo(() => buildLayerStats(layers, filteredFeatures), [layers, filteredFeatures]);
  const summary = useMemo(() => summarizeFeatures(filteredFeatures), [filteredFeatures]);
  const businessIndicators = useMemo(() => buildOperationalIndicators(filteredFeatures, summary, lang, { accent: network.color, visibleLayerCount: layerStats.length }), [filteredFeatures, summary, lang, network.color, layerStats.length]);
  const typeStats = useMemo(() => buildTypeStats(source, 12), [source]);
  const sectorStats = useMemo(() => buildSectorStats(source, 12), [source]);
  const implementerStats = useMemo(() => buildImplementerStats(source, 12), [source]);
  const codeItems = useMemo(() => buildCodeItems(source, 260), [source]);
  const fieldCandidates = useMemo(() => buildFieldCandidates(layers), [layers]);
  const [activeField, setActiveField] = useState("");

  useEffect(() => {
    if (!fieldCandidates.length) return;
    setActiveField((old) => fieldCandidates.includes(old) ? old : fieldCandidates[0]);
  }, [fieldCandidates.join("|")]);

  const fieldStats = useMemo(() => activeField ? buildFieldStats(source, activeField, 12) : [], [source, activeField]);
  const query = search.trim().toLowerCase();

  const filteredCodes = useMemo(() => filterList(codeItems, query).slice(0, 80), [codeItems, query]);
  const filteredTypes = useMemo(() => filterStats(typeStats, query), [typeStats, query]);
  const filteredSectors = useMemo(() => filterStats(sectorStats, query), [sectorStats, query]);
  const filteredImplementers = useMemo(() => filterStats(implementerStats, query), [implementerStats, query]);

  function selectLayer(layerId: string) {
    setFilters((old) => ({ ...old, layerId: old.layerId === layerId ? "all" : layerId, featureCode: "all", symbology: "layer" }));
  }

  function selectType(name: string) {
    setFilters((old) => ({ ...old, typeValue: old.typeValue === name ? "all" : name, featureCode: "all", symbology: "type" }));
  }

  function selectSector(name: string) {
    setFilters((old) => ({ ...old, sector: old.sector === name ? "all" : name, featureCode: "all" }));
  }

  function selectImplementer(name: string) {
    setFilters((old) => ({ ...old, implementer: old.implementer === name ? "all" : name, featureCode: "all", symbology: "contractor" }));
  }

  function selectCode(item: InteractiveListItem) {
    if (!item.feature) return;
    const props = getFeatureProps(item.feature);
    setSelectedFeature(props);
    setFilters((old) => ({ ...old, featureCode: getFeatureCode(props) || item.name, query: "" }));
  }

  function selectFieldValue(item: InteractiveListItem) {
    setFilters((old) => ({ ...old, query: old.query === item.name ? "" : item.name, featureCode: "all" }));
  }

  const chartData = chartForTab(activeTab, layerStats, filteredTypes, filteredSectors, filteredImplementers, fieldStats);
  const chartClick = (name: string) => {
    if (activeTab === "layers") {
      const layer = layerStats.find((item) => localize(item.name, lang) === name || item.name === name);
      if (layer?.layerId) selectLayer(layer.layerId);
      return;
    }
    if (activeTab === "stakeholders") {
      const implementer = implementerStats.find((item) => sameLabel(item.name, name, lang));
      const sector = sectorStats.find((item) => sameLabel(item.name, name, lang));
      if (implementer) selectImplementer(implementer.name);
      else if (sector) selectSector(sector.name);
      return;
    }
    if (activeTab === "measures") {
      const fieldItem = fieldStats.find((item) => sameLabel(item.name, name, lang));
      selectFieldValue({ id: name, name: fieldItem?.name || name, count: 0 });
      return;
    }
    const type = typeStats.find((item) => sameLabel(item.name, name, lang));
    selectType(type?.name || name);
  };

  return (
    <section className="network-workbench" style={{ "--accent": network.color } as React.CSSProperties}>
      <div className="workbench-head">
        <div>
          <span>{localize(network.name, lang)}</span>
          <h3>{t(lang, "تفاصيل تشغيلية تفاعلية", "Interactive operational details")}</h3>
        </div>
        <label className="workbench-search"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t(lang, "بحث داخل التفاصيل...", "Search details...")} /></label>
      </div>
      <div className="workbench-tabs">{tabs.map((tab) => <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}>{t(lang, tab.ar, tab.en)}</button>)}</div>
      <div className="workbench-body">
        <div className="workbench-main">
          {activeTab === "summary" && <SummaryTab businessIndicators={businessIndicators} layerStats={layerStats} typeStats={filteredTypes} filters={filters} onLayer={selectLayer} onType={selectType} />}
          {activeTab === "layers" && <LayerTab stats={layerStats} filters={filters} onSelect={selectLayer} lang={lang} />}
          {activeTab === "assets" && <AssetsTab codes={filteredCodes} types={filteredTypes} filters={filters} onCode={selectCode} onType={selectType} />}
          {activeTab === "stakeholders" && <StakeholdersTab sectors={filteredSectors} implementers={filteredImplementers} filters={filters} onSector={selectSector} onImplementer={selectImplementer} />}
          {activeTab === "measures" && <MeasuresTab fields={fieldCandidates} activeField={activeField} setActiveField={setActiveField} stats={fieldStats} onSelect={selectFieldValue} />}
        </div>
        <div className="workbench-chart">
          <h4>{chartTitle(activeTab, lang)}</h4>
          <BarChartBox data={chartData.map((item) => ({ name: localize(item.name, lang), value: item.value || item.count, color: item.color }))} unit="" onClick={chartClick} />
        </div>
      </div>
    </section>
  );
}

function SummaryTab({ businessIndicators, layerStats, typeStats, filters, onLayer, onType }: { businessIndicators: MetricCard[]; layerStats: DetailStat[]; typeStats: DetailStat[]; filters: Filters; onLayer: (id: string) => void; onType: (name: string) => void }) {
  return (
    <div className="workbench-summary-grid">
      {businessIndicators.map((item) => {
        const Icon = item.icon;
        return <DetailCard key={item.title} icon={<Icon size={22} />} title={item.title} value={`${formatNumber(item.value, item.fraction || 0)}${item.unit ? ` ${item.unit}` : ""}`} color={item.accent} />;
      })}
      {layerStats.slice(0, 4).map((item) => <DetailCard key={item.id} active={filters.layerId === item.layerId} title={item.name} value={item.lengthKm ? `${formatSmart(item.lengthKm)} كم` : formatNumber(item.count)} color={item.color} onClick={() => item.layerId && onLayer(item.layerId)} />)}
      {typeStats.slice(0, 4).map((item) => <DetailCard key={item.id} active={filters.typeValue === item.name} title={item.name} value={formatNumber(item.count)} color={item.color} onClick={() => onType(item.name)} />)}
    </div>
  );
}

function LayerTab({ stats, filters, onSelect, lang }: { stats: DetailStat[]; filters: Filters; onSelect: (id: string) => void; lang: Lang }) {
  return <div className="workbench-card-list">{stats.map((item) => <StatRow key={item.id} active={filters.layerId === item.layerId} stat={item} value={item.lengthKm ? `${formatSmart(item.lengthKm)} ${t(lang, "كم", "km")}` : formatNumber(item.count)} onClick={() => item.layerId && onSelect(item.layerId)} />)}</div>;
}

function AssetsTab({ codes, types, filters, onCode, onType }: { codes: InteractiveListItem[]; types: DetailStat[]; filters: Filters; onCode: (item: InteractiveListItem) => void; onType: (name: string) => void }) {
  return (
    <div className="workbench-two-cols">
      <MiniList title="الأكواد" items={codes} active={filters.featureCode} onClick={onCode} />
      <div className="workbench-card-list">{types.map((item) => <StatRow key={item.id} active={filters.typeValue === item.name} stat={item} value={formatNumber(item.count)} onClick={() => onType(item.name)} />)}</div>
    </div>
  );
}

function StakeholdersTab({ sectors, implementers, filters, onSector, onImplementer }: { sectors: DetailStat[]; implementers: DetailStat[]; filters: Filters; onSector: (name: string) => void; onImplementer: (name: string) => void }) {
  return (
    <div className="workbench-two-cols">
      <div className="workbench-card-list">{sectors.map((item) => <StatRow key={item.id} active={filters.sector === item.name} stat={item} value={formatNumber(item.count)} onClick={() => onSector(item.name)} />)}</div>
      <div className="workbench-card-list">{implementers.map((item) => <StatRow key={item.id} active={filters.implementer === item.name} stat={item} value={item.lengthKm ? `${formatSmart(item.lengthKm)} كم` : formatNumber(item.count)} onClick={() => onImplementer(item.name)} />)}</div>
    </div>
  );
}

function MeasuresTab({ fields, activeField, setActiveField, stats, onSelect }: { fields: string[]; activeField: string; setActiveField: (field: string) => void; stats: InteractiveListItem[]; onSelect: (item: InteractiveListItem) => void }) {
  return (
    <div className="workbench-measures">
      <div className="field-chip-row">{fields.map((field) => <button key={field} className={activeField === field ? "active" : ""} onClick={() => setActiveField(field)}>{field}</button>)}</div>
      <MiniList title={activeField || "الحقول"} items={stats} active="" onClick={onSelect} />
    </div>
  );
}

function DetailCard({ icon, title, value, color, active, onClick }: { icon?: ReactNode; title: string; value: string; color?: string; active?: boolean; onClick?: () => void }) {
  return <button className={`detail-card ${active ? "active" : ""}`} style={{ "--item": color || "var(--accent)" } as React.CSSProperties} onClick={onClick} disabled={!onClick}>{icon || <Binary size={18} />}<span>{title}</span><strong>{value}</strong></button>;
}

function StatRow({ stat, value, active, onClick }: { stat: DetailStat; value: string; active?: boolean; onClick: () => void }) {
  return <button className={`workbench-stat-row ${active ? "active" : ""}`} style={{ "--item": stat.color || "var(--accent)" } as React.CSSProperties} onClick={onClick}><i /><span>{stat.name}</span><small>{formatNumber(stat.count)} عنصر</small><strong>{value}</strong></button>;
}

function MiniList({ title, items, active, onClick }: { title: string; items: InteractiveListItem[]; active: string; onClick: (item: InteractiveListItem) => void }) {
  return (
    <div className="workbench-mini-list">
      <h4>{title}</h4>
      <div>{items.map((item) => <button key={item.id} className={active === item.name ? "active" : ""} onClick={() => onClick(item)}><span>{item.name}</span><small>{item.subtitle}</small><strong>{item.value ? formatSmart(item.value) : formatNumber(item.count)}</strong></button>)}</div>
    </div>
  );
}

function chartForTab(tab: NetworkDetailTab, layerStats: DetailStat[], typeStats: DetailStat[], sectorStats: DetailStat[], implementerStats: DetailStat[], fieldStats: InteractiveListItem[]) {
  if (tab === "layers") return layerStats.map((item) => ({ name: item.name, value: item.value || item.count, count: item.count, color: item.color }));
  if (tab === "stakeholders") return [...implementerStats.slice(0, 6), ...sectorStats.slice(0, 4)].map((item) => ({ name: item.name, value: item.lengthKm || item.count, count: item.count, color: item.color }));
  if (tab === "measures") return fieldStats.map((item) => ({ name: item.name, value: item.value || item.count, count: item.count, color: item.color }));
  return typeStats.map((item) => ({ name: item.name, value: item.lengthKm || item.count, count: item.count, color: item.color }));
}

function chartTitle(tab: NetworkDetailTab, lang: Lang) {
  const labels: Record<NetworkDetailTab, [string, string]> = {
    summary: ["توزيع الأصول الحالية", "Current asset distribution"],
    layers: ["الطبقات داخل الفلتر", "Layers in current filter"],
    assets: ["الأصول حسب النوع", "Assets by type"],
    stakeholders: ["الشركات والقطاعات داخل الفلتر", "Contractors and sectors in current filter"],
    measures: ["القياسات داخل الفلتر", "Measures in current filter"]
  };
  const [ar, en] = labels[tab];
  return t(lang, ar, en);
}

function buildFieldCandidates(layers: LayerWithNetwork[]) {
  const preferred = ["diameter", "Depth", "GL", "IL", "Electrical_Lines_Type", "Water_Feature_Type", "Gas_Lines_Type", "Telecom_Lines_Type", "manufacturing_material", "execution_position", "Status", "Description"];
  const columns = new Set(layers.flatMap((layer) => layer.columns));
  return preferred.filter((field) => columns.has(field)).slice(0, 8);
}

function filterStats(items: DetailStat[], query: string) {
  if (!query) return items;
  return items.filter((item) => item.name.toLowerCase().includes(query));
}

function filterList(items: InteractiveListItem[], query: string) {
  if (!query) return items;
  return items.filter((item) => `${item.name} ${item.subtitle || ""}`.toLowerCase().includes(query));
}

function sameLabel(original: string, display: string, lang: Lang) {
  return original === display || localize(original, lang) === display;
}
