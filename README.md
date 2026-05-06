# New Obour City Utility Networks Dashboard — Modular React + TypeScript

This version restructures the dashboard into a professional component-based architecture. The goal is to make the code easy to maintain, expand, and hand over to a technical team.

## Run the project

```bash
npm install
npm run dev
```

## Build check

```bash
npm run build
```

The build was tested successfully.

## Source structure

```text
src/
  App.tsx                         # Root router: language + screen selection only
  main.tsx                        # React entry point
  types.ts                        # Raw generated data model types
  types/dashboard.ts              # UI-specific types: filters, language, metrics, map state
  config/
    i18n.ts                       # Arabic/English localization and property labels
    networkDashboards.ts          # Unique dashboard configuration for each network
  hooks/
    useDashboardData.ts           # Loads app-data.json
    useLayerCollections.ts        # Loads GeoJSON layers with request caching
    useDashboardFilters.ts        # Creates and resets shared filter state
  lib/
    featureUtils.ts               # Feature extraction, filtering, summaries, colors
    geoUtils.ts                   # Bounds, centers, feature identity helpers
    format.ts                     # Number formatting and safe HTML escaping
    exportCsv.ts                  # CSV export for visible/filtered features
  components/
    layout/
      Header.tsx                  # Navigation + language switch
      DashboardFrame.tsx          # Shared dashboard shell layout
    common/
      Panel.tsx                   # Standard panel wrapper
      KpiCard.tsx                 # Numeric KPI card
      SummaryGrid.tsx             # Detailed indicators + drill-down rows
      Charts.tsx                  # Bar, donut, and ranked charts
      Controls.tsx                # Network/layer/status selectors
      Inspector.tsx               # Selected feature attributes
      FeatureBrowser.tsx          # Cards/table record browser
    filters/
      FilterToolbar.tsx           # Smart cascading filters
    map/
      UtilityMap.tsx              # Leaflet map, basemaps, focus, popup, highlighting
      MapLegend.tsx               # Symbology-aware legend
      popupHtml.ts                # Professional Leaflet popup HTML
  dashboards/
    ExecutiveDashboard.tsx        # Decision-maker dashboard
    OverviewDashboard.tsx         # Aggregated all-networks dashboard
    NetworkDashboard.tsx          # Network-specific dashboard renderer
    ProgressDashboard.tsx         # Execution progress dashboard wrapper
    RoadsDashboard.tsx            # Roads/sectors dashboard wrapper
```

## What changed in this version

- The old monolithic `App.tsx` was split into maintainable components.
- Every major file includes English comments explaining its role.
- Each utility network has a different dashboard personality through `config/networkDashboards.ts`.
- The water dashboard highlights water lines, chambers, valves, fire hydrants, and house connections.
- The electricity dashboard highlights cables, electrical assets, and electrical facilities.
- Sewer, irrigation, gas, and telecom each have their own detail rules and KPI blocks.
- Popups, filters, map, records, and indicators are now isolated components.
- The map and dashboard data loading logic are separated into hooks.

## Where to customize each network dashboard

Open:

```text
src/config/networkDashboards.ts
```

For each network ID such as `electricity`, `water`, `sewer`, `irrigation`, `gas`, or `telecom`, you can change:

- dashboard title and subtitle
- map symbology default
- primary and secondary chart behavior
- special KPI blocks
- layer matching rules

This makes future changes safer because you do not need to modify the core dashboard renderer.
