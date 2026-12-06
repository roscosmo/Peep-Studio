import {DirectionField} from './DirectionField';
import {InspectorIdentity} from './InspectorIdentity';
import {FlowNodeProperties} from "./FlowNodeProperties";
import {FlowTransitionProperties} from './FlowTransitionProperties';
import {PropertyCheckFields} from "./PropertyCheckFields";
import {isPropertyFlow} from "./flowAuthoring";
import {behaviors,behaviorSelection} from "./behaviorAuthoring";
import {updateFlowDefinition,removePlacement} from "./flowAuthoring";
import type {FlowCheckDraft} from "./layout";
import {blockedDestination,connectBlockedOutput} from "./flowAuthoring";
import {setObjectCollision} from "./mapObjects";
import {bindCheckVariable} from "./variableTypeChange";
import {collisionOccupancyCount,bindGridCheck,gridEntities,gridDestinations,gridObjectLabel} from "./gridAuthoring";
import { useState, type ReactNode } from "react";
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
  ownership?:ReactNode;
  removeFlow?:()=>void;
  nodeId?:string;
  edgeId?:string;
  removeTransition?:()=>void;
  gridDraft?: FlowCheckDraft;
  configureGrid?: (draft:FlowCheckDraft)=>void;
  busy: boolean;
  edit: (
    build: (s: Scene, d: DocumentResult) => Command[],
    after?: () => void,
  ) => void;
};
export function FlowInspector({ document, scene, alias, ownership, removeFlow, busy, edit,gridDraft,configureGrid,nodeId,edgeId,removeTransition }: Props) {
  const [newVariable, setNewVariable] = useState(false);
  const [showUnused,setShowUnused]=useState(false);
  const def = definitionFor(document, scene, alias);
  const embedded = !!def && [scene.machine_logic, ...behaviors(scene).behaviors.map(b=>b.machine_logic)].some(g=>g.flowcharts?.some(f=>f.flowchart_id===def.flowchart_id));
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
  const selectedCondition=def?.nodes.find(n=>n.node_id===nodeId);
  if(def&&edgeId)return <fieldset className="flow-properties-fields" disabled={busy}><FlowTransitionProperties change={value=>edit(s=>updateFlowDefinition(s,alias,value))} definition={def} scene={scene} edgeId={edgeId} remove={removeTransition}/></fieldset>;
  if(def&&(!nodeId||!def.parameters.length||selectedCondition?.kind!=="decision"||!JSON.stringify(selectedCondition.condition).includes('"parameter_ref"')))return <fieldset className="flow-properties-fields" disabled={busy}><FlowNodeProperties connected={instances.length>0} ownership={ownership} definition={def} nodeId={nodeId} scene={scene} document={document} edit={edit} remove={removeFlow??(()=>edit(s=>removePlacement(s,alias)))} change={value=>edit(s=>updateFlowDefinition(s,alias,value))}/></fieldset>;
  const sourcePicker = (
    <details className="flow-secondary" open={!check}>
      <summary>Flowchart source &amp; presets</summary>
      <label>
        Use existing flowchart
        <select
          disabled={busy}
          value={embedded ? "__current" : def?.flowchart_id ?? ""}
          onChange={(e) =>
            edit((s, d) => chooseDefinition(d, s, alias, e.target.value))
          }
        >
          {!def && <option value="">Choose definition</option>}
          {embedded && <option value="__current" disabled>{def?.display_name} — current</option>}
          {(document.document.project.flowchart_definitions ?? []).filter(f=>showUnused||(!embedded&&f.flowchart_id===def?.flowchart_id)||document.document.scenes.some(s=>s.machine_logic.flowchart_links?.some(l=>l.definition_ref===f.flowchart_id))).map((f,index) => (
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
      {(!use||behaviorSelection(scene,use.route.route_id))&&<button disabled={busy} onClick={()=>edit((s,d)=>createCheckPreset(d,s,alias,"property"))}>Copy preset: Object property</button>}
    </details>
  );
  return (
    <section className="flow-inspector">
      {!def&&<InspectorIdentity icon="flow" kind="Flow"/>}
      {!def && sourcePicker}
      {def && (
        <>
          <InspectorIdentity icon="flow" kind="Flow"><input aria-label="Flow name"
              key={def.flowchart_id + def.display_name}
              defaultValue={def.display_name}
              maxLength={96}
              onBlur={(e) => {
                const name = e.target.value.trim();
                if (name && name !== def.display_name)
                  edit((s, d) => updateFlowDefinition(s, alias, {...definitionFor(d,s,alias)!, display_name:name}));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            /></InspectorIdentity>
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
          ) : isPropertyFlow(def) ? <PropertyCheckFields document={document} scene={scene} alias={alias} edit={edit}/> : isGridFlow(def) ? (<GridCheckFields scene={scene} alias={alias} busy={busy} edit={edit} gridDraft={gridDraft} configureGrid={configureGrid}/>) : check ? (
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
                  <div>
                    <InspectorIdentity icon="comparison" kind="Comparison">
                      <select aria-label="Comparison"
                        value={String((check.condition as any).operator)}
                        disabled={busy}
                        onChange={(e) =>
                          edit((_s, d) => {
                            const definition = structuredClone(
                              definitionFor(d,_s,alias)!,
                            );
                            (
                              definition.nodes.find(
                                (n) => n.node_id === definition.root,
                              )!.condition as Record<string, unknown>
                            ).operator = e.target.value;
                            return updateFlowDefinition(_s,alias,definition);
                          })
                        }
                      >
                        {Object.entries(operators).filter(([id])=>!booleanCheck||id==='eq'||id==='ne').map(([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </InspectorIdentity>
                    <InspectorIdentity icon="value" kind="Value">
                      {booleanCheck?<select aria-label="Value" disabled={busy} value={String(args?.limit??false)} onChange={e=>edit(s=>setArguments(s,alias,{limit:e.target.value==='true'}))}><option value="false">False</option><option value="true">True</option></select>:<input aria-label="Value"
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
                    </InspectorIdentity>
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
                            definitionFor(d,_s,alias)!,
                          );
                          (
                            definition.nodes.find(
                              (n) => n.node_id === definition.root,
                            )!.condition as Record<string, unknown>
                          ).operator = e.target.value;
                          return updateFlowDefinition(_s,alias,definition);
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
  return <><InspectorIdentity icon="check_cell" kind="Cell clear"/><>
    <InspectorIdentity icon="object" kind="Object"><select aria-label="Object" disabled={busy} value={entityId??""} onChange={e=>change(e.target.value)}><option value="" disabled>Choose object…</option>{objects.map(o=><option key={o.entity_id} value={o.entity_id}>{gridObjectLabel(scene,o)}</option>)}</select></InspectorIdentity>
    {object&&occupancy!==1&&<div className="issue-inline" role="status">
      <p>{object.display_name}{occupancy===0?" isn’t configured for collision checks.":" has duplicate collision settings."}</p>
      <button disabled={busy} onClick={()=>edit(s=>[setObjectCollision(s,object.entity_id,true)])}>{occupancy===0?"Enable collision occupancy":"Repair collision occupancy"}</button>
    </div>}
    {!objects.length&&<p>Set an object's position to Map grid in its inspector.</p>}
    <DirectionField label="Adjacent cell" value={direction} disabled={busy} change={value=>change(undefined,value)}/>
    <label className="check-field condition-checkbox"><input type="checkbox" disabled={busy} checked={includeObjects} onChange={e=>change(undefined,undefined,e.target.checked)}/>Include objects as obstacles</label><p className="field-note">Terrain is always checked. Enable this to also treat occupied object cells as blocked.</p>
  </></>;
}
