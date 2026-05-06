import type { Feature } from "geojson";
import type { LucideIcon } from "lucide-react";
import type { DashboardLayer } from "../types";

/** Supported UI languages. Arabic remains the default business language. */
export type Lang = "ar" | "en";

/** Main application screens shown in the header navigation. */
export type ScreenKind = "executive" | "overview" | "progress" | "roads" | string;

/** Supported map symbology modes. */
export type SymbologyMode = "layer" | "network" | "type" | "status" | "geometry" | "contractor";

/** Geometry filter used by map, browser, and KPI calculations. */
export type GeometryFilter = "all" | "point" | "line" | "polygon";

/** Basemap IDs available in the map toolbar. */
export type BaseMapId = "dark" | "light" | "streets" | "voyager" | "topo" | "satellite";

/** Feature browser display mode. */
export type FeatureViewMode = "cards" | "table";

/** A layer decorated with parent network metadata for map rendering and filtering. */
export type LayerWithNetwork = DashboardLayer & {
  networkId?: string;
  networkName?: string;
  networkShortName?: string;
  networkColor?: string;
};

/** Filter state shared by all dashboards. */
export type Filters = {
  query: string;
  featureCode: string;
  networkId: string;
  layerId: string;
  sector: string;
  typeValue: string;
  implementer: string;
  geometry: GeometryFilter;
  symbology: SymbologyMode;
};

/** A reusable numeric indicator card. */
export type MetricCard = {
  title: string;
  value: number;
  unit?: string;
  icon: LucideIcon;
  fraction?: number;
  hint?: string;
  accent?: string;
};

/** A compact clickable row used for layer/network drill-down. */
export type SummaryRow = {
  id: string;
  title: string;
  value: string;
  secondary?: string;
  accent?: string;
};

/** The result of summarizing the currently visible feature collection. */
export type FeatureSummary = {
  count: number;
  pointCount: number;
  lineCount: number;
  polygonCount: number;
  lengthKm: number;
  areaHa: number;
  sectorCount: number;
  implementerCount: number;
  layerCount: number;
  typeCount: number;
};

/** Utility item used by custom network-specific dashboards. */
export type DetailBlock = {
  title: string;
  description: string;
  icon: LucideIcon;
  value: number;
  unit?: string;
  accent?: string;
};

/** Tab identifiers used by the interactive network detail workbench. */
export type NetworkDetailTab = "summary" | "layers" | "assets" | "stakeholders" | "measures";

/** Aggregated statistic used by detailed network cards, charts, and lists. */
export type DetailStat = {
  id: string;
  name: string;
  count: number;
  value: number;
  lengthKm: number;
  areaHa: number;
  color?: string;
  layerId?: string;
  geometry?: GeometryFilter;
};

/** Searchable/selectable item used inside interactive detail lists. */
export type InteractiveListItem = {
  id: string;
  name: string;
  count: number;
  value?: number;
  subtitle?: string;
  feature?: Feature;
  color?: string;
};

/** Shared map props consumed by map-related components. */
export type MapFeatureSelection = Record<string, unknown> | null;

/** A small wrapper for feature rows used by the browser and inspector. */
export type FeatureRecord = {
  feature: Feature;
  props: Record<string, unknown>;
};
