// Selection follows visible content. Paint/fill/erase never call this helper.
export function mapSelectionLayer(layers:Record<number,number[]>,hidden:number[],cell:number,fallback:number){
 for(const id of [3,2,1])if(!hidden.includes(id)&&(layers[id]?.[cell]??0)!==0)return id;
 if(!hidden.includes(fallback))return fallback;
 return [4,3,2,1].find(id=>!hidden.includes(id))??fallback;
}
export function mapEntryLayer(layers:Record<number,number[]>,hasObjects:boolean){
 if(hasObjects)return 4;
 return [3,2,1].find(id=>layers[id]?.some(value=>value!==0))??1;
}
