import { BarChart3, Boxes, Building2, Crosshair, Layers3, Route, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Feature } from "geojson";
import type { DashboardData, NetworkConfig } from "../../types";
import type { DetailStat, Filters, Lang, LayerWithNetwork } from "../../types/dashboard";
import { localize, t } from "../../config/i18n";
import { formatNumber, formatSmart } from "../../lib/format";
import { buildImplementerStats, buildLayerStats, buildSectorStats, buildTypeStats, getFeatureProps, summarizeFeatures } from "../../lib/featureUtils";
import { buildOperationalIndicators } from "../../lib/businessIndicators";
import { BarChartBox, DonutBox, RankList } from "../common/Charts";
import { NetworkDetailWorkbench } from "./NetworkDetailWorkbench";

type Props = {
  data: DashboardData;
  layers: LayerWithNetwork[];
  allFeatures: Feature[];
  filteredFeatures: Feature[];
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
  setSelectedFeature: (props: Record<string, unknown>) => void;
  lang: Lang;
};

type NetworkStat = {
  network: NetworkConfig;
  count: number;
  lengthKm: number;
  layerCount: number;
  sectorCount: number;
  implementerCount: number;
};

const overviewTabs = ["networks", "layers", "assets", "stakeholders"] as const;
type OverviewTab = (typeof overviewTabs)[number];

/** Smart comparison surface for the all-networks dashboard. */
export function AllNetworksWorkbench({ data, layers, allFeatures, filteredFeatures, filters, setFilters, setSelectedFeature, lang }: Props) {
  const activeNetwork = useMemo(() => detectSingleNetwork(data.networks, filteredFeatures, filters), [data.networks, filteredFeatures, filters.networkId]);

  if (activeNetwork) {
    const networkLayers = layers.filter((layer) => layer.networkId === activeNetwork.id);
    const networkAllFeatures = allFeatures.filter((feature) => String(getFeatureProps(feature).__networkId || "") === activeNetwork.id);
    const networkFilteredFeatures = filteredFeatures.filter((feature) => String(getFeatureProps(feature).__networkId || "") === activeNetwork.id);
    return (
      <NetworkDetailWorkbench
        network={activeNetwork}
        layers={networkLayers}
        allFeatures={networkAllFeatures}
        filteredFeatures={networkFilteredFeatures}
        filters={filters}
        setFilters={setFilters}
        setSelectedFeature={setSelectedFeature}
        lang={lang}
      />
    );
  }

  return <AllNetworksComparison data={data} layers={layers} features={filteredFeatures} filters={filters} setFilters={setFilters} lang={lang} />;
}

