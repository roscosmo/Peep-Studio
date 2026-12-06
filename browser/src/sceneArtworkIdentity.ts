/** Presentation identity shared by Scene drawing tools and selected artwork. */
export function sceneArtworkIdentity(kind:string,bakedText=false){
 if(bakedText||kind==='text')return {icon:'text',label:'Text'};
 if(kind==='sprite'||kind==='animation')return {icon:'sprite',label:'Sprite'};
 if(kind.includes('rect'))return {icon:'rectangle',label:'Rectangle'};
 if(kind==='circle'||kind==='ellipse'||kind==='filled_circle'||kind==='filled_ellipse')return {icon:'circle',label:'Oval'};
 if(kind==='line')return {icon:'line',label:'Line'};
 if(kind==='select')return {icon:'select',label:'Select'};
 return {icon:'artwork',label:'Artwork'};
}
