/// <reference path="../src/env.d.ts" />
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { LocalEditHistory } from '../src/useLocalEditHistory';
import { AnimationClipEditor } from '../src/AnimationClipEditor';
assert.equal(typeof AnimationClipEditor, 'function');
const preparation=new LocalEditHistory<any>(null);
preparation.edit({frameIds:['small','large'],horizontal:'center'});
preparation.edit({...preparation.value,horizontal:'left'});
assert(preparation.step('project.undo'));assert.equal(preparation.value.horizontal,'center');
assert(preparation.step('project.undo'));assert.equal(preparation.value,null);
const prepared=():any=>preparation.value;
assert(preparation.step('project.redo'));assert.equal(prepared().horizontal,'center');
preparation.edit({...prepared(),horizontal:'right'});assert(!preparation.canRedo);
preparation.reset(null);assert(!preparation.canUndo);assert(!preparation.canRedo);

// Execute the actual inspector and history hook with deterministic React lifecycle hooks.
const slots:any[]=[];let index=0;const effects:Array<()=>void>=[];
const hooks:any={
 useState(initial:any){const at=index++;if(!(at in slots))slots[at]=typeof initial==='function'?initial():initial;return[slots[at],(v:any)=>{slots[at]=typeof v==='function'?v(slots[at]):v;}];},
 useRef(initial:any){const at=index++;return slots[at]??=( {current:initial} );},
 useCallback(fn:any,deps:any[]){return hooks.useMemo(()=>fn,deps);},
 useMemo(fn:any,deps:any[]){const at=index++;if(!slots[at]||deps.some((d,i)=>d!==slots[at].deps[i]))slots[at]={value:fn(),deps};return slots[at].value;},
 useLayoutEffect(fn:any,deps:any[]){const at=index++;if(!slots[at]||deps.some((d,i)=>d!==slots[at].deps[i])){const old=slots[at];slots[at]={deps};effects.push(()=>{old?.cleanup?.();slots[at].cleanup=fn();});}},
};
function load(name:string,overrides:any={}){const file=path.resolve(__dirname,`../src/${name}.js`),request=createRequire(file),out:any={};vm.runInNewContext(fs.readFileSync(file,'utf8'),{exports:out,require:(id:string)=>id==='react'?hooks:overrides[id]??request(id)});return out;}
const historyModule=load('useLocalEditHistory');
const Editor=load('AnimationClipEditor',{'./useLocalEditHistory':historyModule}).AnimationClipEditor;
const elements=(tree:any):any[]=>!tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(elements):[tree,...elements(tree.props?.children)];
let scope:any;const writes:any[]=[];
const props:any={clip:{animation_id:'walk',display_name:'Walk',frame_refs:['a','b','c'],frame_duration_ms:[100,200,300],loop_policy:'loop'},
 frames:['a','b','c'].map(frame_id=>({frame_id,width:16,height:16})),assets:[],scenes:[],disabled:false,initiallyOpen:true,loopPolicies:['loop','once'],
 nameCapability:{minimum_length:1,maximum_length:64,optional:true},onHistory:(h:any)=>{scope=h;},onApply:async(c:any)=>{writes.push(structuredClone(c));return false;}};