function AllNetworksComparison({ data, layers, features, filters, setFilters, lang }: { data: DashboardData; layers: LayerWithNetwork[]; features: Feature[]; filters: Filters; setFilters: Dispatch<SetStateAction<Filters>>; lang: Lang }) {
  const [activeTab, setActiveTab] = useState<OverviewTab>("networks");
  const [query, setQuery] = useState("");
  const source = features;
  const summary = useMemo(() => summarizeFeatures(source), [source]);
  const networkStats = useMemo(() => buildNetworkStats(data.networks, source), [data.networks, source]);
  const layerStats = useMemo(() => buildLayerStats(layers, source), [layers, source]);
  const typeStats = useMemo(() => buildTypeStats(source, 12), [source]);
  const sectorStats = useMemo(() => buildSectorStats(source, 12), [source]);
  const implementerStats = useMemo(() => buildImplementerStats(source, 12), [source]);
  const indicators = useMemo(() => buildOperationalIndicators(source, summary, lang, { visibleLayerCount: layerStats.length, networkCount: networkStats.filter((item) => item.count > 0).length }), [source, summary, lang, layerStats.length, networkStats]);
  const search = query.trim().toLowerCase();

  const visibleNetworkStats = filterNetworkStats(networkStats, search, lang);
  const visibleLayerStats = filterDetailStats(layerStats, search);
  const visibleTypeStats = filterDetailStats(typeStats, search);
  const visibleSectorStats = filterDetailStats(sectorStats, search);
  const visibleImplementerStats = filterDetailStats(implementerStats, search);
  const chartData = chartForTab(activeTab, visibleNetworkStats, visibleLayerStats, visibleTypeStats, visibleSectorStats, visibleImplementerStats, lang);

  function selectNetwork(networkId: string) {
    setFilters((old) => ({ ...old, networkId: old.networkId === networkId ? "all" : networkId, layerId: "all", featureCode: "all" }));
  }

  function selectLayer(layer: DetailStat) {
    const sourceLayer = layers.find((item) => item.id === layer.layerId);
    setFilters((old) => ({ ...old, networkId: sourceLayer?.networkId || old.networkId, layerId: old.layerId === layer.layerId ? "all" : layer.layerId || "all", featureCode: "all", symbology: "layer" }));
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

  function handleChartClick(name: string) {
    if (activeTab === "networks") {
      const network = visibleNetworkStats.find((item) => sameLabel(item.network.shortName, name, lang) || sameLabel(item.network.name, name, lang));
      if (network) selectNetwork(network.network.id);
      return;
    }
    if (activeTab === "layers") {
      const layer = visibleLayerStats.find((item) => sameLabel(item.name, name, lang));
      if (layer) selectLayer(layer);
      return;
    }
    if (activeTab === "stakeholders") {
      const implementer = visibleImplementerStats.find((item) => sameLabel(item.name, name, lang));
      const sector = visibleSectorStats.find((item) => sameLabel(item.name, name, lang));
      if (implementer) selectImplementer(implementer.name);
      else if (sector) selectSector(sector.name);
      return;
    }
    const type = visibleTypeStats.find((item) => sameLabel(item.name, name, lang));
    if (type) selectType(type.name);
  }

  return (
    <section className="network-workbench all-networks-workbench" style={{ "--accent": "#13d5ff" } as React.CSSProperties}>
      <div className="workbench-head">
        <div>
          <span>{t(lang, "كل شبكات المرافق", "All utility networks")}</span>
          <h3>{t(lang, "مقارنة جميع الشبكات", "All networks comparison")}</h3>
        </div>
        <label className="workbench-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(lang, "بحث داخل الشبكات والتصنيفات...", "Search networks and classes...")} /></label>
      </div>
      <div className="workbench-tabs">
        {overviewTabs.map((tab) => <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tabTitle(tab, lang)}</button>)}
      </div>
      <div className="workbench-body all-networks-body">
        <div className="workbench-main">
          {activeTab === "networks" && <NetworksTab stats={visibleNetworkStats} indicators={indicators} filters={filters} onNetwork={selectNetwork} lang={lang} />}
          {activeTab === "layers" && <RowsTab stats={visibleLayerStats} active={filters.layerId} valueMode="length" onSelect={selectLayer} lang={lang} />}
          {activeTab === "assets" && <RowsTab stats={visibleTypeStats} active={filters.typeValue} valueMode="count" onSelect={(item) => selectType(item.name)} lang={lang} />}
          {activeTab === "stakeholders" && <StakeholdersTab sectors={visibleSectorStats} implementers={visibleImplementerStats} filters={filters} onSector={selectSector} onImplementer={selectImplementer} lang={lang} />}
        </div>
        <div className="workbench-chart">
          <h4>{chartTitle(activeTab, lang)}</h4>
          {activeTab === "assets" ? <DonutBox data={visibleTypeStats.map((item) => ({ name: localize(item.name, lang), value: item.count, color: item.color }))} onClick={handleChartClick} /> : <BarChartBox data={chartData} unit="" onClick={handleChartClick} />}
        </div>
      </div>
    </section>
  );
}

function NetworksTab({ stats, indicators, filters, onNetwork, lang }: { stats: NetworkStat[]; indicators: ReturnType<typeof buildOperationalIndicators>; filters: Filters; onNetwork: (networkId: string) => void; lang: Lang }) {
  return (
    <div className="overview-detail-grid">
      {indicators.map((item) => {
        const Icon = item.icon;
        return <button key={item.title} className="detail-card overview-indicator" disabled><Icon size={20} /><span>{item.title}</span><strong>{formatNumber(item.value, item.fraction || 0)}{item.unit ? ` ${item.unit}` : ""}</strong></button>;
      })}
      {stats.map((item) => (
        <button key={item.network.id} className={`overview-network-card ${filters.networkId === item.network.id ? "active" : ""}`} style={{ "--item": item.network.color } as React.CSSProperties} onClick={() => onNetwork(item.network.id)}>
          <Building2 size={20} />
          <span>{localize(item.network.name, lang)}</span>
          <strong>{formatNumber(item.count)}</strong>
          <small>{formatSmart(item.lengthKm)} {t(lang, "كم", "km")} · {formatNumber(item.layerCount)} {t(lang, "طبقة", "layers")}</small>
          <em>{formatNumber(item.sectorCount)} {t(lang, "قطاع", "sectors")} · {formatNumber(item.implementerCount)} {t(lang, "شركة", "contractors")}</em>
        </button>
      ))}
    </div>
  );
}

function RowsTab({ stats, active, valueMode, onSelect, lang }: { stats: DetailStat[]; active: string; valueMode: "count" | "length"; onSelect: (item: DetailStat) => void; lang: Lang }) {
  return <div className="workbench-card-list overview-rows">{stats.map((item) => <StatRow key={item.id} stat={item} active={active === item.name || active === item.layerId} value={valueMode === "length" && item.lengthKm ? `${formatSmart(item.lengthKm)} ${t(lang, "كم", "km")}` : formatNumber(item.count)} onClick={() => onSelect(item)} />)}</div>;
}

