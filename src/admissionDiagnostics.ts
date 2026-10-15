import type { ProjectLoadResult, ServiceHello } from "./types";

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export type AdmissionSnapshot = {
  revision: number; generation: number; project: ProjectLoadResult; service: ServiceHello;
  report: Record<string, unknown>; issues?: unknown;
};
export function reportMatchesProject(report: Record<string, unknown>, project: ProjectLoadResult, service: ServiceHello): boolean {
  const target = record(report.target_profile), pkg = record(report.package);
  const advertised = service.target_profiles?.available.find(p => p.profile_id === project.summary.target_profile);
  return target.profile_id === project.summary.target_profile && !!advertised?.profile_hash
    && target.profile_hash === advertised.profile_hash && target.profile_version === advertised.profile_version
    && pkg.package_id === project.summary.package_id
    && typeof pkg.source_manifest_checksum === "string" && pkg.source_manifest_checksum.length > 0
    && typeof pkg.content_parameter_checksum === "string" && pkg.content_parameter_checksum.length > 0;
}
export function currentAdmission(snapshot: AdmissionSnapshot | null, project: ProjectLoadResult | null, service: ServiceHello | null, generation: number): AdmissionSnapshot | null {
  return snapshot && project && service && snapshot.project === project && snapshot.service === service
    && snapshot.revision === project.project_revision && snapshot.generation === generation
    && reportMatchesProject(snapshot.report, project, service) ? snapshot : null;
}
