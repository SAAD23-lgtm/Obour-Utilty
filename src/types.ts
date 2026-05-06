export type TopItem = {
  name: string;
  count?: number;
  value?: number;
  unit?: string;
};

export type DashboardLayer = {
  id: string;
  source: string;
  sourceLayer: string;
  name: string;
  assetName: string;
  metric: string;
  typeField?: string;
  file: string;
  featureCount: number;
  geometryKind: "point" | "line" | "polygon" | "mixed";
  totalLengthM: number;
  totalLengthKm: number;
  totalAreaM2: number;
  totalAreaHa: number;
  columns: string[];
  topTypes: TopItem[];
  topSectors: TopItem[];
  topImplementers: TopItem[];
  statusBreakdown: TopItem[];
};

export type Totals = {
  features: number;
  lengthM: number;
  lengthKm: number;
  areaM2: number;
  areaHa: number;
  pointFeatures: number;
  lineFeatures: number;
  polygonFeatures: number;
  sectorsCount: number;
  implementersCount: number;
  topSectors: TopItem[];
  topImplementers: TopItem[];
};

export type NetworkConfig = {
  id: string;
  name: string;
  shortName: string;
  color: string;
  gradient: string;
  icon: string;
  description: string;
  layers: DashboardLayer[];
  totals: Totals;
};

export type RoadsConfig = NetworkConfig & {
  progress: {
    roadTotalKm: number;
    roadCount: number;
    sectorCount: number;
    roadsByStatusKm: TopItem[];
    sectorsByStatus: TopItem[];
    roadTypeBreakdown: TopItem[];
    neighborhoods: TopItem[];
    sectors: TopItem[];
  };
};

export type DashboardData = {
  generatedAt: string;
  project: {
    name: string;
    subtitle: string;
    city: string;
    organization: string;
    direction: string;
  };
  networks: NetworkConfig[];
  roads: RoadsConfig;
  global: {
    networkCount: number;
    totalFeatures: number;
    totalLengthKm: number;
    totalAreaHa: number;
    totalRoadKm: number;
    totalSectors: number;
    totalRoads: number;
  };
};
