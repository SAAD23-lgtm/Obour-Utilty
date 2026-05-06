import { Building2, Cable, Droplets, Flame, Gauge, Home, Landmark, Layers3, RadioTower, Route, ShieldCheck, Sprout, Waves, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { NetworkConfig } from "../types";
import type { DetailBlock, Lang } from "../types/dashboard";
import { t } from "./i18n";

/** Defines the unique analytical personality of each network dashboard. */
export type NetworkDashboardConfig = {
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  icon: LucideIcon;
  primaryChart: "layers" | "types" | "contractors" | "sectors";
  secondaryChart: "layers" | "types" | "contractors" | "sectors";
  mapSymbology: "layer" | "type" | "contractor" | "geometry";
  detailRules: Array<{ labelAr: string; labelEn: string; layerIncludes: string[]; icon: LucideIcon; unitAr?: string; unitEn?: string; preferLength?: boolean }>;
};

/**
 * Network-specific layout configuration.
 * This is where each network gets a different dashboard structure instead of a generic repeated screen.
 */
export const NETWORK_DASHBOARD_CONFIG: Record<string, NetworkDashboardConfig> = {
  electricity: {
    titleAr: "تحليل شبكة الكهرباء",
    titleEn: "Electricity network analysis",
    subtitleAr: "تركيز على الكابلات والمرافق والمنشآت الكهربائية ونقاط التوزيع.",
    subtitleEn: "Focused view for cables, electrical assets, facilities, and distribution points.",
    icon: Zap,
    primaryChart: "layers",
    secondaryChart: "types",
    mapSymbology: "type",
    detailRules: [
      { labelAr: "كابلات الكهرباء", labelEn: "Electrical cables", layerIncludes: ["كابلات"], icon: Cable, unitAr: "كم", unitEn: "km", preferLength: true },
      { labelAr: "مرافق كهرباء", labelEn: "Electrical assets", layerIncludes: ["مرافق"], icon: Zap },
      { labelAr: "منشآت كهرباء", labelEn: "Electrical facilities", layerIncludes: ["منشآت"], icon: Landmark },
      { labelAr: "قطاعات مخدومة", labelEn: "Served sectors", layerIncludes: ["كهرباء"], icon: Gauge }
    ]
  },
  water: {
    titleAr: "تحليل شبكة المياه",
    titleEn: "Water network analysis",
    subtitleAr: "عرض محابس المياه والغرف والتوصيلات المنزلية وصنابير الحريق وخطوط المياه.",
    subtitleEn: "View valves, chambers, house connections, fire hydrants, and water lines.",
    icon: Droplets,
    primaryChart: "layers",
    secondaryChart: "sectors",
    mapSymbology: "type",
    detailRules: [
      { labelAr: "خطوط المياه", labelEn: "Water lines", layerIncludes: ["خطوط"], icon: Route, unitAr: "كم", unitEn: "km", preferLength: true },
      { labelAr: "محابس المياه", labelEn: "Water valves", layerIncludes: ["محابس"], icon: Droplets },
      { labelAr: "غرف المياه", labelEn: "Water chambers", layerIncludes: ["غرف"], icon: Landmark },
      { labelAr: "توصيلات منزلية", labelEn: "House connections", layerIncludes: ["توصيلات"], icon: Home },
      { labelAr: "صنابير الحريق", labelEn: "Fire hydrants", layerIncludes: ["حريق"], icon: ShieldCheck }
    ]
  },
  sewer: {
    titleAr: "تحليل شبكة الصرف",
    titleEn: "Sewer network analysis",
    subtitleAr: "متابعة خطوط الصرف والمطابق وبلاعات المطر وغرف الصرف.",
    subtitleEn: "Track sewer lines, manholes, storm drains, and sewer chambers.",
    icon: Waves,
    primaryChart: "layers",
    secondaryChart: "types",
    mapSymbology: "type",
    detailRules: [
      { labelAr: "خطوط الصرف", labelEn: "Sewer lines", layerIncludes: ["خطوط"], icon: Route, unitAr: "كم", unitEn: "km", preferLength: true },
      { labelAr: "مطابق الصرف", labelEn: "Sewer manholes", layerIncludes: ["مطابق"], icon: Waves },
      { labelAr: "بلاعات المطر", labelEn: "Storm drains", layerIncludes: ["بلاعات"], icon: Droplets },
      { labelAr: "غرف الصرف", labelEn: "Sewer chambers", layerIncludes: ["غرف"], icon: Landmark }
    ]
  },
  irrigation: {
    titleAr: "تحليل شبكة الري",
    titleEn: "Irrigation network analysis",
    subtitleAr: "عرض خطوط الري والمحابس والطلمبات والغرف المرتبطة بالشبكة.",
    subtitleEn: "View irrigation lines, valves, pumps, and network chambers.",
    icon: Sprout,
    primaryChart: "layers",
    secondaryChart: "sectors",
    mapSymbology: "type",
    detailRules: [
      { labelAr: "خطوط الري", labelEn: "Irrigation lines", layerIncludes: ["خطوط"], icon: Route, unitAr: "كم", unitEn: "km", preferLength: true },
      { labelAr: "محابس/طلمبات", labelEn: "Valves / pumps", layerIncludes: ["محابس", "طلمبات"], icon: Sprout },
      { labelAr: "غرف الري", labelEn: "Irrigation chambers", layerIncludes: ["غرف"], icon: Landmark }
    ]
  },
  gas: {
    titleAr: "تحليل شبكة الغاز",
    titleEn: "Gas network analysis",
    subtitleAr: "تحليل خطوط الغاز والمنشآت والعناصر المرتبطة بالشبكة.",
    subtitleEn: "Analyze gas lines, facilities, and related network assets.",
    icon: Flame,
    primaryChart: "layers",
    secondaryChart: "contractors",
    mapSymbology: "type",
    detailRules: [
      { labelAr: "خطوط الغاز", labelEn: "Gas lines", layerIncludes: ["خطوط"], icon: Route, unitAr: "كم", unitEn: "km", preferLength: true },
      { labelAr: "عناصر الغاز", labelEn: "Gas assets", layerIncludes: ["عناصر"], icon: Flame },
      { labelAr: "منشآت الغاز", labelEn: "Gas facilities", layerIncludes: ["منشآت"], icon: Landmark }
    ]
  },
  telecom: {
    titleAr: "تحليل شبكة الاتصالات",
    titleEn: "Telecom network analysis",
    subtitleAr: "تركيز على خطوط الاتصالات والمرافق والمنشآت ومناطق الخدمة.",
    subtitleEn: "Focused view for telecom lines, assets, facilities, and service coverage.",
    icon: RadioTower,
    primaryChart: "layers",
    secondaryChart: "types",
    mapSymbology: "type",
    detailRules: [
      { labelAr: "خطوط الاتصالات", labelEn: "Telecom lines", layerIncludes: ["خطوط"], icon: Route, unitAr: "كم", unitEn: "km", preferLength: true },
      { labelAr: "مرافق الاتصالات", labelEn: "Telecom assets", layerIncludes: ["مرافق"], icon: RadioTower },
      { labelAr: "منشآت الاتصالات", labelEn: "Telecom facilities", layerIncludes: ["منشآت"], icon: Landmark }
    ]
  }
};

/** Fallback layout for any future network that is not explicitly configured yet. */
export const DEFAULT_NETWORK_LAYOUT: NetworkDashboardConfig = {
  titleAr: "تحليل الشبكة",
  titleEn: "Network analysis",
  subtitleAr: "لوحة تفصيلية لطبقات وأصول الشبكة.",
  subtitleEn: "Detailed dashboard for network layers and assets.",
  icon: Layers3,
  primaryChart: "layers",
  secondaryChart: "types",
  mapSymbology: "type",
  detailRules: []
};

/** Creates custom KPI detail blocks for the selected network based on its layer names. */
export function buildNetworkDetailBlocks(network: NetworkConfig, lang: Lang): DetailBlock[] {
  const config = NETWORK_DASHBOARD_CONFIG[network.id] || DEFAULT_NETWORK_LAYOUT;
  return config.detailRules.map((rule) => {
    const matchingLayers = network.layers.filter((layer) => rule.layerIncludes.some((text) => layer.assetName.includes(text)));
    const value = matchingLayers.reduce((sum, layer) => sum + (rule.preferLength ? layer.totalLengthKm : layer.featureCount), 0);
    return {
      title: t(lang, rule.labelAr, rule.labelEn),
      description: t(lang, "مؤشر مخصص لهذه الشبكة بناءً على طبقاتها الفعلية.", "Network-specific indicator based on its actual layers."),
      icon: rule.icon,
      value,
      unit: rule.preferLength ? t(lang, rule.unitAr || "كم", rule.unitEn || "km") : undefined,
      accent: network.color
    };
  });
}
