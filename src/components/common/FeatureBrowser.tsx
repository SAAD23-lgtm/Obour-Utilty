import { memo, useMemo, useState } from "react";
import type { Feature } from "geojson";
import { RefreshCw, Table2 } from "lucide-react";
import type { FeatureViewMode, Lang } from "../../types/dashboard";
import { getFeatureLabel, getFeatureProps, getImplementerValue, getSectorValue, getTypeValue, visiblePropertyKeys } from "../../lib/featureUtils";
import { localize, propertyLabel, t } from "../../config/i18n";
import { formatNumber } from "../../lib/format";
import { Panel } from "./Panel";

/** Record browser for map results. It can show cards or a table. */
export const FeatureBrowser = memo(function FeatureBrowser({ features, selectedFeature, setSelectedFeature, onReset, lang, viewDefault = "cards" }: { features: Feature[]; selectedFeature: Record<string, unknown> | null; setSelectedFeature: (props: Record<string, unknown>) => void; onReset?: () => void; lang: Lang; viewDefault?: FeatureViewMode }) {
  const [view, setView] = useState<FeatureViewMode>(viewDefault);
  const [limit, setLimit] = useState(80);
  const rows = features.slice(0, limit);

  function resetRecords() {
    setLimit(80);
    onReset?.();
  }

  return (
    <Panel title={t(lang, "سجلات الخريطة", "Map records")} icon={Table2} className="feature-browser">
      <div className="browser-head">
        <span>{t(lang, "عرض", "Showing")} {formatNumber(rows.length)} {t(lang, "من", "of")} {formatNumber(features.length)}</span>
        {onReset && <button className="browser-reset" type="button" onClick={resetRecords}><RefreshCw size={12} />{t(lang, "إعادة", "Reset")}</button>}
        <div className="segmented">
          <button className={view === "cards" ? "active" : ""} onClick={() => setView("cards")}>{t(lang, "كروت", "Cards")}</button>
          <button className={view === "table" ? "active" : ""} onClick={() => setView("table")}>{t(lang, "جدول", "Table")}</button>
        </div>
      </div>
      {!rows.length ? <div className="empty-hint">{t(lang, "لا توجد سجلات مطابقة للفلاتر الحالية", "No records match the current filters")}</div> : view === "cards" ? <FeatureCards rows={rows} selectedFeature={selectedFeature} setSelectedFeature={setSelectedFeature} lang={lang} /> : <FeatureTable features={rows} onRowClick={setSelectedFeature} lang={lang} />}
      {rows.length < features.length && <button className="show-more-records" onClick={() => setLimit((old) => old + 80)}>{t(lang, "عرض المزيد", "Show more")}</button>}
    </Panel>
  );
});

function FeatureCards({ rows, selectedFeature, setSelectedFeature, lang }: { rows: Feature[]; selectedFeature: Record<string, unknown> | null; setSelectedFeature: (props: Record<string, unknown>) => void; lang: Lang }) {
  return (
    <div className="feature-cards">
      {rows.map((feature, index) => {
        const props = getFeatureProps(feature);
        const active = getFeatureLabel(selectedFeature || {}) === getFeatureLabel(props);
        return (
          <button key={`${getFeatureLabel(props)}-${index}`} className={active ? "active" : ""} onClick={() => setSelectedFeature(props)}>
            <b>{getFeatureLabel(props)}</b>
            <span>{localize(String(props.__assetName || props.__layerName || ""), lang)}</span>
            <small>{getSectorValue(props) || getTypeValue(props) || getImplementerValue(props) || t(lang, "بدون تصنيف", "Unclassified")}</small>
          </button>
        );
      })}
    </div>
  );
}

/** Tabular feature view for users who need attribute scanning. */
function FeatureTable({ features, onRowClick, lang }: { features: Feature[]; onRowClick?: (props: Record<string, unknown>) => void; lang: Lang }) {
  const keys = useMemo(() => {
    const first = features[0]?.properties as Record<string, unknown> | undefined;
    return first ? visiblePropertyKeys(first, 7) : [];
  }, [features.length]);

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead><tr>{keys.map((key) => <th key={key}>{propertyLabel(key, lang)}</th>)}</tr></thead>
        <tbody>{features.map((feature, index) => {
          const props = getFeatureProps(feature);
          return <tr key={`${getFeatureLabel(props)}-${index}`} onClick={() => onRowClick?.(props)}>{keys.map((key) => <td key={key}>{localize(String(props[key] ?? ""), lang)}</td>)}</tr>;
        })}</tbody>
      </table>
    </div>
  );
}
