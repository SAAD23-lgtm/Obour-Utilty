import { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Database, MousePointer2 } from "lucide-react";
import type { Filters, Lang } from "../../types/dashboard";
import { getFeatureLabel } from "../../lib/featureUtils";
import { formatNumber } from "../../lib/format";
import { localize, propertyLabel, t } from "../../config/i18n";
import { Panel } from "./Panel";

/** Right-rail inspector showing selected feature attributes. */
export const Inspector = memo(function Inspector({ selectedFeature, total, filters, lang }: { selectedFeature: Record<string, unknown> | null; total: number; filters: Filters; lang: Lang }) {
  return (
    <Panel title={t(lang, "تفاصيل العنصر", "Feature details")} icon={MousePointer2} className="inspector-panel">
      <div className="result-count"><Database size={14} /><span>{t(lang, "نتائج الفلترة", "Filtered results")}</span><strong>{formatNumber(total)}</strong></div>
      <div className="active-filter-badges">{filters.featureCode !== "all" && <span>{filters.featureCode}</span>}{filters.layerId !== "all" && <span>{t(lang, "طبقة محددة", "Specific layer")}</span>}{filters.sector !== "all" && <span>{filters.sector}</span>}{filters.typeValue !== "all" && <span>{filters.typeValue}</span>}</div>
      <AnimatePresence mode="wait">
        {!selectedFeature ? (
          <motion.div className="empty-inspector" key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <MousePointer2 size={26} />
            <p>{t(lang, "اختار عنصر من الخريطة أو من السجلات لعرض تفاصيله.", "Choose a feature from the map or records list to view details.")}</p>
          </motion.div>
        ) : (
          <motion.div className="selected-feature-card" key={getFeatureLabel(selectedFeature)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="selected-title"><b>{getFeatureLabel(selectedFeature)}</b><span>{localize(String(selectedFeature.__assetName || selectedFeature.__layerName || "GIS Feature"), lang)}</span></div>
            <PropertyList props={selectedFeature} lang={lang} />
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  );
});

/** Attribute list used by the selected feature inspector. */
function PropertyList({ props, lang }: { props: Record<string, unknown>; lang: Lang }) {
  const keys = Object.keys(props).filter((key) => !key.startsWith("__network") && props[key] !== null && props[key] !== undefined && String(props[key]).trim() !== "").slice(0, 24);
  return <div className="property-list">{keys.map((key) => <div key={key}><span>{propertyLabel(key, lang)}</span><strong>{localize(String(props[key] ?? ""), lang)}</strong></div>)}</div>;
}