function StakeholdersTab({ sectors, implementers, filters, onSector, onImplementer, lang }: { sectors: DetailStat[]; implementers: DetailStat[]; filters: Filters; onSector: (name: string) => void; onImplementer: (name: string) => void; lang: Lang }) {
  return (
    <div className="workbench-two-cols">
      <div className="workbench-card-list">{sectors.map((item) => <StatRow key={item.id} stat={item} active={filters.sector === item.name} value={formatNumber(item.count)} onClick={() => onSector(item.name)} />)}</div>
      <div className="workbench-card-list">{implementers.map((item) => <StatRow key={item.id} stat={item} active={filters.implementer === item.name} value={item.lengthKm ? `${formatSmart(item.lengthKm)} ${t(lang, "كم", "km")}` : formatNumber(item.count)} onClick={() => onImplementer(item.name)} />)}</div>
    </div>
  );
}

function StatRow({ stat, value, active, onClick }: { stat: DetailStat; value: string; active?: boolean; onClick: () => void }) {
  return <button className={`workbench-stat-row ${active ? "active" : ""}`} style={{ "--item": stat.color || "var(--accent)" } as React.CSSProperties} onClick={onClick}><i /><span>{stat.name}</span><small>{formatNumber(stat.count)} عنصر</small><strong>{value}</strong></button>;
}

function buildNetworkStats(networks: NetworkConfig[], features: Feature[]): NetworkStat[] {
  return networks.map((network) => {
    const networkFeatures = features.filter((feature) => String(getFeatureProps(feature).__networkId || "") === network.id);
    const summary = summarizeFeatures(networkFeatures);
    return { network, count: summary.count, lengthKm: summary.lengthKm, layerCount: summary.layerCount, sectorCount: summary.sectorCount, implementerCount: summary.implementerCount };
  }).filter((item) => item.count > 0 || item.lengthKm > 0);
}

function detectSingleNetwork(networks: NetworkConfig[], features: Feature[], filters: Filters) {
  if (filters.networkId !== "all") return networks.find((network) => network.id === filters.networkId);
  const networkIds = new Set(features.map((feature) => String(getFeatureProps(feature).__networkId || "")).filter(Boolean));
  if (networkIds.size !== 1) return undefined;
  const [networkId] = Array.from(networkIds);
  return networks.find((network) => network.id === networkId);
}

function filterNetworkStats(items: NetworkStat[], query: string, lang: Lang) {
  if (!query) return items;
  return items.filter((item) => `${localize(item.network.name, lang)} ${localize(item.network.shortName, lang)}`.toLowerCase().includes(query));
}

function filterDetailStats(items: DetailStat[], query: string) {
  if (!query) return items;
  return items.filter((item) => item.name.toLowerCase().includes(query));
}

function chartForTab(tab: OverviewTab, networks: NetworkStat[], layers: DetailStat[], types: DetailStat[], sectors: DetailStat[], implementers: DetailStat[], lang: Lang) {
  if (tab === "networks") return networks.map((item) => ({ name: localize(item.network.shortName, lang), value: item.count, color: item.network.color }));
  if (tab === "layers") return layers.map((item) => ({ name: localize(item.name, lang), value: item.lengthKm || item.count, color: item.color }));
  if (tab === "stakeholders") return [...implementers.slice(0, 6), ...sectors.slice(0, 4)].map((item) => ({ name: localize(item.name, lang), value: item.lengthKm || item.count, color: item.color }));
  return types.map((item) => ({ name: localize(item.name, lang), value: item.count, color: item.color }));
}

function tabTitle(tab: OverviewTab, lang: Lang) {
  const labels: Record<OverviewTab, [string, string]> = {
    networks: ["الشبكات", "Networks"],
    layers: ["الطبقات", "Layers"],
    assets: ["الأصول والتصنيفات", "Assets and classes"],
    stakeholders: ["القطاعات والشركات", "Sectors and contractors"]
  };
  const [ar, en] = labels[tab];
  return t(lang, ar, en);
}

function chartTitle(tab: OverviewTab, lang: Lang) {
  const labels: Record<OverviewTab, [string, string]> = {
    networks: ["توزيع العناصر حسب الشبكة", "Assets by network"],
    layers: ["الأطوال والطبقات النشطة", "Active layers and lengths"],
    assets: ["توزيع تصنيفات الأصول", "Asset class distribution"],
    stakeholders: ["الشركات والقطاعات داخل النطاق", "Contractors and sectors in scope"]
  };
  const [ar, en] = labels[tab];
  return t(lang, ar, en);
}

function sameLabel(original: string, display: string, lang: Lang) {
  return original === display || localize(original, lang) === display;
}
