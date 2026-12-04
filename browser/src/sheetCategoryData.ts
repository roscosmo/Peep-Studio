export type SheetCategories=Record<string,string>;
export function sheetCategoryNames(values:SheetCategories){return [...new Set(Object.values(values))].sort((a,b)=>a.localeCompare(b));}
export function sheetMatchesCategory(id:string,filter:string,values:SheetCategories){return filter==='*'||(values[id]??'')===filter;}
export function readSheetCategories(value:unknown):SheetCategories{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid sheet categories.');
 const result:SheetCategories={};for(const [id,name] of Object.entries(value)){
  if(!/^[a-z][a-z0-9_.-]{0,63}$/.test(id)||id==='__proto__'||typeof name!=='string'||!name.trim()||name.length>64||/[\u0000-\u001f]/.test(name))throw Error('Invalid sheet category.');
  result[id]=name.trim();
 }return result;
}
