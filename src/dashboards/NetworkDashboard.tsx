import { Building2, Crosshair, Database, Layers3, Route } from "lucide-react";
import { memo, useEffect, useMemo, useState } from "react";
import type { NetworkConfig } from "../types";
import type { Lang } from "../types/dashboard";
import { localize, t } from "../config/i18n";
import { DEFAULT_NETWORK_LAYOUT, NETWORK_DASHBOARD_CONFIG } from "../config/networkDashboards";
import { decorateNetworkLayers, featureMatches } from "../lib/featureUtils";
import { exportFeaturesCsv } from "../lib/exportCsv";
import { useLayerCollections } from "../hooks/useLayerCollections";
import { createDefaultFilters, useDashboardFilters } from "../hooks/useDashboardFilters";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePreparedFeatures } from "../hooks/usePreparedFeatures";
import { DashboardFrame } from "../components/layout/DashboardFrame";
import { FilterToolbar } from "../components/filters/FilterToolbar";
import { LayerControl } from "../components/common/Controls";
import { UtilityMap } from "../components/map/UtilityMap";
import { Inspector } from "../components/common/Inspector";
import { FeatureBrowser } from "../components/common/FeatureBrowser";
import { NetworkDetailWorkbench } from "../components/network/NetworkDetailWorkbench";

/** Network-specific dashboard. Each network uses its own configuration and metric blocks. */
export const NetworkDashboard = memo(function NetworkDashboard({ network, lang }: { network: NetworkConfig; lang: Lang }) {
  const config = NETWORK_DASHBOARD_CONFIG[network.id] || DEFAULT_NETWORK_LAYOUT;
  const layers = useMemo(() => decorateNetworkLayers(network), [network.id]);
  const { collections, loading } = useLayerCollections(layers);
  const { filters, setFilters, reset } = useDashboardFilters(network.id, config.mapSymbology);
  const debouncedFilters = useDebouncedValue(filters, 180);
  const [selectedFeature, setSelectedFeature] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    setFilters(createDefaultFilters(network.id, config.mapSymbology));
    setSelectedFeature(null);
  }, [network.id]);

  const { allFeatures } = usePreparedFeatures(layers, collections);
  const filteredFeatures = useMemo(() => allFeatures.filter((feature) => featureMatches(feature, debouncedFilters)), [allFeatures, debouncedFilters]);
  return (
    <DashboardFrame
      hero={{ title: t(lang, config.titleAr, config.titleEn), subtitle: t(lang, config.subtitleAr, config.subtitleEn), icon: config.icon, color: network.color }}
      kpis={[
        { title: t(lang, "العناصر", "Assets"), value: network.totals.features, icon: Database, accent: network.color },
        { title: t(lang, "الأطوال", "Length"), value: network.totals.lengthKm, unit: t(lang, "كم", "km"), icon: Route, fraction: 2, accent: network.color },
        { title: t(lang, "القطاعات", "Sectors"), value: network.totals.sectorsCount, icon: Crosshair, accent: network.color },
        { title: t(lang, "الشركات", "Contractors"), value: network.totals.implementersCount, icon: Building2, accent: network.color }
      ]}
      leftPanelTitle={t(lang, "طبقات الشبكة", "Network layers")}
      leftPanelIcon={Layers3}
      leftPanel={<LayerControl layers={layers} collections={collections} filters={filters} setFilters={setFilters} lang={lang} />}
      summaryBand={null}
      map={<UtilityMap name={localize(network.name, lang)} layers={layers} collections={collections} loading={loading} filters={debouncedFilters} selectedFeature={selectedFeature} onFeatureSelect={setSelectedFeature} toolbar={<FilterToolbar filters={filters} setFilters={setFilters} layers={layers} features={allFeatures} hideNetwork onReset={reset} onExport={() => exportFeaturesCsv(filteredFeatures, `${network.id}_filtered.csv`)} exportDisabled={!filteredFeatures.length} lang={lang} />} lang={lang} />}
      analytics={<NetworkDetailWorkbench network={network} layers={layers} allFeatures={allFeatures} filteredFeatures={filteredFeatures} filters={filters} setFilters={setFilters} setSelectedFeature={setSelectedFeature} lang={lang} />}
      inspector={<Inspector selectedFeature={selectedFeature} total={filteredFeatures.length} filters={filters} lang={lang} />}
      browser={<FeatureBrowser features={filteredFeatures} selectedFeature={selectedFeature} setSelectedFeature={setSelectedFeature} onReset={() => { reset(); setSelectedFeature(null); }} lang={lang} />}
    />
  );
});
