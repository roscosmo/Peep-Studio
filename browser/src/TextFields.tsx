import {useEffect,useState} from 'react';
import {InspectorIdentity} from './InspectorIdentity';
import {SYSTEM_FONT,type FontAsset,type TextSpec} from './fontAuthoring';

type Format=Pick<TextSpec,'size'|'alignment'>;
/** Shared formatting for the Text tool, editable text and preserved bound text. */
export function TextFormatFields({fontId,size,alignment,change,disabled=false}:{fontId:string;size:number;alignment:TextSpec['alignment'];change:(fields:Partial<Format>)=>void;disabled?:boolean}){
 const [draft,setDraft]=useState(String(size)),system=fontId===SYSTEM_FONT,label=system?'Text scale':'Font size (px)',maximum=system?8:144;
 useEffect(()=>setDraft(String(size)),[size,fontId]);
 return <div className="field-pair">
  <InspectorIdentity icon="scale" kind={label}><input aria-label={label} type="number" disabled={disabled} min={1} max={maximum} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>{const n=Number(draft);if(draft.trim()&&Number.isInteger(n)&&n>=1&&n<=maximum){if(n!==size)change({size:n});}else setDraft(String(size));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></InspectorIdentity>
  <InspectorIdentity icon="horizontal_alignment" kind="Alignment"><select aria-label="Text alignment" disabled={disabled} value={alignment} onChange={e=>change({alignment:e.target.value as TextSpec['alignment']})}>{['left','center','right'].map(v=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select></InspectorIdentity>
 </div>;
}
export function TextFields({value,fonts,change,busy=false}:{value:TextSpec;fonts:FontAsset[];change:(value:TextSpec)=>void;busy?:boolean}){
 const missing=value.fontId!==SYSTEM_FONT&&!fonts.some(f=>f.id===value.fontId),[text,setText]=useState(value.text);
 useEffect(()=>setText(value.text),[value.text,value.fontId]);
 return <fieldset disabled={busy} className="text-fields">
  <InspectorIdentity icon="text" kind="Text"><textarea aria-label="Text content" disabled={missing} maxLength={256} value={text} onChange={e=>setText(e.target.value)} onBlur={()=>{if(text.trim()&&text!==value.text)change({...value,text});}}/></InspectorIdentity>
  <InspectorIdentity icon="fonts" kind="Font"><select aria-label="Text font" value={value.fontId} onChange={e=>change({...value,text,fontId:e.target.value,size:e.target.value===SYSTEM_FONT?1:12})}><option value={SYSTEM_FONT}>PeepOS system font</option>{fonts.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}{missing&&<option value={value.fontId}>Missing font</option>}</select></InspectorIdentity>
  {missing&&<p>Choose an available font to edit this text. Its existing bitmap is preserved.</p>}
  <TextFormatFields fontId={value.fontId} size={value.size} alignment={value.alignment} disabled={missing} change={fields=>change({...value,text,...fields})}/>
 </fieldset>;
}
export function InkPicker({white,change}:{white:boolean;change:(white:boolean)=>void}){return <div className="ink-picker" role="group" aria-label="Paint colour">{[false,true].map(v=><button type="button" key={String(v)} aria-pressed={white===v} onClick={()=>change(v)}><span style={{background:v?'#fff':'#000'}}/>{v?'White':'Black'}</button>)}</div>;}
