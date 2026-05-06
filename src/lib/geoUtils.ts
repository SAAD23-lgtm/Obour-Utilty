import L from "leaflet";
import type { Feature } from "geojson";

/** Recursively extracts all coordinate pairs from any GeoJSON geometry. */
export function coordsToLatLngs(coords: unknown, output: L.LatLngExpression[] = []) {
  if (!Array.isArray(coords)) return output;
  if (typeof coords[0] === "number" && typeof coords[1] === "number") {
    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) output.push([lat, lng]);
    return output;
  }
  coords.forEach((item) => coordsToLatLngs(item, output));
  return output;
}

/** Calculates an approximate center for point, line, or polygon features. */
export function featureCenter(feature: Feature) {
  const points = coordsToLatLngs((feature.geometry as any)?.coordinates);
  if (!points.length) return null;
  const bounds = L.latLngBounds(points);
  return bounds.isValid() ? bounds.getCenter() : null;
}

/** Builds a Leaflet bounds object for the visible feature set. */
export function featureBounds(features: Feature[]) {
  const bounds = L.latLngBounds([] as L.LatLngExpression[]);
  let added = 0;
  features.slice(0, 8000).forEach((feature) => coordsToLatLngs((feature.geometry as any)?.coordinates).forEach((point) => { bounds.extend(point); added += 1; }));
  return added && bounds.isValid() ? bounds : null;
}

/** Creates a stable feature key for selected/highlighted states. */
export function featureIdentity(props: Record<string, unknown> | null | undefined) {
  if (!props) return "";
  return String(props.GlobalID || props.OBJECTID || props.ID || props.Code || props.Room_Id || props.Meter_Id || props.__featureIndex || "");
}
