import { memo } from "react";
import type { RoadsConfig } from "../types";
import type { Lang } from "../types/dashboard";
import { NetworkDashboard } from "./NetworkDashboard";

/** Roads and sectors dashboard uses the generic network shell for road geometry layers. */
export const RoadsDashboard = memo(function RoadsDashboard({ roads, lang }: { roads: RoadsConfig; lang: Lang }) {
  return <NetworkDashboard network={roads} lang={lang} />;
});
