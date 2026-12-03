import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {InspectorIconToggle} from '../browser/src/InspectorIconToggle';
import {disableObjectFacing,facingDisableReason} from '../browser/src/facingAuthoring';

test('Facing cannot be removed while references or controller ownership remain',()=>{
 const base:any={scene_id:'main',world:{entities:[{entity_id:'player',properties:[{name:'Facing',type:'int',value:1}]}]},machine_logic:{machines:[],routes:[],world_references:[{reference_id:'player.facing',semantic:'facing',target:{owner_id:'player',property_id:'Facing'}}]}};
 for(const dependency of [{routes:[{response:{nodes:[{facing_ref:'player.facing'}]}}]},{presentation_groups:{groups:[{facing_ref:'player.facing'}]}},{projectiles:{items:[{facing_ref:'player.facing'}]}}]){
  const scene={...base,machine_logic:{...base.machine_logic,...dependency}},before=JSON.stringify(scene);
  assert.ok(facingDisableReason(scene,'player'));assert.throws(()=>disableObjectFacing(scene,'player'));assert.equal(JSON.stringify(scene),before);
 }
 const owned=structuredClone(base);owned.machine_logic.world_references[0].writer={kind:'machine',id:'controller'};
 assert.throws(()=>disableObjectFacing(owned,'player'),/controller/);
 assert.equal(facingDisableReason(base,'player'),undefined);assert.equal(disableObjectFacing(base,'player').length,2);
});

test('property controls show the supplied icon and current state and toggle accessibly',()=>{
 for(const [label,onIcon,offIcon] of [['Facing','facing','facing_omnidirectional'],['Collision','collisions','collision_off'],['Initially visible','visible','visible-not']]){
  for(const checked of [true,false]){
   let changed:boolean|undefined;
   const props={label,checked,onIcon,offIcon,onChange:(value:boolean)=>{changed=value;}};
   const html=renderToStaticMarkup(<InspectorIconToggle {...props}/>);
   assert.match(html,new RegExp(`aria-label="${label}"`));
   assert.match(html,new RegExp(`aria-pressed="${checked}"`));
   assert.ok(html.includes(`${checked?onIcon:offIcon}.png`));
   InspectorIconToggle(props).props.onClick();
   assert.equal(changed,!checked);
  }
 }
 const disabled=renderToStaticMarkup(<InspectorIconToggle label="Initially visible" checked={false} onIcon="visible" offIcon="visible-not" onChange={()=>{}} disabled disabledReason="No visual"/>);
 assert.match(disabled,/disabled=""/);assert.match(disabled,/No visual/);
 for(const [source,target] of [['facing.png','facing.png'],['facing_omnidirectional.png','facing_omnidirectional.png'],['collisions.png','collisions.png'],['collision_off.png','collision_off.png'],['visible.png','visible.png'],['visible-not.png','visible-not.png']])assert.deepEqual(readFileSync(`assets/${source}`),readFileSync(`browser/public/tool-icons/${target}`));
});
