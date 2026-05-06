import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import App from "./App";

/** React entry point kept intentionally small. */
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
