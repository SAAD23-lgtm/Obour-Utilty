import { useEffect, useState } from "react";
import type { DashboardData } from "../types";

const DATA_URL = `${import.meta.env.BASE_URL}data/app-data.json`;

/** Loads the dashboard index file once and exposes loading/error state to App. */
export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(DATA_URL)
      .then((response) => {
        if (!response.ok) throw new Error("Cannot load dashboard data file");
        return response.json();
      })
      .then((json: DashboardData) => setData(json))
      .catch((err) => setError(err.message || "Cannot load dashboard data"));
  }, []);

  return { data, error };
}
