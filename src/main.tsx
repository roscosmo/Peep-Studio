import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@xyflow/react/dist/style.css";
import App from "./App";
import { EmulatorPopoutApp, isEmulatorPopoutRoute } from "./EmulatorPopoutApp";
import "./styles.css";
import "./machineMap.css";
import "./eventResponse.css";
import { WorkspaceErrorBoundary } from "./WorkspaceErrorBoundary";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WorkspaceErrorBoundary>{isEmulatorPopoutRoute() ? <EmulatorPopoutApp /> : <App />}</WorkspaceErrorBoundary>
  </StrictMode>,
);
