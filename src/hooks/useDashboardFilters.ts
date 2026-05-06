import { useState } from "react";
import type { Filters, SymbologyMode } from "../types/dashboard";

/** Creates a standard filter object with a configurable default network and symbology. */
export function createDefaultFilters(networkId = "all", symbology: SymbologyMode = "network"): Filters {
  return { query: "", featureCode: "all", networkId, layerId: "all", sector: "all", typeValue: "all", implementer: "all", geometry: "all", symbology };
}

/** Encapsulates filter state so dashboards stay focused on layout and analytics. */
export function useDashboardFilters(networkId = "all", symbology: SymbologyMode = "network") {
  const [filters, setFilters] = useState<Filters>(() => createDefaultFilters(networkId, symbology));
  const reset = () => setFilters(createDefaultFilters(networkId, symbology));
  return { filters, setFilters, reset };
}
