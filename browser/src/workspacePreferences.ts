// Local editor preferences only. Drafts, Files and gameplay edits never enter storage.
const booleans=new Set(['grid','cameraVisible','paletteColour','objectArtwork','objectBoxes','objectLabels','initialized','viewReady','filled','white','colour']);
export function validViewPreference(key:string,value:unknown):boolean{
 if(!/^(map:[^:]+:|placement:[^:]+:|logic:[^:]+:|assets:|overview:)/.test(key))return false;
 const field=key.split(':').at(-1)!;
 if(booleans.has(field))return typeof value==='boolean';
 if(['cameraColour','gridColour','objectColour'].includes(field))return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
 if(['cameraThickness','gridThickness','objectThickness'].includes(field))return Number.isInteger(value)&&Number(value)>=1&&Number(value)<=4;
 if(field==='hidden')return Array.isArray(value)&&value.length<=4&&value.every(n=>[1,2,3,4].includes(n));
 if(field==='layer')return [1,2,3,4].includes(Number(value));
 if(field==='zoom'||field==='tileZoom')return typeof value==='number'&&Number.isFinite(value)&&value>0&&value<=100;
 if(field==='viewport'||field==='view'){const v=value as {x:number;y:number;zoom:number};return !!v&&[v.x,v.y,v.zoom].every(Number.isFinite)&&v.zoom>0&&v.zoom<=100;}
 if(field==='terrainFilter')return value==='*'||value==='Terrain';
 if(field==='tagAll')return typeof value==='boolean';
 if(field==='tagQuery')return typeof value==='string'&&value.length<=256;
 if(field==='tagFilters')return Array.isArray(value)&&value.length<=64&&value.every(t=>typeof t==='string'&&t.length<=64);
 if(field==='tab')return typeof value==='string'&&value.length<32;
 return false;
}
export function createWorkspaceMemory(projectId:string,storage?:Pick<Storage,'getItem'|'setItem'>):Map<string,unknown>{
 const key='peep-studio.workspace-views.v1:'+encodeURIComponent(projectId);
 const saved:Record<string,unknown>={};
 if(projectId&&storage)try{const raw=storage.getItem(key);if(raw&&raw.length<200000){const entries=JSON.parse(raw);for(const [k,v]of Object.entries(entries))if(validViewPreference(k,v))saved[k]=v;}}catch{/* Unavailable or damaged preferences use defaults. */}
 class Memory extends Map<string,unknown>{set(k:string,v:unknown){super.set(k,v);if(projectId&&storage&&validViewPreference(k,v)){saved[k]=v;try{storage.setItem(key,JSON.stringify(saved));}catch{/* Editing remains available when browser storage is full. */}}return this;}}
 const memory=new Memory();for(const [k,v]of Object.entries(saved))Map.prototype.set.call(memory,k,v);return memory;
}
