import { Building2, Database, Layers3, MapPinned, Route, Sparkles } from "lucide-react";
import { memo, useMemo, useState } from "react";
import type { DashboardData } from "../types";
import type { Lang, SummaryRow } from "../types/dashboard";
import { localize, t } from "../config/i18n";
import { decorateNetworkLayers, featureMatches, summarizeFeatures } from "../lib/featureUtils";
import { buildOperationalIndicators } from "../lib/businessIndicators";
import { formatNumber, formatSmart } from "../lib/format";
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
import { Inspector } from "../components/common/Inspector";
import { FeatureBrowser } from "../components/common/FeatureBrowser";
import { AllNetworksWorkbench } from "../components/network/AllNetworksWorkbench";

/** Aggregated dashboard for all networks together. */
export const OverviewDashboard = memo(function OverviewDashboard({ data, lang }: { data: DashboardData; lang: Lang }) {
  const layers = useMemo(() => data.networks.flatMap(decorateNetworkLayers), [data.networks]);
  const { collections, loading } = useLayerCollections(layers);
  const { filters, setFilters, reset } = useDashboardFilters("all", "type");
  const debouncedFilters = useDebouncedValue(filters, 180);
  const [selectedFeature, setSelectedFeature] = useState<Record<string, unknown> | null>(null);
  const { allFeatures } = usePreparedFeatures(layers, collections);
  const filteredFeatures = useMemo(() => allFeatures.filter((feature) => featureMatches(feature, debouncedFilters)), [allFeatures, debouncedFilters]);
  const visibleLayers = useMemo(() => layers.filter((layer) => filters.networkId === "all" || layer.networkId === filters.networkId), [layers, filters.networkId]);
  const visibleNetworkCount = filters.networkId === "all" ? data.networks.length : 1;
  const summary = summarizeFeatures(filteredFeatures);
  const operationalIndicators = useMemo(
    () => buildOperationalIndicators(filteredFeatures, summary, lang, { visibleLayerCount: visibleLayers.length, networkCount: visibleNetworkCount }),
    [filteredFeatures, summary, lang, visibleLayers.length, visibleNetworkCount]
  );
  const rows: SummaryRow[] = data.networks.map((network) => ({
    id: network.id,
    title: localize(network.name, lang),
    value: `${formatNumber(network.totals.features)}`,
    secondary: `${formatSmart(network.totals.lengthKm)} ${t(lang, "كم", "km")} · ${formatNumber(network.layers.length)} ${t(lang, "طبقة", "layers")}`,
    accent: network.color
  }));

  return (
    <DashboardFrame
      hero={{ title: t(lang, "جميع الشبكات", "All Networks"), subtitle: t(lang, "كل شبكات المرافق في شاشة واحدة", "All utility networks in one screen"), icon: Sparkles, color: "#13d5ff" }}
      kpis={[
        { title: t(lang, "كل العناصر", "Total assets"), value: data.global.totalFeatures, icon: Database },
        { title: t(lang, "أطوال الشبكات", "Network length"), value: data.global.totalLengthKm, unit: t(lang, "كم", "km"), icon: Route, fraction: 2 },
        { title: t(lang, "الطرق", "Roads"), value: data.global.totalRoadKm, unit: t(lang, "كم", "km"), icon: MapPinned, fraction: 2 },
        { title: t(lang, "القطاعات", "Sectors"), value: data.global.totalSectors, icon: Building2 }
      ]}
      leftPanelTitle={t(lang, "تشغيل الشبكات", "Networks")}
      leftPanelIcon={Layers3}
      leftPanel={<NetworkSwitcher networks={data.networks} filters={filters} setFilters={setFilters} lang={lang} features={allFeatures} />}
      toolbar={<FilterToolbar filters={filters} setFilters={setFilters} layers={layers} features={allFeatures} networkOptions={data.networks.map((network) => ({ value: network.id, label: localize(network.name, lang) }))} onReset={reset} onExport={() => exportFeaturesCsv(filteredFeatures, "all_networks_filtered.csv")} exportDisabled={!filteredFeatures.length} lang={lang} />}
      summaryBand={<SummaryGrid title={t(lang, "مؤشرات تشغيلية تفصيلية", "Detailed operational indicators")} items={operationalIndicators} rows={rows} activeRowId={filters.networkId !== "all" ? filters.networkId : undefined} onRowClick={(id) => setFilters((old) => ({ ...old, networkId: old.networkId === id ? "all" : id }))} />}
      map={<UtilityMap name={t(lang, "خريطة جميع شبكات المرافق", "All utility networks map")} layers={visibleLayers} collections={collections} loading={loading} filters={debouncedFilters} selectedFeature={selectedFeature} onFeatureSelect={setSelectedFeature} lang={lang} />}
      analytics={<AllNetworksWorkbench data={data} layers={layers} allFeatures={allFeatures} filteredFeatures={filteredFeatures} filters={filters} setFilters={setFilters} setSelectedFeature={setSelectedFeature} lang={lang} />}
      inspector={<Inspector selectedFeature={selectedFeature} total={filteredFeatures.length} filters={filters} lang={lang} />}
      browser={<FeatureBrowser features={filteredFeatures} selectedFeature={selectedFeature} setSelectedFeature={setSelectedFeature} onReset={() => { reset(); setSelectedFeature(null); }} lang={lang} />}
    />
  );
});
