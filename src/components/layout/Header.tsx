import { Gauge, Languages, LayoutDashboard, Route, Sparkles, Zap, Droplets, Waves, Sprout, Flame, RadioTower, Layers3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DashboardData } from "../../types";
import type { Lang, ScreenKind } from "../../types/dashboard";
import { localize, t } from "../../config/i18n";

const iconMap: Record<string, LucideIcon> = { Zap, Droplets, Waves, Sprout, Flame, RadioTower };

/** Top application header. It owns navigation and language switching only. */
export function Header({ data, activeScreen, setActiveScreen, lang, setLang }: { data: DashboardData; activeScreen: ScreenKind; setActiveScreen: (screen: ScreenKind) => void; lang: Lang; setLang: (lang: Lang) => void }) {
  const nav = [
    { id: "executive", label: t(lang, "لوحة تنفيذية", "Executive"), icon: Sparkles },
    { id: "overview", label: t(lang, "جميع الشبكات", "All Networks"), icon: LayoutDashboard },
    { id: "progress", label: t(lang, "متابعة التنفيذ", "Progress"), icon: Gauge },
    { id: "roads", label: t(lang, "قطاعات المدينة", "Roads & Sectors"), icon: Route },
    ...data.networks.map((network) => ({ id: network.id, label: localize(network.shortName, lang), icon: iconMap[network.icon] || Layers3 }))
  ];

  return (
    <header className="app-header">
      <div className="nuca-brand" aria-label={t(lang, "هيئة المجتمعات العمرانية الجديدة", "New Urban Communities Authority")}>
        <img src={`${import.meta.env.BASE_URL}nuca-logo.svg`} alt={t(lang, "شعار هيئة المجتمعات العمرانية الجديدة", "New Urban Communities Authority logo")} />
        <div>
          <span>{t(lang, "هيئة المجتمعات العمرانية الجديدة", "New Urban Communities Authority")}</span>
          <strong>{t(lang, "مدينة العبور الجديدة", "New Obour City")}</strong>
        </div>
      </div>
      <div className="title-block"><h1>{localize(data.project.name, lang)}</h1><p>{localize(data.project.organization, lang)}</p></div>
      <div className="header-tools">
        <button className="translate-button" type="button" onClick={() => setLang(lang === "ar" ? "en" : "ar")} aria-label={t(lang, "ترجمة الواجهة", "Translate interface")}>
          <Languages size={15} />
          <span>{lang === "ar" ? "EN" : "AR"}</span>
        </button>
      </div>
      <nav className="nav-tabs">{nav.map((item) => { const Icon = item.icon; return <button key={item.id} className={activeScreen === item.id ? "active" : ""} onClick={() => setActiveScreen(item.id)}><Icon size={14} /><span>{item.label}</span></button>; })}</nav>
    </header>
  );
}
