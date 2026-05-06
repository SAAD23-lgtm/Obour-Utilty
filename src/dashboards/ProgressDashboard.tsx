import { memo } from "react";
import type { RoadsConfig } from "../types";
import type { Lang } from "../types/dashboard";
import { NetworkDashboard } from "./NetworkDashboard";

/** Progress dashboard currently reuses the network shell while preserving road/progress layers. */
export const ProgressDashboard = memo(function ProgressDashboard({ roads, lang }: { roads: RoadsConfig; lang: Lang }) {
  return <NetworkDashboard network={roads} lang={lang} />;
});
