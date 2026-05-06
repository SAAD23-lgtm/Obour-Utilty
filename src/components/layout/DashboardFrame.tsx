import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Panel } from "../common/Panel";
import { KpiCard } from "../common/KpiCard";
import type { MetricCard } from "../../types/dashboard";

/** Defines the shell used by every dashboard screen: left KPIs, center map, right details. */
export function DashboardFrame({ hero, kpis, leftPanelTitle, leftPanelIcon, leftPanel, toolbar, summaryBand, map, analytics, inspector, browser }: { hero: { title: string; subtitle: string; icon: LucideIcon; color: string }; kpis: MetricCard[]; leftPanelTitle: string; leftPanelIcon: LucideIcon; leftPanel: ReactNode; toolbar?: ReactNode; summaryBand?: ReactNode; map: ReactNode; analytics: ReactNode; inspector: ReactNode; browser: ReactNode }) {
  return (
    <section className="dashboard-grid">
      <aside className="left-rail">
        <Hero {...hero} />
        <div className="kpi-tiles">{kpis.map((kpi) => <KpiCard key={kpi.title} {...kpi} />)}</div>
        <Panel title={leftPanelTitle} icon={leftPanelIcon} className="grow-panel no-pad-body">{leftPanel}</Panel>
      </aside>
      <section className={`center-board ${summaryBand ? "" : "no-summary-band"} ${toolbar ? "" : "no-top-toolbar"}`.trim()}>{toolbar}{summaryBand}{map}</section>
      <aside className="right-rail">{inspector}{browser}</aside>
      <div className="analytics-strip">{analytics}</div>
    </section>
  );
}

/** Animated hero card describing the active dashboard context. */
function Hero({ title, subtitle, color, icon: Icon }: { title: string; subtitle: string; color: string; icon: LucideIcon }) {
  return <motion.div className="compact-hero" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ "--accent": color } as React.CSSProperties}><div><span>Executive GIS Dashboard</span><h2>{title}</h2><p>{subtitle}</p></div><Icon size={32} /></motion.div>;
}
