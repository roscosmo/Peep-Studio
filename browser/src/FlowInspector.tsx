import { useState } from "react";
import type { Command, DocumentResult, Scene } from "./model";
import { connectRoute, disconnectRoute, routeDestination } from "./model";
import {
  addCondition,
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
  busy: boolean;
  edit: (
    build: (s: Scene, d: DocumentResult) => Command[],
    after?: () => void,
  ) => void;
};
export function FlowInspector({ document, scene, alias, busy, edit }: Props) {
  const [newVariable, setNewVariable] = useState(false);
  const def = definitionFor(document, scene, alias);
  const instances = uses(scene, alias),
    use = instances[0];
  const args = use?.call.arguments as
    | { value?: { variable_ref: string }; limit?: number }
    | undefined;
  const variables = (document.document.project.package_variables ?? []).filter(
    (v) => v.value_type === "int32",
  );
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
  return (
    <section className="flow-inspector">
      <h2>Flowchart</h2>
      <label>
        Definition
        <select
          disabled={busy}
          value={def?.flowchart_id ?? ""}
          onChange={(e) =>
            edit((s, d) => chooseDefinition(d, s, alias, e.target.value))
          }
        >
          {!def && <option value="">Choose definition</option>}
          {(document.document.project.flowchart_definitions ?? []).map((f) => (
            <option
              key={f.flowchart_id}
              value={f.flowchart_id}
              disabled={!editableFlow(f)}
            >
              {f.display_name}
            </option>
          ))}
        </select>
      </label>
      <p>
        Existing definitions share their checks. Connections and values belong
        to this placement.
      </p>
      <button
        disabled={busy}
        onClick={() => edit((s, d) => createCheckPreset(d, s, alias))}
      >
        Use preset: Variable check
      </button>
      <small>
        Creates a new editable copy with Pass and Blocked outputs. Keeps the
        current Pass connection.
      </small>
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
          <small>
            {count > 1
              ? `Shared by ${count} placements. Editing this definition changes all of them.`
              : "Project definition · independently reusable"}
          </small>
          {!allowed ? (
            <p>
              This definition has more complex logic. It is preserved; this
              first editor supports a single variable check.
            </p>
          ) : check ? (
            <>
              <h3>Condition</h3>
              <label>
                Comparison (shared)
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
                      return [{ kind: "project.flowchart.set", definition }];
                    })
                  }
                >
                  {Object.entries(operators).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {use ? (
                <>
                  <label>
                    Variable for this placement
                    <select
                      value={args?.value?.variable_ref ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        edit((s) =>
                          setArguments(s, alias, {
                            value: {
                              variable_scope: "package",
                              variable_ref: e.target.value,
                            },
                          }),
                        )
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
                  <button
                    onClick={() => setNewVariable(!newVariable)}
                    disabled={busy}
                  >
                    New variable
                  </button>
                  {newVariable && (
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
                  <label>
                    Compare with
                    <input
                      key={alias + ":" + args?.limit}
                      type="number"
                      step="1"
                      min="-2147483648"
                      max="2147483647"
                      defaultValue={args?.limit ?? 0}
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
                    />
                  </label>
                  {variable && (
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
                      <p>
                        This project variable keeps its value across Scene
                        changes. Run starts it at this value.
                      </p>
                    </details>
                  )}
                </>
              ) : (
                <p>
                  Connect a trigger to the flowchart input to choose a variable
                  and comparison value for that use.
                </p>
              )}
              <p>
                <strong>Pass</strong> runs the connected actions.{" "}
                <strong>Blocked</strong> stops this response without changing
                State.
              </p>
            </>
          ) : (
            <>
              <p>
                Blank flowchart: one input, one output. Add a condition here or
                with the Condition tool.
              </p>
              <button
                disabled={busy}
                onClick={() =>
                  edit((_s, d) => addCondition(d, def.flowchart_id))
                }
              >
                Add condition
              </button>
            </>
          )}
          <h3>Connection</h3>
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
              <button
                disabled={busy}
                onClick={() =>
                  edit((s) => removeFlowFromRoute(s, use.route.route_id, alias))
                }
              >
                Remove from transition
              </button>
              <small>
                Restores the original transition with its actions. The flowchart
                remains on the canvas.
              </small>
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
        </>
      )}
    </section>
  );
}
