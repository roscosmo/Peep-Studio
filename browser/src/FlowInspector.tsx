import type {FlowCheckDraft} from "./layout";
import {blockedDestination,connectBlockedOutput} from "./flowAuthoring";
import {setObjectCollision} from "./mapObjects";
import {bindCheckVariable} from "./variableTypeChange";
import {collisionOccupancyCount,bindGridCheck,gridEntities,gridDestinations,gridObjectLabel} from "./gridAuthoring";
import { useState } from "react";
import type { Command, DocumentResult, Scene } from "./model";
import { connectRoute, disconnectRoute, routeDestination } from "./model";
import {
  addCondition,
  isGridFlow,
  attachFlow,
  chooseDefinition,
  createCheckPreset,
  createVariable,
  definitionFor,
  editableFlow,
  operators,
  removeFlowFromRoute,
  setArguments,
  uses,
} from "./flowAuthoring";
import { triggerLabel } from "./authoringFeedback";

type Props = {
  document: DocumentResult;
  scene: Scene;
  alias: string;
  gridDraft?: FlowCheckDraft;
  configureGrid?: (draft:FlowCheckDraft)=>void;
  busy: boolean;
  edit: (
    build: (s: Scene, d: DocumentResult) => Command[],
    after?: () => void,
  ) => void;
};
export function FlowInspector({ document, scene, alias, busy, edit,gridDraft,configureGrid }: Props) {
  const [newVariable, setNewVariable] = useState(false);
  const [showUnused,setShowUnused]=useState(false);
  const def = definitionFor(document, scene, alias);
  const instances = uses(scene, alias),
    use = instances[0];
  const args = use?.call.arguments as
    | { value?: { variable_ref: string }; limit?: number | boolean }
    | undefined;
  const variables = document.document.project.package_variables ?? [];
  const booleanCheck=def?.parameters.find(p=>p.parameter_id==='value')?.value_type==='bool';
  const check = def?.nodes.find(
    (n) => n.node_id === def.root && n.kind === "decision",
  );
  const variable = variables.find(
    (v) => v.variable_id === args?.value?.variable_ref,
  );
  const count = document.document.scenes.reduce(
    (n, s) =>
      n +
      (s.machine_logic.flowchart_links ?? []).filter(
        (l) => l.definition_ref === def?.flowchart_id,
      ).length,
    0,
  );
  const allowed = editableFlow(def);
  const sourcePicker = (
    <details className="flow-secondary" open={!check}>
      <summary>Flowchart source &amp; presets</summary>
      <label>
        Use existing flowchart
        <select
          disabled={busy}
          value={def?.flowchart_id ?? ""}
          onChange={(e) =>
            edit((s, d) => chooseDefinition(d, s, alias, e.target.value))
          }
        >
          {!def && <option value="">Choose definition</option>}
          {(document.document.project.flowchart_definitions ?? []).filter(f=>showUnused||f.flowchart_id===def?.flowchart_id||document.document.scenes.some(s=>s.machine_logic.flowchart_links?.some(l=>l.definition_ref===f.flowchart_id))).map((f,index) => (
            <option
              key={f.flowchart_id}
              value={f.flowchart_id}
              disabled={!editableFlow(f)}
            >
              {f.display_name}{(() => {const refs=document.document.scenes.flatMap(s=>(s.machine_logic.flowchart_links??[]).filter(l=>l.definition_ref===f.flowchart_id).map(()=>s.display_name??s.scene_id));return refs.length?` — ${[...new Set(refs)].join(", ")}`:` — unused ${index+1}`;})()}
            </option>
          ))}
        </select>
      </label>

      <label className="check-field"><input type="checkbox" checked={showUnused} onChange={e=>setShowUnused(e.target.checked)}/>Show unused definitions</label>
      <button
        disabled={busy}
        onClick={() => edit((s, d) => createCheckPreset(d, s, alias))}
      >
        Copy preset: Variable check
      </button>
      <button disabled={busy} onClick={()=>edit((s,d)=>createCheckPreset(d,s,alias,"grid"))}>Copy preset: Cell clear</button>
    </details>
  );
  return (
    <section className="flow-inspector">
      <h2>Flowchart</h2>
      {!def && sourcePicker}
      {def && (
        <>
          <label>
            Flowchart name
            <input
              key={def.flowchart_id + def.display_name}
              defaultValue={def.display_name}
              maxLength={96}
              onBlur={(e) => {
                const name = e.target.value.trim();
                if (name && name !== def.display_name)
                  edit((_s, d) => [
                    {
                      kind: "project.flowchart.set",
                      definition: {
                        ...d.document.project.flowchart_definitions!.find(
                          (f) => f.flowchart_id === def.flowchart_id,
                        )!,
                        display_name: name,
                      },
                    },
                  ]);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </label>
          {count > 1 && (
            <p className="flow-shared-note">
              Shared by {count} placements. Changing the comparison changes them
              all.
            </p>
          )}
          {!allowed ? (
            <p>
              This definition has more complex logic. It is preserved; this
              first editor supports a single variable check.
            </p>
          ) : isGridFlow(def) ? (<GridCheckFields scene={scene} alias={alias} busy={busy} edit={edit} gridDraft={gridDraft} configureGrid={configureGrid}/>) : check ? (
            <>
              <h3>If</h3>
              {use ? (
                <>
                  <label>
                    Variable
                    <select
                      value={args?.value?.variable_ref ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        edit((s,d) => bindCheckVariable(d,s,alias,e.target.value))
                      }
                    >
                      <option value="" disabled>
                        Choose variable…
                      </option>
                      {variables.map((v) => (
                        <option key={v.variable_id} value={v.variable_id}>
                          {v.variable_id}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flow-comparison">
                    <label>
                      Comparison
                      <select
                        value={String((check.condition as any).operator)}
                        disabled={busy}
                        onChange={(e) =>
                          edit((_s, d) => {
                            const definition = structuredClone(
                              d.document.project.flowchart_definitions!.find(
                                (f) => f.flowchart_id === def.flowchart_id,
                              )!,
                            );
                            (
                              definition.nodes.find(
                                (n) => n.node_id === definition.root,
                              )!.condition as Record<string, unknown>
                            ).operator = e.target.value;
                            return [
                              { kind: "project.flowchart.set", definition },
                            ];
                          })
                        }
                      >
                        {Object.entries(operators).filter(([id])=>!booleanCheck||id==='eq'||id==='ne').map(([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Compare with
                      {booleanCheck?<select disabled={busy} value={String(args?.limit??false)} onChange={e=>edit(s=>setArguments(s,alias,{limit:e.target.value==='true'}))}><option value="false">False</option><option value="true">True</option></select>:<input
                        key={alias + ":" + args?.limit}
                        type="number"
                        step="1"
                        min="-2147483648"
                        max="2147483647"
                        defaultValue={Number(args?.limit ?? 0)}
                        onBlur={(e) => {
                          if (
                            e.target.checkValidity() &&
                            e.target.value !== "" &&
                            Number(e.target.value) !== args?.limit
                          )
                            edit((s) =>
                              setArguments(s, alias, {
                                limit: Number(e.target.value),
                              }),
                            );
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                      />}
                    </label>
                  </div>
                  {!booleanCheck&&<button
                    onClick={() => setNewVariable(!newVariable)}
                    disabled={busy}
                  >
                    New variable
                  </button>}
                  {newVariable && !booleanCheck && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const data = new FormData(e.currentTarget);
                        edit(
                          (s, d) => {
                            const made = createVariable(
                              d,
                              String(data.get("name")),
                              Number(data.get("initial")),
                            );
                            return [
                              ...made.commands,
                              ...setArguments(s, alias, {
                                value: {
                                  variable_scope: "package",
                                  variable_ref: made.id,
                                },
                              }),
                            ];
                          },
                          () => setNewVariable(false),
                        );
                      }}
                    >
                      <label>
                        Name
                        <input
                          name="name"
                          required
                          maxLength={64}
                          placeholder="steps"
                        />
                      </label>
                      <label>
                        Initial value
                        <input
                          name="initial"
                          type="number"
                          step="1"
                          min="-2147483648"
                          max="2147483647"
                          defaultValue="0"
                          required
                        />
                      </label>
                      <button type="submit" disabled={busy}>
                        Create variable and use it
                      </button>
                    </form>
                  )}
                  {variable && variable.value_type==='int32' && (
                    <details>
                      <summary>
                        {variable.variable_id} · initial value{" "}
                        {String(variable.initial)}
                      </summary>
                      <label>
                        Initial value at Run
                        <input
                          key={variable.variable_id + ":" + variable.initial}
                          type="number"
                          step="1"
                          min={variable.minimum}
                          max={variable.maximum}
                          defaultValue={Number(variable.initial)}
                          onBlur={(e) => {
                            if (
                              e.target.checkValidity() &&
                              e.target.value !== "" &&
                              Number(e.target.value) !== variable.initial
                            )
                              edit((_s, d) => [
                                {
                                  kind: "package_variable.update",
                                  variable: {
                                    ...d.document.project.package_variables!.find(
                                      (v) =>
                                        v.variable_id === variable.variable_id,
                                    )!,
                                    initial: Number(e.target.value),
                                  },
                                },
                              ]);
                          }}
                        />
                      </label>
                    </details>
                  )}
                </>
              ) : (
                <>
                  <label>
                    Comparison
                    <select
                      value={String((check.condition as any).operator)}
                      disabled={busy}
                      onChange={(e) =>
                        edit((_s, d) => {
                          const definition = structuredClone(
                            d.document.project.flowchart_definitions!.find(
                              (f) => f.flowchart_id === def.flowchart_id,
                            )!,
                          );
                          (
                            definition.nodes.find(
                              (n) => n.node_id === definition.root,
                            )!.condition as Record<string, unknown>
                          ).operator = e.target.value;
                          return [
                            { kind: "project.flowchart.set", definition },
                          ];
                        })
                      }
                    >
                      {Object.entries(operators).filter(([id])=>!booleanCheck||id==='eq'||id==='ne').map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p>Input not connected.</p>
                </>
              )}
            </>
          ) : (
            <>
              <p>No condition yet.</p>
              <button
                disabled={busy}
                onClick={() =>
                  edit((_s, d) => addCondition(d, def.flowchart_id))
                }
              >
                Add condition
              </button>
              <button disabled={busy} onClick={()=>edit((_s,d)=>addCondition(d,def.flowchart_id,"grid"))}>Add collision check</button>
            </>
          )}
          {sourcePicker}
          <details className="flow-secondary" open={!use}>
            <summary>Connections</summary>
            {use ? (
              <>
                <p>
                  {triggerLabel(scene, use.route)} → {def.display_name}
                </p>
                <label>
                  {check ? "Pass destination" : "Output destination"}
                  <select
                    disabled={busy}
                    value={
                      routeDestination(use.route) === undefined
                        ? "unconnected"
                        : (routeDestination(use.route) ?? "stay")
                    }
                    onChange={(e) =>
                      edit((s) => [
                        e.target.value === "unconnected"
                          ? disconnectRoute(s, use.route.route_id)
                          : connectRoute(
                              s,
                              use.route.route_id,
                              e.target.value === "stay" ? null : e.target.value,
                            ),
                      ])
                    }
                  >
                    <option value="unconnected">Not connected</option>
                    <option value="stay">Stay in current State</option>
                    {scene.machine_logic.machines
                      .find((m) => m.machine_id === use.route.machine_ref)
                      ?.states.map((id) => (
                        <option key={id} value={id}>
                          {scene.states.find((s) => s.state_id === id)
                            ?.display_name ?? id}
                        </option>
                      ))}
                  </select>
                </label>
                {check && <label>Blocked destination
                  <select disabled={busy} value={blockedDestination(use.route,alias)??""}
                    onChange={e=>{const target=e.target.value;edit(s=>connectBlockedOutput(s,alias,target||undefined));}}>
                    <option value="">Stop response</option>
                    {scene.machine_logic.machines.find(m=>m.machine_id===use.route.machine_ref)?.states.map(id=>
                      <option key={id} value={id}>{scene.states.find(s=>s.state_id===id)?.display_name??id}</option>)}
                  </select>
                </label>}
                <button
                  disabled={busy}
                  onClick={() =>
                    edit((s) =>
                      removeFlowFromRoute(s, use.route.route_id, alias),
                    )
                  }
                >
                  Remove from transition
                </button>
              </>
            ) : (
              <label>
                Insert before this response’s actions
                <select
                  value=""
                  disabled={busy || !allowed}
                  onChange={(e) =>
                    edit((s, d) =>
                      attachFlow(
                        s,
                        alias,
                        definitionFor(d, s, alias)!,
                        e.target.value,
                        gridDraft,
                      ),
                    )
                  }
                >
                  <option value="">Choose a trigger…</option>
                  {scene.machine_logic.routes.map((r) => (
                    <option key={r.route_id} value={r.route_id}>
                      {
                        scene.machine_logic.machines.find(
                          (m) => m.machine_id === r.machine_ref,
                        )?.display_name
                      }{" "}
                      /{" "}
                      {r.from_states
                        .map(
                          (id) =>
                            scene.states.find((s) => s.state_id === id)
                              ?.display_name,
                        )
                        .join(", ")}{" "}
                      / {triggerLabel(scene, r)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </details>
        </>
      )}
    </section>
  );
}

function GridCheckFields({scene,alias,busy,edit,gridDraft,configureGrid}:Pick<Props,"scene"|"alias"|"busy"|"edit"|"gridDraft"|"configureGrid">){
  const use=uses(scene,alias)[0];
  const id=(use?.call.arguments as {cell?:string})?.cell;
  const destination=gridDestinations(scene).find(d=>d.destination_id===id);
  const direction=destination?.cell.direction??gridDraft?.direction??"right";
  const entityId=destination?.entity_ref??gridDraft?.entityId;
  const includeObjects=destination?.include_actors??gridDraft?.includeObjects??true;
  const objects=gridEntities(scene);
  const object=objects.find(o=>o.entity_id===entityId);
  const occupancy=object?collisionOccupancyCount(scene,object.entity_id):1;
  const change=(entity=entityId,dir=direction,include=includeObjects)=>{
    if(configureGrid)configureGrid({entityId:entity,direction:dir,includeObjects:include});
    else if(entity&&use)edit(s=>bindGridCheck(s,alias,entity,dir,include));
  };
  return <><h3>Cell clear</h3><>
    <label>Object<select disabled={busy} value={entityId??""} onChange={e=>change(e.target.value)}><option value="" disabled>Choose object…</option>{objects.map(o=><option key={o.entity_id} value={o.entity_id}>{gridObjectLabel(scene,o)}</option>)}</select></label>
    {object&&occupancy!==1&&<div className="issue-inline" role="status">
      <p>{object.display_name}{occupancy===0?" isn’t configured for collision checks.":" has duplicate collision settings."}</p>
      <button disabled={busy} onClick={()=>edit(s=>[setObjectCollision(s,object.entity_id,true)])}>{occupancy===0?"Enable collision occupancy":"Repair collision occupancy"}</button>
    </div>}
    {!objects.length&&<p>Set an object's position to Map grid in its inspector.</p>}
    <label>Adjacent cell<select disabled={busy} value={direction} onChange={e=>change(undefined,e.target.value)}>{["left","right","up","down"].map(d=><option key={d} value={d}>{d[0].toUpperCase()+d.slice(1)}</option>)}</select></label>
    <label className="check-field"><input type="checkbox" disabled={busy} checked={includeObjects} onChange={e=>change(undefined,undefined,e.target.checked)}/>Check other objects</label>
  </></>;
}
