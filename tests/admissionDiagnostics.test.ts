import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdmissionPanel } from "../src/AdmissionPanel.js";
import { currentAdmission, reportMatchesProject, type AdmissionSnapshot } from "../src/admissionDiagnostics.js";
import { serviceClient, ServiceRequestError, unwrapServiceResult, type ServiceResult } from "../src/serviceClient.js";
import type { ProjectLoadResult, ServiceHello } from "../src/types.js";

const project = { project_revision: 3, summary: { target_profile: "hw", package_id: "pet" } } as ProjectLoadResult;
const service = { target_profiles: { available: [{ profile_id: "hw", profile_hash: "hash", profile_version: 4 }] } } as ServiceHello;
const report = { target_profile: { profile_id: "hw", profile_hash: "hash", profile_version: 4 },
  package: { package_id: "pet", source_manifest_checksum: "source", content_parameter_checksum: "params" },
  budgets: { waiting_visual_sequences: { status: "passed_conservative", scope: "per_scene", scene_analyses: {
    pet: { status: "passed_conservative", analysis_strategy: "per_object_animation_envelope", profiles_evaluated: 0,
      animation_profile_count_upper_bound: 1000, live_only_profiles: 1, static_appearance_combinations: false,
      working_set: { status: "passed_conservative", arena_bytes: 65536, text_bank_count: 2, graphics_capacity_bytes: 43986 },
      choices: [{ choice_id: "live", mode: "live_only", status: "passed_conservative", resources: { chunks: {
        used: 20, limit: 18, unit: "chunks", measurement: "upper_bound", scope: "combined_visual_program", status: "not_applicable_live_only",
      } } }] },
    secondary: { status: "blocked", analysis_strategy: "individual_animation_profiles" },
  } } } };
const snapshot: AdmissionSnapshot = { revision: 3, project, service, generation: 2, report };
assert(reportMatchesProject(report, project, service));
assert.equal(currentAdmission(snapshot, project, service, 2), snapshot);
assert.equal(currentAdmission(snapshot, { ...project, project_revision: 4 }, service, 2), null);
assert.equal(currentAdmission(snapshot, { ...project }, service, 2), null, "Reload of same revision invalidates the old source report");
assert.equal(currentAdmission(snapshot, project, { ...service }, 2), null, "Rediscovery invalidates old profile reports");
assert.equal(currentAdmission(snapshot, project, service, 3), null);
assert(!reportMatchesProject({ ...report, target_profile: { ...report.target_profile, profile_hash: "changed" } }, project, service));
assert(!reportMatchesProject({ ...report, package: { ...report.package, source_manifest_checksum: null } }, project, service));
const markup = renderToStaticMarkup(createElement(AdmissionPanel, { snapshot }));
assert.match(markup, /per_object_animation_envelope/); assert.match(markup, /Scene secondary: blocked/);
assert.match(markup, /not_applicable_live_only/); assert.match(markup, /upper_bound/);
assert.match(markup, /text bank count/); assert.match(markup, /Source and artifact identity/);
assert.match(renderToStaticMarkup(createElement(AdmissionPanel, { snapshot: null })), /Not analysed/);
const details = { project_revision: 3, compatibility_report: report, issues: [{ code: "BUDGET" }] };
const failure: ServiceResult = { ok: false, error: { code: "PACKAGE_NOT_READY", message: "Budget", details } };
assert.throws(() => unwrapServiceResult(failure), error => error instanceof ServiceRequestError && error.code === "PACKAGE_NOT_READY" && error.details === details);
assert.equal(unwrapServiceResult({ ok: true, result: 7 }), 7);
const transport = { serviceRequest: async <T,>(_operation: string, _params: Record<string, unknown>) => 0 as T, serviceRequestResult: async () => failure };
const client = serviceClient(transport)!;
assert.equal(serviceClient(transport), client, "Stable bridge identity avoids repeated effects");
void assert.rejects(client.serviceRequest("project.build_package", {}), error => error instanceof ServiceRequestError && error.details === details);
console.log("Admission diagnostics: provenance, stale rejection, backend statuses and structured errors passed");
