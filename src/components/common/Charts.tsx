import { memo } from "react";
import { formatNumber, formatSmart } from "../../lib/format";
import { palette } from "../../lib/featureUtils";
import type { TopItem } from "../../types";

/** Shared bar chart for layer, network, and progress metrics. */
export const BarChartBox = memo(function BarChartBox({ data, unit, onClick }: { data: Array<{ name: string; value: number; color?: string }>; unit: string; onClick?: (name: string) => void }) {
  const clean = data.filter((item) => Number(item.value) > 0).slice(0, 10);
  const max = Math.max(...clean.map((item) => Number(item.value)), 1);

  return (
    <div className="chart-box css-bar-chart">
      {clean.map((item, index) => {
        const value = Number(item.value);
        return (
          <button key={item.name} type="button" className="css-bar-item" onClick={() => onClick?.(item.name)} disabled={!onClick}>
            <span className="css-bar-value">{formatSmart(value)}</span>
            <span className="css-bar-track">
              <i style={{ "--bar-color": item.color || palette[index % palette.length], "--bar-height": `${Math.max(8, (value / max) * 100)}%` } as React.CSSProperties} />
            </span>
            <small title={`${item.name}: ${formatSmart(value)} ${unit}`}>{item.name}</small>
          </button>
        );
      })}
    </div>
  );
});

/** Shared donut chart for type, sector, and contractor distributions. */
export const DonutBox = memo(function DonutBox({ data, onClick }: { data: Array<{ name: string; value?: number; count?: number; color?: string }> | TopItem[]; onClick?: (name: string) => void }) {
  const clean = data.map((item) => ({ name: String(item.name), value: Number(item.value || item.count || 0), color: (item as any).color })).filter((item) => item.value > 0).slice(0, 7);
  const total = clean.reduce((sum, item) => sum + item.value, 0);
  let cursor = 0;
  const gradient = clean.map((item, index) => {
    const start = cursor;
    const end = cursor + (item.value / Math.max(total, 1)) * 100;
    cursor = end;
    return `${item.color || palette[index % palette.length]} ${start}% ${end}%`;
  }).join(", ");

  return (
    <div className="donut-layout css-donut-chart">
      <div className="css-donut" style={{ "--donut-gradient": gradient || "rgba(255,255,255,.1) 0 100%" } as React.CSSProperties}>
        <b>{formatNumber(total)}</b>
      </div>
      <div className="donut-legend">
        {clean.map((item, index) => (
          <button key={item.name} onClick={() => onClick?.(item.name)} disabled={!onClick}>
            <span style={{ background: item.color || palette[index % palette.length] }} />
            <small title={item.name}>{item.name}</small>
            <strong>{formatSmart(item.value)}</strong>
          </button>
        ))}
      </div>
    </div>
  );
});

/** Ranked clickable list used for sectors, contractors, and asset types. */
export const RankList = memo(function RankList({ items, onClick, active }: { items: TopItem[]; onClick?: (name: string) => void; active?: string }) {
  return (
    <div className="rank-list">
      {items.slice(0, 6).map((item, index) => {
        const value = Number(item.count || item.value || 0);
        return (
          <button key={`${item.name}-${index}`} onClick={() => onClick?.(item.name)} className={active === item.name ? "active" : ""}>
            <b>{index + 1}</b>
            <span>{item.name}</span>
            <strong>{formatSmart(value)}</strong>
          </button>
        );
      })}
    </div>
  );
});
