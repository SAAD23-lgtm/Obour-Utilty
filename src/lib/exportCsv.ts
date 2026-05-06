import type { Feature } from "geojson";
import { getFeatureProps, visiblePropertyKeys } from "./featureUtils";

/** Exports the currently filtered feature set as UTF-8 CSV for client review. */
export function exportFeaturesCsv(features: Feature[], fileName: string) {
  const rows = features.map((feature) => getFeatureProps(feature));
  const headers = Array.from(new Set(rows.flatMap((row) => visiblePropertyKeys(row, 30))));
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => `"${String(row[header] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(href);
}
