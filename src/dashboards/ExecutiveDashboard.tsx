import { BarChart3, Building2, Crosshair, Database, Layers3, MapPinned, Route, Sparkles } from "lucide-react";
import { memo, useMemo, useState } from "react";
import type { Feature } from "geojson";
import type { DashboardData } from "../types";
import type { Lang } from "../types/dashboard";
import { localize, t } from "../config/i18n";
import { decorateNetworkLayers, featureMatches, getFeatureProps, getSectorValue, summarizeFeatures, topItemsFromFeatures } from "../lib/featureUtils";
import { buildOperationalIndicators } from "../lib/businessIndicators";
import { exportFeaturesCsv } from "../lib/exportCsv";
import { useLayerCollections } from "../hooks/useLayerCollections";
import { useDashboardFilters } from "../hooks/useDashboardFilters";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePreparedFeatures } from "../hooks/usePreparedFeatures";
import { DashboardFrame } from "../components/layout/DashboardFrame";
import { FilterToolbar } from "../components/filters/FilterToolbar";
import { NetworkSwitcher } from "../components/common/Controls";
import { SummaryGrid } from "../components/common/SummaryGrid";
import { UtilityMap } from "../components/map/UtilityMap";
import { Panel } from "../components/common/Panel";
import { BarChartBox, RankList } from "../components/common/Charts";
import { Inspector } from "../components/common/Inspector";
import { FeatureBrowser } from "../components/common/FeatureBrowser";

/** Dedicated executive screen: fewer side details and more decision KPIs. */
export const ExecutiveDashboard = memo(function ExecutiveDashboard({ data, lang }: { data: DashboardData; lang: Lang }) {
  const layers = useMemo(() => data.networks.flatMap(decorateNetworkLayers), [data.networks]);
  const { collections, loading } = useLayerCollections(layers);
  const { filters, setFilters, reset } = useDashboardFilters("all", "type");
  const debouncedFilters = useDebouncedValue(filters, 180);
  const [selectedFeature, setSelectedFeature] = useState<Record<string, unknown> | null>(null);
  const { allFeatures } = usePreparedFeatures(layers, collections);
  const filteredFeatures = useMemo(() => allFeatures.filter((feature) => featureMatches(feature, debouncedFilters)), [allFeatures, debouncedFilters]);
  const visibleLayers = useMemo(() => layers.filter((layer) => filters.networkId === "all" || layer.networkId === filters.networkId), [layers, filters.networkId]);
  const summary = summarizeFeatures(filteredFeatures);
  const networkChartStats = useMemo(() => buildFilteredNetworkStats(data, filteredFeatures, lang), [data, filteredFeatures, lang]);
  const topNetwork = useMemo(() => networkChartStats.reduce((best, item) => item.count > best.count ? item : best, networkChartStats[0]), [networkChartStats]);
  const executiveIndicators = useMemo(
    () => buildOperationalIndicators(filteredFeatures, summary, lang, { visibleLayerCount: visibleLayers.length, networkCount: filters.networkId === "all" ? data.networks.length : 1 }),
    [filteredFeatures, summary, lang, visibleLayers.length, filters.networkId, data.networks.length]
  );

  return (
    <DashboardFrame
      hero={{ title: t(lang, "لوحة تنفيذية لمتخذ القرار", "Decision-maker executive dashboard"), subtitle: t(lang, "ملخص عالي المستوى للأصول والأطوال والقطاعات والمقاولين.", "High-level summary for assets, lengths, sectors, and contractors."), icon: Sparkles, color: "#ffe14d" }}
      kpis={[
        { title: t(lang, "كل العناصر", "Total assets"), value: data.global.totalFeatures, icon: Database },
        { title: t(lang, "أطوال الشبكات", "Network length"), value: data.global.totalLengthKm, unit: t(lang, "كم", "km"), icon: Route, fraction: 2 },
        { title: t(lang, "الطرق", "Roads"), value: data.global.totalRoadKm, unit: t(lang, "كم", "km"), icon: MapPinned, fraction: 2 },
        { title: t(lang, "القطاعات", "Sectors"), value: data.global.totalSectors, icon: Building2 }
      ]}
      leftPanelTitle={t(lang, "الشبكات", "Networks")}
      leftPanelIcon={Layers3}
      leftPanel={<NetworkSwitcher networks={data.networks} filters={filters} setFilters={setFilters} lang={lang} features={allFeatures} />}
      toolbar={<FilterToolbar filters={filters} setFilters={setFilters} layers={layers} features={allFeatures} networkOptions={data.networks.map((network) => ({ value: network.id, label: localize(network.name, lang) }))} onReset={reset} onExport={() => exportFeaturesCsv(filteredFeatures, "executive_filtered.csv")} exportDisabled={!filteredFeatures.length} lang={lang} />}
      summaryBand={<SummaryGrid title={t(lang, "مؤشرات تنفيذية", "Executive indicators")} items={[
        ...executiveIndicators,
        { title: t(lang, "عدد الشركات", "Contractor count"), value: summary.implementerCount, icon: Building2, hint: t(lang, "عدد جهات التنفيذ أو الصيانة داخل الفلتر الحالي.", "Number of delivery or maintenance parties in the current filter.") },
        { title: t(lang, "أكثر شبكة بها عناصر", "Network with most items"), value: topNetwork?.count || 0, icon: Sparkles, hint: topNetwork?.name || "" }
      ]} />}
      map={<UtilityMap name={t(lang, "خريطة القرار التنفيذية", "Executive decision map")} layers={visibleLayers} collections={collections} loading={loading} filters={debouncedFilters} selectedFeature={selectedFeature} onFeatureSelect={setSelectedFeature} lang={lang} />}
      analytics={<>
        <Panel title={t(lang, "العناصر حسب الشبكة", "Assets by network")} icon={BarChart3}><BarChartBox data={networkChartStats.map((item) => ({ name: item.shortName, value: item.count, color: item.color }))} unit={t(lang, "عنصر", "assets")} /></Panel>
        <Panel title={t(lang, "الأطوال حسب الشبكة", "Length by network")} icon={Route}><BarChartBox data={networkChartStats.map((item) => ({ name: item.shortName, value: item.lengthKm, color: item.color }))} unit={t(lang, "كم", "km")} /></Panel>
        <Panel title={t(lang, "أعلى القطاعات", "Top sectors")} icon={Crosshair}><RankList items={topItemsFromFeatures(filteredFeatures, getSectorValue)} active={filters.sector} onClick={(name) => setFilters((old) => ({ ...old, sector: old.sector === name ? "all" : name }))} /></Panel>
      </>}
      inspector={<Inspector selectedFeature={selectedFeature} total={filteredFeatures.length} filters={filters} lang={lang} />}
      browser={<FeatureBrowser features={filteredFeatures} selectedFeature={selectedFeature} setSelectedFeature={setSelectedFeature} onReset={() => { reset(); setSelectedFeature(null); }} lang={lang} />}
    />
  );
});

function buildFilteredNetworkStats(data: DashboardData, features: Feature[], lang: Lang) {
  return data.networks.map((network) => {
    const networkFeatures = features.filter((feature) => String(getFeatureProps(feature).__networkId || "") === network.id);
    const summary = summarizeFeatures(networkFeatures);
    return {
      id: network.id,
      name: localize(network.name, lang),
      shortName: localize(network.shortName, lang),
      color: network.color,
      count: summary.count,
      lengthKm: summary.lengthKm
    };
  });
}
