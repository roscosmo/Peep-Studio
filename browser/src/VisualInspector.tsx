import {TextFields,InkPicker} from "./TextFields";
import {SYSTEM_FONT,type FontAsset,type BakedText,type TextSpec} from "./fontAuthoring";
import {SendValueFields} from './SendValueFields';
import {ActionValueFields} from './ActionValueFields';
import {hasTransitionFields} from './actionKinds';
import {actionCatalog} from './flowActions';
import {targetActionAllowed} from './targetCapabilities';
import {inputArguments,propertyChoices} from "./objectProperties";
import {objectName,type ObjectNameModes} from "./objectNames";
import {gameplayGroups,groupInputs,setGroup} from "./gameplayGroups";
import {SoundAudition} from "./SoundAudition";
import {facingChoices} from "./facingAuthoring";
import {DirectionOptions} from "./FacingFields";
import {checkedCells} from "./checkedCells";
import {gridEntities} from './gridAuthoring';
import {behaviors} from './behaviorAuthoring';
import {linearResponse} from "./model";
import {replacePlacement,setPlacementText} from "./placementAuthoring";
import {normalizePrimitiveBounds,shapeKindWithFill} from "../../src/placementGeometry";
import {gridDestinations,destinationLabel} from "./gridAuthoring";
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
  reorderAction,
  actionPhase,
  removeMoveAction,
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
        aria-label={label}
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
export function ObjectInspector({fonts=[],bakedText,changeText,resizeText,busy=false,
  nameModes,
  doc,
  object,
  scene,
  edit,
}: {
  fonts?:FontAsset[];bakedText?:BakedText;changeText?:(spec:TextSpec)=>void;resizeText?:(box:{width:number;height:number})=>void;busy?:boolean;
  nameModes?:ObjectNameModes;
  doc: DocumentResult;
  object: SceneObject;
  scene: Scene;
  edit: Edit;
}) {
  const resolvedName=objectName(doc,scene.scene_id,object,nameModes);
  const [name, setName] = useState(resolvedName);
  useEffect(() => setName(resolvedName), [object.object_id,resolvedName]);
  const frames = doc.document.compiled_asset_frames ?? [];
  const geometry=(changes:Partial<SceneObject>)=>edit(s=>replacePlacement(s,object.object_id,changes));
  const textChange=(changes:Partial<SceneObject>)=>edit(s=>setPlacementText(s,object.object_id,changes));
  const size=(width:number,height:number)=>{
    if((bakedText||object.kind==='text'&&typeof object.text==='string')&&resizeText){resizeText({width,height});return;}
    if(object.kind==='text'){textChange({width,height});return;}
    const b=normalizePrimitiveBounds(object.kind as Parameters<typeof normalizePrimitiveBounds>[0],{x:object.defaults.x,y:object.defaults.y,width,height});
    geometry({width:b.width,height:b.height,defaults:{...object.defaults,x:b.x,y:b.y}});
  };
  const change = (p: Record<string, unknown>) =>
    edit((s) => [objectProperties(s, object.object_id, p)]);
  return (
    <>
      <h2>{bakedText?'Text':object.kind==='sprite'?(object.animation_ref?'Animation':'Sprite'):object.kind==='text'?'Text':object.kind.includes('rect')?'Rectangle':object.kind==='line'?'Line':'Oval'}</h2>
      <label>
        Name
        <input
          value={name}
          maxLength={96}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name.trim() && name !== resolvedName)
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
      {object.kind==='sprite'&&!bakedText&&<><label>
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
              return [...assignSprite(s, object.object_id, f),...(object.animation_ref?[{kind:'object.clear_animation',scene_id:s.scene_id,object_id:object.object_id}]:[])];
            });
          }}
        >
          <option disabled value="">
            Choose sprite…
          </option>
          {frames.map((f) => (
            <option key={f.frame_id} value={f.frame_id}>
              {doc.document.assets?.find((a) => a.asset_id === f.asset_id)
                ?.frames.find((frame) => frame.frame_id === f.frame_id)?.display_name ?? f.frame_id}
            </option>
          ))}
        </select>
      </label>
      <label>Animation<select value={object.animation_ref??''} onChange={e=>{const id=e.target.value;edit((s,d)=>{if(!id)return[{kind:'object.clear_animation',scene_id:s.scene_id,object_id:object.object_id}];const clip=d.document.animations?.find(a=>a.animation_id===id),frame=d.document.compiled_asset_frames?.find(f=>f.frame_id===clip?.frame_refs[0]);if(!frame)throw Error('Animation frame is missing.');return [...assignSprite(s,object.object_id,frame),{kind:'object.bind_animation',scene_id:s.scene_id,object_id:object.object_id,animation_ref:id}];});}}><option value="">None</option>{doc.document.animations?.map(c=><option key={c.animation_id} value={c.animation_id}>{c.display_name??c.animation_id}</option>)}</select></label></>}
      {(object.kind==='text'&&typeof object.text==='string'||bakedText)&&changeText&&<TextFields busy={busy} value={bakedText??{text:typeof object.text==='string'?object.text:'',fontId:SYSTEM_FONT,size:object.scale??1,alignment:object.alignment??'left'}} fonts={fonts} change={changeText}/>}
      {object.kind==='text'&&typeof object.text!=='string'&&<><p>Bound text · PeepOS system font</p><NumberField label="Text scale" min={1} max={8} value={object.scale??1} change={scale=>textChange({scale})}/><label>Alignment<select value={object.alignment??'left'} onChange={e=>textChange({alignment:e.target.value as 'left'|'center'|'right'})}>{['left','center','right'].map(v=><option key={v}>{v}</option>)}</select></label></>}
      {(object.kind!=='sprite'||bakedText)&&<div className="field-pair"><NumberField label="Width" min={1} max={168} value={object.width} change={w=>size(w,object.height)}/><NumberField label="Height" min={1} max={144} value={object.height} change={h=>size(object.width,h)}/></div>}
      {shapeKindWithFill(object.kind,true)&&<label className="check-field"><input type="checkbox" checked={object.kind.startsWith('filled_')} onChange={e=>edit(s=>[{kind:'object.set_kind',scene_id:s.scene_id,object_id:object.object_id,object_kind:shapeKindWithFill(object.kind,e.target.checked)!}])}/>Filled</label>}
      {object.kind==='line'&&<label>Direction<select value={object.line_direction??'down_right'} onChange={e=>geometry({line_direction:e.target.value as 'up_right'|'down_right'})}><option value="down_right">↘</option><option value="up_right">↗</option></select></label>}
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
      <InkPicker white={object.defaults.inverted??false} change={inverted=>change({inverted})}/>
      <label>Layer<select value={object.layer} onChange={e=>geometry({layer:e.target.value})}>{['BACKGROUND','SCENE','UI'].map(l=><option key={l}>{l}</option>)}</select></label>
      <NumberField label="Order" min={0} max={255} value={object.z_order} change={z_order=>geometry({z_order})}/>
      <button className="danger" onClick={()=>edit(s=>[{kind:'object.delete',scene_id:s.scene_id,object_id:object.object_id}])}>Delete artwork</button>
    </>
  );
}
export function ActionInspector({
  document,
  scene,
  route,
  nodeId,
  selectAction,
  index,
  edit,
  detached=false,
}: {
  document: DocumentResult;
  scene: Scene;
  route: Route;
  selectAction: (nodeId: string, index: number) => void;
  nodeId: string;
  index: number;
  edit: Edit;
  detached?:boolean;
}) {
  const found = moveActions(route).find(
    (a) => a.nodeId === nodeId && a.index === index,
  );
  if (!found) return <p>This action no longer exists.</p>;
  const ordered = moveActions(route,actionPhase(route,nodeId));
  const ordinal = ordered.findIndex(a => a.nodeId === nodeId && a.index === index);
  const reorder = (direction: -1 | 1) => {
    let target: {nodeId: string; index: number} | undefined;
    edit(s => {const result=reorderAction(s,route.route_id,nodeId,index,direction); target=result.target; return result.commands;},
      () => {if(target)selectAction(target.nodeId,target.index);});
  };
  const orderControls = !detached&&<div className="action-order-controls">
    <button disabled={ordinal===0} onClick={()=>reorder(-1)}>↑ Earlier</button>
    <button disabled={ordinal===ordered.length-1} onClick={()=>reorder(1)}>↓ Later</button>
  </div>;
  const action = found.action as MoveAction;
  const cells=checkedCells(document,scene,route,nodeId);
  const unavailable=action.destination_ref&&action.destination_ref!=="choose_cell"&&!cells.some(c=>c.id===action.destination_ref);
  if ((!hasTransitionFields(action.kind)||action.kind==='send_event'&&action.machine_ref)&&actionCatalog.some(c=>c[0]===action.kind))return <><h2>{detached?'Action':'Transition action'}</h2>{orderControls}<ActionValueFields doc={document} scene={scene} id="studio_action_fields" value={action} change={value=>edit(s=>updateMoveAction(s,route.route_id,nodeId,index,value as MoveAction))}/><button className="danger" onClick={()=>edit(s=>removeMoveAction(s,route.route_id,nodeId,index))}>Delete action</button></>;
  if (!hasTransitionFields(action.kind))
    return (
      <>{orderControls}<p>This action is preserved. Its editor is not part of this slice.</p></>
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
      <h2>{detached?'Action':'Transition action'}</h2>
      {orderControls}
      <button className="danger" onClick={()=>edit(s=>removeMoveAction(s,route.route_id,nodeId,index))}>Delete action</button>
      <label>
        Action
        <select
          value={action.kind==='send_event'?'send_input':action.kind}
          onChange={(e) => {
            const kind=e.target.value;
            edit((s) =>
              updateMoveAction(
                s,
                route.route_id,
                nodeId,
                index,
                kind === 'property.set' ? {kind,property_ref:'',_studioDraft:true} : kind === 'input.apply' ? {kind,argument_ref:'',property_ref:'',operation:'subtract',_studioDraft:true} : kind === 'send_input' ? {kind,instance_ref:'choose_instance',event_ref:'choose_input',arguments:{},_studioDraft:true} : kind === "object.play_effect" ? {kind,object_ref:"",effect:"shake",duration_ms:250,step_ms:50,amplitude:2,_studioDraft:true} : kind === "object.play_clip" ? {kind,object_ref:"",animation_ref:"",end_policy:"restore",_studioDraft:true} : kind === "object.cancel_clip" ? {kind,object_ref:"",_studioDraft:true} : kind === "play_sfx" ? {kind:"play_sfx",cue_ref:"",_studioDraft:true} : kind === "facing.set" ? {kind:"facing.set",direction:"down",...(route.machine_ref.startsWith("behavior.")?{property_ref:""}:{reference_ref:""}),_studioDraft:true} : kind === "studio.group" ? {kind:"studio.group",group_ref:"choose_group"} : kind === "send_event" ? {kind:"send_event",instance_ref:"choose_instance",event_ref:"choose_input"} : kind === "destination.move" ? {kind:"destination.move",destination_ref:"choose_cell"} : kind === "object.move_by"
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
            );
          }}
        >
          <option value="studio.unconfigured" disabled>Choose action…</option>
          {!route.machine_ref.startsWith("behavior.")&&targetActionAllowed('studio.group','ordinary_response')&&<option value="studio.group">Send event to group</option>}
          {targetActionAllowed('send_input',route.machine_ref.startsWith('behavior.')?'shared_behavior':'ordinary_response')&&<option value="send_input">Send event to object</option>}{route.machine_ref.startsWith('behavior.')&&<><option value="input.apply">Use received value</option><option value="property.set">Set object property</option></>}
          <option value="facing.set">Set Facing</option>
          <option value="play_sfx">Play SFX</option>
          {route.machine_ref.startsWith("behavior.")&&<><option value="object.play_effect">Play effect</option><option value="object.play_clip">Play clip</option><option value="object.cancel_clip">Cancel clip</option></>}
          <option value="destination.move">Move to checked cell</option>
          <option value="object.move_by">Move Scene artwork · pixels</option>
          <option value="object.set_position">Set Scene artwork position</option>
        </select>
      </label>
      {action.kind==='studio.unconfigured'?null:['object.play_effect','object.play_clip','object.cancel_clip'].includes(action.kind)?<>
      <label>Object<select value={action.object_ref??''} onChange={e=>update({object_ref:e.target.value})}><option value="">Choose visual…</option>{behaviors(scene).instances.filter(i=>route.machine_ref.startsWith(`behavior.${i.behavior_ref}.`)).every(i=>{const entity=gridEntities(scene).find(e=>e.entity_id===i.entity.owner_id);return new Set([entity?.visual_ref,...(entity?.visual_bindings??[]).map(b=>b.object_ref)].filter(Boolean)).size===1;})&&<option value="self">Self</option>}{Array.from(new Set(behaviors(scene).instances.filter(i=>route.machine_ref.startsWith(`behavior.${i.behavior_ref}.`)).flatMap(i=>(i as typeof i & {visual_bindings?:{binding_ref:string}[]}).visual_bindings?.map(b=>b.binding_ref)??[]))).map(ref=><option key={ref} value={ref}>{ref}</option>)}</select></label>
      {action.kind==='object.play_effect'&&<><label>Effect<select value={action.effect??'shake'} onChange={e=>update({effect:e.target.value as 'shake'|'invert',amplitude:e.target.value==='shake'?2:undefined})}><option value="shake">Shake</option><option value="invert">Invert</option></select></label>{(['duration_ms','step_ms',...(action.effect==='shake'?['amplitude']:[])] as const).map(field=><label key={field}>{field==='duration_ms'?'Duration (ms)':field==='step_ms'?'Interval (ms)':'Amplitude'}<input type="number" min={1} value={Number((action as unknown as Record<string,unknown>)[field]??1)} onChange={e=>{if(Number.isInteger(e.target.valueAsNumber)&&e.target.valueAsNumber>0)update({[field]:e.target.valueAsNumber});}}/></label>)}</>}
      {action.kind==='object.play_clip'&&<><label>Animation<select value={action.animation_ref??''} onChange={e=>update({animation_ref:e.target.value})}><option value="">Choose animation…</option>{document.document.animations?.map(a=><option key={a.animation_id} value={a.animation_id}>{a.display_name??a.animation_id}</option>)}</select></label><label>When finished<select value={action.end_policy??'restore'} onChange={e=>update({end_policy:e.target.value as 'restore'|'hold_last'})}><option value="restore">Restore appearance</option><option value="hold_last">Hold last frame</option></select></label></>}
      </>:action.kind==='play_sfx'?<><label>Sound<select aria-label="Sound" value={action.cue_ref??''} onChange={e=>update({cue_ref:e.target.value})}><option value="">Choose sound…</option>{action.cue_ref&&!document.document.audio_cues?.some(c=>c.cue_id===action.cue_ref)&&<option value={action.cue_ref} disabled>Missing sound</option>}{document.document.audio_cues?.map(c=><option key={c.cue_id} value={c.cue_id}>{c.display_name??c.cue_id}</option>)}</select></label>{action.cue_ref&&<SoundAudition cue={action.cue_ref} revision={document.project_revision}/>}</>:action.kind==='facing.set'?<><label>Object<select aria-label="Facing object" value={action.property_ref??action.reference_ref??''} onChange={e=>update(route.machine_ref.startsWith('behavior.')?{property_ref:e.target.value}:{reference_ref:e.target.value})}><option value="">Choose object…</option>{(action.property_ref??action.reference_ref)&&!facingChoices(scene,route.route_id).some(c=>c.id===(action.property_ref??action.reference_ref))&&<option value={action.property_ref??action.reference_ref} disabled>Unavailable object reference</option>}{facingChoices(scene,route.route_id).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><label>Direction<select value={action.direction??'down'} onChange={e=>update({direction:e.target.value})}><DirectionOptions/></select></label></>:action.kind==='studio.group'?<><label>Group<select value={action.group_ref??'choose_group'} onChange={e=>update({group_ref:e.currentTarget.value})}><option value="choose_group">Choose group…</option>{((scene.gameplay_groups as {groups:{group_id:string;display_name:string}[]}|undefined)?.groups??[]).map(g=><option key={g.group_id} value={g.group_id}>{g.display_name}</option>)}</select></label>{(()=>{const group=gameplayGroups(scene).find(g=>g.group_id===action.group_ref);if(!group)return null;const events=groupInputs(scene,group);return <label>Group event<select aria-label="Group event" value={group.input_ref} onChange={e=>{const input_ref=e.currentTarget.value;edit(s=>{const current=gameplayGroups(s).find(g=>g.group_id===group.group_id)!;return [setGroup(s,{...current,input_ref})];});}}><option value="unconfigured">Choose event…</option>{group.input_ref!=='unconfigured'&&!events.some(i=>i.id===group.input_ref)&&<option value={group.input_ref}>Unavailable · {group.input_ref}</option>}{events.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select><small>Used by every send to this group.</small></label>;})()}</>:(action.kind==='send_event'||action.kind==='send_input')?<SendValueFields key={route.route_id+':'+nodeId+':'+index} scene={scene} route={route} action={action} nodeId={nodeId} index={index} edit={edit} update={update}/>:action.kind==='property.set'?<><label>Object property<select value={action.property_ref??''} onChange={e=>{const property_ref=e.target.value,p=propertyChoices(scene,route.route_id).find(p=>p.name===property_ref);update({property_ref,value:p?.type==='boolean'?false:0});}}><option value="">Choose property…</option>{propertyChoices(scene,route.route_id).map(p=><option key={p.name} value={p.name} disabled={!!p.missing.length}>{p.name}{p.missing.length?` — missing on ${p.missing.join(', ')}`:''}</option>)}</select></label>{action.property_ref&&<label>Value{propertyChoices(scene,route.route_id).find(p=>p.name===action.property_ref)?.type==='boolean'?<select value={String(action.value??false)} onChange={e=>update({value:e.target.value==='true'})}><option value="false">False</option><option value="true">True</option></select>:<input type="number" step="1" min="-2147483648" max="2147483647" key={String(action.value)} defaultValue={Number(action.value??0)} onBlur={e=>{if(e.target.value!==''&&e.target.checkValidity())update({value:Number(e.target.value)});}}/>}</label>}</>:action.kind==='input.apply'?<><label>Received value<select value={action.argument_ref??''} onChange={e=>update({argument_ref:e.target.value,property_ref:'',operation:inputArguments(scene,route.route_id)[e.target.value]==='boolean'?'set':action.operation??'set',_studioDraft:true})}><option value="">Choose received value…</option>{Object.entries(inputArguments(scene,route.route_id)).map(([key,type])=><option key={key} value={key}>Received {key} · {type==='boolean'?'Boolean':'Integer'}</option>)}</select></label><label>Object property<select value={action.property_ref??''} onChange={e=>update({property_ref:e.target.value})}><option value="">Choose property…</option>{propertyChoices(scene,route.route_id).filter(p=>p.type===inputArguments(scene,route.route_id)[action.argument_ref??'']).map(p=><option key={p.name} value={p.name} disabled={!!p.missing.length}>{p.name}{p.missing.length?` — missing on ${p.missing.join(', ')}`:''}</option>)}</select></label><label>Operation<select value={action.operation??'set'} onChange={e=>update({operation:e.target.value as 'set'|'add'|'subtract'})}><option value="set">Set</option>{inputArguments(scene,route.route_id)[action.argument_ref??'']==='int32'&&<><option value="add">Add</option><option value="subtract">Subtract</option></>}</select></label></>:action.kind==="destination.move"?<label>Checked cell<select value={action.destination_ref??""} onChange={e=>update({destination_ref:e.target.value})}><option value="choose_cell" disabled>Choose checked cell…</option>{unavailable&&<option value={action.destination_ref} disabled>Unavailable on this path · {destinationLabel(scene,action.destination_ref)==="Choose checked cell"?action.destination_ref:destinationLabel(scene,action.destination_ref)}</option>}{cells.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>:<>
      {!object&&action.object_ref&&<p role="alert">Missing artwork: {action.object_ref}. Choose a replacement below, switch to Map movement, or delete this action.</p>}
      <label>
        Scene artwork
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

      {!detached&&(object ? (
        <p>
          {owner?.display_name} controls{" "}
          {object.display_name ?? object.object_id}’s position through this
          action.
        </p>
      ) : (
        <p>Object not assigned.</p>
      ))}
      </>}
    </>
  );
}
