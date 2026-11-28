import {useMemo} from "react";
import {systemTextPath} from "./fontAuthoring";
import type {SceneObject} from "./model";
export function Artwork({object,urls,frameId}:{object:SceneObject;urls:Record<string,string>;frameId?:string}){
 const {width:w,height:h,kind}=object;
 const textPath=useMemo(()=>kind==='text'?systemTextPath(typeof object.text==='string'?object.text:'{text}',object.scale??1,w,object.alignment):'',[kind,object.text,object.scale,w,object.alignment]);
 const ink=object.defaults.inverted?'white':'black',filled=kind.startsWith('filled_');
 if(kind==='sprite')return urls[frameId??object.defaults.visual_ref??'']?<image href={urls[frameId??object.defaults.visual_ref??'']} width={w} height={h} style={object.defaults.inverted?{filter:"invert(1)"}:undefined}/>:<rect width={w} height={h} fill="#e6eaf0" stroke="#80948b" strokeDasharray="2 1"/>;
 if(kind==='line')return <line x1={.5} x2={w-.5} y1={object.line_direction==='up_right'?h-.5:.5} y2={object.line_direction==='up_right'?.5:h-.5} stroke={ink}/>;
 if(kind.includes('circle')||kind.includes('ellipse'))return <ellipse cx={w/2} cy={h/2} rx={Math.max(.5,(w-1)/2)} ry={Math.max(.5,(h-1)/2)} fill={filled?ink:'none'} stroke={ink}/>;
 if(kind.includes('rect'))return <rect x={.5} y={.5} width={Math.max(0,w-1)} height={Math.max(0,h-1)} fill={filled?ink:'none'} stroke={ink}/>;
 if(kind==='text'){
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges"><path fill={ink} d={textPath}/></svg>;
 }
 return null;
}
