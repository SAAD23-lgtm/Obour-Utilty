import type { Feature } from "geojson";
import type { LayerWithNetwork, Lang } from "../../types/dashboard";
import { escapeHtml, formatSmart, toNumber } from "../../lib/format";
import { getFeatureCode, getFeatureLabel, getFeatureProps, getImplementerValue, getSectorValue, getStatusValue, geometryKindFromFeature, visiblePropertyKeys } from "../../lib/featureUtils";
import { localize, propertyLabel, t } from "../../config/i18n";

/** Builds a rich Leaflet popup as safe HTML because Leaflet popups are not React-rendered. */
export function buildPopupHtml(feature: Feature, layer: LayerWithNetwork | undefined, lang: Lang) {
  const props = getFeatureProps(feature);
  const title = getFeatureLabel(props);
  const code = getFeatureCode(props);
  const sector = getSectorValue(props);
  const implementer = getImplementerValue(props);
  const status = getStatusValue(props);
  const lengthM = toNumber(props.__length_m ?? props.SHAPE_Length ?? props.Length);
  const areaM2 = toNumber(props.__area_m2 ?? props.SHAPE_Area);
  const rows = visiblePropertyKeys(props, 9).map((key) => `<div class="popup-row"><span>${escapeHtml(propertyLabel(key, lang))}</span><b>${escapeHtml(localize(String(props[key] ?? ""), lang))}</b></div>`).join("");

  return `<div class="smart-popup${lang === "en" ? " lang-en" : ""}" dir="${lang === "ar" ? "rtl" : "ltr"}">
    <div class="popup-topline"><span>${escapeHtml(localize(layer?.networkShortName || String(props.__networkName || "شبكات المدينة"), lang))}</span>${status ? `<i>${escapeHtml(localize(status, lang))}</i>` : ""}</div>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(localize(String(props.__assetName || layer?.assetName || "GIS Feature"), lang))}</p>
    <div class="popup-meta popup-meta-primary">
      ${code ? `<div><span>${t(lang, "الكود", "Code")}</span><b>${escapeHtml(code)}</b></div>` : ""}
      ${sector ? `<div><span>${t(lang, "القطاع", "Sector")}</span><b>${escapeHtml(localize(sector, lang))}</b></div>` : ""}
      ${implementer ? `<div><span>${t(lang, "المنفذ", "Contractor")}</span><b>${escapeHtml(localize(implementer, lang))}</b></div>` : ""}
      <div><span>${t(lang, "الشكل", "Geometry")}</span><b>${escapeHtml(localize(geometryKindFromFeature(feature), lang))}</b></div>
      ${lengthM > 0 ? `<div><span>${t(lang, "الطول", "Length")}</span><b>${formatSmart(lengthM / 1000)} ${t(lang, "كم", "km")}</b></div>` : ""}
      ${areaM2 > 0 ? `<div><span>${t(lang, "المساحة", "Area")}</span><b>${formatSmart(areaM2 / 10000)} ${t(lang, "هـ", "ha")}</b></div>` : ""}
    </div>
    <div class="popup-grid">${rows}</div>
  </div>`;
}
