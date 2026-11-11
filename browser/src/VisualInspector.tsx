import { useEffect, useState } from "react";
import type {
  Command,
  DocumentResult,
  Scene,
  SceneObject,
  Route,
} from "./model";
import {
  objectProperties,
  assignSprite,
  updateMoveAction,
  moveActions,
  type MoveAction,
} from "./visualAuthoring";
export type Edit = (
  build: (scene: Scene, document: DocumentResult) => Command[],
  after?: () => void,
) => void;
export function NumberField({
  label,
  value,
  change,
  min = -32768,
  max = 32767,
}: {
  label: string;
  value: number;
  change: (n: number) => void;
  min?: number;
  max?: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  return (
    <label>
      {label}
      <input
        type="number"
        value={draft}
        min={min}
        max={max}
        step={1}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const n = Number(draft);
          if (draft.trim() && Number.isInteger(n) && n >= min && n <= max) {
            if (n !== value) change(n);
          } else setDraft(String(value));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}
export function ObjectInspector({
  doc,
  object,
  edit,
}: {
  doc: DocumentResult;
  object: SceneObject;
  edit: Edit;
}) {
  const [name, setName] = useState(object.display_name ?? object.object_id);
  useEffect(() => setName(object.display_name ?? object.object_id), [object]);
  const frames = doc.document.compiled_asset_frames ?? [];
  const change = (p: Record<string, unknown>) =>
    edit((s) => [objectProperties(s, object.object_id, p)]);
  return (
    <>
      <h2>Object</h2>
      <label>
        Name
        <input
          value={name}
          maxLength={96}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name.trim() && name !== object.display_name)
              edit((s) => [
                {
                  kind: "object.rename",
                  scene_id: s.scene_id,
                  object_id: object.object_id,
                  display_name: name.trim(),
                },
              ]);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
      <label>
        Sprite
        <select
          value={
            frames.some((f) => f.frame_id === object.defaults.visual_ref)
              ? object.defaults.visual_ref
              : ""
          }
          onChange={(e) => {
            const id = e.target.value;
            edit((s, d) => {
              const f = d.document.compiled_asset_frames?.find(
                (f) => f.frame_id === id,
              );
              if (!f) throw Error("Sprite no longer exists.");
              return assignSprite(s, object.object_id, f);
            });
          }}
        >
          <option disabled value="">
            Choose sprite…
          </option>
          {frames.map((f) => (
            <option key={f.frame_id} value={f.frame_id}>
              {doc.document.assets?.find((a) => a.asset_id === f.asset_id)
                ?.display_name ?? f.frame_id}
            </option>
          ))}
        </select>
      </label>
      <div className="field-pair">
        <NumberField
          label="X · from left"
          value={object.defaults.x}
          change={(x) => change({ x })}
        />
        <NumberField
          label="Y · from top"
          value={object.defaults.y}
          change={(y) => change({ y })}
        />
      </div>
      <label className="check-field">
        <input
          type="checkbox"
          checked={object.defaults.visible}
          onChange={(e) => change({ visible: e.target.checked })}
        />
        Visible
      </label>
      <p className="muted">
        Scene placement is the starting appearance. Movement actions change it
        during play.
      </p>
    </>
  );
}
export function ActionInspector({
  scene,
  route,
  nodeId,
  index,
  edit,
}: {
  scene: Scene;
  route: Route;
  nodeId: string;
  index: number;
  edit: Edit;
}) {
  const found = moveActions(route).find(
    (a) => a.nodeId === nodeId && a.index === index,
  );
  if (!found) return <p>This action no longer exists.</p>;
  const action = found.action as MoveAction;
  if (!["object.move_by", "object.set_position"].includes(action.kind))
    return (
      <p>This action is preserved. Its editor is not part of this slice.</p>
    );
  const update = (patch: Partial<MoveAction>) =>
    edit((s) => {
      const latest = moveActions(
        s.machine_logic.routes.find((r) => r.route_id === route.route_id)!,
      ).find((a) => a.nodeId === nodeId && a.index === index)!
        .action as MoveAction;
      return updateMoveAction(s, route.route_id, nodeId, index, {
        ...latest,
        ...patch,
      });
    });
  const object = scene.objects.find((o) => o.object_id === action.object_ref);
  const owner = scene.machine_logic.machines.find(
    (m) => m.machine_id === route.machine_ref,
  );
  return (
    <>
      <h2>Transition action</h2>
      <label>
        Action
        <select
          value={action.kind}
          onChange={(e) =>
            edit((s) =>
              updateMoveAction(
                s,
                route.route_id,
                nodeId,
                index,
                e.target.value === "object.move_by"
                  ? {
                      kind: "object.move_by",
                      object_ref: action.object_ref,
                      dx: 0,
                      dy: 0,
                    }
                  : {
                      kind: "object.set_position",
                      object_ref: action.object_ref,
                      x: 0,
                      y: 0,
                    },
              ),
            )
          }
        >
          <option value="object.move_by">Move object</option>
          <option value="object.set_position">Set object position</option>
        </select>
      </label>
      <label>
        Object
        <select
          value={object?.object_id ?? ""}
          onChange={(e) => update({ object_ref: e.target.value })}
        >
          <option disabled value="">
            Choose object…
          </option>
          {scene.objects.map((o) => (
            <option key={o.object_id} value={o.object_id}>
              {o.display_name ?? o.object_id}
            </option>
          ))}
        </select>
      </label>
      {action.kind === "object.move_by" ? (
        <div className="field-pair">
          <NumberField
            label="Right · pixels"
            value={action.dx ?? 0}
            change={(dx) => update({ dx })}
          />
          <NumberField
            label="Up · pixels"
            value={action.dy ?? 0}
            change={(dy) => update({ dy })}
          />
        </div>
      ) : (
        <div className="field-pair">
          <NumberField
            label="X · from left"
            value={action.x ?? 0}
            change={(x) => update({ x })}
          />
          <NumberField
            label="Y · from top"
            value={action.y ?? 0}
            change={(y) => update({ y })}
          />
        </div>
      )}
      <p className="muted">
        {action.kind === "object.move_by"
          ? "Negative amounts move left or down."
          : "Absolute coordinates start at the top-left corner."}
      </p>
      {object ? (
        <p>
          {owner?.display_name} controls{" "}
          {object.display_name ?? object.object_id}’s position through this
          action.
        </p>
      ) : (
        <p>
          Choose an object to complete this action. It can be saved unfinished.
        </p>
      )}
    </>
  );
}
