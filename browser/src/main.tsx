import {StudioTooltips} from './StudioTooltips';
import {StudioNumberScrub} from './StudioNumberScrub';
import {StudioErrorBoundary} from './StudioErrorBoundary';
import { createRoot } from "react-dom/client";
import "@xyflow/react/dist/style.css";
import App from "./App";
import "./styles.css";
createRoot(document.getElementById("root")!).render(<StudioErrorBoundary><App /><StudioTooltips/><StudioNumberScrub/></StudioErrorBoundary>);
