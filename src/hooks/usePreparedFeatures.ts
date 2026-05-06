import { useMemo } from "react";
import type { FeatureCollection } from "geojson";
import type { LayerWithNetwork } from "../types/dashboard";

type PreparedFeatures = {
  allFeatures: FeatureCollection["features"];
  featuresByLayer: Record<string, FeatureCollection["features"]>;
};

const preparedFeaturesCache = new Map<string, PreparedFeatures>();

/** Prepares flattened feature lists and per-layer buckets once per loaded layer set. */
export function usePreparedFeatures(layers: LayerWithNetwork[], collections: Record<string, FeatureCollection>) {
  const layerKey = layers.map((layer) => layer.id).join("|");
  const collectionKey = layers.map((layer) => `${layer.id}:${collections[layer.id]?.features?.length || 0}`).join("|");

  return useMemo(() => {
    const cacheKey = `${layerKey}::${collectionKey}`;
    const cached = preparedFeaturesCache.get(cacheKey);
    if (cached) return cached;

    const featuresByLayer: Record<string, FeatureCollection["features"]> = {};
    const allFeatures: FeatureCollection["features"] = [];

    layers.forEach((layer) => {
      const features = collections[layer.id]?.features || [];
      featuresByLayer[layer.id] = features;
      allFeatures.push(...features);
    });

    const prepared = { allFeatures, featuresByLayer };
    preparedFeaturesCache.set(cacheKey, prepared);
    return prepared;
  }, [collections, layerKey, collectionKey]);
}
