import { Building2, Cable, Crosshair, Database, Gauge, Layers3, Route, Shapes } from "lucide-react";
import type { Feature } from "geojson";
import type { FeatureSummary, Lang, MetricCard } from "../types/dashboard";
import { t } from "../config/i18n";
import { getFeatureProps, getFeatureSymbologyValue } from "./featureUtils";

type OperationalIndicatorOptions = {
  accent?: string;
  visibleLayerCount?: number;
  networkCount?: number;
  maxCards?: number;
};

type AssetRule = {
  titleAr: string;
  titleEn: string;
  needles: string[];
  icon: MetricCard["icon"];
  hintAr: string;
  hintEn: string;
};

const assetRules: AssetRule[] = [
  {
    titleAr: "الأكشاك",
    titleEn: "Kiosks",
    needles: ["كشك", "kiosk"],
    icon: Building2,
    hintAr: "نقاط توزيع وخدمة تحتاج متابعة تشغيلية مباشرة.",
    hintEn: "Distribution/service points that need direct operational follow-up."
  },
  {
    titleAr: "البيلرات",
    titleEn: "Pillars",
    needles: ["بيلر", "بيلرات", "pillar"],
    icon: Cable,
    hintAr: "نقاط تجميع أو توزيع فرعية على مسار الخدمة.",
    hintEn: "Secondary collection or distribution points along the service route."
  },
  {
    titleAr: "الكبائن",
    titleEn: "Cabinets",
    needles: ["كابينة", "كبينة", "cabinet", "box", "بوكس"],
    icon: Building2,
    hintAr: "مواقع تحكم وتجميع مؤثرة على استمرارية الخدمة.",
    hintEn: "Control and aggregation locations affecting service continuity."
  },
  {
    titleAr: "الغرف/البيرات",
    titleEn: "Chambers",
    needles: ["غرفة", "غرف", "بير", "بئر", "بيارة", "بيارات", "room", "chamber", "manhole"],
    icon: Shapes,
    hintAr: "مداخل صيانة وفحص ميداني وليست مجرد نقاط على الخريطة.",
    hintEn: "Field inspection and maintenance access points, not just map points."
  }
];

export function buildOperationalIndicators(features: Feature[], summary: FeatureSummary, lang: Lang, options: OperationalIndicatorOptions = {}): MetricCard[] {
  const accent = options.accent;
  const operationalPointCount = countFeatures(features, (feature) => {
    const props = getFeatureProps(feature);
    return String(feature.geometry?.type || "").includes("Point") && !assetText(props).includes("sector");
  });
  const densityPerKm = summary.lengthKm > 0 ? operationalPointCount / summary.lengthKm : 0;
  const maxCards = options.maxCards ?? Number.POSITIVE_INFINITY;

  const assetCards = assetRules
    .map((rule) => ({
      title: t(lang, rule.titleAr, rule.titleEn),
      value: countByAssetText(features, rule.needles),
      icon: rule.icon,
      accent,
      hint: t(lang, rule.hintAr, rule.hintEn)
    }))
    .filter((card) => card.value > 0);

  const fallbackAssets = assetCards.length ? [] : topAssetClasses(features, accent, lang);

  const coreCards: MetricCard[] = [
    {
      title: t(lang, "إجمالي العناصر", "Total items"),
      value: summary.count,
      icon: Database,
      accent,
      hint: t(lang, "عدد كل العناصر الظاهرة بعد تطبيق الفلاتر الحالية.", "Number of all items visible after the current filters.")
    },
    {
      title: t(lang, "امتداد الشبكة", "Network extent"),
      value: summary.lengthKm,
      unit: t(lang, "كم", "km"),
      icon: Route,
      fraction: 2,
      accent,
      hint: t(lang, "طول الخطوط الذي يحدد عبء التشغيل والصيانة.", "Line length that drives operation and maintenance workload.")
    },
    {
      title: t(lang, "كثافة نقاط الخدمة", "Service-point density"),
      value: densityPerKm,
      unit: t(lang, "نقطة/كم", "points/km"),
      icon: Gauge,
      fraction: 1,
      accent,
      hint: t(lang, "مؤشر ضغط الصيانة: عدد نقاط الفحص والخدمة لكل كيلومتر.", "Maintenance pressure: inspection and service points per kilometer.")
    },
    {
      title: t(lang, "عدد القطاعات", "Sector count"),
      value: summary.sectorCount,
      icon: Crosshair,
      accent,
      hint: t(lang, "عدد القطاعات الموجودة داخل نطاق الفلتر الحالي.", "Number of sectors in the current filter scope.")
    },
    {
      title: t(lang, "أنواع العناصر", "Item types"),
      value: summary.typeCount,
      icon: Layers3,
      accent,
      hint: t(lang, "عدد أنواع العناصر المختلفة الظاهرة حاليا.", "Number of different visible item types.")
    }
  ];

  return [...assetCards.slice(0, 4), ...fallbackAssets, ...coreCards].slice(0, maxCards);
}

function topAssetClasses(features: Feature[], accent: string | undefined, lang: Lang): MetricCard[] {
  const counts = new Map<string, number>();
  features.forEach((feature) => {
    const name = getFeatureSymbologyValue(getFeatureProps(feature));
    if (!name) return;
    counts.set(name, (counts.get(name) || 0) + 1);
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"))
    .slice(0, 3)
    .map(([name, value]) => ({
      title: name,
      value,
      icon: Shapes,
      accent,
      hint: t(lang, "أكبر تصنيف أصول ظاهر في النطاق الحالي.", "Largest visible asset class in the current scope.")
    }));
}

function countByAssetText(features: Feature[], needles: string[]) {
  return countFeatures(features, (feature) => includesAny(assetText(getFeatureProps(feature)), needles));
}

function countFeatures(features: Feature[], predicate: (feature: Feature) => boolean) {
  return features.reduce((count, feature) => count + (predicate(feature) ? 1 : 0), 0);
}

function assetText(props: Record<string, unknown>) {
  return [
    props.__assetName,
    props.__layerName,
    props.Layer,
    props.layer,
    props.Type,
    props.type,
    props["النوع"],
    props["نوع"],
    getFeatureSymbologyValue(props)
  ].filter(Boolean).join(" ").toLowerCase();
}

function includesAny(text: string, needles: string[]) {
  return needles.some((needle) => text.includes(needle.toLowerCase()));
}
