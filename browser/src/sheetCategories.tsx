import {useEffect,useId,useState} from 'react';
import {sheetCategoryNames,type SheetCategories} from './sheetCategoryData';
export {sheetCategoryNames,sheetMatchesCategory,readSheetCategories,type SheetCategories} from './sheetCategoryData';
export function SheetCategoryFilter({value,change,categories,label='Sheet category filter'}:{value:string;change:(value:string)=>void;categories:SheetCategories;label?:string}){
 const names=sheetCategoryNames(categories),signature=JSON.stringify(names);
 useEffect(()=>{if(value!=='*'&&value!==''&&!names.includes(value))change('*');},[value,signature]);
 return <select aria-label={label} title="Filter sprite sheets by category" value={value} onChange={e=>change(e.target.value)}><option value="*">All sheets</option><option value="">Uncategorized</option>{names.map(name=><option key={name}>{name}</option>)}</select>;
}
export function SheetCategoryAssignment({value,change,categories,busy}:{value:string;change:(value:string)=>void;categories:SheetCategories;busy:boolean}){
 const id=useId(),[draft,setDraft]=useState(value);useEffect(()=>setDraft(value),[value]);
 const suggestions=[...new Set([...sheetCategoryNames(categories),'Characters','Terrain','Props','UI'])];
 return <label>Sheet category<input aria-label="Sheet category" list={id} maxLength={64} value={draft} disabled={busy} placeholder="Uncategorized" onChange={e=>setDraft(e.target.value)} onBlur={()=>{const name=draft.trim();setDraft(name);if(name!==value)change(name);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/><datalist id={id}>{suggestions.map(name=><option key={name} value={name}/>)}</datalist></label>;
}
