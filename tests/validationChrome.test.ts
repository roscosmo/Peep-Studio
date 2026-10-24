import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const app = readFileSync(path.resolve("src/App.tsx"), "utf8");
const styles = readFileSync(path.resolve("src/styles.css"), "utf8");
assert(!app.includes('className="host-preview-notice"'), "export diagnostics must not add a workspace row");
assert(!styles.includes("host-preview-notice"), "no reserved warning row at desktop or narrow widths");
const start = app.indexOf('<button className="topbar-button primary"');
const header = app.slice(start, app.indexOf("</header>", start));
assert(header.includes('aria-label="Project validation: device export blocked"'));
assert(header.includes("selectProjectRoot()"), "compact warning opens existing detailed validation");
assert(header.includes("issue.code") && header.includes("issue.message"), "hover retains export issue details");
console.log("Validation chrome: compact accessible header entry, detailed validation link, no reserved canvas row (source checks)");
