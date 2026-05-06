import type { Feature } from "geojson";
import type { LayerWithNetwork, Filters, Lang } from "../../types/dashboard";
import { geometryPalette, getFeatureProps, getFeatureSymbologyColor, getFeatureSymbologyValue, getStatusColor, palette, stableColor } from "../../lib/featureUtils";
import { localize, t } from "../../config/i18n";

/** Map legend switches content according to the active symbology mode. */
export function MapLegend({ layers, features, filters, lang }: { layers: LayerWithNetwork[]; features: Feature[]; filters: Filters; lang: Lang }) {
  let items: Array<{ name: string; color: string }> = [];
  if (filters.symbology === "geometry") items = [{ name: t(lang, "نقاط", "Points"), color: geometryPalette.point }, { name: t(lang, "خطوط", "Lines"), color: geometryPalette.line }, { name: t(lang, "مضلعات", "Polygons"), color: geometryPalette.polygon }];
  else if (filters.symbology === "status") items = [{ name: t(lang, "تم التنفيذ", "Completed"), color: getStatusColor("تم") }, { name: t(lang, "جاري", "In progress"), color: getStatusColor("جاري") }, { name: t(lang, "متبقي", "Remaining"), color: getStatusColor("متبقي") }];
  else if (filters.symbology === "network") items = Array.from(new Map(layers.map((layer) => [layer.networkShortName || layer.assetName, layer.networkColor || "#13d5ff"]))).map(([name, color]) => ({ name: localize(name, lang), color }));
  else if (filters.symbology === "type") items = buildVisibleFeatureLegend(features);
  else if (filters.symbology === "contractor") items = layers.flatMap((layer) => layer.topImplementers.slice(0, 2).map((item) => ({ name: item.name, color: stableColor(item.name, layer.networkColor) }))).slice(0, 8);
  else items = layers.slice(0, 8).map((layer, index) => ({ name: localize(layer.assetName, lang), color: palette[index % palette.length] }));

  return <div className="map-legend">{items.map((item) => <div key={`${item.name}-${item.color}`}><span style={{ background: item.color }} /><small>{item.name}</small></div>)}</div>;
}

function buildVisibleFeatureLegend(features: Feature[]) {
  const counts = new Map<string, number>();
  features.forEach((feature) => {
    const value = getFeatureSymbologyValue(getFeatureProps(feature));
    if (!value) return;
    counts.set(value, (counts.get(value) || 0) + 1);
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"))
    .slice(0, 10)
    .map(([name]) => ({ name, color: getFeatureSymbologyColor(name) }));
}
