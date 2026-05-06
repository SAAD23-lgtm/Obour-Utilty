import { useEffect, useMemo, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Header } from "./components/layout/Header";
import { useDashboardData } from "./hooks/useDashboardData";
import { ExecutiveDashboard } from "./dashboards/ExecutiveDashboard";
import { OverviewDashboard } from "./dashboards/OverviewDashboard";
import { ProgressDashboard } from "./dashboards/ProgressDashboard";
import { RoadsDashboard } from "./dashboards/RoadsDashboard";
import { NetworkDashboard } from "./dashboards/NetworkDashboard";
import type { DashboardData } from "./types";
import type { Lang, ScreenKind } from "./types/dashboard";
import { localize, t } from "./config/i18n";
import { prefetchLayerCollections } from "./hooks/useLayerCollections";
import "./styles.css";

/** Root component: owns language and screen routing only. */
export default function App() {
  const { data, error } = useDashboardData();
  const [activeScreen, setActiveScreen] = useState<ScreenKind>("executive");
  const [visitedScreens, setVisitedScreens] = useState<Set<ScreenKind>>(() => new Set(["executive"]));
  const [lang, setLang] = useState<Lang>("ar");
  const [, startTransition] = useTransition();

  const switchScreen = (screen: ScreenKind) => {
    if (screen === activeScreen) return;
    setVisitedScreens((current) => {
      if (current.has(screen)) return current;
      const next = new Set(current);
      next.add(screen);
      return next;
    });
    startTransition(() => setActiveScreen(screen));
  };

  useEffect(() => {
    const first = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 40);
    const second = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 180);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [activeScreen]);

  const layerFiles = useMemo(() => {
    if (!data) return [];
    return [...data.networks.flatMap((network) => network.layers.map((layer) => layer.file)), ...data.roads.layers.map((layer) => layer.file)];
  }, [data]);

  useEffect(() => {
    if (!layerFiles.length) return;
    const id = window.setTimeout(() => prefetchLayerCollections(layerFiles), 0);
    return () => clearTimeout(id);
  }, [layerFiles]);

  if (error) return <div className="app-shell center-state"><AlertTriangle size={44} /><h1>Cannot load dashboard data</h1><p>{error}</p></div>;
  if (!data) return <div className="app-shell center-state"><div className="loader" /><h1>Preparing utility networks dashboard...</h1><p>Loading layers and indicators.</p></div>;

  return (
    <div className={`app-shell ${lang === "en" ? "lang-en" : "lang-ar"}`} dir={lang === "ar" ? "rtl" : "ltr"}>
      <Header data={data} activeScreen={activeScreen} setActiveScreen={switchScreen} lang={lang} setLang={setLang} />
      <main className="page-container">
        <ScreenPane active={activeScreen === "executive"} mounted={visitedScreens.has("executive")}>
          <ExecutiveDashboard data={data} lang={lang} />
        </ScreenPane>
        <ScreenPane active={activeScreen === "overview"} mounted={visitedScreens.has("overview")}>
          <OverviewDashboard data={data} lang={lang} />
        </ScreenPane>
        <ScreenPane active={activeScreen === "progress"} mounted={visitedScreens.has("progress")}>
          <ProgressDashboard roads={data.roads} lang={lang} />
        </ScreenPane>
        <ScreenPane active={activeScreen === "roads"} mounted={visitedScreens.has("roads")}>
          <RoadsDashboard roads={data.roads} lang={lang} />
        </ScreenPane>
        {data.networks.map((network) => (
          <ScreenPane key={network.id} active={activeScreen === network.id} mounted={visitedScreens.has(network.id)}>
            <NetworkDashboard network={network} lang={lang} />
          </ScreenPane>
        ))}
      </main>
      <ProjectBadge data={data} lang={lang} />
    </div>
  );
}

function ScreenPane({ active, mounted, children }: { active: boolean; mounted: boolean; children: ReactNode }) {
  if (!mounted) return null;
  return <div className={`screen-cache-pane ${active ? "active" : ""}`} aria-hidden={!active}>{children}</div>;
}

function ProjectBadge({ data, lang }: { data: DashboardData; lang: Lang }) {
  return (
    <aside className="project-badge" aria-label={localize(data.project.name, lang)}>
      <div>
        <span>{localize(data.project.subtitle, lang)}</span>
        <strong>{t(lang, "شبكات مرافق مدينة العبور الجديدة", "New Obour utility networks")}</strong>
      </div>
      <img src={`${import.meta.env.BASE_URL}company-logo.avif`} alt="Company logo" />
    </aside>
  );
}
