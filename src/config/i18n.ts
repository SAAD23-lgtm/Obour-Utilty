import type { Lang } from "../types/dashboard";

/**
 * Central translation helper.
 * The project is Arabic-first, but every UI component calls this helper so the English mode is consistent.
 */
export function t(lang: Lang, ar: string, en: string) {
  return lang === "ar" ? ar : en;
}

/** Network names used by data, navigation, map legends, and dashboard headings. */
export const networkNameMap: Record<string, string> = {
  "الكهرباء": "Electricity",
  "المياه": "Water",
  "الصرف": "Sewer",
  "الري": "Irrigation",
  "الغاز": "Gas",
  "الاتصالات": "Telecom",
  "شبكة الكهرباء": "Electricity Network",
  "شبكة المياه": "Water Network",
  "شبكة الصرف": "Sewer Network",
  "شبكة الري": "Irrigation Network",
  "شبكة الغاز": "Gas Network",
  "شبكة الاتصالات": "Telecom Network",
  "قطاعات المدينة": "Roads & Sectors"
};

/** Layer labels that appear in filters, map legend, cards, and popups. */
export const layerNameMap: Record<string, string> = {
  "مرافق الكهرباء": "Electricity Assets",
  "كابلات الكهرباء": "Electricity Cables",
  "منشآت الكهرباء": "Electricity Facilities",
  "صنابير الحريق": "Fire Hydrants",
  "محابس المياه": "Water Valves",
  "غرف المياه": "Water Chambers",
  "توصيلات منزلية": "House Connections",
  "خطوط المياه": "Water Lines",
  "مطابق الصرف الصحي": "Sewer Manholes",
  "بلاعات المطر": "Storm Drains",
  "غرف الصرف": "Sewer Chambers",
  "خطوط الصرف": "Sewer Lines",
  "محابس/طلمبات الري": "Irrigation Valves / Pumps",
  "خطوط الري": "Irrigation Lines",
  "غرف الري": "Irrigation Chambers",
  "عناصر الغاز": "Gas Assets",
  "منشآت الغاز": "Gas Facilities",
  "خطوط الغاز": "Gas Lines",
  "مرافق الاتصالات": "Telecom Assets",
  "منشآت الاتصالات": "Telecom Facilities",
  "خطوط الاتصالات": "Telecom Lines",
  "محاور الطرق": "Road Corridors",
  "القطاعات": "Sectors"
};

/** Common static text used across components. */
export const uiTextMap: Record<string, string> = {
  "لوحة شبكات مرافق مدينة العبور الجديدة": "New Obour City Utility Networks Dashboard",
  "مشروع التحول الرقمي لشبكات المرافق": "Utility Networks Digital Transformation Project",
  "مدينة العبور الجديدة": "New Obour City",
  "هيئة المجتمعات العمرانية الجديدة × Geoinformatics for Information Systems": "New Urban Communities Authority × Geoinformatics for Information Systems",
  "لوحة تنفيذية": "Executive",
  "جميع الشبكات": "All Networks",
  "متابعة التنفيذ": "Execution Progress",
  "قطاعات المدينة": "City Sectors",
  "فلاتر تشغيلية": "Operational Filters",
  "بحث بأي كود / قطاع / شركة": "Search by code / sector / contractor",
  "كل الشبكات": "All networks",
  "كل الطبقات": "All layers",
  "كل الأكواد": "All codes",
  "كل القطاعات": "All sectors",
  "كل الأنواع": "All types",
  "كل الشركات": "All contractors",
  "كل الأشكال": "All geometries",
  "إعادة": "Reset",
  "تصدير": "Export",
  "لوحة GIS تنفيذية": "Executive GIS Dashboard",
  "نتائج الفلترة": "Filtered results",
  "العناصر": "Assets",
  "الأطوال": "Length",
  "المساحة": "Area",
  "القطاعات": "Sectors",
  "الشركات": "Contractors",
  "الطبقات": "Layers",
  "نقاط": "Points",
  "خطوط": "Lines",
  "مضلعات": "Polygons",
  "تفاصيل العنصر": "Feature details",
  "سجلات الخريطة": "Map records",
  "كروت": "Cards",
  "جدول": "Table",
  "عرض": "Showing",
  "من": "of",
  "لا توجد سجلات مطابقة للفلاتر الحالية": "No records match the current filters",
  "بدون تصنيف": "Unclassified",
  "الخريطة": "Map",
  "عنصر ظاهر": "visible assets",
  "حسب الطبقة": "By layer",
  "حسب الشبكة": "By network",
  "حسب النوع": "By type",
  "حسب الحالة": "By status",
  "حسب الشكل": "By geometry",
  "حسب الشركة": "By contractor",
  "داكن": "Dark",
  "فاتح": "Light",
  "طرق": "Streets",
  "صور": "Imagery"
};

/**
 * Localizes text coming from static UI text or data labels.
 * Unknown data values stay unchanged because many values are field codes or contractor names.
 */
export function localize(value: string, lang: Lang) {
  if (lang === "ar") return value;
  return uiTextMap[value] || networkNameMap[value] || layerNameMap[value] || value;
}

/** Property labels shown in popups, tables, and the feature inspector. */
export function propertyLabel(key: string, lang: Lang) {
  const labels: Record<string, { ar: string; en: string }> = {
    __assetName: { ar: "الأصل", en: "Asset" },
    __layerName: { ar: "الطبقة", en: "Layer" },
    __typeValue: { ar: "النوع / الحالة", en: "Type / status" },
    __length_m: { ar: "الطول بالمتر", en: "Length (m)" },
    __area_m2: { ar: "المساحة م²", en: "Area m²" },
    sectors: { ar: "القطاع", en: "Sector" },
    Implementing: { ar: "الشركة المنفذة", en: "Contractor" },
    Statuse_Sector: { ar: "حالة القطاع", en: "Sector status" },
    Status: { ar: "الحالة", en: "Status" },
    status: { ar: "الحالة", en: "Status" },
    diameter: { ar: "القطر", en: "Diameter" },
    Depth: { ar: "العمق", en: "Depth" },
    Room_Id: { ar: "كود الغرفة", en: "Room ID" },
    Meter_Id: { ar: "كود المحبس", en: "Valve ID" },
    Station_Id: { ar: "كود المحطة", en: "Station ID" },
    Code: { ar: "الكود", en: "Code" },
    ID: { ar: "ID", en: "ID" },
    OBJECTID: { ar: "OBJECTID", en: "OBJECTID" },
    Shape_Length: { ar: "طول الشكل", en: "Shape length" },
    Shape_Area: { ar: "مساحة الشكل", en: "Shape area" }
  };
  const label = labels[key];
  return label ? (lang === "ar" ? label.ar : label.en) : localize(key.replaceAll("_", " "), lang);
}
