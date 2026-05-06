import { Activity } from "lucide-react";
import { KpiCard } from "./KpiCard";
import type { MetricCard, SummaryRow } from "../../types/dashboard";

/** Displays detailed numeric indicators plus optional drill-down rows. */
export function SummaryGrid({ title, items, rows, activeRowId, onRowClick }: { title: string; items: MetricCard[]; rows?: SummaryRow[]; activeRowId?: string; onRowClick?: (id: string) => void }) {
  const className = `summary-band ${items.length ? "has-kpis" : "rows-only"}`;
  return (
    <section className={className}>
      <div className="panel-title summary-title"><Activity size={15} /><h3>{title}</h3></div>
      {!!items.length && <div className="detail-stat-grid">{items.map((item) => <KpiCard key={item.title} {...item} />)}</div>}
      {!!rows?.length && (
        <div className="summary-row-strip">
          {rows.map((row) => (
            <button key={row.id} className={`summary-row-card ${activeRowId === row.id ? "active" : ""}`} style={{ "--accent": row.accent || "#13d5ff" } as React.CSSProperties} onClick={() => onRowClick?.(row.id)}>
              <div><span>{row.title}</span>{row.secondary && <small>{row.secondary}</small>}</div>
              <strong>{row.value}</strong>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
