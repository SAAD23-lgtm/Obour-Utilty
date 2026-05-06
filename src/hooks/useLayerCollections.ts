import { useEffect, useState } from "react";
import type { FeatureCollection } from "geojson";
import type { LayerWithNetwork } from "../types/dashboard";

const geoCache = new Map<string, Promise<FeatureCollection>>();
const resolvedGeoCache = new Map<string, FeatureCollection>();
const collectionSetCache = new Map<string, Record<string, FeatureCollection>>();

/** Loads a single GeoJSON layer and caches the request globally. */
function loadLayer(file: string) {
  const url = `${import.meta.env.BASE_URL}${file}`;
  if (!geoCache.has(url)) {
    geoCache.set(url, fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Cannot load layer: ${file}`);
      return response.json();
    }).then((collection: FeatureCollection) => {
      resolvedGeoCache.set(url, collection);
      return collection;
    }));
  }
  return geoCache.get(url)!;
}

/** Warms the global GeoJSON cache so first dashboard switches do not wait on fetches. */
export function prefetchLayerCollections(files: string[]) {
  Array.from(new Set(files)).forEach((file) => {
    void loadLayer(file).catch(() => {
      // useLayerCollections will surface load errors when a dashboard actually needs the layer.
    });
  });
}

/** Loads all requested map layers and returns a dictionary keyed by layer id. */
export function useLayerCollections(layers: LayerWithNetwork[]) {
  const key = layers.map((layer) => layer.id).join("|");
  const [collections, setCollections] = useState<Record<string, FeatureCollection>>(() => getCachedLayerSet(layers, key));
  const [loading, setLoading] = useState(() => !hasCompleteLayerSet(layers, key));

  useEffect(() => {
    let cancelled = false;

    const cachedSet = getCachedLayerSet(layers, key);
    if (Object.keys(cachedSet).length) {
      setCollections((current) => current === cachedSet ? current : cachedSet);
    }

    if (hasCompleteLayerSet(layers, key)) {
      setLoading(false);
      return () => { cancelled = true; };
    }

    setLoading(true);
    Promise.all(layers.map(async (layer) => [layer.id, await loadLayer(layer.file)] as const))
      .then((entries) => {
        if (cancelled) return;
        const completeSet = Object.fromEntries(entries);
        collectionSetCache.set(key, completeSet);
        setCollections(completeSet);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [key]);

  return { collections, loading };
}

function getCachedLayerSet(layers: LayerWithNetwork[], key: string) {
  const completeSet = collectionSetCache.get(key);
  if (completeSet) return completeSet;

  const entries = layers.flatMap((layer) => {
    const collection = resolvedGeoCache.get(`${import.meta.env.BASE_URL}${layer.file}`);
    return collection ? ([[layer.id, collection] as const]) : [];
  });
  if (entries.length === layers.length) {
    const cached = Object.fromEntries(entries);
    collectionSetCache.set(key, cached);
    return cached;
  }
  return Object.fromEntries(entries);
}

function hasCompleteLayerSet(layers: LayerWithNetwork[], key: string) {
  if (collectionSetCache.has(key)) return true;
  return layers.every((layer) => resolvedGeoCache.has(`${import.meta.env.BASE_URL}${layer.file}`));
}
