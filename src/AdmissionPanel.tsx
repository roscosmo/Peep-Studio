import { record, type AdmissionSnapshot } from "./admissionDiagnostics";

function label(key: string) { return key.replaceAll("_", " "); }
function valueText(value: unknown) { return value === undefined || value === null ? "Not reported" : typeof value === "object" ? JSON.stringify(value) : String(value); }

function Fields({ value, omit = [] }: { value: Record<string, unknown>; omit?: string[] }) {
  return <dl className="inspector-list">{Object.entries(value).filter(([key]) => !omit.includes(key)).map(([key, item]) => <div key={key}><dt>{label(key)}</dt><dd>{valueText(item)}</dd></div>)}</dl>;
}

export function AdmissionPanel({ snapshot }: { snapshot: AdmissionSnapshot | null }) {
  if (!snapshot) return <p className="muted">Not analysed for the current revision and profile. Check resources to obtain a backend report.</p>;
  const report = snapshot.report;
  const budget = record(record(report.budgets).waiting_visual_sequences);
  const profile = snapshot.service.package_export?.machine_profile;
  return <div className="admission-diagnostics">
    <p>Revision {snapshot.revision} · {valueText(report.build_profile)} · {valueText(report.report_status)}</p>
    {profile && <p>Machine export profile: {profile.profile_id} / {profile.profile_revision}</p>}
    <p>Backend conservative bounds are not hardware qualification. Live-only resources marked not applicable are not autonomous LPBAM failures.</p>
    <Fields value={record(report.target_profile)} omit={["source_evidence_refs"]} />
    <details><summary>Source and artifact identity</summary><Fields value={record(report.package)} /><Fields value={record(report.artifacts)} /></details>
    <h4>Validation</h4>
    {Array.isArray(report.validation_results) ? report.validation_results.map((item, i) => {
      const issue = record(item);
      return <p key={i}>{valueText(issue.severity)}: {valueText(issue.user_message)}<br /><small>{valueText(issue.package_path)} · {valueText(issue.internal_detail_ref)}</small></p>;
    }) : <p>Validation not reported.</p>}
    {snapshot.issues !== undefined && <details><summary>Request issues</summary><pre>{JSON.stringify(snapshot.issues, null, 2)}</pre></details>}
    <h4>Animation and LPBAM</h4>
    <p>{valueText(budget.status ?? "Not analysed")} · scope: {valueText(budget.scope)}</p>
    {Object.entries(record(budget.scene_analyses)).map(([id, raw]) => {
      const scene = record(raw);
      return <details key={id}><summary>Scene {id}: {valueText(scene.status)}</summary>
        <Fields value={scene} omit={["choices", "working_set", "settled_analysis"]} />
        <small>Profile counts describe analysis work, not admission limits. Static alternatives do not multiply recurring animation work.</small>
        <h4>Shared working set (not package size)</h4>
        {scene.working_set ? <Fields value={record(scene.working_set)} omit={["contributors"]} /> : <p>Not analysed</p>}
        <details><summary>Working-set contributors</summary><pre>{JSON.stringify(record(scene.working_set).contributors ?? "Not reported", null, 2)}</pre></details>
        {(Array.isArray(scene.choices) ? scene.choices : []).map((rawChoice, index) => {
          const choice = record(rawChoice);
          return <details key={index}><summary>Animation profile {valueText(choice.choice_id ?? index + 1)}: {valueText(choice.status)} · {valueText(choice.mode)}</summary>
            <Fields value={choice} omit={["resources", "contributors", "animation_choices", "issues"]} />
            {Object.entries(record(choice.resources)).map(([key, resource]) => <div key={key}><strong>{label(key)}</strong><Fields value={record(resource)} /></div>)}
            <details><summary>Choices, contributors and issues</summary><pre>{JSON.stringify({ animation_choices: choice.animation_choices,
              contributors: choice.contributors, issues: choice.issues }, null, 2)}</pre></details>
          </details>;
        })}
      </details>;
    })}
    <details><summary>Complete backend report</summary><pre>{JSON.stringify(report, null, 2)}</pre></details>
  </div>;
}