const render=()=>{index=0;const tree=Editor(props);while(effects.length)effects.shift()!();return tree;};
const control=(tree:any,label:string)=>elements(tree).find(e=>e.props?.['aria-label']===label);
async function main(){
 let tree=render();assert(!scope.canUndo);
 elements(tree).find(e=>e.props?.title==='Remove step 2').props.onClick();tree=render();assert(scope.canUndo);assert.equal(writes.length,0);
 assert(scope.step('project.undo'));tree=render();assert.equal(elements(tree).filter(e=>e.props?.className==='clip-step').length,3);
 assert(scope.step('project.redo'));tree=render();assert.equal(elements(tree).filter(e=>e.props?.className==='clip-step').length,2);
 control(tree,'Animation name').props.onChange({target:{value:'Run'}});tree=render();
 assert(scope.step('project.undo'));tree=render();assert.equal(control(tree,'Animation name').props.value,'Walk');
 assert(scope.step('project.redo'));tree=render();assert.equal(control(tree,'Animation name').props.value,'Run');
 control(tree,'Animation cadence').props.onChange({target:{value:''}});tree=render();
 assert(elements(tree).find(e=>e.type==='button'&&e.props.children==='Apply clip').props.disabled);
 assert(scope.step('project.undo'));tree=render();assert.equal(control(tree,'Animation cadence').props.value,'100');
 control(tree,'Animation playback').props.onChange({target:{value:'once'}});tree=render();assert(!scope.canRedo);
 await elements(tree).find(e=>e.type==='button'&&e.props.children==='Apply clip').props.onClick();tree=render();
 assert.equal(writes[0][0].kind,'animation.upsert');assert.deepEqual(writes[0][0].animation.frame_refs,['a','c']);assert(scope.canUndo,'failed apply retains editable history');
 assert.equal(props.clip.frame_refs.length,3,'form edits must not mutate source');

 // Both the toolbar and keyboard use this actual App history dispatcher.
 const app=fs.readFileSync(path.resolve(process.cwd(),'src/App.tsx'),'utf8');
 const dispatch=app.slice(app.indexOf('  const stepHistory ='),app.indexOf('  const selectProjectRoot ='))
   .replace('operation: "project.undo" | "project.redo"','operation').replace('<ProjectHistoryResult>','');
 let backendCalls=0;
 const context:any={activeAnimationHistory:scope,bridge:{serviceRequest:async()=>{backendCalls++;return{studio_layout_only:false};}},project:{project_revision:'1'},busy:null,
  setBusy(){},setPlaying(){},applyProjectResult(){},setSceneSelection(){},setMessage(){},errorText:String};
 vm.runInNewContext(dispatch+'\nglobalThis.step=stepHistory;',context);
 await context.step('project.undo');assert.equal(backendCalls,0,'unapplied animation edit gets Undo before backend import');
 while(scope.step('project.undo')){}tree=render();context.activeAnimationHistory=scope;
 await context.step('project.redo');assert.equal(backendCalls,0);
 scope.clear();render();context.activeAnimationHistory=scope;
 await context.step('project.undo');assert.equal(backendCalls,1,'at the form baseline, committed history takes over');
 assert(app.includes('onHistory={registerAnimationHistory}'));assert(app.includes('!editorCanRedo'));
  const keyboard=app.slice(app.indexOf('    const handleHistoryShortcut ='),app.indexOf('    window.addEventListener("keydown", handleHistoryShortcut)'))
    .replace('event: KeyboardEvent','event');
  class Input { isContentEditable=false; constructor(readonly animation:boolean){} matches(){return true;} closest(){return this.animation;} }
  const invoked:string[]=[];
  const keyboardContext:any={HTMLElement:Input,editorCanUndo:true,editorCanRedo:true,canUndo:false,canRedo:false,project:{},busy:null,
    service:{operations:[]},stepHistory:(op:string)=>invoked.push(op)};
  vm.runInNewContext(keyboard+'\nglobalThis.key=handleHistoryShortcut;',keyboardContext);
  let prevented=0;
  const key=(target:any,shiftKey=false)=>({target,ctrlKey:true,metaKey:false,altKey:false,key:'z',shiftKey,preventDefault(){prevented++;}});
  keyboardContext.key(key(new Input(true)));keyboardContext.key(key(new Input(true),true));keyboardContext.key(key(new Input(false)));
  assert.deepEqual(invoked,['project.undo','project.redo']);assert.equal(prevented,2,'animation fields use editor history; unrelated text keeps native Undo');
 console.log('Animation history: real frame/name/cadence/playback edits, invalid inputs, failure preservation, normalization and toolbar routing passed.');
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
