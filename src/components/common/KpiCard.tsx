import { motion } from "framer-motion";
import type { MetricCard } from "../../types/dashboard";
import { formatNumber } from "../../lib/format";

/** Small animated KPI tile used in the left rail and detail sections. */
export function KpiCard({ title, value, unit, icon: Icon, fraction = 0, accent }: MetricCard) {
  return (
    <motion.div className="mini-kpi" style={{ "--accent": accent || "#13d5ff" } as React.CSSProperties} whileHover={{ y: -2, scale: 1.01 }}>
      <Icon size={20} />
      <span>{title}</span>
      <strong>{formatNumber(value, fraction)} {unit && <small>{unit}</small>}</strong>
    </motion.div>
  );
}
